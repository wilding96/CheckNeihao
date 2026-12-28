<template>
    <view class="daily-page" :class="'daily-page--' + screen">
        <TopNavBar
            variant="cream"
            :title="dateLabel"
            subtitle="每日一题"
            @back="backToHome"
        />

        <view class="daily-main">
            <!-- 背景装饰：顶部浅黄光晕 + 底部云朵（纯 CSS） -->
            <view class="daily-deco" aria-hidden="true">
                <view class="deco-top-glow"></view>
                <view class="deco-bottom-glow"></view>
                <view class="deco-cloud deco-cloud--left">
                    <view class="cloud-puff puff-1"></view>
                    <view class="cloud-puff puff-2"></view>
                    <view class="cloud-puff puff-3"></view>
                    <view class="cloud-base"></view>
                </view>
                <view class="deco-cloud deco-cloud--right">
                    <view class="cloud-puff puff-1"></view>
                    <view class="cloud-puff puff-2"></view>
                    <view class="cloud-puff puff-3"></view>
                    <view class="cloud-base"></view>
                </view>
            </view>

            <!-- ========== 屏 1：答题屏 ========== -->
            <view v-if="screen === 'answer'" class="ans-screen animate-fade">
                <view class="ans-head">
                    <image class="ans-wordmark" :src="WORDMARK_SRC" mode="widthFix" />
                </view>

                <template v-if="currentQuestion">
                    <view class="ans-card-wrap">
                        <!-- 探头粉仓鼠趴在题卡右上（mascot_peek 自带右上 !! 贴纸） -->
                        <image class="ans-peek" :src="MASCOT.peek" mode="aspectFit" />
                        <view class="ans-qcard">
                            <view class="ans-qpill">
                                <text class="ans-qpill-text">第 1 / 1 题</text>
                            </view>
                            <text class="ans-qtext">{{ currentQuestion.title }}</text>
                        </view>
                    </view>

                    <!-- 选项 + 整蛊 + 粒子 + 反馈条 + 今日陪答员（共享组件） -->
                    <view class="ans-options">
                        <AnswerCard
                            hide-question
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
                </template>

                <!-- 底部按钮行：跳过此题（左小）/ 下一题（右大黄色 pill） -->
                <view class="ans-actions">
                    <view class="ans-skip" hover-class="ans-skip--pressed" @click="onSkip">
                        <text class="ans-skip-text">跳过此题</text>
                        <text class="ans-skip-arrow">▸</text>
                    </view>
                    <view
                        class="ans-next"
                        :class="{ 'is-disabled': selectedOptionIndex === null }"
                        :hover-class="selectedOptionIndex === null ? 'none' : 'ans-next--pressed'"
                        @click="onNext"
                    >
                        <text class="ans-next-text">下一题</text>
                        <text class="ans-next-arrow">›</text>
                    </view>
                </view>
            </view>

            <!-- ========== 屏 2：今日诊断屏 ========== -->
            <DailyDiagnosisScreen
                v-else-if="screen === 'diagnosis'"
                :insight="diagnosisInsight"
                :roast="diagnosisRoast"
                :band="todayBand"
                :streak="streak"
                :date-label="dateLabel"
                :counts="levelCounts"
                :subscribe-label="subscribeLabel"
                :will-show-complete="showCompleteAfterDiagnosis"
                @know="onKnow"
                @release="onRelease"
                @share="onShare"
                @subscribe="onSubscribeReminder"
            />

            <!-- ========== 屏 3：挑战完成屏 ========== -->
            <DailyCompleteScreen
                v-else
                :unlocks="newUnlockItems"
                :streak="streak"
                @retry="onRetry"
                @home="backToHome"
            />
        </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="dailyAnswerGuideVisible"
            :steps="dailyAnswerSteps"
            storage-key="neihao_guide_daily_answer_v1"
            :scope="guideScope"
            finish-label="开始答题"
            @finish="dailyAnswerGuideVisible = false"
            @skip="dailyAnswerGuideVisible = false"
        />
        <GuideTour
            v-model:visible="dailyTrickGuideVisible"
            :steps="dailyTrickSteps"
            storage-key="neihao_guide_daily_trick_v1"
            :scope="guideScope"
            finish-label="知道了"
            @finish="dailyTrickGuideVisible = false"
            @skip="dailyTrickGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, getCurrentInstance, watch } from "vue";
import { onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getDailyQuestion,
    getStreak,
    submitDailyRecord,
    hasAnsweredToday,
    getRecordForDate,
    getScoreBand,
    getLevelCounts,
    type GeneratedOption,
    type GeneratedQuestion,
    type NeihaoBand,
    type NeihaoLevelCounts,
} from "@/composables/use-question-generator";
import { getPersonaByBand } from "@/data/questions";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import { useAnswerInteraction } from "@/composables/use-answer-interaction";
import { installDevTools } from "@/utils/dev-mock";
import { recordAnswerCompletion } from "@/composables/use-home-stats";
import {
    requestDailyReminder,
    subscribeResultMessage,
    type SubscribeResult,
} from "@/utils/subscribe-message";
import { registerDailyReminder } from "@/utils/reminder-cloud";
import {
    WORDMARK_SRC,
    MASCOT,
} from "@/data/home-art";
import TopNavBar from "@/components/top-nav-bar.vue";
import AnswerCard from "@/components/answer-card.vue";
import DailyDiagnosisScreen from "@/components/daily-diagnosis-screen.vue";
import DailyCompleteScreen from "@/components/daily-complete-screen.vue";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

const { trackPageView, trackDailyAnswer, trackShare } = useAnalytics();
const { checkUnlocks } = useUnlocks();

type DailyScreen = "answer" | "diagnosis" | "complete";

// 每日一题的 D 逃逸口文案（4 条轮换）
const DAILY_D_FEEDBACK = [
    "不是每道题都能刚好装下一个人，跳过没关系。",
    "没有满意的？正常，答案本来就不止这三个。",
    "跳过就跳过了，明天还有新的。",
    "有些问题确实没有标准答案，你只是发现了这一点。",
];

// ===== 共享答题交互状态机 =====
const {
    selectedOptionIndex,
    systemFeedback,
    clickAttempt,
    currentTrick,
    particles,
    feedbackEmotionClass,
    tryTrick,
    settleTrick,
    select,
    spawnParticles,
} = useAnswerInteraction(DAILY_D_FEEDBACK);

// ===== 状态 =====
const currentQuestion = ref<GeneratedQuestion | null>(null);
const screen = ref<DailyScreen>("answer");
const todayScore = ref(0);
const streak = ref(0);
const submitting = ref(false);
/** 当天首次完成 → 诊断屏「知道了」后进入挑战完成屏 */
const showCompleteAfterDiagnosis = ref(false);
const newUnlockItems = ref<{ name: string; icon: string }[]>([]);
const levelCounts = ref<NeihaoLevelCounts>({ high: 0, mid: 0, low: 0 });
const subscribeStatus = ref<SubscribeResult | "">("");

// ===== 新手漫游引导（一次性） =====
const DAILY_ANSWER_GUIDE_KEY = "neihao_guide_daily_answer_v1";
const DAILY_TRICK_GUIDE_KEY = "neihao_guide_daily_trick_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const dailyAnswerGuideVisible = ref(false);
const dailyTrickGuideVisible = ref(false);
const dailyAnswerSteps = computed<GuideStep[]>(() => [
    {
        target: ".ans-options",
        text: "点一下选中，选错了还能改选；点 A 可能会被整蛊——再点一次才算选上。",
    },
    {
        target: ".ans-actions",
        text: "选好后点「下一题」提交；不想答点「跳过此题」，也算今天已打卡。",
    },
]);
const dailyTrickSteps = computed<GuideStep[]>(() => [
    {
        target: ".ans-options",
        text: "这题在逗你～再点一次 A 才算选上。",
    },
]);

function maybeShowDailyAnswerGuide() {
    if (screen.value !== "answer" || !currentQuestion.value) return;
    if (hasSeenGuide(DAILY_ANSWER_GUIDE_KEY)) return;
    dailyAnswerGuideVisible.value = true;
}

function maybeShowDailyTrickGuide() {
    if (hasSeenGuide(DAILY_TRICK_GUIDE_KEY)) return;
    if (dailyAnswerGuideVisible.value) return;
    dailyTrickGuideVisible.value = true;
}

const dateLabel = computed(() => {
    const d = new Date();
    return `${d.getMonth() + 1}月${d.getDate()}日`;
});

const subscribeLabel = computed(() => {
    if (subscribeStatus.value === "accepted") return "已开启 · 明天提醒你";
    if (subscribeStatus.value === "rejected") return "重新订阅每日提醒";
    return "订阅每日打卡提醒";
});

// ═══ 人格化结果（与结果页共用同一数据源） ═══
const dailyPersona = computed(() => {
    const band = todayScore.value >= 25 ? "high" : todayScore.value >= 12 ? "mid" : "low";
    return getPersonaByBand(currentQuestion.value?.sceneId ?? "life", band);
});

/** 今日内耗等级：≥25 极度 / 12–24 轻度 / ≤11 正常 */
const todayBand = computed<NeihaoBand>(() => getScoreBand(todayScore.value));

// ═══ 每日诊断：毒舌 + 洞察（每日一题的核心交付） ═══
const diagnosisInsight = computed(() => {
    if (selectedOptionIndex.value === 0 && currentQuestion.value?.aDiagnosis) {
        return currentQuestion.value.aDiagnosis;
    }
    return dailyPersona.value.title;
});

const diagnosisRoast = computed(() => {
    const idx = selectedOptionIndex.value;
    if (idx === null || idx === undefined) return "";
    if (idx === 3) return DAILY_D_FEEDBACK[0] ?? "";
    const opt = currentQuestion.value?.options?.[idx];
    return opt?.feedback ?? "";
});

function refreshLevelCounts() {
    levelCounts.value = getLevelCounts();
}

// ===== 初始化 =====
onMounted(() => {
    const q = getDailyQuestion();
    currentQuestion.value = q;
    streak.value = getStreak();
    trackPageView("daily");

    // H5 开发环境：挂载 __dev 全局工具
    installDevTools();

    // 今天已经答过：直接进今日诊断屏回显，不重复提交、不再出挑战完成屏
    if (hasAnsweredToday()) {
        const record = getRecordForDate(new Date());
        if (record) {
            selectedOptionIndex.value = record.optionIndex;
            todayScore.value = record.score;
        }
        refreshLevelCounts();
        showCompleteAfterDiagnosis.value = false;
        screen.value = "diagnosis";
    }

    nextTick(() => {
        if (screen.value === "answer") maybeShowDailyAnswerGuide();
    });
});

watch([screen, currentQuestion], () => {
    if (screen.value !== "answer" || !currentQuestion.value) return;
    nextTick(() => maybeShowDailyAnswerGuide());
});

// ===== 答题交互（选中只做预览，不落库；点「下一题/跳过此题」才提交） =====
const onOptionClick = (idx: number, opt: GeneratedOption) => {
    if (submitting.value || screen.value !== "answer") return;

    // 选项 A 首次点击：整蛊拦截
    if (idx === 0 && tryTrick()) {
        try { uni.vibrateShort(); } catch {}
        nextTick(() => maybeShowDailyTrickGuide());
        return;
    }

    // 第二次点击 A：归位 → 正常选中
    if (idx === 0) settleTrick();

    // 正常选中（D 选项：逃逸口反馈覆盖）；daily 允许提交前改选
    select(idx, opt.feedback, idx === 3, false);

    // 粒子
    if (idx >= 1 && idx <= 2) spawnParticles(idx);
};

/** 一次性提交每日打卡 + 统计 + 埋点 + 解锁结算，然后进入今日诊断屏 */
function finalizeDaily(optionIdx: number) {
    if (submitting.value) return;
    const q = currentQuestion.value;
    if (!q) return;
    submitting.value = true;

    const score = optionIdx === 3 ? 0 : (q.options[optionIdx]?.score ?? 0);
    selectedOptionIndex.value = optionIdx;
    todayScore.value = score;

    submitDailyRecord(q.id, optionIdx, score);
    // 首页「内耗值 / 今日已答」统计：每日一题单题 0-30 分换算为百分比
    recordAnswerCompletion(Math.round((score / 30) * 100));
    trackDailyAnswer(score, q.sceneName);
    streak.value = getStreak();
    refreshLevelCounts();

    const justUnlocked = checkUnlocks(streak.value);
    if (justUnlocked.length > 0) {
        newUnlockItems.value = justUnlocked.map((u) => ({ name: u.name, icon: u.icon }));
        // 写入存储（屏 3 消费展示；首页不再弹旧 RewardModal）
        try {
            uni.setStorageSync(
                "daily_new_unlocks",
                JSON.stringify(newUnlockItems.value),
            );
        } catch { /* 静默 */ }
    } else {
        newUnlockItems.value = [];
    }

    // 当天首次完成才在诊断屏后出「挑战完成」屏（reward_shown_date 在显示屏 3 时写入）
    let shown = "";
    try {
        shown = uni.getStorageSync("reward_shown_date") || "";
    } catch { /* 静默 */ }
    showCompleteAfterDiagnosis.value = shown !== new Date().toDateString();

    screen.value = "diagnosis";
}

const onNext = () => {
    if (submitting.value) return;
    if (selectedOptionIndex.value === null) {
        uni.showToast({ title: "先选一个选项，或点「跳过此题」", icon: "none" });
        return;
    }
    try { uni.vibrateShort(); } catch {}
    finalizeDaily(selectedOptionIndex.value);
};

/** 跳过此题 = 等同 D「以上都不符合」：0 分、算打卡 */
const onSkip = () => {
    if (submitting.value) return;
    try { uni.vibrateShort(); } catch {}
    select(3, "", true);
    finalizeDaily(3);
};

// ===== 诊断屏：知道了 → 挑战完成屏（当天仅首次） =====
const onKnow = () => {
    try { uni.vibrateShort(); } catch {}
    if (!showCompleteAfterDiagnosis.value) {
        backToHome();
        return;
    }
    // 屏 3 消费 daily_new_unlocks
    try {
        const raw = uni.getStorageSync("daily_new_unlocks");
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                newUnlockItems.value = parsed;
            }
            uni.removeStorageSync("daily_new_unlocks");
        }
    } catch { /* 静默 */ }
    try {
        uni.setStorageSync("reward_shown_date", new Date().toDateString());
    } catch { /* 静默 */ }
    showCompleteAfterDiagnosis.value = false;
    screen.value = "complete";
};

const onRelease = () => {
    try { uni.vibrateShort(); } catch {}
    uni.navigateTo({ url: "/pages/release/index" });
};

const onRetry = () => {
    try { uni.vibrateShort(); } catch {}
    uni.navigateTo({ url: "/pages/quiz/index?sceneId=life" });
};

// ===== 订阅每日提醒 =====
const onSubscribeReminder = async () => {
    const result = await requestDailyReminder();
    subscribeStatus.value = result;
    uni.showToast({ title: subscribeResultMessage(result), icon: "none" });
    if (result === "accepted") {
        registerDailyReminder(streak.value);
    }
};

// ===== 导航 =====
const backToHome = () => {
    try { uni.vibrateShort(); } catch {}
    uni.reLaunch({ url: "/pages/home/index" });
};

const onShare = () => {
    uni.showToast({ title: "点击右上角分享", icon: "none" });
};

onShareAppMessage(() => {
    trackShare("daily");
    const sharePct = Math.round((todayScore.value / 30) * 100);
    return {
        title: `我今天的检测：「${dailyPersona.value.name}」· ${todayScore.value}分——你测过今天的题了吗？`,
        path: `/pages/home/index?shareResult=1&sceneId=${currentQuestion.value?.sceneId ?? ""}&score=${sharePct}`,
    };
});

onShareTimeline(() => {
    trackShare("daily");
    return {
        title: `我今天的检测：「${dailyPersona.value.name}」· ${todayScore.value}分——你测过今天的题了吗？`,
    };
});
</script>

<style>
page {
    background-color: #fff6ea;
}
</style>

<style scoped>
/* ========================================
   每日一题三屏（答题 / 今日诊断 / 挑战完成）
   新设计规范：奶油底 #FFF6EA / 黄 #FFD34E / 粉 #FFB8C8 /
   珊瑚红 #FF6659 / 墨黑 #24201F / 圆角卡 + 2px 描边 + 硬阴影
   ======================================== */
.daily-page {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background-color: #fff6ea;
    color: #24201f;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    box-sizing: border-box;
}
/* 屏 3 奶油黄底 + 淡格纹（linear-gradient + background-size 兼容小程序） */
.daily-page--complete {
    background-color: #fff4d8;
    background-image:
        linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.34) 50%,
            rgba(255, 255, 255, 0) 50%
        ),
        linear-gradient(
            rgba(255, 255, 255, 0.34) 50%,
            rgba(255, 255, 255, 0) 50%
        );
    background-size: 120rpx 120rpx;
}

.daily-main {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
}

/* ── 背景装饰 ── */
.daily-deco {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
}
.deco-top-glow {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 560rpx;
    background: linear-gradient(
        180deg,
        #ffe9b2 0%,
        rgba(255, 233, 178, 0.55) 46%,
        rgba(255, 246, 234, 0) 100%
    );
}
.daily-page--complete .deco-top-glow {
    background: linear-gradient(
        180deg,
        rgba(255, 232, 168, 0.55) 0%,
        rgba(255, 244, 216, 0) 100%
    );
}
.deco-bottom-glow {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 320rpx;
    background: linear-gradient(
        180deg,
        rgba(255, 231, 182, 0) 0%,
        rgba(255, 227, 170, 0.75) 100%
    );
}
.daily-page--complete .deco-bottom-glow {
    background: linear-gradient(
        180deg,
        rgba(255, 227, 190, 0) 0%,
        rgba(255, 214, 190, 0.55) 100%
    );
}

/* 底部云朵 */
.deco-cloud {
    position: absolute;
    bottom: 14rpx;
    width: 240rpx;
    height: 160rpx;
}
.deco-cloud--left {
    left: -44rpx;
}
.deco-cloud--right {
    right: -50rpx;
    transform: scaleX(-1);
}
.cloud-puff,
.cloud-base {
    position: absolute;
    background: #fffdf7;
    box-shadow: 0 4rpx 0 rgba(214, 190, 150, 0.35);
}
.daily-page--complete .cloud-puff,
.daily-page--complete .cloud-base {
    background: #ffe5d9;
    box-shadow: 0 4rpx 0 rgba(230, 180, 160, 0.35);
}
.cloud-puff {
    border-radius: 50%;
}
.puff-1 {
    width: 112rpx;
    height: 104rpx;
    left: 22rpx;
    bottom: 34rpx;
}
.puff-2 {
    width: 96rpx;
    height: 90rpx;
    left: 104rpx;
    bottom: 42rpx;
}
.puff-3 {
    width: 70rpx;
    height: 68rpx;
    left: 60rpx;
    bottom: 72rpx;
}
.cloud-base {
    left: 0;
    bottom: 0;
    width: 240rpx;
    height: 72rpx;
    border-radius: 999rpx;
}

/* ── 屏 1：答题屏 ── */
.ans-screen {
    position: relative;
    z-index: 2;
    flex: 1;
    padding: 8rpx 28rpx 72rpx;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
}
.ans-head {
    position: relative;
    height: 160rpx;
    flex-shrink: 0;
}
.ans-wordmark {
    position: absolute;
    left: 6rpx;
    top: 0;
    width: 404rpx;
    display: block;
}
.ans-card-wrap {
    position: relative;
}
.ans-peek {
    position: absolute;
    right: 0;
    top: -152rpx;
    width: 258rpx;
    height: 183rpx;
    z-index: 4;
    pointer-events: none;
}
.ans-qcard {
    position: relative;
    min-height: 320rpx;
    background: #fffcf5;
    border: 4rpx solid #24201f;
    border-radius: 34rpx;
    box-shadow: 6rpx 8rpx 0 #ead7b7;
    padding: 50rpx 32rpx 38rpx;
    box-sizing: border-box;
}
.ans-qpill {
    position: absolute;
    top: -24rpx;
    left: 26rpx;
    height: 46rpx;
    padding: 0 24rpx;
    display: flex;
    align-items: center;
    background: #ffd34e;
    border: 3rpx solid #24201f;
    border-radius: 999rpx;
    box-shadow: 2rpx 3rpx 0 rgba(36, 32, 31, 0.25);
    box-sizing: border-box;
}
.ans-qpill-text {
    font-size: 24rpx;
    font-weight: 800;
    color: #24201f;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.ans-qtext {
    display: block;
    padding-top: 6rpx;
    font-size: 44rpx;
    font-weight: 800;
    line-height: 1.55;
    color: #24201f;
    letter-spacing: 0.5rpx;
}
.ans-options {
    position: relative;
    margin-top: 26rpx;
}

/* 底部按钮行 */
.ans-actions {
    position: relative;
    z-index: 3;
    margin-top: 30rpx;
    display: flex;
    align-items: center;
    gap: 24rpx;
}
.ans-skip {
    flex: 0 0 auto;
    height: 76rpx;
    padding: 0 30rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    background: #fffdf7;
    border: 3rpx solid rgba(36, 32, 31, 0.26);
    border-radius: 999rpx;
    box-shadow: 0 5rpx 0 rgba(36, 32, 31, 0.08);
    box-sizing: border-box;
}
.ans-skip--pressed {
    transform: translate(2rpx, 3rpx);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.08);
}
.ans-skip-text {
    font-size: 26rpx;
    font-weight: 800;
    color: #4a423c;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.ans-skip-arrow {
    font-size: 24rpx;
    color: #4a423c;
    line-height: 1;
}
.ans-next {
    flex: 1;
    height: 88rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    background: #ffd34e;
    border: 4rpx solid #24201f;
    border-radius: 999rpx;
    box-shadow: 6rpx 6rpx 0 #24201f;
    box-sizing: border-box;
    transition:
        transform 0.12s ease,
        box-shadow 0.12s ease,
        background-color 0.15s ease;
}
.ans-next--pressed {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201f;
    background: #ffca28;
}
.ans-next-text {
    font-size: 34rpx;
    font-weight: 900;
    color: #24201f;
    letter-spacing: 2rpx;
    white-space: nowrap;
}
.ans-next-arrow {
    font-size: 42rpx;
    font-weight: 900;
    color: #24201f;
    line-height: 1;
    margin-top: -4rpx;
}
.ans-next.is-disabled {
    background: #f1e7d4;
    border-color: rgba(36, 32, 31, 0.28);
    box-shadow: 3rpx 3rpx 0 rgba(36, 32, 31, 0.12);
}
.ans-next.is-disabled .ans-next-text,
.ans-next.is-disabled .ans-next-arrow {
    color: #a79b8e;
}

.animate-fade {
    animation: dailyFadeIn 0.35s ease forwards;
}
@keyframes dailyFadeIn {
    from {
        opacity: 0;
        transform: translateY(16rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
