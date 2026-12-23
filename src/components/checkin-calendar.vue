<template>
    <!-- ===== 日历视图 ===== -->
    <view class="dz-calendar animate-fade">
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

    <!-- 新手漫游引导（一次性） -->
    <GuideTour
        v-model:visible="calendarGuideVisible"
        :steps="calendarGuideSteps"
        storage-key="neihao_guide_calendar_v1"
        :scope="guideScope"
        finish-label="知道啦"
        @finish="calendarGuideVisible = false"
        @skip="calendarGuideVisible = false"
    />
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, getCurrentInstance } from "vue";
import {
    getDailyRecords,
    getRecordForDate,
    getQuestionForDate,
    getDailyVerdict,
} from "@/composables/use-question-generator";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

// ===== 日历状态 =====
const calYear = ref(0);
const calMonth = ref(0);
const todayYear = ref(0);
const todayMonth = ref(0);
const calToday = ref(0);
const weekDays = ["日", "一", "二", "三", "四", "五", "六"];

// ===== 新手漫游引导（一次性） =====
const CALENDAR_GUIDE_KEY = "neihao_guide_calendar_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const calendarGuideVisible = ref(false);
const calendarGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".cal-nav",
        text: "左右箭头切换月份，看看之前哪天打了卡。",
    },
    {
        target: ".cal-grid",
        text: "打过卡的格子有圆点；点一下有记录的日子能看当天详情。",
    },
]);

const pastDetail = ref<{
    dateLabel: string;
    questionText: string;
    optionLetter: string;
    optionLabel: string;
    score: number;
    verdict: string;
} | null>(null);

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

// ===== 初始化 =====
onMounted(() => {
    const now = new Date();
    calYear.value = now.getFullYear();
    calMonth.value = now.getMonth();
    todayYear.value = now.getFullYear();
    todayMonth.value = now.getMonth();
    calToday.value = now.getDate();
    nextTick(() => {
        if (hasSeenGuide(CALENDAR_GUIDE_KEY)) return;
        calendarGuideVisible.value = true;
    });
});
</script>

<style scoped>
/* ===== 日历视图 ===== */
.dz-calendar {
    background: #FFFDF8;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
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
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56rpx;
    height: 56rpx;
    box-sizing: border-box;
    font-size: 28rpx;
    font-weight: 900;
    line-height: 1;
    color: #24201F;
    padding: 0;
    background: #FFFDF8;
    border: 3rpx solid #24201F;
    border-radius: 50%;
    box-shadow: 4rpx 4rpx 0 #24201F;
}
.cal-nav-btn:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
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
    color: #9A8E82;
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
    border-radius: 20rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}
.cal-cell-empty { pointer-events: none; }
.cal-cell-today { border: 3rpx solid #24201F; background: #FFD34E; }
.cal-cell-today .cal-cell-num { font-weight: 900; color: #24201F; }
.cal-cell-future { opacity: 0.2; pointer-events: none; }
.cal-cell-answered { background: rgba(255, 102, 89, 0.06); }
.cal-cell-answered .cal-cell-num { font-weight: 700; }
.cal-cell-num {
    font-size: 28rpx;
    font-weight: 500;
    color: #24201F;
    line-height: 1.3;
}
.cal-cell-dot {
    font-size: 14rpx;
    color: #FF6659;
    line-height: 1;
    margin-top: 2rpx;
}
.cal-legend {
    display: flex;
    justify-content: center;
    gap: 32rpx;
    margin-top: 20rpx;
    padding-top: 20rpx;
    border-top: 1rpx solid rgba(36, 32, 31, 0.12);
}
.cal-legend-item {
    display: flex;
    align-items: center;
    gap: 6rpx;
    font-size: 20rpx;
    color: #6F645C;
}
.cal-legend-dot { font-size: 16rpx; }
.cal-legend-dot.answered { color: #FF6659; }
.cal-legend-dot.today { color: #FFD34E; }
.cal-stats {
    text-align: center;
    font-size: 20rpx;
    color: #8B7F74;
    margin-top: 16rpx;
    letter-spacing: 1rpx;
}

/* ===== 过往记录详情弹窗 ===== */
.cal-detail-overlay {
    position: fixed;
    inset: 0;
    z-index: 999;
    background: rgba(36, 32, 31, 0.55);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: calFadeIn 0.25s ease;
}
.cal-detail-card {
    position: relative;
    background: #FFFDF8;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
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
    top: 20rpx;
    right: 20rpx;
    width: 56rpx;
    height: 56rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    font-size: 26rpx;
    color: #24201F;
    font-weight: 700;
    line-height: 1;
    background: #FFFDF8;
    border: 3rpx solid #24201F;
    border-radius: 50%;
    box-shadow: 4rpx 4rpx 0 #24201F;
}
.cal-detail-close:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.cal-detail-date {
    font-size: 28rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 4rpx;
    text-align: center;
    margin-bottom: 16rpx;
}
.cal-detail-divider {
    width: 60rpx;
    height: 2rpx;
    background: rgba(36, 32, 31, 0.12);
    margin: 20rpx auto;
}
.cal-detail-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #6F645C;
    letter-spacing: 3rpx;
    margin-bottom: 8rpx;
}
.cal-detail-question {
    font-size: 28rpx;
    font-weight: 700;
    line-height: 1.7;
    color: #24201F;
    margin-bottom: 8rpx;
}
.cal-detail-option {
    display: flex;
    align-items: flex-start;
    gap: 12rpx;
    padding: 20rpx 24rpx;
    background: #FFF9F0;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
    margin-top: 8rpx;
}
.cal-detail-opt-letter {
    font-size: 24rpx;
    font-weight: 900;
    color: #24201F;
    flex-shrink: 0;
}
.cal-detail-opt-text {
    font-size: 24rpx;
    font-weight: 500;
    color: #24201F;
    line-height: 1.6;
}
.cal-detail-score {
    font-size: 22rpx;
    font-weight: 700;
    color: #FF6659;
    text-align: center;
    margin: 16rpx 0 4rpx;
}
.cal-detail-verdict {
    font-size: 22rpx;
    font-style: italic;
    color: #6F645C;
    text-align: center;
    line-height: 1.6;
}

/* 通用动效 */
.animate-fade {
    animation: calFadeIn 0.4s ease forwards;
}
@keyframes calFadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
