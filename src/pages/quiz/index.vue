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

            <!-- 题干 + 选项（共享答题交互组件） -->
            <view
                v-if="currentQuestion"
                class="qz-block"
                :class="{
                    'slide-out': slideDir === 'left',
                    'slide-in': slideDir === 'right',
                }"
            >
                <AnswerCard
                    :question="currentQuestion"
                    :selected-option-index="selectedOptionIndex"
                    :click-attempt="clickAttempt"
                    :current-trick="currentTrick"
                    :system-feedback="systemFeedback"
                    :feedback-emotion-class="feedbackEmotionClass"
                    :particles="particles"
                    @option-click="onOptionClick"
                />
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
import { scenes as sceneList } from "@/data/questions";
import { useAnalytics } from "@/composables/use-analytics";
import { useAnswerInteraction } from "@/composables/use-answer-interaction";
import AnswerCard from "@/components/answer-card.vue";

const { trackQuizComplete } = useAnalytics();

interface Option {
    letter: string;
    label: string;
    score: number;
    feedback: string;
}

interface Question {
    id: string;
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

// ===== 共享答题交互状态机 =====
const {
    selectedOptionIndex,
    systemFeedback,
    clickAttempt,
    currentTrick,
    isLocked,
    particles,
    feedbackEmotionClass,
    tryTrick,
    settleTrick,
    select,
    spawnParticles,
    reset,
} = useAnswerInteraction();

// ===== 状态 =====
const activeSceneId = ref("");
const currentIndex = ref(0);
const totalScore = ref(0);
const answerHistory = ref<number[]>([]);
const showNextArrow = ref(false);
const slideDir = ref<string>("");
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
        if (!scene) {
            uni.showToast({ title: "场景不存在，返回首页", icon: "none" });
            setTimeout(() => uni.reLaunch({ url: "/pages/home/index" }), 800);
            return;
        }
        raw = shuffleQuestions(scene.questions);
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

// 答题结束后跳转到结果页
const goToResult = () => {
    const data = {
        sceneId: activeSceneId.value,
        totalScore: totalScore.value,
        maxScore: maxPossibleScore.value,
        questionCount: currentQuestions.value.length,
        answerHistory: answerHistory.value,
        // 洗牌后的题目 id 顺序，结果页据此定位「选 A 的诊断语」
        questionIds: currentQuestions.value.map((q) => q.id),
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
    if (idx === 0 && tryTrick()) return;

    // 第二次点击 A：归位 → 正常选中
    if (idx === 0) settleTrick();

    // 正常选中（D 选项：逃逸口反馈覆盖）
    const isD = idx === currentQuestion.value.options.length - 1;
    select(idx, opt.feedback, isD);
    totalScore.value += opt.score;
    answerHistory.value[currentIndex.value] = idx;

    // B/C 选中时释放粒子
    if (idx >= 1 && idx <= 2) spawnParticles(idx);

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
            reset();
            showNextArrow.value = false;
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
   答题页样式（页面级）
   题干/选项/整蛊/粒子样式在 answer-card 组件内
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
