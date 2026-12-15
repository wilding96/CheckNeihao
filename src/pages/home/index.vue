<template>
    <view class="gq-container">
        <!-- ===== 报头（内耗日报） ===== -->
        <view class="gq-masthead">
            <view class="masthead-top">
                <text class="masthead-vol">VOL.{{ issueNo }} · 内耗日报</text>
                <text class="masthead-date">{{ dateLabel }}</text>
            </view>
            <text class="masthead-title">内耗实验室</text>
            <view class="masthead-rule"></view>
        </view>

        <!-- ===== 首次访问引导浮层 ===== -->
        <view v-if="showOnboarding" class="onboard-overlay" @click="dismissOnboarding">
            <view class="onboard-card" @click.stop>
                <view class="onboard-header">
                    <text class="onboard-title">小提示</text>
                    <text class="onboard-sub">内耗实验室 · 检测指南</text>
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
            :milestones="rewardMilestones"
            @close="dismissReward"
        />

        <!-- ========== 首页 ========== -->
        <view class="home-area animate-fade">
            <!-- ★ 情绪天气首屏（静态版：选中态仅存组件内 ref，刷新即重置） -->
            <view class="mood-hero" :style="moodHeroStyle">
                <view class="mood-scene">
                    <view class="mood-speech">
                        <text class="mood-speech-text">{{ speechText }}</text>
                    </view>
                    <view class="mood-pet">
                        <PetMascot
                            :visual="petTeam.lead.visual"
                            variant="hero"
                            :action="petAction"
                        />
                    </view>
                </view>
                <view class="mood-options">
                    <view
                        v-for="m in moods"
                        :key="m.key"
                        class="mood-option"
                        :class="{
                            'mood-option--sel': selectedMoodKey === m.key,
                            'mood-option--dark': selectedMoodKey === m.key && m.dark,
                        }"
                        :style="selectedMoodKey === m.key ? { backgroundColor: m.color } : null"
                        @click="selectMood(m.key)"
                    >
                        <text class="mood-option-ico">{{ m.icon }}</text>
                        <text class="mood-option-label">{{ m.label }}</text>
                    </view>
                </view>
                <view v-if="selectedMood" class="mood-meta">
                    <view class="mood-chip mood-chip--red">今天 · {{ selectedMood.label }}</view>
                    <view class="mood-chip">连续 {{ streak }} 天</view>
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

            <!-- ★ 每日一题入口（紧凑版：入口 + 日历/周报小图标，高度不超场景卡片） -->
            <view class="daily-row" :style="dailyRowStyle" @click="goDaily">
                <!-- 未答红点 -->
                <view v-if="!hasAnswered" class="daily-reddot">
                    <view class="daily-reddot-inner"></view>
                </view>
                <view class="daily-row-inner">
                    <view class="daily-row-animals" aria-hidden="true">
                        <view
                            v-for="pet in petTeam.pets"
                            :key="pet.key"
                            class="daily-row-animal"
                        >
                            <PetMascot
                                :visual="pet.visual"
                                variant="badge"
                                :size="56"
                                :animated="false"
                            />
                        </view>
                    </view>
                    <view class="daily-row-left">
                        <text class="daily-row-label">每日一题</text>
                        <text class="daily-row-sub">{{ hasAnswered ? '今日已测 ✓' : '今天也没放过自己' }}</text>
                    </view>
                    <view class="daily-row-tools">
                        <view class="daily-row-icon" @click.stop="goCalendar">
                            <text class="daily-row-icon-char">📅</text>
                            <text class="daily-row-icon-label">日历</text>
                        </view>
                        <view class="daily-row-icon" @click.stop="onWeeklyClick">
                            <text class="daily-row-icon-char">{{ weeklyUnlocked ? '📊' : '🔒' }}</text>
                            <text class="daily-row-icon-label">
                                周报<text v-if="!weeklyUnlocked" class="daily-row-icon-badge">{{ totalChecked }}/7</text>
                            </text>
                        </view>
                    </view>
                </view>
            </view>

            <StreakMilestone :streak="streak" />

            <view class="scene-grid">
                <view
                    v-for="(row, ri) in sceneRows"
                    :key="ri"
                    class="scene-row"
                >
                    <view
                        v-for="(cell, ci) in row"
                        :key="cell ? cell.id : 'mix'"
                        class="scene-card"
                        :class="
                            cell
                                ? 'scene-card-' + cell.id
                                : isMixUnlocked
                                    ? 'scene-card-mix'
                                    : 'scene-card-mix scene-card-mix-locked'
                        "
                        @click="cell ? startScene(cell.id) : onMixClick()"
                    >
                        <view class="scene-card-inner">
                            <view class="scene-card-body">
                                <text class="scene-card-eyebrow">{{
                                    cell ? cell.eyebrow : "MIX // 混题"
                                }}</text>
                                <text class="scene-card-name">{{
                                    cell ? cell.name : "随机抽查"
                                }}</text>
                            </view>
                            <text class="scene-card-arrow">{{
                                cell ? "→" : isMixUnlocked ? "→" : "🔒"
                            }}</text>
                        </view>
                    </view>
                </view>
            </view>

            <!-- ★ 只想释放：随时畅玩释放器 -->
            <view class="release-entry" @click="goRelease">
                <text class="release-entry-icon">🫧</text>
                <view class="release-entry-body">
                    <text class="release-entry-title">不想答题，只想释放内耗</text>
                    <text class="release-entry-sub">篝火 · 泡泡纸 · 水槽，随便玩</text>
                </view>
                <text class="release-entry-arrow">→</text>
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
import { onLoad, onShow, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import {
    getStreak,
    hasAnsweredToday,
    getDailyQuestion,
} from "@/composables/use-question-generator";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import { getCollectedDaysCount } from "@/composables/use-weekly-report";
import { SCENE_COLORS, DEFAULT_SCENE_COLOR, mixColor } from "@/data/scene-colors";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import type { PetAction } from "@/data/desktop-pets";
import RewardModal from "@/components/reward-modal.vue";
import StreakMilestone from "@/components/streak-milestone.vue";
import PetMascot from "@/components/pet-mascot.vue";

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

// ===== 情绪天气首屏（静态版：选中态仅存组件内 ref，刷新即重置） =====
interface MoodWeather {
    key: string;
    icon: string;
    label: string;
    color: string;
    dark: boolean;
    reply: string;
    petAction: PetAction;
}

const moods: MoodWeather[] = [
    { key: "sunny", icon: "☀️", label: "晴朗", color: "#F6C445", dark: false, reply: "今天状态不错，去晒晒太阳吧。", petAction: "happy" },
    { key: "breeze", icon: "⛅", label: "微风", color: "#9DD9C5", dark: false, reply: "有点飘也没关系，站稳就好。", petAction: "wave" },
    { key: "cloudy", icon: "☁️", label: "阴天", color: "#A8B0BC", dark: false, reply: "闷闷的，喝口水缓缓。", petAction: "sleep" },
    { key: "rain", icon: "🌧️", label: "小雨", color: "#6E8FB0", dark: true, reply: "下雨也没关系，我陪你待一会儿。", petAction: "heart" },
    { key: "storm", icon: "⛈️", label: "暴雨", color: "#4B4E6D", dark: true, reply: "雨大就先躲躲，我在这儿。", petAction: "idle" },
];

const selectedMoodKey = ref<string | null>(null);
const selectedMood = computed(
    () => moods.find((m) => m.key === selectedMoodKey.value) ?? null,
);
const speechText = computed(() => selectedMood.value?.reply ?? "今天，内耗几分？");
const petAction = computed<PetAction>(() => selectedMood.value?.petAction ?? "idle");
const moodHeroStyle = computed(() => ({
    backgroundColor: selectedMood.value?.color ?? "#ffffff",
}));

function selectMood(key: string) {
    selectedMoodKey.value = key;
}

const petTeam = getDailyPetTeam();

// ===== 报头（内耗日报）=====
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

const issueNo = computed(() => {
    const epoch = Date.UTC(2024, 0, 1);
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.floor((d.getTime() - epoch) / 86400000) + 1;
});

const dateLabel = computed(() => {
    const d = new Date();
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEKDAYS[d.getDay()]}`;
});

onLoad((query) => {
    trackPageView("home");
    handleShareInvite(query);
});

// 场景固定顺序两两成行（一行两个）；末行补 MIX 凑一对
const sceneRows: (Scene | null)[][] = [];
for (let i = 0; i < sceneList.length; i += 2) {
    sceneRows.push(sceneList.slice(i, i + 2));
}
if (sceneRows.length > 0 && sceneRows[sceneRows.length - 1].length === 1) {
    sceneRows[sceneRows.length - 1].push(null); // null = MIX 占位
}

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
    const sceneName = pkInvite.value.sceneName;
    const score = pkInvite.value.score;
    pkInvite.value = null;
    // 把挑战方分数透传到结果页（结果页测完后出对比海报）
    try {
        uni.setStorageSync(
            "pk_challenge",
            JSON.stringify({ sceneId: id, sceneName, score }),
        );
    } catch { /* 静默 */ }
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

const rewardMilestones = computed(() =>
    allMilestones.map((u) => ({
        key: u.key,
        name: u.name,
        icon: u.icon,
        unlockedAt: u.unlockedAt,
        unlocked: hasUnlock(u.key),
    })),
);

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
const hasAnswered = ref(false);

// 每日行背景：当天场景色恒染（与每日页背景/场景芯片联动）。
// 注：马卡龙场景色本身 ≈90% 白，字面 30% 混白几乎不可见，
// 故用 0.6 混合系数达到"约三成存在感"；想更淡调 0.45，更浓调 0.75
const dailyRowStyle = computed(() => {
    const sceneId = getDailyQuestion().sceneId;
    const sc = SCENE_COLORS[sceneId] ?? DEFAULT_SCENE_COLOR;
    return `background-color:${mixColor("#ffffff", sc.base, 0.6)};`;
});

// ===== 每日工具入口（日历 / 周报） =====
const totalChecked = ref(0);
const weeklyUnlocked = computed(() => totalChecked.value >= 7);

const goCalendar = () => {
    uni.navigateTo({ url: "/pages/calendar/index" });
};

const onWeeklyClick = () => {
    if (!weeklyUnlocked.value) {
        uni.showToast({ title: `打卡满 7 天解锁周报（当前 ${totalChecked.value}/7）`, icon: "none" });
        return;
    }
    uni.navigateTo({ url: "/pages/weekly/index" });
};

onMounted(() => {
    streak.value = getStreak();
    hasAnswered.value = hasAnsweredToday();
    totalChecked.value = getCollectedDaysCount();
    checkFirstVisit();
    checkPendingReward();
});

onShow(() => {
    streak.value = getStreak();
    hasAnswered.value = hasAnsweredToday();
    totalChecked.value = getCollectedDaysCount();
});

const goDaily = () => {
    uni.navigateTo({
        url: "/pages/daily/index",
    });
};

const goRelease = () => {
    uni.navigateTo({
        url: "/pages/release/index",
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

/* ===== 报头（内耗日报） ===== */
.gq-masthead {
    border-top: 4rpx solid #1a1a1a;
    padding-top: 16rpx;
    margin-bottom: 32rpx;
}
.masthead-top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 8rpx;
}
.masthead-vol {
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #999;
}
.masthead-date {
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #555;
    text-align: right;
}
.masthead-title {
    font-size: 72rpx;
    font-weight: 900;
    letter-spacing: 8rpx;
    line-height: 1;
    color: #1a1a1a;
}
.masthead-rule {
    height: 4rpx;
    background: #1a1a1a;
    margin-top: 16rpx;
}

/* ========================================
   首页
   ======================================== */
.home-area {
    display: flex;
    flex-direction: column;
}

/* ===== 情绪天气首屏 ===== */
.mood-hero {
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    background: #ffffff;
    padding: 32rpx 28rpx 28rpx;
    margin-bottom: 32rpx;
    transition: background-color 0.35s ease;
}
.mood-scene {
    display: flex;
    flex-direction: column;
    align-items: center;
}
.mood-speech {
    position: relative;
    display: inline-block;
    background: #ffffff;
    border: 2rpx solid #1a1a1a;
    border-radius: 16rpx;
    box-shadow: 3rpx 3rpx 0 #1a1a1a;
    padding: 16rpx 24rpx;
    margin-bottom: 22rpx;
    max-width: 480rpx;
}
.mood-speech::after {
    content: "";
    position: absolute;
    left: 50%;
    bottom: -11rpx;
    transform: translateX(-50%) rotate(45deg);
    width: 16rpx;
    height: 16rpx;
    background: #ffffff;
    border-right: 2rpx solid #1a1a1a;
    border-bottom: 2rpx solid #1a1a1a;
}
.mood-speech-text {
    font-size: 28rpx;
    font-weight: 700;
    line-height: 1.4;
    color: #1a1a1a;
    letter-spacing: 1rpx;
}
.mood-pet {
    margin-bottom: 8rpx;
}
.mood-options {
    display: flex;
    gap: 12rpx;
    margin-bottom: 16rpx;
}
.mood-option {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 12rpx;
    background: #ffffff;
    color: #1a1a1a;
    padding: 14rpx 2rpx 12rpx;
    box-sizing: border-box;
}
.mood-option:active {
    transform: translate(1rpx, 1rpx);
}
.mood-option--sel {
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    transform: translate(-1rpx, -1rpx);
}
.mood-option--dark {
    color: #ffffff;
}
.mood-option-ico {
    font-size: 40rpx;
    line-height: 1;
}
.mood-option-label {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
}
.mood-meta {
    display: flex;
    justify-content: center;
    gap: 12rpx;
    flex-wrap: wrap;
}
.mood-chip {
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    color: #1a1a1a;
    padding: 8rpx 20rpx;
    font-size: 22rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
}
.mood-chip--red {
    background: #cc4b37;
    color: #ffffff;
}

/* ★ 好友挑战卡片 */
.pk-card {
    border: 3rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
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

/* ★ 每日一题入口（紧凑版：高度不超场景卡片） */
.daily-row {
    position: relative;
    background: #fff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    padding: 40rpx 32rpx;
    margin-bottom: 16rpx;
    transform: skewX(-6deg);
}
.daily-row-inner {
    position: relative;
    transform: skewX(6deg);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12rpx;
}
.daily-row:active {
    transform: skewX(-6deg) translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.daily-row-animals {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 72rpx;
    flex-shrink: 0;
    line-height: 1;
}
.daily-row-animal {
    position: relative;
    width: 58rpx;
    height: 58rpx;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 50%;
}
.daily-row-animal:nth-child(1) {
    z-index: 3;
    transform: translateX(-3rpx) rotate(-5deg);
}
.daily-row-animal:nth-child(2) {
    z-index: 2;
    margin-top: -14rpx;
    transform: translateX(3rpx);
}
.daily-row-animal:nth-child(3) {
    z-index: 1;
    margin-top: -14rpx;
    transform: translateX(-1rpx) rotate(4deg);
}
.daily-row-left {
    display: flex;
    flex-direction: column;
    gap: 2rpx;
    flex: 1;
    min-width: 0;
}
.daily-row-label {
    font-size: 38rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 3rpx;
    line-height: 1.2;
}
.daily-row-sub {
    font-size: 24rpx;
    color: #999;
    font-weight: 500;
    letter-spacing: 1rpx;
}
.daily-row-tools {
    display: flex;
    align-items: center;
    gap: 10rpx;
    flex-shrink: 0;
}
.daily-row-icon {
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 6rpx;
    min-width: 112rpx;
    height: 84rpx;
    padding: 0 14rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.9);
    box-shadow: 0 4rpx 0 rgba(26, 26, 26, 0.16);
    box-sizing: border-box;
}
.daily-row-icon:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(26, 26, 26, 0.12);
}
.daily-row-icon-char {
    font-size: 24rpx;
    line-height: 1;
}
.daily-row-icon-label {
    font-size: 18rpx;
    font-weight: 700;
    color: #4e4a45;
    line-height: 1;
    letter-spacing: 1rpx;
}
.daily-row-icon-badge {
    font-size: 16rpx;
    font-weight: 900;
    color: #cc4b37;
    line-height: 1;
}
/* 未答红点 */
.daily-reddot {
    position: absolute;
    right: -4rpx;
    top: -4rpx;
    width: 20rpx;
    height: 20rpx;
    border-radius: 50%;
    background: #cc4b37;
    z-index: 10;
    display: flex;
    justify-content: center;
    align-items: center;
    animation: reddotPulse 1.8s ease-in-out infinite;
}
.daily-reddot-inner {
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: #fff;
    animation: reddotInner 1.8s ease-in-out infinite;
}
@keyframes reddotPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(204, 75, 55, 0.6); transform: scale(1); }
    50% { box-shadow: 0 0 0 10rpx rgba(204, 75, 55, 0); transform: scale(1.08); }
}
@keyframes reddotInner {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
}

/* 场景卡片网格 */
.scene-grid {
    display: flex;
    flex-direction: column;
    gap: 24rpx;
    margin-bottom: 24rpx;
}

.scene-row {
    display: flex;
    gap: 16rpx;
}

/* 卡片：平行四边形（斜边带边框），内容反斜保持正立 */
.scene-card {
    position: relative;
    flex: 1;
    min-width: 0;
    border: 2rpx solid #1a1a1a;
    padding: 32rpx 28rpx;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    transform: skewX(-6deg);
    animation: sceneIn 0.4s ease backwards;
}
.scene-card-inner {
    transform: skewX(6deg);
    display: flex;
    align-items: center;
}
.scene-row:nth-child(1) .scene-card { animation-delay: 0.05s; }
.scene-row:nth-child(2) .scene-card { animation-delay: 0.13s; }
.scene-row:nth-child(3) .scene-card { animation-delay: 0.21s; }
@keyframes sceneIn {
    from { opacity: 0; transform: skewX(-6deg) translateY(16rpx); }
    to { opacity: 1; transform: skewX(-6deg) translateY(0); }
}
.scene-card:active {
    transform: skewX(-6deg) translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.scene-card-body {
    flex: 1;
    min-width: 0;
}
.scene-card-eyebrow {
    font-size: 16rpx;
    font-weight: 700;
    opacity: 0.4;
    letter-spacing: 2rpx;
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
    font-size: 34rpx;
    font-weight: 900;
    color: #1a1a1a;
    display: block;
    margin-bottom: 6rpx;
    line-height: 1.2;
}
.scene-card-arrow {
    font-size: 32rpx;
    color: #1a1a1a;
    opacity: 0.35;
    flex-shrink: 0;
    margin-left: 12rpx;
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
.scene-card-mix {
    background-color: #ececea;
}
.scene-card-mix .scene-card-eyebrow {
    color: #cc4b37;
}
.scene-card-mix-locked {
    opacity: 0.55;
}

.home-footnote {
    margin-top: 40rpx;
    font-size: 20rpx;
    color: #999;
    text-align: center;
    line-height: 1.6;
}

/* ★ 只想释放入口 */
.release-entry {
    margin-top: 32rpx;
    display: flex;
    align-items: center;
    gap: 20rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    padding: 24rpx 28rpx;
}
.release-entry:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
.release-entry-icon {
    font-size: 40rpx;
    line-height: 1;
    flex-shrink: 0;
}
.release-entry-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4rpx;
}
.release-entry-title {
    font-size: 26rpx;
    font-weight: 900;
    color: #f9f8f6;
    letter-spacing: 2rpx;
    line-height: 1.3;
}
.release-entry-sub {
    font-size: 18rpx;
    color: #999;
    letter-spacing: 1rpx;
}
.release-entry-arrow {
    font-size: 32rpx;
    color: #ff8a70;
    flex-shrink: 0;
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
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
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
