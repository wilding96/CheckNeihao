<template>
    <view class="gq-container" :style="containerStyle">
        <view class="daily-area">
            <!-- 顶部栏 -->
            <view class="dz-top-bar">
                <text class="dz-back" @click="backToHome">← 返回</text>
                <text class="dz-date">{{ dateLabel }}</text>
                <text class="dz-streak" v-if="streak > 1">内耗已连续打卡 {{ streak }} 天</text>
            </view>

            <!-- 题目区（共享答题交互组件） -->
            <view class="dz-block" v-if="currentQuestion && !isDone">
                <!-- 场景标签 -->
                <view class="dz-scene-chip">
                    <text class="dz-scene-text">{{ currentQuestion.sceneShort }} · 今日一题</text>
                </view>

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

            <!-- ★ 答题完成 → 共享结果组件 -->
            <view v-if="isDone" class="daily-result-area animate-fade">
                <!-- 每日诊断卡：洞察 + 毒舌 -->
                <view class="dz-diag-card">
                    <view class="dz-diag-top">
                        <text class="dz-diag-label">今日诊断</text>
                        <text class="dz-diag-scene">{{ currentQuestion?.sceneShort }}</text>
                    </view>
                    <text class="dz-diag-insight">「{{ diagnosisInsight }}」</text>
                    <text v-if="diagnosisRoast" class="dz-diag-roast">{{ diagnosisRoast }}</text>
                </view>

                <ResultSection
                    header-label="今日检测"
                    :header-right="'// 每日一题 · ' + dateLabel"
                    :score="todayScore"
                    :score-mood-class="scoreMoodClass"
                    :score-label="scoreLabel"
                    :is-scored="todayScore > 0"
                    :verdict-title="dailyVerdict"
                    :personal-diagnosis="optionalDiagnosis"
                    :persona-name="dailyPersona.name"
                    :persona-prescription="dailyPersona.prescription"
                    :is-daily="true"
                    :hide-verdict="true"
                >
                    <template #footer>
                        <view v-if="streak > 0" class="rs-streak-bar">
                            <text class="rs-streak-text">精神内耗已连续打卡 {{ streak }} 天</text>
                        </view>
                        <view class="rs-footer">
                            <!-- #ifdef MP-WEIXIN -->
                            <view class="rs-btn rs-btn-subscribe" @click="onSubscribeReminder">
                                <text class="rs-subscribe-bell">🔔</text>
                                <text>{{ subscribeLabel }}</text>
                            </view>
                            <!-- #endif -->
                            <view class="rs-btn rs-btn-back" @click="backToHome">← 返回首页</view>
                            <view class="rs-btn rs-btn-retry" @click="onShare">分享给朋友</view>
                        </view>
                        <view class="dz-tomorrow">
                            <text>明天再来，解锁新的灵魂拷问</text>
                        </view>
                    </template>
                </ResultSection>
            </view>
        </view>

        <!-- ===== 奖励弹窗（共享组件） ===== -->
        <RewardModal
            v-if="showRewardModal"
            :streak="currentStreak"
            :date-label="dateLabel"
            :unlock-items="newUnlockItems"
            :milestones="rewardMilestones"
            @close="dismissReward"
        />
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getDailyQuestion,
    getStreak,
    submitDailyRecord,
    hasAnsweredToday,
    getRecordForDate,
    type GeneratedOption,
    type GeneratedQuestion,
} from "@/composables/use-question-generator";
import { getPersonaByBand } from "@/data/questions";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import { useAnswerInteraction } from "@/composables/use-answer-interaction";
import { installDevTools } from "@/utils/dev-mock";
import {
    requestDailyReminder,
    subscribeResultMessage,
    type SubscribeResult,
} from "@/utils/subscribe-message";
import { registerDailyReminder } from "@/utils/reminder-cloud";
import { SCENE_COLORS, DEFAULT_SCENE_COLOR } from "@/data/scene-colors";
import ResultSection from "@/components/result-section.vue";
import AnswerCard from "@/components/answer-card.vue";
import RewardModal from "@/components/reward-modal.vue";

const { trackPageView, trackDailyAnswer, trackShare } = useAnalytics();
const { checkUnlocks, allMilestones, has: hasUnlock } = useUnlocks();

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
    isLocked,
    particles,
    feedbackEmotionClass,
    tryTrick,
    settleTrick,
    select,
    spawnParticles,
} = useAnswerInteraction(DAILY_D_FEEDBACK);

// ===== 状态 =====
const currentQuestion = ref<GeneratedQuestion | null>(null);
const isDone = ref(false);
const todayScore = ref(0);
const streak = ref(0);
const currentStreak = ref(0);
const showRewardModal = ref(false);
const newUnlockItems = ref<{ name: string; icon: string }[]>([]);
const subscribeStatus = ref<SubscribeResult | "">("");

// 页面背景：随当天题目的场景变色（斜纹水印见样式）
const containerStyle = ref("background-color:#f9f8f6;");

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

const dailyVerdict = computed(() => dailyPersona.value.title);

const scoreMoodClass = computed(() => {
    const s = todayScore.value;
    if (s <= 8) return "score-faded";
    if (s <= 14) return "score-neon";
    return "score-fever";
});

const scoreLabel = computed(() => {
    const s = todayScore.value;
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
    const opt = currentQuestion.value?.options?.[idx];
    return opt?.feedback ?? "";
});

const rewardMilestones = computed(() =>
    allMilestones.map((u) => ({
        key: u.key,
        name: u.name,
        icon: u.icon,
        unlockedAt: u.unlockedAt,
        unlocked: hasUnlock(u.key),
    })),
);

// ===== 奖励弹窗 =====
function dismissReward() {
    showRewardModal.value = false;
    uni.setStorageSync("reward_shown_date", new Date().toDateString());
}

// ===== 初始化 =====
onMounted(() => {
    const q = getDailyQuestion();
    currentQuestion.value = q;
    // 背景色随当天场景（入场 0.6s 平滑过渡）
    const sc = SCENE_COLORS[q.sceneId] ?? DEFAULT_SCENE_COLOR;
    containerStyle.value = `background-color:${sc.base};`;
    streak.value = getStreak();
    currentStreak.value = getStreak();
    trackPageView("daily");

    // H5 开发环境：挂载 __dev 全局工具
    installDevTools();

    // 如果今天已经答过
    if (hasAnsweredToday()) {
        isDone.value = true;
        const record = getRecordForDate(new Date());
        if (record) {
            selectedOptionIndex.value = record.optionIndex;
            todayScore.value = record.score;
        }
    }
});

// ===== 答题交互 =====
const onOptionClick = (idx: number, opt: GeneratedOption) => {
    if (isLocked.value || isDone.value) return;

    // 选项 A 首次点击：整蛊拦截
    if (idx === 0 && tryTrick()) {
        try { uni.vibrateShort(); } catch {}
        return;
    }

    // 第二次点击 A：归位 → 正常选中
    if (idx === 0) settleTrick();

    // 正常选中（D 选项：逃逸口反馈覆盖）
    select(idx, opt.feedback, idx === 3);
    todayScore.value = opt.score;

    // 粒子
    if (idx >= 1 && idx <= 2) spawnParticles(idx);

    // 立即落库 + 埋点 + 解锁结算（防止过渡动画期间退出页面丢记录）
    submitDailyRecord(
        currentQuestion.value?.id ?? "",
        idx,
        opt.score,
    );
    streak.value = getStreak();
    currentStreak.value = getStreak();
    trackDailyAnswer(opt.score, currentQuestion.value?.sceneName ?? "");
    const justUnlocked = checkUnlocks(streak.value);
    if (justUnlocked.length > 0) {
        // 写入存储（首页兜底读取）
        uni.setStorageSync("daily_new_unlocks", JSON.stringify(
            justUnlocked.map(u => ({ name: u.name, icon: u.icon })),
        ));
    }
    newUnlockItems.value = justUnlocked.map(u => ({ name: u.name, icon: u.icon }));

    // 视觉过渡：延迟进入结果态，再弹奖励弹窗
    setTimeout(() => {
        isDone.value = true;
        setTimeout(() => {
            showRewardModal.value = true;
        }, 400);
    }, 1200);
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
    // #ifdef H5
    uni.showToast({ title: "点击右上角分享", icon: "none" });
    // #endif
    // #ifdef MP-WEIXIN
    uni.showToast({ title: "点击右上角分享", icon: "none" });
    // #endif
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
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   每日一题页（页面级）
   答题交互样式在 answer-card 组件内
   ======================================== */
.gq-container {
    padding: 32rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    position: relative;
    /* 斜纹水印：2.5% 透明度暗纹，复刻印刷纹理 */
    background-image: repeating-linear-gradient(
        -45deg,
        rgba(26, 26, 26, 0.025) 0,
        rgba(26, 26, 26, 0.025) 10rpx,
        transparent 10rpx,
        transparent 20rpx
    );
    transition: background-color 0.6s ease;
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

/* 题目区 */
.dz-block {
    position: relative;
}

/* ── 每日诊断卡 ── */
.dz-diag-card {
    background: #1a1a1a;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    padding: 40rpx 36rpx;
    margin-bottom: 32rpx;
}
.dz-diag-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
}
.dz-diag-label {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #ff8a70;
}
.dz-diag-scene {
    font-size: 20rpx;
    color: #888;
    letter-spacing: 2rpx;
}
.dz-diag-insight {
    display: block;
    font-size: 40rpx;
    font-weight: 900;
    color: #f9f8f6;
    letter-spacing: 2rpx;
    line-height: 1.4;
    margin-bottom: 16rpx;
}
.dz-diag-roast {
    display: block;
    font-size: 24rpx;
    color: #aaa;
    line-height: 1.7;
    border-left: 4rpx solid #cc4b37;
    padding-left: 20rpx;
}

/* ── 结果区（共享组件容器） ── */
.daily-result-area {
    display: flex;
    flex-direction: column;
    padding-top: 40rpx;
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
.rs-btn-subscribe {
    background: #1a1a1a;
    color: #f9f8f6;
    border: 2rpx solid #1a1a1a;
    box-shadow: 3rpx 3rpx 0 #cc4b37;
    font-weight: 700;
    letter-spacing: 1rpx;
    gap: 10rpx;
}
.rs-btn-subscribe:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 1rpx 1rpx 0 #cc4b37;
}
.rs-subscribe-bell {
    font-size: 24rpx;
    line-height: 1;
}

.dz-tomorrow {
    font-size: 20rpx;
    color: #bbb;
    letter-spacing: 2rpx;
    padding-top: 8rpx;
    text-align: center;
}

.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
