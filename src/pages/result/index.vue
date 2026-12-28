<template>
    <view class="gq-container">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <TopNavBar title="检测结果" variant="cream" @back="goBack" />

        <!-- 弹幕吐槽层 -->
        <view v-if="danmakuItems.length" class="danmaku-layer">
            <text
                v-for="(d, i) in danmakuItems"
                :key="i"
                class="danmaku-item"
                :style="{
                    top: d.top + '%',
                    animationDuration: d.duration + 's',
                    animationDelay: d.delay + 's',
                    fontSize: d.size + 'rpx',
                }"
            >{{ d.text }}</text>
        </view>

        <view class="result-area animate-fade">
            <!-- 好友 PK 对比（被挑战方测完后显示） -->
            <PkCompareCard
                v-if="pkChallenge"
                :my-score="sceneScore"
                :their-score="pkChallenge.score"
                :scene-name="pkChallenge.sceneName"
            />

            <ResultSection
                header-label="检测结果"
                header-right="// 仅供参考 · 别太当真"
                :score="sceneScore"
                score-unit="%"
                :score-mood-class="scoreMoodClass"
                :score-label="scoreLabel"
                :is-scored="hasPickedAnyA"
                :verdict-title="verdictTitle"
                :personal-diagnosis="personalDiagnosis"
                :persona-name="persona.name"
                :persona-prescription="persona.prescription"
                :show-share-bar="true"
                guide-enabled
            >
                <template #before-verdict>
                    <view v-if="isMasterBadgeUnlocked" class="badge-master-chip">
                        <image class="badge-master-icon badge-master-icon--img" src="/static/home-art/unlock-master.png" mode="aspectFit" />
                        <text class="badge-master-text">内耗大师</text>
                    </view>
                </template>
                <template #footer>
                    <view class="rs-footer">
                        <view class="rs-btn rs-btn-copy" @click="copyPersonaLabel">复制人格标签</view>
                        <view class="rs-btn rs-btn-back" @click="backToHome">← 重新选择场景</view>
                        <view class="rs-btn rs-btn-retry" @click="retryScene">再测一次</view>
                    </view>
                </template>
            </ResultSection>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import { scenes as sceneList, getPersona, type Persona } from "@/data/questions";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import ResultSection from "@/components/result-section.vue";
import PkCompareCard from "@/components/pk-compare-card.vue";
import TopNavBar from "@/components/top-nav-bar.vue";

const { trackPageView, trackShare } = useAnalytics();
const { has: hasUnlock } = useUnlocks();

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    questions: any[];
    personas?: { high: Persona; mid: Persona; low: Persona };
}

// ===== 状态 =====
const activeSceneId = ref("");
const totalScore = ref(0);
const answerHistory = ref<number[]>([]);
const questionIds = ref<string[]>([]);
const shareScore = ref(0);
const savedQuestionCount = ref(0);
const pkChallenge = ref<{ sceneName: string; score: number } | null>(null);
const danmakuItems = ref<{ text: string; top: number; duration: number; delay: number; size: number }[]>([]);

const DANMAKU_GENERIC = [
    "别慌，大家都一样",
    "笑死，是我本人",
    "内耗 +1",
    "放过自己吧",
    "这题我也选 A",
    "已确诊，无药可救",
    "又在替别人想事了",
    "今晚又睡不着了？",
    "你的良心闹钟又响了",
    "脑内小剧场今日加更",
];

// 读取数据
onLoad(() => {
    const saved = uni.getStorageSync("quizResult");

    if (saved) {
        activeSceneId.value = saved.sceneId || "";
        totalScore.value = saved.totalScore || 0;
        answerHistory.value = saved.answerHistory ?? [];
        uni.removeStorageSync("quizResult");
    }
    questionIds.value = saved?.questionIds ?? [];

    if (!saved && !activeSceneId.value) {
        activeSceneId.value = "life";
        totalScore.value = 0;
        answerHistory.value = [];
    }

    const qLen =
        (saved?.questionCount as number) ??
        (sceneList as Scene[]).find((s) => s.id === activeSceneId.value)?.questions?.length ??
        0;
    if (saved?.questionCount) savedQuestionCount.value = saved.questionCount as number;
    if (qLen > 0 && totalScore.value > 0) {
        shareScore.value = Math.round((totalScore.value / (qLen * 30)) * 100);
    }

    // 读取好友 PK 挑战（仅当挑战场景与本次结果场景一致时显示对比）
    try {
        const raw = uni.getStorageSync("pk_challenge");
        if (raw) {
            const chal = JSON.parse(raw);
            if (chal && chal.sceneId === activeSceneId.value) {
                pkChallenge.value = {
                    sceneName: chal.sceneName || "精神内耗",
                    score: Number(chal.score) || 0,
                };
            }
            uni.removeStorageSync("pk_challenge");
        }
    } catch { /* 静默 */ }

    // 弹幕吐槽：人格判词 + 通用扎心，随机飘过
    try {
        const pool = [...DANMAKU_GENERIC, persona.value.title];
        const items: typeof danmakuItems.value = [];
        for (let i = 0; i < 6; i++) {
            items.push({
                text: pool[Math.floor(Math.random() * pool.length)],
                top: 6 + Math.floor(Math.random() * 70),
                duration: 4 + Math.random() * 4,
                delay: Math.random() * 3,
                size: 22 + Math.floor(Math.random() * 8),
            });
        }
        danmakuItems.value = items;
    } catch { /* 静默 */ }

    trackPageView("result");
});

// ===== 计算属性 =====
// MIX 模式没有独立场景配置，用合成场景兜底判词与名称（人格走 getPersona("mix", ...)）
const MIX_SCENE: Scene = {
    id: "mix",
    short: "混题",
    eyebrow: "MIX // 混题",
    name: "混合命题抽查",
    tagline: "五个场景随机抽查",
    questions: [],
};

const activeScene = computed(() => {
    if (activeSceneId.value === "mix") return MIX_SCENE;
    return (sceneList as Scene[]).find((s) => s.id === activeSceneId.value);
});

const questionsLen = computed(() => activeScene.value?.questions?.length ?? 0);

const sceneScore = computed(() => {
    const len = savedQuestionCount.value || questionsLen.value;
    if (len === 0) return 0;
    const totalMax = len * 30;
    return Math.round((totalScore.value / totalMax) * 100);
});

const scoreMoodClass = computed(() => {
    const s = sceneScore.value;
    if (s <= 33) return "score-faded";
    if (s <= 66) return "score-neon";
    return "score-fever";
});

const scoreLabel = computed(() => {
    const s = sceneScore.value;
    if (s <= 33) return "内耗 · 低";
    if (s <= 66) return "内耗 · 中";
    return "内耗 · 高";
});

onShareAppMessage(() => {
    trackShare("result");
    const badge = isMasterBadgeUnlocked.value ? ' ⚡' : '';
    return {
        title: `我测出来是「${persona.value.name}」内耗 ${shareScore.value}%${badge}——你是什么？`,
        path: `/pages/home/index?shareResult=1&sceneId=${activeSceneId.value}&score=${shareScore.value}`,
    };
});

onShareTimeline(() => {
    trackShare("result");
    const badge = isMasterBadgeUnlocked.value ? ' ⚡' : '';
    return {
        title: `我测出来是「${persona.value.name}」内耗 ${shareScore.value}%${badge}——你是什么？`,
    };
});

const hasPickedAnyA = computed(() => totalScore.value > 0);

// ═══ 人格化结果（单一数据源：questions.ts 的 personas） ═══
const persona = computed(() =>
    getPersona(activeSceneId.value, sceneScore.value),
);

const verdictTitle = computed(() => persona.value.title);

const personalDiagnosis = computed(() => {
    const history = answerHistory.value;
    if (!history || history.length === 0) return "";
    const aIndex = history.findIndex((idx) => idx === 0);
    if (aIndex === -1) return "";
    // 答题页题目经过洗牌，下标不能直接映射题库顺序 → 按题目 id 定位（MIX 也适用）
    const qid = questionIds.value[aIndex];
    if (!qid) return "";
    const q = (sceneList as Scene[])
        .flatMap((s) => s.questions)
        .find((x) => x.id === qid);
    return q?.aDiagnosis ?? "";
});

const isMasterBadgeUnlocked = computed(() => hasUnlock("badge-master"));

// ===== 导航 =====
const goBack = () => {
    if (getCurrentPages().length <= 1) {
        uni.reLaunch({ url: "/pages/home/index" });
        return;
    }
    uni.navigateBack({
        fail: () => uni.reLaunch({ url: "/pages/home/index" }),
    });
};

const backToHome = () => {
    try { uni.vibrateShort(); } catch {}
    uni.reLaunch({ url: "/pages/home/index" });
};

const retryScene = () => {
    try { uni.vibrateShort(); } catch {}
    const id = activeSceneId.value;
    uni.reLaunch({ url: "/pages/quiz/index?sceneId=" + id });
};

// ===== 一键复制人格标签 =====
const copyPersonaLabel = () => {
    const text = `我是「${persona.value.name}」内耗 ${sceneScore.value}%——你是什么？`;
    uni.setClipboardData({
        data: text,
        success: () => uni.showToast({ title: "已复制 · 发朋友圈装酷用", icon: "none" }),
        fail: () => uni.showToast({ title: "复制失败", icon: "none" }),
    });
};
</script>

<style>
page {
    background-color: #FFF6EA;
}
</style>

<style scoped>
.gq-container {
    padding: 0 0 80rpx;
    background-color: #FFF6EA;
    min-height: 100vh;
    color: #24201F;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    position: relative;
}
.page-paper-bg {
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
}
.page-paper-glow {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 380rpx;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(180deg, #FFEEC6 0%, rgba(255, 238, 198, 0) 100%);
}

.result-area {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    padding: 20rpx 48rpx 0;
}

/* 底部 */
.rs-footer {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-top: 48rpx;
    padding-bottom: 40rpx;
}
.rs-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 22rpx;
    font-size: 22rpx;
    font-weight: 500;
}
.rs-btn-back {
    background: #FFFDF8;
    color: #24201F;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
    letter-spacing: 1rpx;
}
.rs-btn-back:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.rs-btn-retry {
    background: transparent;
    color: #6F645C;
    border: 2rpx solid transparent;
    text-decoration: underline;
    text-underline-offset: 4rpx;
}
.rs-btn-retry:active { opacity: 0.5; }
.rs-btn-copy {
    background: #FFD34E;
    color: #24201F;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
}
.rs-btn-copy:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}

/* 弹幕吐槽层 */
.danmaku-layer {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 999;
    overflow: hidden;
}
.danmaku-item {
    position: absolute;
    left: 0;
    white-space: nowrap;
    color: #FF6659;
    font-weight: 700;
    letter-spacing: 2rpx;
    opacity: 0.72;
    /* both：延迟期套用起点帧（屏外右侧不露头），结束后保持终点帧（屏外左侧） */
    animation: danmakuMove linear both;
    text-shadow: 1rpx 1rpx 0 rgba(36, 32, 31, 0.15);
}
@keyframes danmakuMove {
    /* 起点：左缘位于屏幕右外；终点：右缘恰好移出屏幕左外——长文案也不会残留 */
    from { transform: translateX(100vw); }
    to { transform: translateX(-100%); }
}

/* 大师勋章 */
.badge-master-chip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 16rpx 32rpx;
    margin-bottom: 24rpx;
    border: 3rpx solid #FF6659;
    background: rgba(255, 102, 89, 0.08);
    border-radius: 999rpx;
    box-shadow: 4rpx 4rpx 0 #FF6659;
}
.badge-master-icon { font-size: 32rpx; }
.badge-master-icon--img {
    width: 40rpx;
    height: 40rpx;
    display: block;
}
.badge-master-text {
    font-size: 24rpx;
    font-weight: 900;
    color: #FF6659;
    letter-spacing: 4rpx;
}

.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
