<template>
    <view
        class="gq-container"
        :style="containerStyle"
    >
        <!-- 自定义确认弹窗 -->
        <view v-if="showExitModal" class="exit-overlay" @click="dismissExitModal">
            <view class="exit-card" @click.stop>
                <view class="exit-ribbon"></view>
                <view class="exit-seal">
                    <text class="exit-seal-icon">?</text>
                </view>
                <text class="exit-title">确定返回？</text>
                <text class="exit-desc">答题进度将丢失</text>
                <view class="exit-actions">
                    <view class="exit-btn exit-btn-cancel" @click="dismissExitModal">
                        <text>再想想</text>
                    </view>
                    <view class="exit-btn exit-btn-confirm" @click="confirmExit">
                        <text>确定返回</text>
                    </view>
                </view>
                <view class="exit-dots">
                    <view v-for="(_, di) in 6" :key="di" class="exit-dot" :style="{ '--i': di }"></view>
                </view>
            </view>
        </view>

        <view class="quiz-area animate-fade">
            <!-- 顶部轻量栏 -->
            <view class="qz-top-bar">
                <text class="qz-back" @click="backToHome">← 返回</text>
                <text class="qz-scene-tag">{{ isMixMode ? currentQuestion?.sceneShort ?? '混题' : currentSceneShort }}</text>
                <text class="qz-progress"
                    >{{ currentIndex + 1 }} / {{ currentQuestions.length }}</text
                >
            </view>

            <!-- 轻量进度条 -->
            <view class="qz-progress-line">
                <view
                    class="qz-progress-fill"
                    :style="{ width: progressPercent + '%' }"
                ></view>
            </view>

            <!-- 呼吸进度圆点 -->
            <view class="qz-dots">
                <view
                    v-for="i in currentQuestions.length"
                    :key="i"
                    class="qz-dot"
                    :class="[
                        i - 1 < currentIndex ? 'dot-done' : '',
                        i - 1 === currentIndex ? 'dot-current' : '',
                        i - 1 > currentIndex ? 'dot-pending' : '',
                    ]"
                ></view>
            </view>

            <!-- 题干 + 选项 -->
            <view
                v-if="currentQuestion"
                class="qz-block"
                :class="{
                    'slide-out': slideDir === 'left',
                    'slide-in': slideDir === 'right',
                }"
            >
                <!-- 题干区 -->
                <view class="qz-question-zone">
                    <text class="qz-deco-quote">"</text>
                    <text class="qz-question-text">{{
                        currentQuestion.title
                    }}</text>
                    <text v-if="clickAttempt === 1" class="qz-retap-badge">再选一次</text>
                </view>

                <!-- 选项卡片 -->
                <view
                    class="qz-options"
                    :class="
                        clickAttempt === 1 && currentTrick === 3
                            ? 'trick-swap'
                            : ''
                    "
                >
                    <view
                        v-for="(opt, idx) in currentQuestion.options"
                        :key="opt.letter"
                        class="qz-option"
                        :class="[
                            selectedOptionIndex === idx ? 'is-selected' : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 1
                                ? 'trick-dangle'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 2
                                ? 'trick-soul'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 4
                                ? 'trick-loading'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 5
                                ? 'trick-flick'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 6
                                ? 'trick-dodge'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 7
                                ? 'trick-shake'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick === 8
                                ? 'trick-tremble'
                                : '',
                            clickAttempt === 1
                                ? 'opt-pulse'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick <= 2
                                ? 'shadow-red'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick >= 5
                                ? 'shadow-red'
                                : '',
                        ]"
                        @click="onOptionClick(idx, opt)"
                    >
                        <text class="qz-opt-letter">{{ opt.letter }}</text>
                        <text class="qz-opt-text">{{ opt.label }}</text>
                    </view>
                </view>

                <!-- 释放粒子 -->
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

                <!-- 情绪反馈条 -->
                <view
                    v-if="systemFeedback"
                    class="qz-feedback"
                    :class="feedbackEmotionClass"
                >
                    <view class="qz-fb-body">
                        <text class="qz-fb-text">{{ systemFeedback }}</text>
                    </view>
                </view>
            </view>

            <!-- 下一题按钮 -->
            <view
                v-if="showNextArrow"
                class="qz-next-btn"
                @click="goNextQuestion"
            >
                <text class="qz-next-text">{{
                    isLastQuestion ? "查看诊断报告" : "下一题"
                }}</text>
                <text class="qz-next-arrow">→</text>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, watchEffect } from "vue";
import { onLoad, onBackPress, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import sceneList from "@/data/questions.json";
import { useAnalytics } from "@/composables/use-analytics";

const { trackQuizComplete } = useAnalytics();

interface Option {
    letter: string;
    label: string;
    score: number;
    feedback: string;
}

interface Question {
    title: string;
    aDiagnosis?: string;
    sceneShort?: string;
    options: Option[];
}

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    questions: Question[];
    verdicts: { high: string; mid: string; low: string };
    healing: string;
}

// ===== 状态 =====
const activeSceneId = ref("");
const currentIndex = ref(0);
const totalScore = ref(0);
const answerHistory = ref<number[]>([]);
const systemFeedback = ref("");
const selectedOptionIndex = ref<number | null>(null);
const showNextArrow = ref(false);
const slideDir = ref<string>("");
const clickAttempt = ref(0);
const currentTrick = ref(0);
const trickHistory = ref<number[]>([]);
const isLocked = ref(false);
let dFeedbackIndex = 0;
const particles = ref<{ left: number; delay: number; drift: number; size: number; color: string; char: string; rotate: number }[]>([]);
const shuffledQuestions = ref<Question[]>([]);

// Fisher-Yates 洗牌
const shuffleQuestions = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

// 从路由参数获取场景 id
onLoad((query) => {
    if (!query || !query.sceneId) {
        uni.showToast({ title: "参数错误", icon: "none" });
        return;
    }
    activeSceneId.value = query.sceneId as string;
    // 强制刷新背景色（小程序端确保 setData 触发）
    containerStyle.value = `background-color:${sceneColors[activeSceneId.value] ?? "#f9f8f6"};`;
    let raw: Question[] = [];

    if (query.sceneId === "mix") {
        // 混题模式：从所有场景收集题目，随机选 10 题
        const all = (sceneList as Scene[]).flatMap((s) =>
            s.questions.map((q) => ({ ...q, sceneShort: s.short })),
        );
        raw = shuffleQuestions(all).slice(0, Math.min(10, all.length));
    } else {
        const scene = (sceneList as Scene[]).find((s) => s.id === query.sceneId);
        raw = scene ? shuffleQuestions(scene.questions) : [];
    }

    // 每道题追加 D 选项（逃逸口：以上都不像，不计分）
    shuffledQuestions.value = raw.map((q) => ({
        ...q,
        options: [
            ...q.options,
            {
                letter: "D",
                label: "以上都不符合",
                score: 0,
                feedback: "",
            },
        ],
    }));
});

// ===== 计算属性 =====
const activeScene = computed(() =>
    (sceneList as Scene[]).find((s) => s.id === activeSceneId.value),
);
const currentSceneShort = computed(() => activeScene.value?.short ?? "");
const isMixMode = computed(() => activeSceneId.value === "mix");
const sceneColors: Record<string, string> = {
    work: "#e3eaf4", study: "#faf3d8", family: "#fbeae4",
    life: "#e6f7ef", love: "#fce4ec",
};
const sceneBgColor = computed(() => sceneColors[activeSceneId.value] ?? "#f9f8f6");
const containerStyle = ref("background-color:#f9f8f6;");
watchEffect(() => {
    containerStyle.value = `background-color:${sceneBgColor.value};`;
});
const currentQuestions = computed(() => {
    return shuffledQuestions.value;
});
const maxPossibleScore = computed(() => {
    return currentQuestions.value.reduce((sum, q) => {
        return sum + Math.max(...q.options.map((o) => o.score));
    }, 0);
});
const currentQuestion = computed(
    () => currentQuestions.value[currentIndex.value],
);
const isLastQuestion = computed(
    () => currentIndex.value >= currentQuestions.value.length - 1,
);
const progressPercent = computed(() => {
    if (currentQuestions.value.length === 0) return 0;
    return (currentIndex.value / currentQuestions.value.length) * 100;
});

const shareSceneName = computed(() => activeScene.value?.name ?? "精神内耗");

onShareAppMessage(() => ({
    title: `${shareSceneName.value} · 这道题你会怎么选？`,
    path: `/pages/quiz/index?sceneId=${activeSceneId.value}`,
}));

onShareTimeline(() => ({
    title: `${shareSceneName.value} · 这道题你会怎么选？`,
    query: `sceneId=${activeSceneId.value}`,
}));

const feedbackEmotionClass = computed(() => {
    if (clickAttempt.value === 1) return "fb-fled";
    if (selectedOptionIndex.value === null) return "";
    if (selectedOptionIndex.value === 0) return "fb-high";
    if (selectedOptionIndex.value === 1) return "fb-cool";
    return "fb-clear";
});

// 答题结束后跳转到结果页
const goToResult = () => {
    const data = {
        sceneId: activeSceneId.value,
        totalScore: totalScore.value,
        maxScore: maxPossibleScore.value,
        questionCount: currentQuestions.value.length,
        answerHistory: answerHistory.value,
    };
    trackQuizComplete(activeSceneId.value, totalScore.value, currentQuestions.value.length);
    uni.setStorageSync("quizResult", data);
    uni.navigateTo({
        url: "/pages/result/index",
    });
};

// ===== 答题交互 =====
const onOptionClick = (idx: number, opt: Option) => {
    if (isLocked.value) return;

    // 选项 A 首次点击：随机整蛊拦截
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
        "跳过就跳过了，下一道。",
        "有些问题确实没有标准答案，你只是发现了这一点。",
        "不做选择本身也是一种态度。",
        "所谓的内耗检测，本来就不用每题都对号入座。",
    ];

    // 第二次点击：归位 → 正常选中
    if (idx === 0 && clickAttempt.value === 1) {
        clickAttempt.value = 2;
        currentTrick.value = 0;
    }

    // 正常选中
    selectedOptionIndex.value = idx;
    systemFeedback.value = opt.feedback;
    // D 选项：逃逸口反馈覆盖
    if (idx === currentQuestion.value.options.length - 1) {
        systemFeedback.value = dFeedbackPool[dFeedbackIndex % dFeedbackPool.length];
        dFeedbackIndex++;
    }
    totalScore.value += opt.score;
    answerHistory.value[currentIndex.value] = idx;
    isLocked.value = true;

    // B/C 选中时释放粒子（D 不放）
    if (idx >= 1 && idx <= 2) {
        const count = 10 + Math.floor(Math.random() * 6);
        const geoshapes: string[] = idx === 1 ? ["✦", "◆", "●", "◈", "▪"] : ["✦", "◇", "○", "◈", "▫"];
        const emojis = ["😌", "🫧", "🌱", "💚", "✨"];
        // 所有粒子混入 1~2 个 emoji，其余为几何符号
        const pool = [...geoshapes];
        const emojiCount = 1 + Math.floor(Math.random() * 2);
        const emojiPicks = emojis.sort(() => Math.random() - 0.5).slice(0, emojiCount);
        for (let e = 0; e < emojiCount; e++) pool.push(emojiPicks[e]);
        const palette =
            idx === 1
                ? ["rgba(248,208,120,0.95)", "rgba(228,168,72,0.88)", "rgba(252,220,148,0.82)", "rgba(216,152,56,0.9)", "rgba(240,188,104,0.86)"]
                : ["rgba(104,216,192,0.95)", "rgba(136,224,208,0.88)", "rgba(88,188,176,0.82)", "rgba(152,232,216,0.86)", "rgba(120,216,200,0.9)"];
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

    setTimeout(() => {
        showNextArrow.value = true;
    }, 350);
};

const goNextQuestion = () => {
    try { uni.vibrateShort(); } catch {}
    slideDir.value = "left";
    setTimeout(() => {
        if (currentIndex.value < currentQuestions.value.length - 1) {
            currentIndex.value++;
            systemFeedback.value = "";
            selectedOptionIndex.value = null;
            showNextArrow.value = false;
            clickAttempt.value = 0;
            currentTrick.value = 0;
            particles.value = [];
            isLocked.value = false;
            slideDir.value = "right";
            setTimeout(() => {
                slideDir.value = "";
            }, 80);
        } else {
            goToResult();
        }
    }, 200);
};

// ===== 导航 =====
const goHome = () => {
    uni.reLaunch({ url: "/pages/home/index" });
};

// ===== 自定义确认弹窗 =====
const showExitModal = ref(false);

const backToHome = () => {
    if (answerHistory.value.length > 0) {
        showExitModal.value = true;
        return;
    }
    goHome();
};

const dismissExitModal = () => {
    showExitModal.value = false;
};

const confirmExit = () => {
    showExitModal.value = false;
    goHome();
};

// ===== 物理返回键（仅小程序）=====
// #ifdef MP-WEIXIN
onBackPress(() => {
    if (answerHistory.value.length > 0) {
        backToHome();
        return true;
    }
    return false;
});
// #endif
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   答题页样式
   ======================================== */
.gq-container {
    padding: 40rpx 48rpx 80rpx;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.quiz-area {
    display: flex;
    flex-direction: column;
}

/* 顶部栏 */
.qz-top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
}
.qz-back {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
}
.qz-back:active {
    color: #1a1a1a;
}
.qz-scene-tag {
    font-size: 22rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 3rpx;
}
.qz-progress {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
    font-family: "Courier New", "Menlo", monospace;
}

/* 轻量进度条 */
.qz-progress-line {
    width: 100%;
    height: 4rpx;
    background: #e8e6e0;
    margin-bottom: 28rpx;
}
.qz-progress-fill {
    height: 100%;
    background: #1a1a1a;
    transition: width 0.35s ease;
}

/* 呼吸进度圆点 */
.qz-dots {
    display: flex;
    gap: 14rpx;
    margin-bottom: 64rpx;
}
.qz-dot {
    width: 10rpx;
    height: 10rpx;
    background: #ddd;
    transition: all 0.3s ease;
}
.qz-dot.dot-done {
    background: #1a1a1a;
}
.qz-dot.dot-pending {
    background: #e0dcd4;
}
.qz-dot.dot-current {
    background: #1a1a1a;
    transform: scale(1.6);
    animation: dotBreathe 1.4s ease-in-out infinite;
}
@keyframes dotBreathe {
    0%,
    100% {
        transform: scale(1.6);
        opacity: 1;
    }
    50% {
        transform: scale(1);
        opacity: 0.35;
    }
}

/* 题目区块 */
.qz-block {
    transition:
        opacity 0.2s ease,
        transform 0.2s ease;
}
.qz-block.slide-out {
    opacity: 0;
    transform: translateX(-20rpx);
}
.qz-block.slide-in {
    opacity: 0;
    transform: translateX(20rpx);
    animation: qzSlideIn 0.25s ease forwards;
}
@keyframes qzSlideIn {
    to {
        opacity: 1;
        transform: translateX(0);
    }
}

/* 题干区 */
.qz-question-zone {
    position: relative;
    margin-bottom: 48rpx;
    padding: 0;
}
.qz-deco-quote {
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
.qz-question-text {
    font-size: 36rpx;
    font-weight: 700;
    line-height: 1.75;
    color: #1a1a1a;
}

/* 选项卡片 */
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
    transition:
        transform 0.15s ease,
        box-shadow 0.15s ease;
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

/* 情绪反馈条 */
.qz-feedback {
    position: relative;
    margin-top: 32rpx;
    background-color: #1a1a1a;
    display: flex;
    min-height: 80rpx;
    animation: fbSlideUp 0.4s ease;
    overflow: hidden;
}

/* 情绪色渐变背景 + 呼吸光效 */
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
@keyframes fbBreatheFled {
    0%, 100% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
}
@keyframes fbBreatheHigh {
    0%, 100% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
}
@keyframes fbBreatheCool {
    0%, 100% { background-position: 100% 50%; }
    50% { background-position: 0% 50%; }
}
@keyframes fbBreatheClear {
    0%, 100% { background-position: 100% 50%; }
    50% { background-position: 0% 50%; }
}

/* 释放粒子 */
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

/* 题目后"再选一次"徽章 */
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
    0%,
    100% {
        transform: scale(1);
        box-shadow: 3rpx 3rpx 0 #1a1a1a;
    }
    50% {
        transform: scale(1.05);
        box-shadow: 5rpx 5rpx 0 #1a1a1a;
    }
}

/* 选项 A 再点脉冲 */
.qz-opt.opt-pulse {
    animation: optPulse 1s ease-in-out infinite;
}
@keyframes optPulse {
    0%,
    100% {
        box-shadow: 4rpx 4rpx 0 #1a1a1a;
        transform: scale(1);
    }
    50% {
        box-shadow: 6rpx 6rpx 0 #1a1a1a;
        transform: scale(1.015);
    }
}
/* 下一题按钮 */
.qz-next-btn {
    margin-top: 48rpx;
    padding: 28rpx 36rpx;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12rpx;
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    animation:
        nextBtnIn 0.35s ease 0.15s both,
        nextBtnPulse 2s ease 0.5s infinite;
}
.qz-next-btn:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    background-color: #1a1a1a;
}
.qz-next-btn:active .qz-next-text,
.qz-next-btn:active .qz-next-arrow {
    color: #f9f8f6;
}
.qz-next-text {
    font-size: 28rpx;
    font-weight: 700;
    color: #1a1a1a;
}
.qz-next-arrow {
    font-size: 28rpx;
    font-weight: 700;
    color: #1a1a1a;
    animation: arrowNudge 0.7s ease-in-out infinite;
}

@keyframes nextBtnIn {
    from { opacity: 0; transform: translateY(12rpx); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes nextBtnPulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.02); }
}
@keyframes arrowNudge {
    0%, 100% { transform: translateX(0); }
    60% { transform: translateX(6rpx); }
}

/* ===== 自定义退出弹窗 ===== */
.exit-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(0, 0, 0, 0.55);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: fadeIn 0.25s ease;
}
.exit-card {
    position: relative;
    background: #f9f8f6;
    border: 3rpx solid #1a1a1a;
    box-shadow: 8rpx 8rpx 0 #1a1a1a;
    padding: 52rpx 48rpx 40rpx;
    width: 100%;
    max-width: 520rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
}
.exit-ribbon {
    position: absolute;
    top: 0;
    left: -20rpx;
    right: -20rpx;
    height: 8rpx;
    background: repeating-linear-gradient(
        90deg, #1a1a1a 0, #1a1a1a 16rpx,
        #cc4b37 16rpx, #cc4b37 24rpx,
        #f9f8f6 24rpx, #f9f8f6 32rpx
    );
}
.exit-seal {
    width: 80rpx;
    height: 80rpx;
    border: 3rpx solid #cc4b37;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    transform: rotate(-6deg);
    margin-bottom: 24rpx;
    background: rgba(204, 75, 55, 0.04);
}
.exit-seal-icon {
    font-size: 40rpx;
    font-weight: 900;
    color: #cc4b37;
}
.exit-title {
    font-size: 32rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 4rpx;
    margin-bottom: 8rpx;
}
.exit-desc {
    font-size: 24rpx;
    color: #999;
    font-weight: 500;
    letter-spacing: 2rpx;
    margin-bottom: 40rpx;
}
.exit-actions {
    display: flex;
    gap: 20rpx;
    width: 100%;
}
.exit-btn {
    flex: 1;
    padding: 22rpx 0;
    text-align: center;
    font-size: 24rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
}
.exit-btn-cancel {
    border: 2rpx solid #ddd;
    color: #999;
}
.exit-btn-cancel:active {
    opacity: 0.6;
}
.exit-btn-confirm {
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
}
.exit-btn-confirm:active {
    opacity: 0.8;
}
.exit-dots {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
}
.exit-dot {
    position: absolute;
    width: 6rpx;
    height: 6rpx;
    background: #cc4b37;
    border-radius: 50%;
    opacity: 0;
    animation: exitDotFloat 3s ease-in-out infinite;
    animation-delay: calc(var(--i) * 0.5s);
    left: calc(15% + var(--i) * 14%);
    top: calc(20% + var(--i) * 10%);
}
@keyframes exitDotFloat {
    0%, 100% { opacity: 0; transform: translateY(0); }
    20% { opacity: 0.5; }
    50% { opacity: 0.15; transform: translateY(-20rpx); }
    80% { opacity: 0.3; }
}

/* ===== 通用动效 ===== */
.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>

