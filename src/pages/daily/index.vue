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

            <!-- ★ 答题完成 → 共享结果组件 -->
            <view v-if="isDone" class="daily-result-area animate-fade">
                <ResultSection
                    header-label="今日检测"
                    :header-right="'// 每日一题 · ' + dateLabel"
                    :score="todayScore"
                    :score-mood-class="scoreMoodClass"
                    :score-label="scoreLabel"
                    :is-scored="todayScore > 0"
                    :verdict-title="dailyVerdict"
                    :verdict-desc="verdictDesc"
                    :personal-diagnosis="optionalDiagnosis"
                >
                    <template #footer>
                        <view v-if="streak > 0" class="rs-streak-bar">
                            <text class="rs-streak-text">已连续检测 {{ streak }} 天</text>
                        </view>
                        <view class="rs-footer">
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

        <!-- ===== 打卡日历 展开/收起 ===== -->
        <view class="dz-cal-toggle" @click="showCalendar = !showCalendar">
            <text class="dz-cal-toggle-icon">📅</text>
            <text class="dz-cal-toggle-label">{{ showCalendar ? '收起日历' : '查看打卡日历' }}</text>
            <text class="dz-cal-toggle-arrow" :class="{ open: showCalendar }">▼</text>
        </view>

        <!-- ===== 日历视图 ===== -->
        <view v-if="showCalendar" class="dz-calendar animate-fade">
            <view class="cal-nav">
                <text class="cal-nav-btn" @click="prevMonth">←</text>
                <text class="cal-nav-title">{{ calYear }}年{{ calMonth + 1 }}月</text>
                <text class="cal-nav-btn" @click="nextMonth">→</text>
            </view>
            <view class="cal-weekdays">
                <view v-for="w in weekDays" :key="w" class="cal-weekday">{{ w }}</view>
            </view>
            <view class="cal-grid">
                <view
                    v-for="(day, di) in calCells"
                    :key="di"
                    class="cal-cell"
                    :class="{
                        'cal-cell-empty': day === null,
                        'cal-cell-today': day === calToday && calYear === todayYear && calMonth === todayMonth,
                        'cal-cell-answered': day !== null && isAnswered(calYear, calMonth, day),
                        'cal-cell-future': day !== null && isFuture(calYear, calMonth, day),
                    }"
                    @click="day !== null && !isFuture(calYear, calMonth, day) && onDateTap(calYear, calMonth, day)"
                >
                    <text v-if="day !== null" class="cal-cell-num">{{ day }}</text>
                    <text v-if="day !== null && isAnswered(calYear, calMonth, day)" class="cal-cell-dot">●</text>
                </view>
            </view>
            <view class="cal-legend">
                <view class="cal-legend-item">
                    <text class="cal-legend-dot answered">●</text>
                    <text>已打卡</text>
                </view>
                <view class="cal-legend-item">
                    <text class="cal-legend-dot today">○</text>
                    <text>今天</text>
                </view>
            </view>
            <view v-if="monthStats" class="cal-stats">
                <text>本月打卡 {{ monthStats.answered }} / {{ monthStats.total }} 天</text>
            </view>
        </view>

        <!-- ===== 过往记录详情弹窗 ===== -->
        <view v-if="pastDetail" class="cal-detail-overlay" @click="pastDetail = null">
            <view class="cal-detail-card" @click.stop>
                <text class="cal-detail-close" @click="pastDetail = null">✕</text>
                <text class="cal-detail-date">{{ pastDetail.dateLabel }}</text>
                <view class="cal-detail-divider"></view>
                <text class="cal-detail-label">那天的题</text>
                <text class="cal-detail-question">{{ pastDetail.questionText }}</text>
                <view class="cal-detail-divider"></view>
                <text class="cal-detail-label">你的选择</text>
                <view class="cal-detail-option">
                    <text class="cal-detail-opt-letter">{{ pastDetail.optionLetter }}</text>
                    <text class="cal-detail-opt-text">{{ pastDetail.optionLabel }}</text>
                </view>
                <text class="cal-detail-score">得分 {{ pastDetail.score }}</text>
                <text class="cal-detail-verdict">{{ pastDetail.verdict }}</text>
            </view>
        </view>

        <!-- ===== 奖励弹窗 ===== -->
        <view v-if="showRewardModal" class="reward-overlay" @click="dismissReward">
            <view class="reward-card" @click.stop>
                <view class="reward-ribbon"></view>
                <view class="reward-ribbon-shadow"></view>
                <view class="reward-seal">
                    <text class="reward-seal-text">打卡</text>
                    <text class="reward-seal-text">成功</text>
                </view>
                <view class="reward-streak-hero">
                    <text class="reward-streak-num">{{ currentStreak }}</text>
                    <text class="reward-streak-unit">天</text>
                </view>
                <text class="reward-streak-label">连续打卡</text>
                <text class="reward-date">{{ dateLabel }}</text>
                <view v-if="newUnlockItems.length > 0" class="reward-unlock-section">
                    <view class="reward-divider"></view>
                    <text class="reward-section-label">✦ 解锁新奖励</text>
                    <view class="reward-unlock-list">
                        <view v-for="(item, ri) in newUnlockItems" :key="ri" class="reward-unlock-chip">
                            <text class="reward-unlock-chip-icon">{{ item.icon }}</text>
                            <text class="reward-unlock-chip-name">{{ item.name }}</text>
                        </view>
                    </view>
                </view>
                <view v-if="rewardNextMile" class="reward-milestone">
                    <view class="reward-divider"></view>
                    <view class="reward-mile-track">
                        <view class="reward-mile-fill" :style="{ width: rewardNextMile.percent + '%' }"></view>
                    </view>
                    <text class="reward-mile-label">再 <text class="reward-mile-num">{{ rewardNextMile.remaining }}</text> 天解锁「{{ rewardNextMile.name }}」</text>
                </view>
                <view class="reward-dots">
                    <view v-for="(_, di) in 6" :key="di" class="reward-dot" :style="{ '--i': di }"></view>
                </view>
                <view class="reward-btn" @click="dismissReward">知道了</view>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getDailyQuestion,
    getDailyVerdict,
    getStreak,
    submitDailyRecord,
    hasAnsweredToday,
    getDailyRecords,
    getQuestionForDate,
    getRecordForDate,
    type GeneratedOption,
    type GeneratedQuestion,
} from "@/composables/use-question-generator";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import { installDevTools } from "@/utils/dev-mock";
import ResultSection from "@/components/result-section.vue";

const { trackPageView, trackDailyAnswer, trackShare } = useAnalytics();
const { checkUnlocks, allMilestones } = useUnlocks();

// ===== 状态 =====
const currentQuestion = ref<GeneratedQuestion | null>(null);
const selectedOptionIndex = ref<number | null>(null);
const systemFeedback = ref("");
const isDone = ref(false);
const todayScore = ref(0);
const streak = ref(0);
const currentStreak = ref(0);
const showRewardModal = ref(false);
const newUnlockItems = ref<{ name: string; icon: string }[]>([]);
const showCalendar = ref(false);
const pastDetail = ref<{
    dateLabel: string;
    questionText: string;
    optionLetter: string;
    optionLabel: string;
    score: number;
    verdict: string;
} | null>(null);
let dFeedbackIndex = 0;

// 日历状态
const calYear = ref(0);
const calMonth = ref(0);
const todayYear = ref(0);
const todayMonth = ref(0);
const calToday = ref(0);
const weekDays = ["日", "一", "二", "三", "四", "五", "六"];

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

const rewardNextMile = computed(() => {
    if (currentStreak.value <= 0) return null;
    const next = allMilestones.find((u) => u.unlockedAt > currentStreak.value);
    if (!next) return null;
    return {
        name: next.name,
        remaining: next.unlockedAt - currentStreak.value,
        percent: Math.min(100, Math.round((currentStreak.value / next.unlockedAt) * 100)),
    };
});

const calCells = computed(() => {
    const firstDay = new Date(calYear.value, calMonth.value, 1).getDay();
    const daysInMonth = new Date(calYear.value, calMonth.value + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
});

const monthStats = computed(() => {
    const records = getDailyRecords().filter((r) => r.answered);
    let answered = 0;
    const total = new Date(calYear.value, calMonth.value + 1, 0).getDate();
    for (const r of records) {
        const d = new Date(r.date);
        if (d.getFullYear() === calYear.value && d.getMonth() === calMonth.value) {
            answered++;
        }
    }
    return { answered, total };
});

const feedbackEmotionClass = computed(() => {
    if (clickAttempt.value === 1) return "fb-fled";
    if (selectedOptionIndex.value === null) return "";
    if (selectedOptionIndex.value === 0) return "fb-high";
    if (selectedOptionIndex.value === 1) return "fb-cool";
    return "fb-clear";
});

// ===== 日历方法 =====
function isAnswered(year: number, month: number, day: number): boolean {
    const d = new Date(year, month, day);
    const dateStr = d.toDateString();
    return getDailyRecords().some((r) => r.answered && r.date === dateStr);
}
function isFuture(year: number, month: number, day: number): boolean {
    const today = new Date();
    const target = new Date(year, month, day);
    target.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    return target > today;
}
function onDateTap(year: number, month: number, day: number) {
    const d = new Date(year, month, day);
    const record = getRecordForDate(d);
    if (!record) return;
    const q = getQuestionForDate(d);
    const opt = q.options[record.optionIndex];
    pastDetail.value = {
        dateLabel: `${year}年${month + 1}月${day}日`,
        questionText: q.title,
        optionLetter: opt?.letter ?? "—",
        optionLabel: opt?.label ?? "—",
        score: record.score,
        verdict: getDailyVerdict(q, record.optionIndex),
    };
}
function prevMonth() {
    if (calMonth.value === 0) { calYear.value--; calMonth.value = 11; }
    else { calMonth.value--; }
}
function nextMonth() {
    if (calMonth.value === 11) { calYear.value++; calMonth.value = 0; }
    else { calMonth.value++; }
}

// ===== 奖励弹窗 =====
function dismissReward() {
    showRewardModal.value = false;
    uni.setStorageSync("reward_shown_date", new Date().toDateString());
}

// ===== 初始化 =====
onMounted(() => {
    const q = getDailyQuestion();
    currentQuestion.value = q;
    streak.value = getStreak();
    currentStreak.value = getStreak();
    trackPageView("daily");

    // H5 开发环境：挂载 __dev 全局工具
    installDevTools();

    // 初始化日历
    const now = new Date();
    calYear.value = now.getFullYear();
    calMonth.value = now.getMonth();
    todayYear.value = now.getFullYear();
    todayMonth.value = now.getMonth();
    calToday.value = now.getDate();

    // 如果今天已经答过
    if (hasAnsweredToday()) {
        isDone.value = true;
        const record = getRecordForDate(now);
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
        currentStreak.value = getStreak();
        isDone.value = true;

        // 埋点 + 签到奖励
        trackDailyAnswer(opt.score, currentQuestion.value?.sceneName ?? "");
        const justUnlocked = checkUnlocks(streak.value);
        if (justUnlocked.length > 0) {
            // 写入存储（首页兜底读取）
            uni.setStorageSync("daily_new_unlocks", JSON.stringify(
                justUnlocked.map(u => ({ name: u.name, icon: u.icon })),
            ));
        }
        // 弹出奖励弹窗
        newUnlockItems.value = justUnlocked.map(u => ({ name: u.name, icon: u.icon }));
        setTimeout(() => {
            showRewardModal.value = true;
        }, 400);
    }, 1200);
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
    return {
        title: `今天的内耗检测：${todayScore.value}分 · ${dailyVerdict.value}`,
        path: "/pages/home/index?shareResult=1",
    };
});

onShareTimeline(() => {
    trackShare("daily");
    return {
        title: `今天的内耗检测：${todayScore.value}分 · ${dailyVerdict.value}`,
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
   每日一题页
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

/* ===== 打卡日历切换按钮 ===== */
.dz-cal-toggle {
    display: flex;
    align-items: center;
    gap: 12rpx;
    padding: 24rpx 8rpx;
    margin-top: 20rpx;
    border-top: 2rpx solid #e8e6e2;
    cursor: pointer;
}
.dz-cal-toggle-icon { font-size: 28rpx; }
.dz-cal-toggle-label {
    font-size: 24rpx;
    font-weight: 500;
    color: #666;
    letter-spacing: 2rpx;
    flex: 1;
}
.dz-cal-toggle-arrow {
    font-size: 20rpx;
    color: #bbb;
    transition: transform 0.25s ease;
}
.dz-cal-toggle-arrow.open { transform: rotate(180deg); }

/* ===== 日历视图 ===== */
.dz-calendar {
    background: #fff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    padding: 32rpx 28rpx 28rpx;
    margin-top: 16rpx;
}
.cal-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24rpx;
}
.cal-nav-btn {
    font-size: 32rpx;
    font-weight: 700;
    color: #1a1a1a;
    padding: 8rpx 16rpx;
}
.cal-nav-btn:active { opacity: 0.4; }
.cal-nav-title {
    font-size: 28rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
}
.cal-weekdays {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    margin-bottom: 12rpx;
}
.cal-weekday {
    font-size: 20rpx;
    font-weight: 700;
    color: #bbb;
    letter-spacing: 1rpx;
    padding: 8rpx 0;
}
.cal-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    gap: 4rpx;
}
.cal-cell {
    position: relative;
    padding: 10rpx 0;
    min-height: 68rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}
.cal-cell-empty { pointer-events: none; }
.cal-cell-today { border: 2rpx solid #cc4b37; }
.cal-cell-today .cal-cell-num { font-weight: 900; color: #cc4b37; }
.cal-cell-future { opacity: 0.2; pointer-events: none; }
.cal-cell-answered { background: rgba(204, 75, 55, 0.06); }
.cal-cell-answered .cal-cell-num { font-weight: 700; }
.cal-cell-num {
    font-size: 28rpx;
    font-weight: 500;
    color: #1a1a1a;
    line-height: 1.3;
}
.cal-cell-dot {
    font-size: 14rpx;
    color: #cc4b37;
    line-height: 1;
    margin-top: 2rpx;
}
.cal-legend {
    display: flex;
    justify-content: center;
    gap: 32rpx;
    margin-top: 20rpx;
    padding-top: 20rpx;
    border-top: 1rpx solid #eee;
}
.cal-legend-item {
    display: flex;
    align-items: center;
    gap: 6rpx;
    font-size: 20rpx;
    color: #999;
}
.cal-legend-dot { font-size: 16rpx; }
.cal-legend-dot.answered { color: #cc4b37; }
.cal-legend-dot.today { color: #cc4b37; }
.cal-stats {
    text-align: center;
    font-size: 20rpx;
    color: #bbb;
    margin-top: 16rpx;
    letter-spacing: 1rpx;
}

/* ===== 过往记录详情弹窗 ===== */
.cal-detail-overlay {
    position: fixed;
    inset: 0;
    z-index: 999;
    background: rgba(0, 0, 0, 0.55);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: fadeIn 0.25s ease;
}
.cal-detail-card {
    position: relative;
    background: #f9f8f6;
    border: 3rpx solid #1a1a1a;
    box-shadow: 8rpx 8rpx 0 #1a1a1a;
    padding: 48rpx 40rpx 40rpx;
    width: 100%;
    max-width: 600rpx;
    max-height: 80vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
}
.cal-detail-close {
    position: absolute;
    top: 24rpx;
    right: 24rpx;
    font-size: 32rpx;
    color: #bbb;
    font-weight: 300;
}
.cal-detail-close:active { color: #1a1a1a; }
.cal-detail-date {
    font-size: 28rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 4rpx;
    text-align: center;
    margin-bottom: 16rpx;
}
.cal-detail-divider {
    width: 60rpx;
    height: 2rpx;
    background: #ddd;
    margin: 20rpx auto;
}
.cal-detail-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 3rpx;
    margin-bottom: 8rpx;
}
.cal-detail-question {
    font-size: 28rpx;
    font-weight: 700;
    line-height: 1.7;
    color: #1a1a1a;
    margin-bottom: 8rpx;
}
.cal-detail-option {
    display: flex;
    align-items: flex-start;
    gap: 12rpx;
    padding: 20rpx 24rpx;
    background: #fff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 3rpx 3rpx 0 #1a1a1a;
    margin-top: 8rpx;
}
.cal-detail-opt-letter {
    font-size: 24rpx;
    font-weight: 900;
    color: #1a1a1a;
    flex-shrink: 0;
}
.cal-detail-opt-text {
    font-size: 24rpx;
    font-weight: 500;
    color: #1a1a1a;
    line-height: 1.6;
}
.cal-detail-score {
    font-size: 22rpx;
    font-weight: 700;
    color: #cc4b37;
    text-align: center;
    margin: 16rpx 0 4rpx;
}
.cal-detail-verdict {
    font-size: 22rpx;
    font-style: italic;
    color: #888;
    text-align: center;
    line-height: 1.6;
}

/* ===== 奖励弹窗 ===== */
.reward-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: fadeIn 0.35s ease;
}
.reward-card {
    position: relative;
    background: #f9f8f6;
    border: 3rpx solid #1a1a1a;
    box-shadow: 10rpx 10rpx 0 rgba(204, 75, 55, 0.85);
    padding: 60rpx 40rpx 44rpx;
    width: 100%;
    max-width: 560rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
}
.reward-ribbon {
    position: absolute;
    top: 0;
    left: -20rpx;
    right: -20rpx;
    height: 10rpx;
    background: repeating-linear-gradient(
        90deg, #1a1a1a 0, #1a1a1a 16rpx,
        #cc4b37 16rpx, #cc4b37 24rpx,
        #f9f8f6 24rpx, #f9f8f6 32rpx
    );
}
.reward-ribbon-shadow {
    position: absolute;
    top: 10rpx;
    left: 0;
    right: 0;
    height: 1rpx;
    background: rgba(0, 0, 0, 0.06);
}
.reward-seal {
    margin-top: 8rpx;
    width: 104rpx;
    height: 104rpx;
    border: 4rpx solid #cc4b37;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    transform: rotate(-8deg);
    background: rgba(204, 75, 55, 0.04);
    box-shadow: inset 0 0 0 4rpx rgba(204, 75, 55, 0.08);
    margin-bottom: 24rpx;
}
.reward-seal-text {
    font-size: 26rpx;
    font-weight: 900;
    color: #cc4b37;
    letter-spacing: 4rpx;
    line-height: 1.3;
}
.reward-streak-hero { display: flex; align-items: baseline; gap: 8rpx; }
.reward-streak-num { font-size: 100rpx; font-weight: 900; color: #1a1a1a; line-height: 1; letter-spacing: -4rpx; }
.reward-streak-unit { font-size: 36rpx; font-weight: 700; color: #666; }
.reward-streak-label { font-size: 22rpx; font-weight: 700; color: #999; letter-spacing: 6rpx; margin-top: 4rpx; }
.reward-date { font-size: 20rpx; color: #bbb; margin-top: 6rpx; }
.reward-divider { width: 80rpx; height: 2rpx; background: #ddd; margin: 24rpx 0 20rpx; }
.reward-unlock-section { display: flex; flex-direction: column; align-items: center; width: 100%; }
.reward-section-label { font-size: 20rpx; font-weight: 700; color: #cc4b37; letter-spacing: 3rpx; margin-bottom: 14rpx; }
.reward-unlock-list { display: flex; flex-direction: column; gap: 10rpx; width: 100%; }
.reward-unlock-chip {
    display: flex; align-items: center; justify-content: center; gap: 12rpx;
    padding: 16rpx 28rpx; border: 2rpx solid #1a1a1a; background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.reward-unlock-chip-icon { font-size: 28rpx; }
.reward-unlock-chip-name { font-size: 26rpx; font-weight: 700; color: #1a1a1a; letter-spacing: 2rpx; }
.reward-milestone { display: flex; flex-direction: column; align-items: center; width: 100%; }
.reward-mile-track { width: 75%; height: 8rpx; background: #e8e6e2; border-radius: 4rpx; overflow: hidden; margin-bottom: 12rpx; }
.reward-mile-fill { height: 100%; background: #1a1a1a; border-radius: 4rpx; transition: width 0.8s ease; }
.reward-mile-label { font-size: 20rpx; color: #999; letter-spacing: 1rpx; text-align: center; line-height: 1.6; }
.reward-mile-num { font-weight: 900; color: #cc4b37; }
.reward-dots { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.reward-dot {
    position: absolute; width: 6rpx; height: 6rpx; background: #cc4b37; border-radius: 50%;
    opacity: 0; animation: rewardDotFloat 3s ease-in-out infinite;
    animation-delay: calc(var(--i) * 0.5s);
    left: calc(15% + var(--i) * 14%); top: calc(20% + var(--i) * 10%);
}
@keyframes rewardDotFloat {
    0%, 100% { opacity: 0; transform: translateY(0); }
    20% { opacity: 0.5; }
    50% { opacity: 0.15; transform: translateY(-20rpx); }
    80% { opacity: 0.3; }
}
.reward-btn {
    margin-top: 32rpx; border: 2rpx solid #1a1a1a; padding: 20rpx 64rpx;
    font-size: 24rpx; font-weight: 700; letter-spacing: 4rpx;
    background: #1a1a1a; color: #f9f8f6; box-shadow: 4rpx 4rpx 0 #cc4b37;
    transition: transform 0.1s, box-shadow 0.1s;
}
.reward-btn:active { transform: translate(2rpx, 2rpx); box-shadow: 2rpx 2rpx 0 #cc4b37; }
</style>
