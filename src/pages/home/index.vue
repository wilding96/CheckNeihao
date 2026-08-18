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
        <RewardModal
            v-if="showRewardModal"
            :streak="streak"
            :date-label="todayDateLabel"
            :unlock-items="newUnlockItems"
            :next-mile="rewardNextMile"
            @close="dismissReward"
        />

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

            <!-- ★ 好友挑战（分享落地） -->
            <view v-if="pkInvite" class="pk-card">
                <view class="pk-head">
                    <text class="pk-eyebrow">⚡ 好友战书</text>
                    <text class="pk-close" @click="pkInvite = null">✕</text>
                </view>
                <text class="pk-line">TA 的「{{ pkInvite.sceneName }}」内耗值 {{ pkInvite.score }}%</text>
                <text class="pk-sub">不服？来测测你的内耗值</text>
                <view class="pk-btn" @click="acceptPk">
                    <text>接受挑战</text>
                    <text class="pk-btn-arrow">→</text>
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
import { scenes as sceneList } from "@/data/questions";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getStreak,
    getLongestStreak,
    hasAnsweredToday,
} from "@/composables/use-question-generator";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import RewardModal from "@/components/reward-modal.vue";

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

onLoad((query) => {
    const pick = heroPhrases[Math.floor(Math.random() * heroPhrases.length)];
    heroLine1.value = pick.l1;
    heroLine2.value = pick.l2;
    trackPageView("home");
    handleShareInvite(query);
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

// ===== 好友分享邀请（shareResult=1 落地）=====
const pkInvite = ref<{ sceneId: string; sceneName: string; score: string } | null>(null);

function handleShareInvite(query: any) {
    if (!query || query.shareResult !== "1") return;
    const sceneId = (query.sceneId as string) || "";
    const scene = (sceneList as Scene[]).find((s) => s.id === sceneId);
    pkInvite.value = {
        sceneId,
        sceneName: sceneId === "mix" ? "混题模式" : scene?.name ?? "精神内耗",
        score: (query.score as string) || "??",
    };
}

const acceptPk = () => {
    if (!pkInvite.value) return;
    const id = pkInvite.value.sceneId;
    pkInvite.value = null;
    if (id === "mix" || (sceneList as Scene[]).some((s) => s.id === id)) {
        startScene(id);
    } else {
        startScene("life");
    }
};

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

/* ★ 好友挑战卡片 */
.pk-card {
    border: 3rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 6rpx 6rpx 0 #cc4b37;
    padding: 28rpx 32rpx;
    margin-bottom: 24rpx;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    animation: fadeIn 0.4s ease;
}
.pk-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.pk-eyebrow {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #ff8a70;
}
.pk-close {
    font-size: 26rpx;
    color: #888;
    padding: 4rpx 10rpx;
}
.pk-line {
    font-size: 26rpx;
    font-weight: 700;
    line-height: 1.5;
    margin-top: 6rpx;
}
.pk-sub {
    font-size: 20rpx;
    color: #999;
    letter-spacing: 2rpx;
}
.pk-btn {
    margin-top: 14rpx;
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 12rpx;
    border: 2rpx solid #f9f8f6;
    background: #cc4b37;
    padding: 12rpx 28rpx;
    font-size: 24rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
}
.pk-btn:active {
    opacity: 0.85;
    transform: translate(2rpx, 2rpx);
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

/* ===== 打卡奖励弹窗（样式已抽到 reward-modal 组件） ===== */
</style>
