<template>
    <view class="gq-container">
        <!-- ===== 品牌头 ===== -->
        <view class="gq-header">
            <view class="brand-box">
                <text class="brand-title">NEI HAO</text>
                <text class="brand-sub">内耗检测器 // 赛博解压工具</text>
            </view>
            <view class="tag-badge">纯属娱乐</view>
        </view>

        <!-- ===== 首次访问引导浮层 ===== -->
        <view v-if="showOnboarding" class="onboard-overlay" @click="dismissOnboarding">
            <view class="onboard-card" @click.stop>
                <view class="onboard-header">
                    <text class="onboard-title">小提示</text>
                    <text class="onboard-sub">内耗检测器使用指南</text>
                </view>
                <view class="onboard-steps">
                    <view class="onboard-step">
                        <view class="onboard-step-num">1</view>
                        <view class="onboard-step-body">
                            <text class="onboard-step-title">选中一个场景</text>
                            <text class="onboard-step-desc">职场、学习、家庭、生活、恋爱等 — 多 个场景任选</text>
                        </view>
                    </view>
                    <view class="onboard-step">
                        <view class="onboard-step-num">2</view>
                        <view class="onboard-step-body">
                            <text class="onboard-step-title">认真（或不认真）答题</text>
                            <text class="onboard-step-desc">选 A 可能会被触发彩蛋，再点一下才算数</text>
                        </view>
                    </view>
                    <view class="onboard-step">
                        <view class="onboard-step-num">3</view>
                        <view class="onboard-step-body">
                            <text class="onboard-step-title">释放内耗按钮</text>
                            <text class="onboard-step-desc">如果你有内耗，通过不同的玩法释放不开心</text>
                        </view>
                    </view>
                </view>
                <view class="onboard-cta" @click="dismissOnboarding">
                    <text>OK，开始检测</text>
                </view>
            </view>
        </view>

        <!-- ===== 打卡奖励弹窗 ===== -->
        <view v-if="showRewardModal" class="reward-overlay" @click="dismissReward">
            <view class="reward-card" @click.stop>
                <!-- 顶部装饰角标 -->
                <view class="reward-ribbon"></view>
                <view class="reward-ribbon-shadow"></view>

                <!-- 印章 -->
                <view class="reward-seal">
                    <text class="reward-seal-text">打卡</text>
                    <text class="reward-seal-text">成功</text>
                </view>

                <!-- 连续天数大数字 -->
                <view class="reward-streak-hero">
                    <text class="reward-streak-num">{{ streak }}</text>
                    <text class="reward-streak-unit">天</text>
                </view>
                <text class="reward-streak-label">连续打卡</text>

                <!-- 日期标注 -->
                <text class="reward-date">{{ todayDateLabel }}</text>

                <!-- 解锁奖励 -->
                <view v-if="newUnlockItems.length > 0" class="reward-unlock-section">
                    <view class="reward-divider"></view>
                    <text class="reward-section-label">✦ 解锁新奖励</text>
                    <view class="reward-unlock-list">
                        <view
                            v-for="(item, ri) in newUnlockItems"
                            :key="ri"
                            class="reward-unlock-chip"
                        >
                            <text class="reward-unlock-chip-icon">{{ item.icon }}</text>
                            <text class="reward-unlock-chip-name">{{ item.name }}</text>
                        </view>
                    </view>
                </view>

                <!-- 下一里程碑 -->
                <view v-if="rewardNextMile" class="reward-milestone">
                    <view class="reward-divider"></view>
                    <view class="reward-mile-track">
                        <view class="reward-mile-fill" :style="{ width: rewardNextMile.percent + '%' }"></view>
                    </view>
                    <text class="reward-mile-label">
                        再打卡 <text class="reward-mile-num">{{ rewardNextMile.remaining }}</text> 天解锁「{{ rewardNextMile.name }}」
                    </text>
                </view>

                <!-- 装饰光点 -->
                <view class="reward-dots">
                    <view v-for="(_, di) in 6" :key="di" class="reward-dot" :style="{ '--i': di }"></view>
                </view>

                <view class="reward-btn" @click="dismissReward">知道了</view>
            </view>
        </view>

        <!-- ========== 首页 ========== -->
        <view class="home-area animate-fade">
            <view class="hero-block">
                <view class="hero-eyebrow">
                    <text class="hero-dot"></text>
                    <text>纯娱乐 · 赛博自检</text>
                </view>
                <view class="hero-duo">
                    <view class="hero-duo-lines">
                        <text class="hero-line1">{{ heroLine1 }}</text>
                        <text class="hero-line2">{{ heroLine2 }}</text>
                    </view>
                    <text class="hero-line-bigq">?</text>
                </view>
            </view>

            <!-- ★ 每日一题入口（强化版） -->
            <view
                class="daily-entry"
                :class="{ 'daily-unanswered': !hasAnswered, 'daily-answered': hasAnswered }"
                @click="goDaily"
            >
                <!-- 未答红点 -->
                <view v-if="!hasAnswered" class="daily-reddot">
                    <view class="daily-reddot-inner"></view>
                </view>
                <!-- 已角标 -->
                <view class="daily-corner">
                    <text class="daily-corner-icon" :class="{ 'is-done': hasAnswered }">{{
                        hasAnswered ? '✓' : '✦'
                    }}</text>
                </view>
                <view
                    v-for="(sp, si) in sparkles"
                    :key="si"
                    class="daily-spark"
                    :style="sp.style"
                >{{ sp.char }}</view>
                <view class="daily-left">
                    <view class="daily-accent" :class="{ 'is-done': hasAnswered }"></view>
                    <view class="daily-main">
                        <text class="daily-label">每日一题</text>
                        <text class="daily-sub">{{ hasAnswered ? '今日已测 ✓' : '今天也没放过自己' }}</text>
                    </view>
                </view>
                <view class="daily-right">
                    <text class="daily-streak">{{ streakText }}</text>
                    <!-- 连续天数小标签 -->
                    <text v-if="streak > 0" class="daily-fire">已释放 {{ streak }}🔥</text>
                </view>
            </view>

            <!-- 签到里程碑进度 -->
            <view v-if="streak > 0 && milestoneInfo" class="mileage-bar">
                <view class="mileage-track">
                    <view
                        class="mileage-fill"
                        :style="{ width: milestoneInfo.percent + '%' }"
                    ></view>
                </view>
                <text class="mileage-label">再 {{ milestoneInfo.target - milestoneInfo.current }} 天解锁「{{ milestoneInfo.name }}」</text>
            </view>

            <view class="scene-grid">
                <view
                    v-for="scene in sceneListShuffled"
                    :key="scene.id"
                    class="scene-card"
                    :class="'scene-card-' + scene.id"
                    @click="startScene(scene.id)"
                >
                    <view class="scene-card-body">
                        <text class="scene-card-eyebrow">{{
                            scene.eyebrow
                        }}</text>
                        <text class="scene-card-name">{{ scene.name }}</text>
                        <text class="scene-card-tagline">{{
                            scene.tagline
                        }}</text>
                    </view>
                    <text class="scene-card-arrow">→</text>
                </view>
            </view>

            <view
                class="random-card"
                :class="isMixUnlocked ? '' : 'random-card-disabled'"
                @click="onMixClick"
            >
                <view class="random-badge">MIX</view>
                <text class="random-label">随机抽查 · 综合命题混合出题</text>
                <text class="random-tag">{{ isMixUnlocked ? 'MIX 模式' : '敬请期待' }}</text>
            </view>

            <view class="home-footnote">
                <text>仅供截图发朋友圈装酷 · 不构成任何心理诊断</text>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import sceneList from "@/data/questions.json";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getStreak,
    getLongestStreak,
    hasAnsweredToday,
} from "@/composables/use-question-generator";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";

const { trackPageView, trackSceneSelect, trackShare } = useAnalytics();
const { allMilestones, has: hasUnlock } = useUnlocks();
const isMixUnlocked = computed(() => hasUnlock("mix-mode"));

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    [key: string]: any;
}

// 首页 Hero 区随机文案（冷幽默反讽风·内耗疑问句）
const heroPhrases: { l1: string; l2: string }[] = [
    { l1: "晚上不会又", l2: "要加班吧" },
    { l1: "什么时", l2: "候发工资" },
    { l1: "我是不是", l2: "回错消息了" },
    { l1: "领导刚才那", l2: "句话什么意思" },
    { l1: "余额还够", l2: "撑到月底吗" },
    { l1: "刚才那个", l2: "消息我回什么" },
    { l1: "我是不是", l2: "说错话了" },
    { l1: "别人是不是", l2: "觉得我很蠢" },
    { l1: "再这样下去", l2: "怎么办" },
    { l1: "周末到底有", l2: "没有自己的时间" },
    { l1: "我是不是该", l2: "换个活法了" },
    { l1: "刚才他看了我", l2: "那一眼什么意思" },
    { l1: "这活真做", l2: "不完了吧" },
    { l1: "房租马", l2: "上要交了" },
    { l1: "我这样", l2: "正常吗" },
];

const heroLine1 = ref("今天又在");
const heroLine2 = ref("烦什么");

onLoad(() => {
    const pick = heroPhrases[Math.floor(Math.random() * heroPhrases.length)];
    heroLine1.value = pick.l1;
    heroLine2.value = pick.l2;
    trackPageView("home");
});
// Fisher-Yates 洗牌
const shuffle = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

const sceneListShuffled = shuffle(sceneList as Scene[]);

onShareAppMessage(() => {
    trackShare("home");
    return {
        title: "今天又在烦什么？来测测你的精神内耗值",
        path: "/pages/home/index",
    };
});

onShareTimeline(() => {
    trackShare("home");
    return {
        title: "今天又在烦什么？来测测你的精神内耗值",
    };
});

// ===== 首次访问引导 =====
const showOnboarding = ref(false);

function checkFirstVisit() {
    try {
        const visited = uni.getStorageSync("has_visited");
        if (!visited) {
            showOnboarding.value = true;
            uni.setStorageSync("has_visited", "true");
        }
    } catch {
        // 静默
    }
}

function dismissOnboarding() {
    showOnboarding.value = false;
}

// ===== 打卡奖励弹窗 =====

const showRewardModal = ref(false);
const newUnlockItems = ref<{ name: string; icon: string }[]>([]);

const todayDateLabel = computed(() => {
    const d = new Date();
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
});

const rewardNextMile = computed(() => {
    if (streak.value <= 0) return null;
    const next = allMilestones.find((u) => u.unlockedAt > streak.value);
    if (!next) return null;
    return {
        name: next.name,
        remaining: next.unlockedAt - streak.value,
        percent: Math.min(100, Math.round((streak.value / next.unlockedAt) * 100)),
    };
});

function checkPendingReward() {
    try {
        const today = new Date().toDateString();
        const shown = uni.getStorageSync("reward_shown_date");
        if (shown === today) return;
        if (!hasAnsweredToday()) return;

        // 读取新解锁奖励（每日页写入的）
        try {
            const raw = uni.getStorageSync("daily_new_unlocks");
            if (raw) {
                newUnlockItems.value = JSON.parse(raw);
                uni.removeStorageSync("daily_new_unlocks");
            }
        } catch { newUnlockItems.value = []; }

        showRewardModal.value = true;
        uni.setStorageSync("reward_shown_date", today);
    } catch {
        /* 静默 */
    }
}

function dismissReward() {
    showRewardModal.value = false;
}

// ===== 场景选择 =====
const startScene = (id: string) => {
    trackSceneSelect(id);
    uni.navigateTo({
        url: "/pages/quiz/index?sceneId=" + id,
    });
};

const onMixClick = () => {
    if (isMixUnlocked.value) {
        uni.navigateTo({ url: "/pages/quiz/index?sceneId=mix" });
    } else {
        uni.showToast({ title: "连续打卡14天解锁", icon: "none" });
    }
};

// ===== 每日一题 =====
const streak = ref(0);
const longestStreak = ref(0);
const hasAnswered = ref(false);

const streakText = computed(() => {
    if (hasAnswered.value) return "今日已打卡";
    return "今日待打卡";
});

const milestoneInfo = computed(() => {
    if (streak.value <= 0) return null;
    const next = allMilestones.find(u => u.unlockedAt > streak.value);
    if (!next) return null;
    return {
        name: next.name,
        current: streak.value,
        target: next.unlockedAt,
        percent: Math.min(100, Math.round((streak.value / next.unlockedAt) * 100)),
    };
});

interface Spark {
    char: string;
    style: Record<string, string>;
}

function randomBetween(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

const sparkChars = ["✦", "✧", "·", "⋆", "∗"];
const sparkles: Spark[] = Array.from({ length: 6 }, () => {
    const left = randomBetween(220, 560);
    const top = randomBetween(4, 80);
    const size = randomBetween(14, 24);
    const delay = Math.random() * 2.5;
    return {
        char: sparkChars[Math.floor(Math.random() * sparkChars.length)],
        style: {
            left: `${left}rpx`,
            top: `${top}rpx`,
            fontSize: `${size}rpx`,
            animationDelay: `${delay}s`,
        },
    };
});

onMounted(() => {
    streak.value = getStreak();
    longestStreak.value = getLongestStreak();
    hasAnswered.value = hasAnsweredToday();
    checkFirstVisit();
    checkPendingReward();
});

const goDaily = () => {
    uni.navigateTo({
        url: "/pages/daily/index",
    });
};

</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   GQ 赛博印刷设计系统
   ======================================== */

/* ===== 容器 ===== */
.gq-container {
    padding: 40rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* ===== 品牌头 ===== */
.gq-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-bottom: 2rpx solid #1a1a1a;
    padding-bottom: 20rpx;
    margin-bottom: 56rpx;
}
.brand-title {
    font-size: 52rpx;
    font-weight: 900;
    letter-spacing: 6rpx;
    line-height: 1;
}
.brand-sub {
    font-size: 20rpx;
    color: #9a9a9a;
    font-weight: 500;
    margin-top: 8rpx;
    display: block;
    letter-spacing: 1rpx;
}
.tag-badge {
    color: #1a1a1a;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    flex-shrink: 0;
    border: 2rpx solid #1a1a1a;
    padding: 6rpx 16rpx;
}

/* ========================================
   首页
   ======================================== */
.home-area {
    display: flex;
    flex-direction: column;
}

/* Hero 区 */
.hero-block {
    margin-bottom: 48rpx;
}
.hero-eyebrow {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-bottom: 28rpx;
    font-size: 22rpx;
    color: #999;
    font-weight: 700;
    letter-spacing: 3rpx;
}
.hero-dot {
    width: 12rpx;
    height: 12rpx;
    background-color: #cc4b37;
    flex-shrink: 0;
}
.hero-duo {
    display: flex;
    align-items: stretch;
}
.hero-duo-lines {
    display: flex;
    flex-direction: column;
    flex: 1;
}
.hero-line1 {
    font-size: 68rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1.2;
}
.hero-line2 {
    font-size: 68rpx;
    font-weight: 900;
    color: #ccc;
    line-height: 1.2;
}
.hero-line-bigq {
    font-size: 136rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 0.95;
    flex-shrink: 0;
}

/* ★ 每日一题入口（强化版） */
.daily-entry {
    position: relative;
    background: #fff;
    border: 3rpx solid #1a1a1a;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    padding: 36rpx 24rpx 36rpx 36rpx;
    margin-bottom: 20rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    overflow: visible;
    transition: border-color 0.3s, box-shadow 0.3s;
}
.daily-entry.daily-unanswered {
    border-color: #cc4b37;
    box-shadow: 6rpx 6rpx 0 #cc4b37;
}
.daily-entry:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 3rpx 3rpx 0 #1a1a1a;
}
.daily-entry.daily-unanswered:active {
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}
/* 右对齐的 streak 和火苗 */
.daily-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4rpx;
    flex-shrink: 0;
    padding-right: 8rpx;
}
.daily-fire {
    font-size: 20rpx;
    letter-spacing: 0;
}
.daily-left {
    display: flex;
    align-items: center;
    gap: 24rpx;
}
.daily-accent {
    width: 8rpx;
    height: 64rpx;
    background: #cc4b37;
    flex-shrink: 0;
}
.daily-accent.is-done {
    background: #bbb;
}
.daily-main {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
}
.daily-label {
    font-size: 32rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 4rpx;
}
.daily-sub {
    font-size: 20rpx;
    color: #bbb;
    font-weight: 500;
    letter-spacing: 2rpx;
}
.daily-streak {
    font-size: 28rpx;
    font-weight: 900;
    color: #cc4b37;
    letter-spacing: 2rpx;
    white-space: nowrap;
    padding-right: 16rpx;
}
/* 未答红点 */
.daily-reddot {
    position: absolute;
    right: -4rpx;
    top: -4rpx;
    width: 28rpx;
    height: 28rpx;
    border-radius: 50%;
    background: #cc4b37;
    z-index: 10;
    display: flex;
    justify-content: center;
    align-items: center;
    animation: reddotPulse 1.8s ease-in-out infinite;
}
.daily-reddot-inner {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
    background: #fff;
    animation: reddotInner 1.8s ease-in-out infinite;
}
@keyframes reddotPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(204, 75, 55, 0.6); transform: scale(1); }
    50% { box-shadow: 0 0 0 12rpx rgba(204, 75, 55, 0); transform: scale(1.08); }
}
@keyframes reddotInner {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
}

.daily-corner {
    position: absolute;
    right: 16rpx;
    top: 16rpx;
    z-index: 2;
}
.daily-corner-icon {
    font-size: 24rpx;
    color: #cc4b37;
    animation: cornerBlink 2s ease-in-out infinite;
}
.daily-corner-icon.is-done {
    color: #bbb;
    animation: none;
}
@keyframes cornerBlink {
    0%, 100% { opacity: 0.5; }
    50% { opacity: 1; }
}

@keyframes sparkFloat {
    0%, 100% { opacity: 0.3; transform: translateY(0) scale(0.8); }
    50% { opacity: 1; transform: translateY(-4rpx) scale(1.2); }
}

.daily-spark {
    position: absolute;
    pointer-events: none;
    z-index: 3;
    color: #cc4b37;
    animation: sparkFloat 2.4s ease-in-out infinite;
}

/* 场景卡片网格 */
.scene-grid {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-bottom: 24rpx;
}

.scene-card {
    position: relative;
    border: 2rpx solid #1a1a1a;
    padding: 28rpx 36rpx;
    display: flex;
    align-items: center;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.scene-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.scene-card-body {
    flex: 1;
}
.scene-card-study .scene-card-body,
.scene-card-life .scene-card-body {
    text-align: right;
    padding-left: 80rpx;
}
.scene-card-eyebrow {
    font-size: 18rpx;
    font-weight: 700;
    opacity: 0.35;
    letter-spacing: 3rpx;
    margin-bottom: 8rpx;
    display: block;
}
.scene-card-work .scene-card-eyebrow {
    color: #3b5998;
}
.scene-card-study .scene-card-eyebrow {
    color: #b8960c;
}
.scene-card-family .scene-card-eyebrow {
    color: #cc4b37;
}
.scene-card-life .scene-card-eyebrow {
    color: #2e8b57;
}
.scene-card-love .scene-card-eyebrow {
    color: #b4447a;
}
.scene-card-name {
    font-size: 40rpx;
    font-weight: 900;
    color: #1a1a1a;
    display: block;
    margin-bottom: 6rpx;
    line-height: 1.2;
}
.scene-card-tagline {
    font-size: 22rpx;
    color: #888;
    font-weight: 500;
    line-height: 1.5;
    display: block;
}
.scene-card-arrow {
    font-size: 40rpx;
    color: #1a1a1a;
    opacity: 0.15;
    flex-shrink: 0;
    margin-left: 16rpx;
}

/* 场景卡片平铺单色 */
.scene-card-work {
    background-color: #e3eaf4;
}
.scene-card-study {
    background-color: #faf3d8;
}
.scene-card-family {
    background-color: #fbeae4;
}
.scene-card-life {
    background-color: #e6f7ef;
}
.scene-card-love {
    background-color: #fce4ec;
}

/* 随机出题卡片 */
.random-card {
    display: flex;
    align-items: center;
    padding: 32rpx 40rpx;
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    gap: 20rpx;
}
.random-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.random-badge {
    background-color: #1a1a1a;
    color: #f9f8f6;
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    padding: 6rpx 14rpx;
    flex-shrink: 0;
}
.random-label {
    font-size: 26rpx;
    color: #888;
    font-weight: 500;
    flex: 1;
}
.random-arrow {
    font-size: 36rpx;
    color: #1a1a1a;
    opacity: 0.15;
    flex-shrink: 0;
}
.random-tag {
    font-size: 20rpx;
    color: #bbb;
    font-weight: 900;
    letter-spacing: 2rpx;
    flex-shrink: 0;
}
.random-card-disabled {
    opacity: 0.5;
    pointer-events: auto;
}
.random-card-disabled:active {
    transform: none;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.home-footnote {
    margin-top: 48rpx;
    font-size: 20rpx;
    color: #bbb;
    text-align: center;
    line-height: 1.6;
}

/* ===== 通用动效 ===== */
.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(16rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* ===== 签到里程碑进度条 ===== */
.mileage-bar {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    margin: -12rpx 0 24rpx;
    padding: 0 4rpx;
}
.mileage-track {
    height: 6rpx;
    background: #e8e6e2;
    border-radius: 3rpx;
    overflow: hidden;
}
.mileage-fill {
    height: 100%;
    background: repeating-linear-gradient(
        -45deg,
        #cc4b37 0, #cc4b37 6rpx,
        #e06050 6rpx, #e06050 12rpx
    );
    background-size: 100% 100%;
    transition: width 0.6s ease;
}
.mileage-label {
    font-size: 18rpx;
    color: #999;
    letter-spacing: 1rpx;
}

/* ===== 首次访问引导浮层 ===== */
.onboard-overlay {
    position: fixed;
    inset: 0;
    z-index: 999;
    background: rgba(0, 0, 0, 0.55);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 48rpx;
    animation: fadeIn 0.3s ease;
}
.onboard-card {
    background: #f9f8f6;
    border: 3rpx solid #1a1a1a;
    box-shadow: 8rpx 8rpx 0 #1a1a1a;
    padding: 48rpx 40rpx;
    width: 100%;
    max-width: 600rpx;
    display: flex;
    flex-direction: column;
    position: relative;
}
.onboard-header {
    margin-bottom: 40rpx;
    text-align: center;
}
.onboard-title {
    font-size: 48rpx;
    font-weight: 900;
    letter-spacing: 6rpx;
    display: block;
    margin-bottom: 8rpx;
}
.onboard-sub {
    font-size: 22rpx;
    color: #999;
    font-weight: 500;
    letter-spacing: 2rpx;
}
.onboard-steps {
    display: flex;
    flex-direction: column;
    gap: 24rpx;
    margin-bottom: 40rpx;
}
.onboard-step {
    display: flex;
    gap: 24rpx;
    align-items: flex-start;
}
.onboard-step-num {
    width: 44rpx;
    height: 44rpx;
    border: 2rpx solid #1a1a1a;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 22rpx;
    font-weight: 900;
    flex-shrink: 0;
    background: #fff;
}
.onboard-step-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4rpx;
}
.onboard-step-title {
    font-size: 28rpx;
    font-weight: 700;
    color: #1a1a1a;
}
.onboard-step-desc {
    font-size: 22rpx;
    color: #888;
    line-height: 1.6;
}
.onboard-cta {
    border: 2rpx solid #1a1a1a;
    padding: 24rpx;
    text-align: center;
    font-size: 26rpx;
    font-weight: 700;
    letter-spacing: 4rpx;
    background: #1a1a1a;
    color: #f9f8f6;
}
.onboard-cta:active {
    opacity: 0.8;
}

/* ===== 打卡奖励弹窗 ===== */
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
/* 顶部装饰条 */
.reward-ribbon {
    position: absolute;
    top: 0;
    left: -20rpx;
    right: -20rpx;
    height: 10rpx;
    background: repeating-linear-gradient(
        90deg,
        #1a1a1a 0,
        #1a1a1a 16rpx,
        #cc4b37 16rpx,
        #cc4b37 24rpx,
        #f9f8f6 24rpx,
        #f9f8f6 32rpx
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
/* 印章 */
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
/* 连续天数 */
.reward-streak-hero {
    display: flex;
    align-items: baseline;
    gap: 8rpx;
}
.reward-streak-num {
    font-size: 100rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1;
    letter-spacing: -4rpx;
}
.reward-streak-unit {
    font-size: 36rpx;
    font-weight: 700;
    color: #666;
}
.reward-streak-label {
    font-size: 22rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 6rpx;
    margin-top: 4rpx;
}
.reward-date {
    font-size: 20rpx;
    color: #bbb;
    margin-top: 6rpx;
    letter-spacing: 1rpx;
}
/* 分割线 */
.reward-divider {
    width: 80rpx;
    height: 2rpx;
    background: #ddd;
    margin: 24rpx 0 20rpx;
}
/* 解锁奖励区域 */
.reward-unlock-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.reward-section-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 3rpx;
    margin-bottom: 14rpx;
}
.reward-unlock-list {
    display: flex;
    flex-direction: column;
    gap: 10rpx;
    width: 100%;
}
.reward-unlock-chip {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    padding: 16rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.reward-unlock-chip-icon {
    font-size: 28rpx;
}
.reward-unlock-chip-name {
    font-size: 26rpx;
    font-weight: 700;
    color: #1a1a1a;
    letter-spacing: 2rpx;
}
/* 下一里程碑 */
.reward-milestone {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
}
.reward-mile-track {
    width: 75%;
    height: 8rpx;
    background: #e8e6e2;
    border-radius: 4rpx;
    overflow: hidden;
    margin-bottom: 12rpx;
}
.reward-mile-fill {
    height: 100%;
    background: #1a1a1a;
    border-radius: 4rpx;
    transition: width 0.8s ease;
}
.reward-mile-label {
    font-size: 20rpx;
    color: #999;
    letter-spacing: 1rpx;
    text-align: center;
    line-height: 1.6;
}
.reward-mile-num {
    font-weight: 900;
    color: #cc4b37;
}
/* 装饰光点 */
.reward-dots {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
}
.reward-dot {
    position: absolute;
    width: 6rpx;
    height: 6rpx;
    background: #cc4b37;
    border-radius: 50%;
    opacity: 0;
    animation: rewardDotFloat 3s ease-in-out infinite;
    animation-delay: calc(var(--i) * 0.5s);
    left: calc(15% + var(--i) * 14%);
    top: calc(20% + var(--i) * 10%);
}
@keyframes rewardDotFloat {
    0%, 100% { opacity: 0; transform: translateY(0); }
    20% { opacity: 0.5; }
    50% { opacity: 0.15; transform: translateY(-20rpx); }
    80% { opacity: 0.3; }
}
/* 按钮 */
.reward-btn {
    margin-top: 32rpx;
    border: 2rpx solid #1a1a1a;
    padding: 20rpx 64rpx;
    font-size: 24rpx;
    font-weight: 700;
    letter-spacing: 4rpx;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    transition: transform 0.1s, box-shadow 0.1s;
}
.reward-btn:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
</style>
