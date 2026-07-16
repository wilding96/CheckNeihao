<template>
    <view class="gq-container">
        <view class="daily-area">
            <!-- 顶部栏 -->
            <view class="dz-top-bar">
                <text class="dz-back" @click="backToHome">← 返回</text>
                <text class="dz-date">{{ dateLabel }}</text>
                <text class="dz-streak" v-if="streak > 1">已连续 {{ streak }} 天</text>
            </view>

            <!-- 题目区 -->
            <view class="dz-block" v-if="currentQuestion && !isDone">
                <!-- 场景标签 -->
                <view class="dz-scene-chip">
                    <text class="dz-scene-text">{{ currentQuestion.sceneShort }} · 今日一题</text>
                </view>

                <!-- 题干 -->
                <view class="dz-question-zone">
                    <text class="dz-deco-quote">"</text>
                    <text class="dz-question-text">{{ currentQuestion.title }}</text>
                    <text v-if="clickAttempt === 1" class="qz-retap-badge">再选一次</text>
                </view>

                <!-- 选项 -->
                <view
                    class="qz-options"
                    :class="clickAttempt === 1 && currentTrick === 3 ? 'trick-swap' : ''"
                >
                    <view
                        v-for="(opt, idx) in currentQuestion.options"
                        :key="opt.letter"
                        class="qz-option"
                        :class="[
                            selectedOptionIndex === idx ? 'is-selected' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 1 ? 'trick-dangle' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 2 ? 'trick-soul' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 4 ? 'trick-loading' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 5 ? 'trick-flick' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 6 ? 'trick-dodge' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 7 ? 'trick-shake' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 8 ? 'trick-tremble' : '',
                            clickAttempt === 1 ? 'opt-pulse' : '',
                            idx === 0 && clickAttempt === 1 && (currentTrick <= 2 || currentTrick >= 5) ? 'shadow-red' : '',
                        ]"
                        @click="onOptionClick(idx, opt)"
                    >
                        <text class="qz-opt-letter">{{ opt.letter }}</text>
                        <text class="qz-opt-text">{{ opt.label }}</text>
                    </view>
                </view>

                <!-- 粒子 -->
                <view v-if="particles.length" class="qz-particle-layer">
                    <text
                        v-for="(p, i) in particles"
                        :key="i"
                        class="qz-particle"
                        :class="'qz-p' + ((i % 9) + 1)"
                        :style="{
                            left: p.left + '%',
                            animationDelay: p.delay + 's',
                            '--drift': p.drift + 'px',
                            '--rot': p.rotate + 'deg',
                            fontSize: p.size + 'rpx',
                            color: p.color,
                            textShadow: '0 0 8rpx ' + p.color,
                        }"
                    >{{ p.char }}</text>
                </view>

                <!-- 反馈条 -->
                <view v-if="systemFeedback" class="qz-feedback" :class="feedbackEmotionClass">
                    <view class="qz-fb-body">
                        <text class="qz-fb-text">{{ systemFeedback }}</text>
                    </view>
                </view>
            </view>

            <!-- ★ 答题完成 → 与结果页保持一致 -->
            <view v-if="isDone" class="dz-done-area animate-fade">
                <!-- 顶部冷淡标签 -->
                <view class="rs-header">
                    <text class="rs-header-left">今日检测</text>
                    <text class="rs-header-right">// 每日一题 · {{ dateLabel }}</text>
                </view>

                <!-- 分数中央大区 -->
                <view class="rs-score-zone" :class="scoreMoodClass">
                    <text class="rs-score-num">{{ displayScore }}</text>
                    <text class="rs-score-label">{{ scoreLabel }}</text>
                </view>

                <!-- 判词卡片（含诊断语） -->
                <view
                    v-if="clearingPhase === 'idle' || clearingPhase === 'shattering'"
                    class="rs-verdict"
                    :class="clearingPhase === 'shattering' ? 'rs-verdict-dissolve' : ''"
                >
                    <text class="rs-verdict-title">{{ dailyVerdict }}</text>
                    <text v-if="optionalDiagnosis" class="rs-verdict-diagnosis">{{
                        optionalDiagnosis
                    }}</text>
                    <text class="rs-verdict-text">{{ verdictDesc }}</text>
                </view>

                <!-- ★ 释放按钮（闪电双主题） -->
                <view
                    v-if="clearingPhase === 'idle' && todayScore > 0"
                    class="rs-release-trigger"
                    :class="['lt-theme', ltThemeClass]"
                    @click="onReleaseTap"
                >
                    <view class="lightning-layer">
                        <view
                            v-for="bolt in bolts"
                            :key="bolt.id"
                            class="bolt-group"
                        >
                            <view
                                v-for="(seg, si) in bolt.segments"
                                :key="si"
                                :class="seg.className"
                                :style="segStyle(seg)"
                            />
                        </view>
                    </view>
                    <view class="rs-trigger-btn">
                        <view class="rs-trigger-ring rs-trigger-ring-outer"></view>
                        <view class="rs-trigger-ring rs-trigger-ring-inner"></view>
                        <view class="rs-trigger-icon"></view>
                    </view>
                    <text class="rs-trigger-hint">释放内耗</text>
                </view>

                <!-- 释放器 -->
                <view
                    v-if="clearingPhase === 'releasing'"
                    class="rs-release-stage"
                >
                    <ReleaseMachine
                        :score="todayReleaseScore"
                        @started="onReleaseStarted"
                        @score-update="onScoreUpdate"
                        @cleared="onReleaseCleared"
                    />
                </view>

                <!-- 治愈海报 -->
                <view
                    v-if="clearingPhase === 'healing' && combo"
                    class="rs-healing"
                >
                    <ReleasePoster
                        :message="combo.msg"
                        :confetti-theme="combo.theme.id"
                    />
                </view>

                <!-- 0分彩蛋 -->
                <view
                    v-if="todayScore === 0 && clearingPhase === 'idle'"
                    class="dz-zero-egg"
                >
                    <view class="dz-zero-card" @click="onZeroTap">
                        <text class="dz-zero-line1">{{ zeroLines[zeroIdx].a }}</text>
                        <text class="dz-zero-line2">{{ zeroLines[zeroIdx].b }}</text>
                    </view>
                    <text class="dz-zero-prompt">点一下，换一句</text>
                </view>

                <!-- 连续打卡 -->
                <view
                    v-if="streak > 0 && clearingPhase === 'idle'"
                    class="rs-streak-bar"
                >
                    <text class="rs-streak-text"
                        >已连续检测 {{ streak }} 天</text
                    >
                </view>

                <!-- 底部操作 -->
                <view
                    v-if="clearingPhase !== 'releasing'"
                    class="rs-footer"
                >
                    <view class="rs-btn rs-btn-back" @click="backToHome"
                        >← 返回首页</view
                    >
                    <view class="rs-btn rs-btn-retry" @click="onShare"
                        >分享给朋友</view
                    >
                </view>

                <view
                    v-if="clearingPhase === 'idle' || clearingPhase === 'healing'"
                    class="dz-tomorrow"
                >
                    <text>明天再来，解锁新的灵魂拷问</text>
                </view>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getDailyQuestion,
    getDailyVerdict,
    getStreak,
    submitDailyRecord,
    type GeneratedOption,
    type GeneratedQuestion,
} from "@/composables/use-question-generator";
import { useRelease } from "@/composables/use-release";
import ReleaseMachine from "@/components/release-machine.vue";
import ReleasePoster from "@/components/release-poster.vue";

// ===== 状态 =====
const currentQuestion = ref<GeneratedQuestion | null>(null);
const selectedOptionIndex = ref<number | null>(null);
const systemFeedback = ref("");
const isDone = ref(false);
const todayScore = ref(0);
const streak = ref(0);
let dFeedbackIndex = 0;

// 释放器状态
type ClearingPhase = "idle" | "shattering" | "releasing" | "healing";
const clearingPhase = ref<ClearingPhase>("idle");
const { combo, randomize } = useRelease();
const animatedScore = ref(0);
let scoreTimer: ReturnType<typeof setInterval> | null = null;

// 释放器用的 score（0-100）
const todayReleaseScore = computed(() => {
    return Math.round((todayScore.value / 30) * 100);
});

const displayScore = computed(() => {
    if (clearingPhase.value === "idle" || clearingPhase.value === "shattering") {
        if (scoreTimer !== null) { clearInterval(scoreTimer); scoreTimer = null; }
        animatedScore.value = todayScore.value;
        return todayScore.value;
    }
    return animatedScore.value;
});

// 整蛊状态
const clickAttempt = ref(0);
const currentTrick = ref(0);
const trickHistory = ref<number[]>([]);
const isLocked = ref(false);
const particles = ref<
    { left: number; delay: number; drift: number; size: number; color: string; char: string; rotate: number }[]
>([]);

const dateLabel = computed(() => {
    const d = new Date();
    return `${d.getMonth() + 1}月${d.getDate()}日`;
});

const dailyVerdict = computed(() => {
    if (!currentQuestion.value || selectedOptionIndex.value === null) return "";
    return getDailyVerdict(currentQuestion.value, selectedOptionIndex.value);
});

const verdictDesc = computed(() => {
    const idx = selectedOptionIndex.value;
    if (idx === 0) return "今天的你选择了最高内耗路径。没关系——察觉本身就是第一步。";
    if (idx === 1) return "今天的你在纠结和释然之间踩了一脚刹车。还不错，继续磨。";
    if (idx === 2) return "今天的你边界清晰、心态松弛。这就是成年人最好的生存状态。";
    return "今天的题目没框住你。没被定义，也是一种答案。";
});

const scoreMoodClass = computed(() => {
    const s = displayScore.value;
    if (s <= 8) return "score-low";
    if (s <= 14) return "score-mid";
    return "score-high";
});

const scoreLabel = computed(() => {
    const s = displayScore.value;
    if (s <= 8) return "内耗 · 低";
    if (s <= 14) return "内耗 · 中";
    return "内耗 · 高";
});

// 选中 A 时展示题目自带的 aDiagnosis
const optionalDiagnosis = computed(() => {
    if (selectedOptionIndex.value === 0 && currentQuestion.value) {
        return currentQuestion.value.aDiagnosis;
    }
    return "";
});

// ═══ 0分彩蛋 ═══
const zeroIdx = ref(0);
const zeroLines = [
    { a: "没有选项是你的形状", b: "但你已经赢了——你拒绝被输入" },
    { a: "有些问题本来就没有答案", b: "而你选择不假装有" },
    { a: "你跳过了这道题", b: "所以呢？世界照转" },
    { a: "内耗值 0", b: "——恭喜你，今天成佛" },
    { a: "今天的内耗检测仪坏了", b: "好消息：你省下了三分钟" },
    { a: "你拒绝了被分类", b: "某种程度上这是最高的反抗" },
];
const onZeroTap = () => {
    zeroIdx.value = (zeroIdx.value + 1) % zeroLines.length;
};

// ═══ 闪电数据（双主题 与结果页一致） ═══
interface BoltSeg {
    left: number;
    top: number;
    width: number;
    angle: number;
    className: string;
}
interface LightningBolt {
    id: number;
    segments: BoltSeg[];
}
const bolts = ref<LightningBolt[]>([]);
let boltIdCounter = 0;
const ltThemeClass = ref(Math.random() > 0.5 ? "theme-a" : "theme-b");
let lightningTimer: ReturnType<typeof setInterval> | null = null;

const segStyle = (seg: BoltSeg) => ({
    left: seg.left + "rpx",
    top: seg.top + "rpx",
    width: seg.width + "rpx",
    transform: `rotate(${seg.angle}deg)`,
    transformOrigin: "0 0",
});

const startLightning = () => {
    const cx = 210;
    const cy = 210;
    const isThemeA = ltThemeClass.value === "theme-a";
    lightningTimer = setInterval(() => {
        if (Math.random() > 0.16) return;
        const baseAngle = Math.random() * Math.PI * 2;
        const sr = 80 + Math.random() * 16;
        const er = 120 + Math.random() * 70;
        const branches = 1 + Math.floor(Math.random() * 3);
        const jitter = 0.35;
        for (let b = 0; b < branches; b++) {
            const offset = b === 0 ? 0 : (Math.random() - 0.5) * 0.9;
            const lenScale = b === 0 ? 1 : 0.35 + Math.random() * 0.55;
            const segCount = b === 0 ? 4 : 2 + Math.floor(Math.random() * 3);
            const segments: BoltSeg[] = [];
            let px = cx + Math.cos(baseAngle + offset) * sr;
            let py = cy + Math.sin(baseAngle + offset) * sr;
            for (let i = 1; i <= segCount; i++) {
                const t = i / segCount;
                const r = sr + (er - sr) * t * lenScale;
                const a = (baseAngle + offset) + (Math.random() - 0.5) * jitter * (0.5 + t);
                const nx = cx + Math.cos(a) * r;
                const ny = cy + Math.sin(a) * r;
                const dx = nx - px;
                const dy = ny - py;
                const segLen = Math.sqrt(dx * dx + dy * dy);
                const segAngle = Math.atan2(dy, dx) * (180 / Math.PI);
                segments.push({ left: px, top: py, width: segLen, angle: segAngle, className: "lightning-bolt" });
                if (isThemeA) {
                    segments.push({ left: px, top: py, width: segLen, angle: segAngle, className: "lightning-core" });
                }
                px = nx;
                py = ny;
            }
            const id = ++boltIdCounter;
            bolts.value.push({ id, segments });
            const life = 250 + Math.random() * 350;
            setTimeout(() => {
                bolts.value = bolts.value.filter((blt) => blt.id !== id);
            }, life);
        }
    }, 160);
};

const feedbackEmotionClass = computed(() => {
    if (clickAttempt.value === 1) return "fb-fled";
    if (selectedOptionIndex.value === null) return "";
    if (selectedOptionIndex.value === 0) return "fb-high";
    if (selectedOptionIndex.value === 1) return "fb-cool";
    return "fb-clear";
});

// ===== 初始化 =====
onMounted(() => {
    const q = getDailyQuestion();
    currentQuestion.value = q;
    streak.value = getStreak();
    randomize();
    setTimeout(startLightning, 200);
});

onBeforeUnmount(() => {
    if (scoreTimer !== null) clearInterval(scoreTimer);
    if (lightningTimer !== null) clearInterval(lightningTimer);
});

// ===== 答题交互 =====
const onOptionClick = (idx: number, opt: GeneratedOption) => {
    if (isLocked.value || isDone.value) return;

    // 选项 A 首次点击：整蛊拦截
    if (idx === 0 && clickAttempt.value === 0) {
        clickAttempt.value = 1;
        const pool: number[] = [];
        for (let i = 1; i <= 8; i++) {
            if (!trickHistory.value.includes(i)) pool.push(i);
        }
        if (pool.length === 0) {
            trickHistory.value = [];
            for (let i = 1; i <= 8; i++) pool.push(i);
        }
        const pick = pool[Math.floor(Math.random() * pool.length)];
        currentTrick.value = pick;
        trickHistory.value.push(pick);
        while (trickHistory.value.length > 3) trickHistory.value.shift();

        const messages: Record<number, string> = {
            1: "歪了歪了！这个选项好像不太稳，要不看看其他选项？当然你要是认准了，再点。",
            2: "魂都飘了，就剩个影子。其他选项看起来挺踏实的——想换就换，不换接着选。",
            3: "选项偷偷换了位，要是没看清可就不一定点到哪个了。想好了再下手。",
            4: "加载条卡在99%不动了……其他选项已经在旁边等半天了。非它不可？再碰一下。",
            5: "弹飞了！这个念头太重扛不住。其他选项轻巧多了——非要它的话再按。",
            6: "它自己缩到角落去了……其他选项敞亮大方。还选它？那继续吧。",
            7: "别摇了！它在替你急。其他选项都很淡定。你要坚持的话，再点它一次。",
            8: "卡片抖成这样——其他选项可没动静。不过你说了算，要它就点下去。",
        };
        systemFeedback.value = messages[pick];
        return;
    }

    const dFeedbackPool = [
        "不是每道题都能刚好装下一个人，跳过没关系。",
        "没有满意的？正常，答案本来就不止这三个。",
        "跳过就跳过了，明天还有新的。",
        "有些问题确实没有标准答案，你只是发现了这一点。",
    ];

    // 第二次点击 A：归位 → 正常选中
    if (idx === 0 && clickAttempt.value === 1) {
        clickAttempt.value = 2;
        currentTrick.value = 0;
    }

    // 正常选中
    selectedOptionIndex.value = idx;
    systemFeedback.value = opt.feedback;
    if (idx === 3) {
        systemFeedback.value = dFeedbackPool[dFeedbackIndex % dFeedbackPool.length];
        dFeedbackIndex++;
    }
    todayScore.value = opt.score;
    isLocked.value = true;

    // 粒子
    if (idx >= 1 && idx <= 2) {
        const count = 10 + Math.floor(Math.random() * 6);
        const geoshapes: string[] =
            idx === 1
                ? ["✦", "◆", "●", "◈", "▪"]
                : ["✦", "◇", "○", "◈", "▫"];
        const emojis = ["😌", "🫧", "🌱", "💚", "✨"];
        const pool = [...geoshapes];
        const emojiCount = 1 + Math.floor(Math.random() * 2);
        const ep = emojis.sort(() => Math.random() - 0.5).slice(0, emojiCount);
        for (let e = 0; e < emojiCount; e++) pool.push(ep[e]);
        const palette =
            idx === 1
                ? [
                      "rgba(248,208,120,0.95)",
                      "rgba(228,168,72,0.88)",
                      "rgba(252,220,148,0.82)",
                      "rgba(216,152,56,0.9)",
                      "rgba(240,188,104,0.86)",
                  ]
                : [
                      "rgba(104,216,192,0.95)",
                      "rgba(136,224,208,0.88)",
                      "rgba(88,188,176,0.82)",
                      "rgba(152,232,216,0.86)",
                      "rgba(120,216,200,0.9)",
                  ];
        const ps: typeof particles.value = [];
        for (let i = 0; i < count; i++) {
            ps.push({
                char: pool[Math.floor(Math.random() * pool.length)],
                left: 10 + Math.floor(Math.random() * 80),
                delay: Math.random() * 0.25,
                drift: -90 + Math.floor(Math.random() * 180),
                size: 20 + Math.floor(Math.random() * 22),
                color: palette[Math.floor(Math.random() * palette.length)],
                rotate: -180 + Math.floor(Math.random() * 360),
            });
        }
        particles.value = ps;
    }

    // 答完后的处理
    setTimeout(() => {
        submitDailyRecord(
            currentQuestion.value?.id ?? "",
            idx,
            opt.score,
        );
        streak.value = getStreak();
        isDone.value = true;
    }, 1200);
};

// ===== 释放器回调 =====
const onReleaseTap = () => {
    clearingPhase.value = "shattering";
    setTimeout(() => {
        clearingPhase.value = "releasing";
    }, 350);
};

const onReleaseStarted = () => {
    const from = todayScore.value;
    const duration = 800;
    const start = Date.now();
    scoreTimer = setInterval(() => {
        const elapsed = Date.now() - start;
        const t = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        animatedScore.value = Math.round(from * (1 - eased));
        if (t >= 1) {
            animatedScore.value = 0;
            if (scoreTimer !== null) {
                clearInterval(scoreTimer);
                scoreTimer = null;
            }
        }
    }, 16);
};

const onScoreUpdate = (val: number) => {
    // ReleaseMachine 发射 0-100 值，映射回 0-30 区间
    animatedScore.value = Math.round((val / 100) * 30);
};

const onReleaseCleared = () => {
    clearingPhase.value = "healing";
};

// ===== 导航 =====
const backToHome = () => {
    uni.reLaunch({ url: "/pages/home/index" });
};

const onShare = () => {
    // #ifdef H5
    uni.showToast({ title: "点击右上角分享", icon: "none" });
    // #endif
    // #ifdef MP-WEIXIN
    uni.showToast({ title: "点击右上角分享", icon: "none" });
    // #endif
};

onShareAppMessage(() => ({
    title: `今天的内耗检测：${todayScore.value}分 · ${dailyVerdict.value}`,
    path: "/pages/home/index",
}));

onShareTimeline(() => ({
    title: `今天的内耗检测：${todayScore.value}分 · ${dailyVerdict.value}`,
}));
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   每日一题页
   ======================================== */
.gq-container {
    padding: 40rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* 顶部 */
.dz-top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 40rpx;
}
.dz-back {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
}
.dz-back:active {
    color: #1a1a1a;
}
.dz-date {
    font-size: 22rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 2rpx;
}
.dz-streak {
    font-size: 20rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 1rpx;
}

/* 场景芯片 */
.dz-scene-chip {
    display: inline-flex;
    margin-bottom: 36rpx;
    padding: 8rpx 20rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
}
.dz-scene-text {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 3rpx;
    color: #1a1a1a;
}

/* 题干区 */
.dz-block {
    position: relative;
}
.dz-question-zone {
    position: relative;
    margin-bottom: 48rpx;
}
.dz-deco-quote {
    position: absolute;
    left: -12rpx;
    top: -36rpx;
    font-size: 160rpx;
    color: #1a1a1a;
    opacity: 0.03;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1;
    pointer-events: none;
}
.dz-question-text {
    font-size: 36rpx;
    font-weight: 700;
    line-height: 1.75;
    color: #1a1a1a;
}

/* ── 结果区（与结果页保持一致） ── */
.dz-done-area {
    display: flex;
    flex-direction: column;
    padding-top: 40rpx;
}

/* 顶部冷淡标签 */
.rs-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 48rpx;
}
.rs-header-left {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 5rpx;
    color: #888;
}
.rs-header-right {
    font-size: 20rpx;
    font-weight: 500;
    color: #bbb;
    letter-spacing: 2rpx;
}

/* 分数中央大区 */
.rs-score-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 56rpx 40rpx 44rpx;
    margin-bottom: 40rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    position: relative;
    overflow: hidden;
}
.rs-score-zone.score-low {
    background: linear-gradient(135deg, #e4e3df, #f0efe9);
}
.rs-score-zone.score-low .rs-score-num,
.rs-score-zone.score-low .rs-score-label {
    color: #6a6a6a;
    letter-spacing: 6rpx;
}
.rs-score-zone.score-mid {
    background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a);
    animation: neonBreathe 8s ease-in-out infinite;
}
.rs-score-zone.score-mid .rs-score-num {
    color: #c8c0ff;
    text-shadow: 3rpx 0 0 #ff00cc, -3rpx 0 0 #0066ff;
}
.rs-score-zone.score-mid .rs-score-label {
    color: #9999cc;
}
.rs-score-zone.score-high {
    background: radial-gradient(ellipse at center, #5a1608 0%, #3a0e05 40%, #0a0100 100%);
    animation: feverShake 0.15s ease infinite alternate;
}
.rs-score-zone.score-high .rs-score-num {
    color: #ff9980;
    text-shadow: 4rpx 4rpx 0 rgba(255, 30, 0, 0.4), -2rpx -2rpx 0 rgba(255, 60, 0, 0.3);
}
.rs-score-zone.score-high .rs-score-label {
    color: #cc6a5a;
}
.rs-score-num {
    font-size: 120rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -4rpx;
}
.rs-score-label {
    font-size: 22rpx;
    font-weight: 500;
    margin-top: 20rpx;
    letter-spacing: 3rpx;
}
@keyframes neonBreathe {
    0%, 100% { background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a); }
    50% { background: linear-gradient(180deg, #12122e, #220a40, #480a30); }
}
@keyframes feverShake {
    0% { transform: translate(0, 0); }
    20% { transform: translate(-2rpx, 1rpx); }
    40% { transform: translate(2rpx, -1rpx); }
    60% { transform: translate(-1rpx, -1rpx); }
    80% { transform: translate(1rpx, 1rpx); }
    100% { transform: translate(0, 0); }
}

/* 判词卡片 */
.rs-verdict {
    background: #1a1a1a;
    padding: 44rpx 40rpx 80rpx 40rpx;
    margin-bottom: 32rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    position: relative;
    overflow: visible;
}
.rs-verdict-title {
    font-size: 28rpx;
    font-weight: 700;
    color: #f9f8f6;
    display: block;
    margin-bottom: 20rpx;
    text-align: center;
    letter-spacing: 2rpx;
}
.rs-verdict-diagnosis {
    font-size: 24rpx;
    line-height: 1.8;
    color: #f0c040;
    display: block;
    margin-bottom: 24rpx;
    text-align: center;
    font-style: italic;
    padding: 16rpx 20rpx;
    border-left: 4rpx solid #f0c040;
    background: rgba(240, 192, 64, 0.06);
}
.rs-verdict-text {
    font-size: 24rpx;
    line-height: 1.9;
    color: #aaa;
    text-align: justify;
    font-weight: 500;
}
.rs-verdict-dissolve {
    animation: verdictDissolve 0.35s ease forwards;
}
@keyframes verdictDissolve {
    0% { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
    40% { opacity: 0.7; filter: blur(2rpx); }
    100% { opacity: 0; filter: blur(10rpx); transform: translateY(12rpx) scale(0.96); }
}

/* 释放按钮（闪电双主题） */
.rs-release-trigger {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: -80rpx;
    position: relative;
    z-index: 5;
}
.lightning-layer {
    position: absolute;
    top: -120rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 420rpx;
    height: 420rpx;
    pointer-events: none;
    z-index: 1;
}
.rs-trigger-btn {
    position: relative;
    width: 180rpx;
    height: 180rpx;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
}
.rs-release-trigger:active .rs-trigger-btn {
    transform: scale(0.92);
}
.rs-trigger-ring {
    position: absolute;
    border-radius: 50%;
    border: 2rpx solid transparent;
    pointer-events: none;
}
.rs-trigger-icon {
    position: relative;
    width: 64rpx;
    height: 64rpx;
}
.rs-trigger-icon::before {
    content: "";
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 6rpx;
    height: 36rpx;
    border-radius: 3rpx;
}
.rs-trigger-icon::after {
    content: "";
    position: absolute;
    bottom: 6rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 38rpx;
    height: 18rpx;
    border-width: 6rpx;
    border-style: solid;
    border-top: none;
    border-radius: 0 0 22rpx 22rpx;
}
.rs-trigger-hint {
    margin-top: 8rpx;
    font-size: 22rpx;
    font-weight: 700;
    letter-spacing: 6rpx;
}
@keyframes ringClockwise {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
@keyframes ringCounter {
    0% { transform: rotate(360deg); }
    100% { transform: rotate(0deg); }
}

/* theme A：蓝光 */
.lt-theme.theme-a .rs-trigger-btn {
    background: radial-gradient(circle at 45% 40%, #152244 30%, #0d1528 70%);
    box-shadow: 0 0 24rpx rgba(40, 100, 255, 0.5), 0 0 48rpx rgba(40, 100, 255, 0.3), inset 0 0 20rpx rgba(60, 140, 255, 0.2);
    animation: a-breath 2.5s ease-in-out infinite;
}
.lt-theme.theme-a:active .rs-trigger-btn {
    box-shadow: 0 0 36rpx rgba(80, 160, 255, 0.7), 0 0 72rpx rgba(40, 120, 255, 0.5);
}
@keyframes a-breath {
    0%, 100% { box-shadow: 0 0 20rpx rgba(40, 100, 255, 0.4), 0 0 40rpx rgba(40, 100, 255, 0.2); transform: scale(1); }
    50% { box-shadow: 0 0 40rpx rgba(60, 160, 255, 0.7), 0 0 80rpx rgba(60, 160, 255, 0.4), 0 0 120rpx rgba(40, 100, 255, 0.2); transform: scale(1.06); }
}
.lt-theme.theme-a .rs-trigger-ring-inner {
    width: 136rpx;
    height: 136rpx;
    border-top: 3rpx solid rgba(0, 220, 255, 0.8);
    border-bottom: 3rpx solid rgba(0, 220, 255, 0.8);
    border-left: 3rpx solid rgba(0, 220, 255, 0.2);
    border-right: 3rpx solid rgba(0, 220, 255, 0.2);
    filter: drop-shadow(0 0 6rpx rgba(0, 220, 255, 0.6));
    animation: ringClockwise 3s linear infinite;
}
.lt-theme.theme-a .rs-trigger-ring-outer {
    width: 162rpx;
    height: 162rpx;
    border-top: 2rpx solid rgba(60, 100, 255, 0.6);
    border-right: 2rpx solid rgba(60, 100, 255, 0.6);
    border-left: 2rpx solid rgba(60, 100, 255, 0.1);
    border-bottom: 2rpx solid rgba(60, 100, 255, 0.1);
    filter: drop-shadow(0 0 4rpx rgba(60, 100, 255, 0.4));
    animation: ringCounter 4s linear infinite;
}
.lt-theme.theme-a .rs-trigger-icon { animation: a-icon 3s ease-in-out infinite; }
.lt-theme.theme-a .rs-trigger-icon::before {
    background: #ffffff;
    box-shadow: 0 0 8rpx rgba(255, 255, 255, 0.6);
}
.lt-theme.theme-a .rs-trigger-icon::after {
    border-color: #ffffff;
    filter: drop-shadow(4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3)) drop-shadow(-4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3));
}
@keyframes a-icon { 0%, 100% { opacity: 1; } 50% { opacity: 0.65; } }
.lt-theme.theme-a .rs-trigger-hint {
    color: #5599cc;
    text-shadow: 0 0 6rpx rgba(80, 140, 200, 0.4);
}
.lt-theme.theme-a .bolt-group {
    filter: drop-shadow(0 0 8rpx #00aaff) drop-shadow(0 0 3rpx #ffffff);
    pointer-events: none;
}
.lt-theme.theme-a .lightning-bolt {
    position: absolute;
    height: 3rpx;
    border-radius: 1.5rpx;
    background: linear-gradient(90deg, #ffffff, #b3f0ff);
    transform-origin: 0 0;
    pointer-events: none;
}
.lt-theme.theme-a .lightning-core {
    position: absolute;
    height: 1rpx;
    border-radius: 0.5rpx;
    background: #ffffff;
    transform-origin: 0 0;
    pointer-events: none;
}

/* theme B：黑白极简 */
.lt-theme.theme-b .rs-trigger-btn {
    background: radial-gradient(circle at 40% 35%, #fafafa 0%, #e8e4df 50%, #d5d0ca 100%);
    box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.06), 0 0 0 1rpx rgba(0, 0, 0, 0.04), inset 0 1rpx 0 rgba(255, 255, 255, 0.8);
    animation: b-breath 3s ease-in-out infinite;
}
.lt-theme.theme-b:active .rs-trigger-btn {
    box-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.12), 0 0 0 1rpx rgba(0, 0, 0, 0.08);
}
@keyframes b-breath {
    0%, 100% { box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.06), 0 0 0 1rpx rgba(0, 0, 0, 0.04); transform: scale(1); }
    50% { box-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.12), 0 0 0 1rpx rgba(0, 0, 0, 0.08); transform: scale(1.02); }
}
.lt-theme.theme-b .rs-trigger-ring-inner {
    width: 136rpx;
    height: 136rpx;
    border-top: 1rpx solid #1a1a1a;
    border-bottom: 1rpx solid #1a1a1a;
    border-left: 1rpx solid rgba(0, 0, 0, 0.15);
    border-right: 1rpx solid rgba(0, 0, 0, 0.15);
    filter: drop-shadow(0 0 4rpx rgba(0, 0, 0, 0.1));
    animation: ringClockwise 4s linear infinite;
}
.lt-theme.theme-b .rs-trigger-ring-outer {
    width: 162rpx;
    height: 162rpx;
    border-top: 1rpx solid #1a1a1a;
    border-right: 1rpx solid #1a1a1a;
    border-left: 1rpx solid rgba(0, 0, 0, 0.05);
    border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
    filter: drop-shadow(0 0 3rpx rgba(0, 0, 0, 0.08));
    animation: ringCounter 5s linear infinite;
}
.lt-theme.theme-b .rs-trigger-icon { animation: b-icon 4s ease-in-out infinite; }
.lt-theme.theme-b .rs-trigger-icon::before {
    background: #1a1a1a;
    box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.15);
}
.lt-theme.theme-b .rs-trigger-icon::after {
    border-color: #1a1a1a;
    filter: drop-shadow(3rpx 3rpx 4rpx rgba(0, 0, 0, 0.15)) drop-shadow(-3rpx 3rpx 4rpx rgba(0, 0, 0, 0.15));
}
@keyframes b-icon { 0%, 100% { opacity: 1; } 50% { opacity: 0.75; } }
.lt-theme.theme-b .rs-trigger-hint { color: #4a4a4a; font-weight: 300; letter-spacing: 6rpx; }
.lt-theme.theme-b .bolt-group {
    filter: drop-shadow(0 0 4rpx rgba(255,255,255,0.3)) drop-shadow(0 0 8rpx rgba(255,255,255,0.1));
    pointer-events: none;
}
.lt-theme.theme-b .lightning-bolt {
    position: absolute;
    height: 2rpx;
    border-radius: 0.5rpx;
    background: #cccccc;
    transform-origin: 0 0;
    pointer-events: none;
}

/* 释放器入场 */
.rs-release-stage {
    animation: releaseRise 0.4s ease both;
}
@keyframes releaseRise {
    from { opacity: 0; transform: translateY(32rpx) scale(0.96); filter: blur(4rpx); }
    to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}

/* 治愈海报 */
.rs-healing {
    display: flex;
    flex-direction: column;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    margin-bottom: 36rpx;
    width: 100%;
}
@keyframes healFadeIn {
    from { opacity: 0; transform: translateY(24rpx); }
    to { opacity: 1; transform: translateY(0); }
}

/* 连续打卡条 */
.rs-streak-bar {
    display: flex;
    justify-content: center;
    padding: 28rpx 0;
    margin-bottom: 8rpx;
}
.rs-streak-text {
    font-size: 20rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 2rpx;
}

/* 0分彩蛋 */
.dz-zero-egg {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 48rpx;
}
.dz-zero-card {
    padding: 48rpx 40rpx;
    background: #faf9f5;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
}
.dz-zero-line1 {
    font-size: 34rpx;
    font-weight: 700;
    color: #1a1a1a;
    text-align: center;
    line-height: 1.6;
}
.dz-zero-line2 {
    font-size: 24rpx;
    font-weight: 500;
    color: #777;
    text-align: center;
    line-height: 1.7;
}
.dz-zero-prompt {
    margin-top: 20rpx;
    font-size: 20rpx;
    color: #bbb;
    letter-spacing: 2rpx;
}

/* 底部操作 */
.rs-footer {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-top: 48rpx;
    padding-bottom: 40rpx;
    width: 100%;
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

.dz-tomorrow {
    font-size: 20rpx;
    color: #bbb;
    letter-spacing: 2rpx;
    padding-top: 8rpx;
    text-align: center;
}

/* ── 题目后「再选一次」徽章 ── */
.qz-retap-badge {
    display: inline-block;
    margin-left: 16rpx;
    padding: 6rpx 20rpx;
    font-size: 22rpx;
    font-weight: 900;
    color: #1a1a1a;
    background: #f9f8f6;
    border: 2rpx solid #1a1a1a;
    box-shadow: 3rpx 3rpx 0 #1a1a1a;
    letter-spacing: 2rpx;
    vertical-align: middle;
    animation: retapBadgePulse 1s ease-in-out infinite;
}
@keyframes retapBadgePulse {
    0%, 100% { transform: scale(1); box-shadow: 3rpx 3rpx 0 #1a1a1a; }
    50% { transform: scale(1.05); box-shadow: 5rpx 5rpx 0 #1a1a1a; }
}

/* ===== 复用 quiz 页样式 ===== */

.qz-options {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
}
.qz-option {
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    padding: 36rpx 36rpx;
    display: flex;
    align-items: flex-start;
    gap: 24rpx;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
    will-change: transform, box-shadow;
    position: relative;
}
.qz-option:active {
    transform: translate(4rpx, 4rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.qz-option.is-selected {
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    border-left: 8rpx solid #1a1a1a;
    padding-left: 28rpx;
    background-color: #f5f4f0;
}
.qz-option.is-selected .qz-opt-letter {
    color: #1a1a1a;
    font-weight: 900;
}
.qz-option.shadow-red {
    box-shadow: 6rpx 6rpx 0 #ff3b30;
}
.qz-opt-letter {
    font-size: 28rpx;
    font-weight: 900;
    color: #ccc;
    line-height: 1.3;
    flex-shrink: 0;
    min-width: 40rpx;
}
.qz-opt-text {
    font-size: 28rpx;
    font-weight: 500;
    line-height: 1.75;
    color: #1a1a1a;
    flex: 1;
}

/* ==== 整蛊动效 ==== */
.qz-option.trick-dangle {
    transform-origin: left bottom;
    animation: dangleFall 0.8s ease forwards;
}
@keyframes dangleFall {
    0% { transform: rotate(0deg); }
    20% { transform: rotate(-32deg); }
    40% { transform: rotate(-40deg); }
    55% { transform: rotate(-34deg); }
    70% { transform: rotate(-39deg); }
    85% { transform: rotate(-36deg); }
    100% { transform: rotate(-37deg); }
}
.qz-option.trick-soul {
    animation: soulFly 0.45s ease forwards;
}
@keyframes soulFly {
    0% { transform: translateY(0); }
    30% { transform: translateY(-100rpx); }
    50% { transform: translateY(-80rpx); }
    70% { transform: translateY(-88rpx); }
    100% { transform: translateY(-85rpx); }
}
.qz-options.trick-swap {
    flex-direction: column-reverse !important;
    transition: none;
}
.qz-option.trick-loading {
    overflow: hidden;
}
.qz-option.trick-loading::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    width: 99%;
    height: 8rpx;
    background: #ddd;
    border: 2rpx solid #1a1a1a;
    animation: loadStuck 2.6s steps(60) infinite;
}
@keyframes loadStuck {
    0% { width: 0%; background-color: #ddd; }
    25% { width: 60%; background-color: #ddd; }
    40% { width: 86%; background-color: #ffd4c4; }
    50% { width: 99%; background-color: #ffb3a0; }
    60% { width: 99.3%; background-color: #ff8a70; }
    70% { width: 99.1%; background-color: #ffb3a0; }
    80% { width: 99.5%; background-color: #ff5e3a; }
    85% { width: 99.8%; background-color: #ff3b30; }
    90% { width: 99.2%; background-color: #ff8a70; }
    95% { width: 99.6%; background-color: #ff5e3a; }
    100% { width: 99.4%; background-color: #ff3b30; }
}
.qz-option.trick-flick {
    animation: flickOut 0.5s ease forwards;
}
@keyframes flickOut {
    0% { transform: translateX(0); }
    30% { transform: translateX(120rpx); opacity: 0.7; }
    55% { transform: translateX(-60rpx); opacity: 0.85; }
    75% { transform: translateX(20rpx); }
    90% { transform: translateX(-6rpx); }
    100% { transform: translateX(0); }
}
.qz-option.trick-dodge {
    animation: dodgeCorner 0.5s ease forwards;
}
@keyframes dodgeCorner {
    0% { transform: translate(0, 0); }
    40% { transform: translate(60rpx, 40rpx); }
    70% { transform: translate(70rpx, 50rpx); }
    100% { transform: translate(0, 0); }
}
.qz-option.trick-shake {
    animation: shakePanic 0.55s ease forwards;
}
@keyframes shakePanic {
    0% { transform: translateX(0); }
    10% { transform: translateX(-20rpx); }
    20% { transform: translateX(18rpx); }
    30% { transform: translateX(-16rpx); }
    40% { transform: translateX(14rpx); }
    50% { transform: translateX(-12rpx); }
    60% { transform: translateX(10rpx); }
    70% { transform: translateX(-8rpx); }
    80% { transform: translateX(6rpx); }
    90% { transform: translateX(-4rpx); }
    100% { transform: translateX(0); }
}
.qz-option.trick-tremble {
    animation: tremble 0.6s ease forwards;
}
@keyframes tremble {
    0% { transform: rotate(0deg) scale(1); }
    15% { transform: rotate(-4deg) scale(1.01); }
    30% { transform: rotate(4deg) scale(1.01); }
    45% { transform: rotate(-3deg) scale(1.005); }
    60% { transform: rotate(3deg) scale(1.005); }
    75% { transform: rotate(-2deg) scale(1); }
    90% { transform: rotate(2deg) scale(1); }
    100% { transform: rotate(0deg) scale(1); }
}
.qz-option.opt-pulse {
    animation: optPulse 1s ease-in-out infinite;
}
@keyframes optPulse {
    0%, 100% { box-shadow: 4rpx 4rpx 0 #1a1a1a; transform: scale(1); }
    50% { box-shadow: 6rpx 6rpx 0 #1a1a1a; transform: scale(1.015); }
}

/* 粒子 */
.qz-particle-layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 20;
    overflow: hidden;
}
.qz-particle {
    position: absolute;
    top: 55%;
    opacity: 0;
    line-height: 1;
    will-change: transform, opacity;
}
.qz-p1 { animation: particleUp1 1.2s ease-out forwards; }
.qz-p2 { animation: particleUp2 1.4s ease-out forwards; }
.qz-p3 { animation: particleUp3 1s ease-out forwards; }
.qz-p4 { animation: particleUp1 1.3s ease-out forwards; }
.qz-p5 { animation: particleUp2 1.1s ease-out forwards; }
.qz-p6 { animation: particleUp3 1.5s ease-out forwards; }
.qz-p7 { animation: particleUp1 1s ease-out forwards; }
.qz-p8 { animation: particleUp2 1.35s ease-out forwards; }
.qz-p9 { animation: particleUp3 1.15s ease-out forwards; }
@keyframes particleUp1 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.3) rotate(var(--rot, 0deg)); }
    15% { opacity: 1; transform: translate(var(--drift, 0px), -40rpx) scale(1.2) rotate(calc(var(--rot, 0deg) + 30deg)); }
    50% { opacity: 0.7; transform: translate(calc(var(--drift, 0px) * 0.5), -120rpx) scale(0.9) rotate(calc(var(--rot, 0deg) + 15deg)); }
    100% { opacity: 0; transform: translate(calc(var(--drift, 0px) * 1.5), -260rpx) scale(0.3) rotate(calc(var(--rot, 0deg) + 60deg)); }
}
@keyframes particleUp2 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.2) rotate(var(--rot, 0deg)); }
    20% { opacity: 0.9; transform: translate(var(--drift, 0px), -50rpx) scale(1.4) rotate(calc(var(--rot, 0deg) - 20deg)); }
    55% { opacity: 0.6; transform: translate(calc(var(--drift, 0px) * 0.7), -140rpx) scale(1) rotate(calc(var(--rot, 0deg) - 10deg)); }
    100% { opacity: 0; transform: translate(calc(var(--drift, 0px) * 1.3), -280rpx) scale(0.2) rotate(calc(var(--rot, 0deg) - 40deg)); }
}
@keyframes particleUp3 {
    0% { opacity: 0; transform: translate(0, 0) scale(0.4) rotate(var(--rot, 0deg)); }
    10% { opacity: 0.8; transform: translate(var(--drift, 0px), -30rpx) scale(1) rotate(calc(var(--rot, 0deg) + 10deg)); }
    45% { opacity: 0.8; transform: translate(calc(var(--drift, 0px) * 0.3), -100rpx) scale(0.7) rotate(calc(var(--rot, 0deg) + 5deg)); }
    100% { opacity: 0; transform: translate(calc(var(--drift, 0px) * 1.2), -240rpx) scale(0.1) rotate(calc(var(--rot, 0deg) + 30deg)); }
}

/* 反馈条 */
.qz-feedback {
    position: relative;
    margin-top: 32rpx;
    background-color: #1a1a1a;
    display: flex;
    min-height: 80rpx;
    animation: fbSlideUp 0.4s ease;
    overflow: hidden;
}
.qz-feedback.fb-fled {
    background: linear-gradient(135deg, #1a1a1a 0%, #3a1015 30%, #501820 50%, #3a1015 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: fbSlideUp 0.4s ease, fbBreatheFled 8s ease-in-out infinite;
}
.qz-feedback.fb-high {
    background: linear-gradient(135deg, #1a1a1a 0%, #3a1515 30%, #4a1a18 50%, #3a1515 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: fbSlideUp 0.4s ease, fbBreatheHigh 8s ease-in-out infinite;
}
.qz-feedback.fb-cool {
    background: linear-gradient(135deg, #1a1a1a 0%, #34281a 30%, #4a3820 50%, #34281a 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: fbSlideUp 0.4s ease, fbBreatheCool 8s ease-in-out infinite;
}
.qz-feedback.fb-clear {
    background: linear-gradient(135deg, #1a1a1a 0%, #1e3530 30%, #255548 50%, #1e3530 70%, #1a1a1a 100%);
    background-size: 200% 100%;
    animation: fbSlideUp 0.4s ease, fbBreatheClear 8s ease-in-out infinite;
}
@keyframes fbSlideUp {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes fbBreatheFled { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes fbBreatheHigh { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes fbBreatheCool { 0%, 100% { background-position: 100% 50%; } 50% { background-position: 0% 50%; } }
@keyframes fbBreatheClear { 0%, 100% { background-position: 100% 50%; } 50% { background-position: 0% 50%; } }
.qz-fb-body {
    padding: 28rpx 36rpx 28rpx 34rpx;
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex: 1;
    position: relative;
    z-index: 2;
}
.qz-fb-text {
    font-size: 24rpx;
    font-weight: 500;
    color: #d4d4d4;
    line-height: 1.8;
    letter-spacing: 0.5rpx;
}

.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
