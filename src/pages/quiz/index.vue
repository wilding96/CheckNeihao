<template>
    <view class="gq-container">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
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

        <TopNavBar
            variant="cream"
            :title="'专栏 · ' + (isMixMode ? currentQuestion?.sceneShort ?? '混题' : currentSceneShort)"
            :subtitle="'P.' + (currentIndex + 1) + '/' + currentQuestions.length"
            @back="backToHome"
        />

        <view class="quiz-area animate-fade">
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
                <text class="qz-next-arrow">›</text>
            </view>
        </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="quizGuideVisible"
            :steps="quizGuideSteps"
            storage-key="neihao_guide_quiz_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="quizGuideVisible = false"
            @skip="quizGuideVisible = false"
        />
        <GuideTour
            v-model:visible="quizNextGuideVisible"
            :steps="quizNextGuideSteps"
            storage-key="neihao_guide_quiz_next_v1"
            :scope="guideScope"
            finish-label="知道了"
            @finish="quizNextGuideVisible = false"
            @skip="quizNextGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount, getCurrentInstance } from "vue";
import { onLoad, onBackPress, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import { scenes as sceneList } from "@/data/questions";
import { useAnalytics } from "@/composables/use-analytics";
import { useAnswerInteraction } from "@/composables/use-answer-interaction";
import { recordAnswerCompletion } from "@/composables/use-home-stats";
import TopNavBar from "@/components/top-nav-bar.vue";
import AnswerCard from "@/components/answer-card.vue";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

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
    /** D 选项（逃逸口）定制文案；缺省回落「以上都不符合」 */
    dLabel?: string;
    options: Option[];
}

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    questions: Question[];
    personas?: any;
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

    // 每道题追加 D 选项（逃逸口：题目定制文案，缺省「以上都不符合」，不计分）
    shuffledQuestions.value = raw.map((q) => ({
        ...q,
        options: [
            ...q.options,
            {
                letter: "D",
                label: q.dLabel ?? "以上都不符合",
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
    // 首页「内耗值 / 今日已答」统计：答题完成时写入（与结果页 sceneScore 同口径）
    const questionCount = currentQuestions.value.length;
    const neihaoPercent =
        questionCount > 0
            ? Math.round((totalScore.value / (questionCount * 30)) * 100)
            : 0;
    recordAnswerCompletion(neihaoPercent);
    uni.navigateTo({
        url: "/pages/result/index",
    });
};

// ===== 新手漫游引导（一次性） =====
const QUIZ_GUIDE_KEY = "neihao_guide_quiz_v1";
const QUIZ_NEXT_GUIDE_KEY = "neihao_guide_quiz_next_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const quizGuideVisible = ref(false);
const quizNextGuideVisible = ref(false);
const quizGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".qz-progress-line",
        text: `一共 ${currentQuestions.value.length} 题，全部答完自动出结果。`,
    },
    {
        target: ".qz-block",
        text: "选一个选项就自动锁定；点 A 可能会被整蛊，再点一次才算数。",
    },
]);
const quizNextGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".qz-next-btn",
        text: "选好了？点这里继续；最后一题这里会变成「查看诊断报告」。",
    },
]);

function maybeShowQuizGuide() {
    if (!currentQuestion.value || !currentQuestions.value.length) return;
    if (hasSeenGuide(QUIZ_GUIDE_KEY)) return;
    if (quizNextGuideVisible.value) return;
    quizGuideVisible.value = true;
}

let quizNextGuideTimer: ReturnType<typeof setTimeout> | null = null;

function clearQuizNextGuideTimer() {
    if (quizNextGuideTimer !== null) {
        clearTimeout(quizNextGuideTimer);
        quizNextGuideTimer = null;
    }
}

onMounted(() => {
    nextTick(() => maybeShowQuizGuide());
});

watch([currentQuestion, () => currentQuestions.value.length], () => {
    nextTick(() => maybeShowQuizGuide());
});

watch(showNextArrow, (visible) => {
    if (!visible) {
        clearQuizNextGuideTimer();
        return;
    }
    if (hasSeenGuide(QUIZ_NEXT_GUIDE_KEY)) return;
    if (quizNextGuideVisible.value || quizGuideVisible.value) return;
    clearQuizNextGuideTimer();
    quizNextGuideTimer = setTimeout(() => {
        quizNextGuideTimer = null;
        if (!showNextArrow.value) return;
        if (hasSeenGuide(QUIZ_NEXT_GUIDE_KEY)) return;
        if (quizGuideVisible.value) return;
        nextTick(() => {
            quizNextGuideVisible.value = true;
        });
    }, 350);
});

onBeforeUnmount(() => {
    clearQuizNextGuideTimer();
});

// ===== 答题交互 =====
const onOptionClick = (idx: number, opt: Option) => {
    if (isLocked.value) return;

    // 选项 A 首次点击：随机整蛊拦截
    if (idx === 0 && tryTrick()) {
        try { uni.vibrateShort(); } catch {}
        return;
    }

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
    background-color: #fff6ea;
}
</style>

<style scoped>
/* ========================================
   答题页样式（页面级，新设计规范皮肤）
   题干/选项/整蛊/粒子样式在 answer-card 组件内
   ======================================== */
.gq-container {
    padding: 0 0 80rpx;
    min-height: 100vh;
    box-sizing: border-box;
    background-color: #fff6ea;
    color: #24201f;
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
    background: linear-gradient(180deg, #ffeec6 0%, rgba(255, 238, 198, 0) 100%);
}

.quiz-area {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    padding: 28rpx 36rpx 0;
    box-sizing: border-box;
}

/* 轻量进度条 */
.qz-progress-line {
    width: 100%;
    height: 12rpx;
    background: #f3e3c8;
    border: 2rpx solid rgba(36, 32, 31, 0.12);
    border-radius: 999rpx;
    margin-bottom: 24rpx;
    overflow: hidden;
    box-sizing: content-box;
}
.qz-progress-fill {
    height: 100%;
    background: #ffd34e;
    border-radius: 999rpx;
    transition: width 0.35s ease;
}

/* 呼吸进度圆点 */
.qz-dots {
    display: flex;
    flex-wrap: wrap;
    gap: 14rpx;
    margin-bottom: 44rpx;
}
.qz-dot {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
    background: #ead9bc;
    transition: all 0.3s ease;
}
.qz-dot.dot-done {
    background: #24201f;
}
.qz-dot.dot-pending {
    background: #ead9bc;
}
.qz-dot.dot-current {
    background: #ffd34e;
    border: 2rpx solid #24201f;
    transform: scale(1.5);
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

/* 下一题 / 查看诊断报告按钮（黄色 pill 主按钮） */
.qz-next-btn {
    margin-top: 40rpx;
    height: 88rpx;
    padding: 0 36rpx;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12rpx;
    background-color: #ffd34e;
    border: 4rpx solid #24201f;
    border-radius: 999rpx;
    box-shadow: 6rpx 6rpx 0 #24201f;
    box-sizing: border-box;
    animation: nextBtnIn 0.35s ease 0.15s both;
}
.qz-next-btn:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201f;
    background-color: #ffca28;
}
.qz-next-text {
    font-size: 32rpx;
    font-weight: 900;
    color: #24201f;
    letter-spacing: 1rpx;
}
.qz-next-arrow {
    font-size: 38rpx;
    font-weight: 900;
    color: #24201f;
    line-height: 1;
    animation: arrowNudge 0.7s ease-in-out infinite;
}

@keyframes nextBtnIn {
    from { opacity: 0; transform: translateY(12rpx); }
    to { opacity: 1; transform: translateY(0); }
}
@keyframes arrowNudge {
    0%, 100% { transform: translateX(0); }
    60% { transform: translateX(6rpx); }
}

/* ===== 自定义退出弹窗（新 tokens） ===== */
.exit-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(36, 32, 31, 0.58);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: fadeIn 0.25s ease;
}
.exit-card {
    position: relative;
    background: #fff9f0;
    border: 4rpx solid #24201f;
    border-radius: 32rpx;
    box-shadow: 8rpx 8rpx 0 #24201f;
    padding: 52rpx 44rpx 40rpx;
    width: 100%;
    max-width: 520rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
    box-sizing: border-box;
}
.exit-ribbon {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 14rpx;
    background: #ffd34e;
    border-bottom: 3rpx solid #24201f;
}
.exit-seal {
    width: 84rpx;
    height: 84rpx;
    border: 5rpx solid #ff6659;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    transform: rotate(-8deg);
    margin-bottom: 24rpx;
    background: #fff1e4;
    box-shadow: 0 0 0 4rpx #fff9f0, 0 0 0 7rpx rgba(255, 102, 89, 0.4);
}
.exit-seal-icon {
    font-size: 44rpx;
    font-weight: 900;
    color: #ff6659;
}
.exit-title {
    font-size: 34rpx;
    font-weight: 900;
    color: #24201f;
    letter-spacing: 4rpx;
    margin-bottom: 8rpx;
}
.exit-desc {
    font-size: 24rpx;
    color: #8b7f74;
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
    height: 76rpx;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: 999rpx;
    font-size: 26rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
    box-sizing: border-box;
}
.exit-btn-cancel {
    border: 3rpx solid rgba(36, 32, 31, 0.25);
    background: #fffdf7;
    color: #6f645c;
}
.exit-btn-cancel:active {
    opacity: 0.6;
}
.exit-btn-confirm {
    border: 4rpx solid #24201f;
    background: #ffd34e;
    color: #24201f;
    box-shadow: 4rpx 4rpx 0 #24201f;
}
.exit-btn-confirm:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201f;
}
.exit-dots {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
}
.exit-dot {
    position: absolute;
    width: 8rpx;
    height: 8rpx;
    background: #ffb8c8;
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
