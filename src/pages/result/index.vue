<template>
    <view class="gq-container">
        <view class="result-area animate-fade">
            <ResultSection
                header-label="检测结果"
                header-right="// 仅供参考 · 别太当真"
                :score="sceneScore"
                score-unit="%"
                :score-mood-class="scoreMoodClass"
                :score-label="scoreLabel"
                :is-scored="hasPickedAnyA"
                :verdict-title="verdictTitle"
                :verdict-desc="verdictDesc"
                :personal-diagnosis="personalDiagnosis"
                :show-share-bar="true"
            >
                <template #before-verdict>
                    <view v-if="isMasterBadgeUnlocked" class="badge-master-chip">
                        <text class="badge-master-icon">⚡</text>
                        <text class="badge-master-text">内耗大师</text>
                    </view>
                </template>
                <template #footer>
                    <view class="rs-footer">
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
import { scenes as sceneList } from "@/data/questions";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import ResultSection from "@/components/result-section.vue";

const { trackPageView, trackShare } = useAnalytics();
const { has: hasUnlock } = useUnlocks();

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    questions: any[];
    verdicts: { high: string; mid: string; low: string };
    healing: string;
}

// ===== 状态 =====
const activeSceneId = ref("");
const totalScore = ref(0);
const answerHistory = ref<number[]>([]);
const questionIds = ref<string[]>([]);
const shareScore = ref(0);
const savedQuestionCount = ref(0);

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
    trackPageView("result");
});

// ===== 计算属性 =====
// MIX 模式没有独立场景配置，用合成场景兜底判词与名称
const MIX_SCENE: Scene = {
    id: "mix",
    short: "混题",
    eyebrow: "MIX // 混题",
    name: "混合命题抽查",
    tagline: "五个场景随机抽查",
    questions: [],
    verdicts: {
        high: "「全场景内耗选手」工作学习家庭恋爱，你雨露均沾地焦虑。",
        mid: "「选择性内耗」大多数时候清醒，偶尔自动加戏。",
        low: "「情绪防火墙全开」哪个场景都烧不进你。",
    },
    healing: "",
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

const shareSceneName = computed(() => activeScene.value?.name ?? "精神内耗");

onShareAppMessage(() => {
    trackShare("result");
    const badge = isMasterBadgeUnlocked.value ? ' ⚡' : '';
    return {
        title: `${shareSceneName.value} · 我的内耗检测结果：${shareScore.value}%${badge}`,
        path: `/pages/home/index?shareResult=1&sceneId=${activeSceneId.value}&score=${shareScore.value}`,
    };
});

onShareTimeline(() => {
    trackShare("result");
    const badge = isMasterBadgeUnlocked.value ? ' ⚡' : '';
    return {
        title: `${shareSceneName.value} · 我的内耗检测结果：${shareScore.value}%${badge}`,
    };
});

const hasPickedAnyA = computed(() => totalScore.value > 0);

const verdictTitle = computed(() => {
    const s = sceneScore.value;
    const v = activeScene.value?.verdicts;
    if (!v) return "「检测完成」";
    if (s >= 70) return v.high;
    if (s >= 40) return v.mid;
    return v.low;
});

const verdictDesc = computed(() => {
    const s = sceneScore.value;
    if (s >= 70)
        return "你的大脑在免费替所有人跑马拉松。良心闹钟震到整栋楼都听得见了。建议立即关机——停止免费赠送你的注意力和脑力，把精力还给唯一值得的人：你自己。";
    if (s >= 40)
        return '间歇性替全人类操心，偶尔也能对自己说"关我什么事"。就差最后一步——彻底卸载那个名叫"不好意思拒绝"的出厂预装软件。方向是对的。';
    return "你已经摸到了成年人最舒适的生存状态——不替别人动脑子，只做自己该做的，下班心无挂碍。不要觉得这是不上进。这叫活得明白。";
});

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
const backToHome = () => {
    try { uni.vibrateShort(); } catch {}
    uni.reLaunch({ url: "/pages/home/index" });
};

const retryScene = () => {
    try { uni.vibrateShort(); } catch {}
    const id = activeSceneId.value;
    uni.reLaunch({ url: "/pages/quiz/index?sceneId=" + id });
};
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
.gq-container {
    padding: 32rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    position: relative;
}

.result-area {
    display: flex;
    flex-direction: column;
    padding-top: 20rpx;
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
    background: transparent;
    color: #999;
    border: 2rpx solid #ddd;
    letter-spacing: 1rpx;
}
.rs-btn-back:active { opacity: 0.6; }
.rs-btn-retry {
    background: transparent;
    color: #bbb;
    border: 2rpx solid transparent;
    text-decoration: underline;
    text-underline-offset: 4rpx;
}
.rs-btn-retry:active { opacity: 0.5; }

/* 大师勋章 */
.badge-master-chip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 16rpx 32rpx;
    margin-bottom: 24rpx;
    border: 2rpx solid #cc4b37;
    background: rgba(204, 75, 55, 0.06);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
.badge-master-icon { font-size: 32rpx; }
.badge-master-text {
    font-size: 24rpx;
    font-weight: 900;
    color: #cc4b37;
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
