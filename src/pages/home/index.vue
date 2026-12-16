<template>
    <view class="gq-container">
        <!-- ===== 通用顶栏（内耗日报报头） ===== -->
        <TopNavBar
            title="内耗实验室"
            :subtitle="shortDateLabel"
            :show-back="false"
            large
            stacked
        >
            <template #left>
                <text class="home-vol">VOL.{{ issueNo }}</text>
            </template>
            <template #right>
                <text class="home-issue-tag">
                    {{ streak > 1 ? `连续 ${streak} 天` : "内耗日报" }}
                </text>
            </template>
        </TopNavBar>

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
                            <text class="onboard-step-desc">职场、学习、家庭、生活、恋爱等 —— 多个场景任选</text>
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
            <!-- ★ 情绪天气首屏（按天记录，选完收起，可重新选择） -->
            <view class="mood-hero" :class="moodHeroClass">
                <!-- 装饰层：太阳 / 云 / 雨线 / 闪电（不遮挡点击） -->
                <view class="mood-deco" aria-hidden="true">
                    <view class="mood-deco-sun"></view>
                    <view class="mood-deco-cloud mood-deco-cloud--1"></view>
                    <view class="mood-deco-cloud mood-deco-cloud--2"></view>
                    <view class="mood-deco-drops"></view>
                    <text class="mood-deco-bolt">⚡</text>
                </view>
                <!-- 内容层 -->
                <view class="mood-content">
                    <view class="mood-speech" :key="speechText">
                        <text class="mood-speech-text">{{ speechText }}</text>
                    </view>
                    <view class="mood-stage">
                        <view class="mood-stage-glow"></view>
                        <view class="mood-stage-shadow"></view>
                        <view class="mood-stage-pet" @click.stop="pokeLead">
                            <PetMascot
                                :visual="petTeam.lead.visual"
                                variant="hero"
                                :action="activePetAction"
                                :size="230"
                            />
                        </view>
                        <!-- 戳一戳提示：位于宠物脚下，不遮挡宠物本体 -->
                        <view class="mood-poke-hint" @click.stop="pokeLead">
                            <text>{{ pokeHint }}</text>
                        </view>
                        <!-- 明日值班：并入情绪天气卡片右下角的小头像胶囊 -->
                        <view class="mood-next" @click.stop="onNextDutyTap">
                            <text class="mood-next-label">明日值班</text>
                            <view class="mood-next-pet">
                                <PetMascot
                                    :visual="nextPet.visual"
                                    variant="badge"
                                    :size="44"
                                    :animated="false"
                                />
                            </view>
                            <text class="mood-next-name">{{ nextName }}</text>
                        </view>
                    </view>
                    <view v-if="dockVisible" class="dock">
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
                    <view class="mood-meta">
                        <template v-if="!dockVisible && selectedMood">
                            <view class="mood-chip mood-chip--red">今天 · {{ selectedMood.label }}</view>
                            <view class="mood-chip">连续 {{ streak }} 天</view>
                            <view class="mood-reselect" @click="startReselect">
                                <text class="mood-reselect-ico">↺</text>
                                <text>重新选择</text>
                            </view>
                        </template>
                        <text v-else class="mood-meta-hint">点一下，不用答题</text>
                    </view>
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
                                :size="44"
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
                    v-for="cell in sceneCells"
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
                    <text class="scene-card-name">{{ cell ? cell.short : "混题" }}</text>
                    <text v-if="!cell && !isMixUnlocked" class="scene-card-lock">🔒</text>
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
import { getTodayMoodKey, setTodayMoodKey } from "@/composables/use-mood-weather";
import {
    getPetAction,
    getPetActions,
    getPetCoatName,
    type PetAction,
} from "@/data/desktop-pets";
import RewardModal from "@/components/reward-modal.vue";
import StreakMilestone from "@/components/streak-milestone.vue";
import PetMascot from "@/components/pet-mascot.vue";
import TopNavBar from "@/components/top-nav-bar.vue";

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

// ===== 情绪天气首屏（按天记录：当天选中态持久化，跨天自动回到未选） =====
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
const reselecting = ref(false);
const selectedMood = computed(
    () => moods.find((m) => m.key === selectedMoodKey.value) ?? null,
);
// 戳一戳互动会临时覆盖气泡文案与宠物动作，结束后回落到情绪天气态
const pokeLine = ref("");
const pokeAction = ref<PetAction | null>(null);
const speechText = computed(
    () => pokeLine.value || selectedMood.value?.reply || "今天，内耗几分？",
);
const petAction = computed<PetAction>(() => selectedMood.value?.petAction ?? "idle");
const activePetAction = computed<PetAction>(() => pokeAction.value ?? petAction.value);
const moodHeroClass = computed(() => `mood-hero--${selectedMoodKey.value ?? "default"}`);

// 未选 / 重新选择时展开 dock，选完后收起
const dockVisible = computed(() => !selectedMoodKey.value || reselecting.value);

function restoreTodayMood() {
    const key = getTodayMoodKey();
    const valid = key !== null && moods.some((m) => m.key === key);
    selectedMoodKey.value = valid ? key : null;
    reselecting.value = false;
    pokeLine.value = "";
    pokeAction.value = null;
}

function selectMood(key: string) {
    selectedMoodKey.value = key;
    reselecting.value = false;
    setTodayMoodKey(key);
    pokeLine.value = "";
    pokeAction.value = null;
}

function startReselect() {
    reselecting.value = true;
}

// 同步初始化：避免首屏先显示未选态再闪回已选态
restoreTodayMood();

const petTeam = getDailyPetTeam();

// ===== 明日值班预告（并入情绪天气卡片，右下角小头像胶囊） =====
const DAY_MS = 86400000;
function teamDayIndex(date: Date): number {
    return Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
    );
}
const tomorrow = new Date(Date.now() + DAY_MS);
const nextPet = petTeam.pets[teamDayIndex(tomorrow) % petTeam.pets.length] ?? petTeam.pets[0];
const nextName = getPetCoatName(nextPet.visual.coat);

function onNextDutyTap() {
    uni.showToast({ title: `明天轮到「${nextName}」值班`, icon: "none" });
}

// ===== 戳一戳互动（从原独立值班台并入主角宠物） =====
const availableActions = getPetActions(petTeam.lead.species).filter(
    (action) => action.id !== "idle",
);
const ACTION_LINES: Record<string, string> = {
    heart: "给你比个心，今天也要对自己好点。",
    happy: "状态不错，蹦两下给你助兴。",
    spin: "转晕了，扶我一下。",
    wave: "嗨，今天归我值班，有事说事。",
    shy: "别一直盯着看，怪不好意思的。",
    grumpy: "起床气还没散，先别戳。",
    sleep: "值班中，打盹不算摸鱼。",
    mud_roll: "泥坑是猪生的意义，不服来滚。",
    back_scratch: "后背痒，蹭个树再上班。",
};
const COMBO_LINES = [
    "连击 ×5，戳急眼了！",
    "连击 ×7，我要去投诉你了。",
    "连击 ×9，值班台要被你戳塌了。",
];

const actionIndex = ref(0);
const tapCount = ref(0);
let lastTapAt = 0;
let pokeResetTimer: ReturnType<typeof setTimeout> | null = null;
let pokeActionTimer: ReturnType<typeof setTimeout> | null = null;
let pokeLineTimer: ReturnType<typeof setTimeout> | null = null;

const isCombo = computed(() => tapCount.value >= 5);
const pokeHint = computed(() =>
    isCombo.value ? `连击 ×${tapCount.value}` : "戳一戳",
);

function clearPokeTimers() {
    if (pokeResetTimer) clearTimeout(pokeResetTimer);
    if (pokeActionTimer) clearTimeout(pokeActionTimer);
    if (pokeLineTimer) clearTimeout(pokeLineTimer);
    pokeResetTimer = null;
    pokeActionTimer = null;
    pokeLineTimer = null;
}

function pokeLead() {
    try {
        uni.vibrateShort();
    } catch {
        // 非小程序端无震动，静默
    }

    const now = Date.now();
    tapCount.value = now - lastTapAt < 1200 ? tapCount.value + 1 : 1;
    lastTapAt = now;

    if (pokeResetTimer) clearTimeout(pokeResetTimer);
    pokeResetTimer = setTimeout(() => {
        tapCount.value = 0;
        pokeResetTimer = null;
    }, 1200);

    let action: PetAction;
    let line: string;
    if (tapCount.value >= 5) {
        const level = Math.min(
            Math.floor((tapCount.value - 5) / 2),
            COMBO_LINES.length - 1,
        );
        action = "spin";
        line = COMBO_LINES[level];
    } else if (availableActions.length) {
        const definition = availableActions[actionIndex.value % availableActions.length];
        actionIndex.value += 1;
        action = definition.id;
        line = ACTION_LINES[definition.id] ?? definition.label;
    } else {
        action = "happy";
        line = ACTION_LINES.happy;
    }

    pokeAction.value = action;
    pokeLine.value = line;

    if (pokeActionTimer) clearTimeout(pokeActionTimer);
    const duration = getPetAction(action).duration;
    if (duration > 0) {
        pokeActionTimer = setTimeout(() => {
            pokeAction.value = null;
            pokeActionTimer = null;
        }, duration);
    }

    if (pokeLineTimer) clearTimeout(pokeLineTimer);
    pokeLineTimer = setTimeout(() => {
        pokeLine.value = "";
        pokeLineTimer = null;
    }, Math.max(1500, duration + 600));
}

// ===== 报头（内耗日报）=====
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

const issueNo = computed(() => {
    const epoch = Date.UTC(2024, 0, 1);
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.floor((d.getTime() - epoch) / 86400000) + 1;
});

const shortDateLabel = computed(() => {
    const d = new Date();
    return `${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEKDAYS[d.getDay()]}`;
});

onLoad((query) => {
    trackPageView("home");
    handleShareInvite(query);
});

// 场景入口扁平一排：5 个场景 + 混题（null = MIX 占位）
const sceneCells: (Scene | null)[] = [...sceneList, null];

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
    restoreTodayMood();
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
    padding: 0 0 64rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* ===== 顶栏左右插槽（内耗日报） ===== */
.home-vol {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #666;
    white-space: nowrap;
}
.home-issue-tag {
    display: inline-block;
    padding: 4rpx 12rpx;
    border: 2rpx solid #1a1a1a;
    background: #fffdf6;
    color: #1a1a1a;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1.3;
    white-space: nowrap;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.18);
}

/* ========================================
   首页
   ======================================== */
.home-area {
    display: flex;
    flex-direction: column;
    padding: 0 40rpx;
}

/* ===== 戳一戳提示 + 明日值班胶囊（并入情绪天气卡片） ===== */
.mood-poke-hint {
    position: absolute;
    left: 50%;
    bottom: 8rpx;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44rpx;
    padding: 6rpx 20rpx;
    border: 2rpx solid #1a1a1a;
    background: #fffdf6;
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    font-size: 20rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    color: #1a1a1a;
    box-sizing: border-box;
    z-index: 2;
}
.mood-poke-hint:active {
    opacity: 0.72;
}
.mood-next {
    position: absolute;
    right: 8rpx;
    bottom: 8rpx;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 6rpx 14rpx 6rpx 10rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: rgba(255, 253, 246, 0.94);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.mood-next-label {
    font-size: 16rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.mood-next-pet {
    width: 44rpx;
    height: 44rpx;
    flex-shrink: 0;
}
.mood-next-name {
    font-size: 20rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.mood-next:active {
    transform: translate(1rpx, 1rpx);
}

/* ===== 情绪天气首屏（渐变天空 + 装饰层 + 宠物舞台 + 底部 dock） ===== */
.mood-hero {
    position: relative;
    border: 2rpx solid #1a1a1a;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    border-radius: 8rpx;
    overflow: hidden;
    padding: 32rpx 28rpx 24rpx;
    margin-bottom: 20rpx;
    background: linear-gradient(180deg, #fff3d1 0%, #fbe3a6 100%);
    transition: background 0.4s ease;
}
/* 天气修饰类：切换渐变天空 */
.mood-hero--default {
    background: linear-gradient(180deg, #fff3d1 0%, #fbe3a6 100%);
}
.mood-hero--sunny {
    background: linear-gradient(180deg, #ffe07a 0%, #f6c445 100%);
}
.mood-hero--breeze {
    background: linear-gradient(180deg, #d2f1e7 0%, #9dd9c5 100%);
}
.mood-hero--cloudy {
    background: linear-gradient(180deg, #cbd2dc 0%, #a8b0bc 100%);
}
.mood-hero--rain {
    background: linear-gradient(180deg, #9db9d3 0%, #6e8fb0 100%);
}
.mood-hero--storm {
    background: linear-gradient(180deg, #63678e 0%, #4b4e6d 100%);
}

/* 装饰层：绝对定位铺满，不拦截点击 */
.mood-deco {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    pointer-events: none;
    overflow: hidden;
}
.mood-deco-sun {
    position: absolute;
    right: -52rpx;
    top: -52rpx;
    width: 192rpx;
    height: 192rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.42);
    box-shadow:
        0 0 0 36rpx rgba(255, 255, 255, 0.16),
        0 0 0 80rpx rgba(255, 255, 255, 0.08);
}
/* 非晴朗/默认态隐藏太阳 */
.mood-hero--breeze .mood-deco-sun,
.mood-hero--cloudy .mood-deco-sun,
.mood-hero--rain .mood-deco-sun,
.mood-hero--storm .mood-deco-sun {
    opacity: 0;
}
.mood-deco-cloud {
    position: absolute;
    background: rgba(255, 255, 255, 0.5);
    border-radius: 999rpx;
}
.mood-deco-cloud::before {
    content: "";
    position: absolute;
    border-radius: 50%;
    background: inherit;
}
.mood-deco-cloud--1 {
    left: -24rpx;
    top: 48rpx;
    width: 140rpx;
    height: 44rpx;
}
.mood-deco-cloud--1::before {
    left: 32rpx;
    top: -26rpx;
    width: 60rpx;
    height: 56rpx;
}
.mood-deco-cloud--2 {
    right: 8rpx;
    bottom: 150rpx;
    width: 108rpx;
    height: 36rpx;
}
.mood-deco-cloud--2::before {
    left: 24rpx;
    top: -20rpx;
    width: 48rpx;
    height: 44rpx;
}
/* 云可见性：默认只露右下淡云；微风/阴天双云；小雨/暴雨留左上云 */
.mood-deco-cloud {
    opacity: 0;
}
.mood-hero--default .mood-deco-cloud--2 {
    opacity: 1;
}
.mood-hero--breeze .mood-deco-cloud,
.mood-hero--cloudy .mood-deco-cloud,
.mood-hero--rain .mood-deco-cloud--1,
.mood-hero--storm .mood-deco-cloud--1 {
    opacity: 1;
}
/* 阴天云更白 */
.mood-hero--cloudy .mood-deco-cloud {
    background: rgba(255, 255, 255, 0.62);
}
/* 微风：云缓慢漂移 */
.mood-hero--breeze .mood-deco-cloud {
    animation: moodCloudDrift 5s ease-in-out infinite;
}
@keyframes moodCloudDrift {
    0%, 100% { transform: translateX(0); }
    50% { transform: translateX(16rpx); }
}

/* 雨线层（重复线性渐变 + 下落动画） */
.mood-deco-drops {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    opacity: 0;
    background-image: repeating-linear-gradient(
        102deg,
        transparent 0rpx,
        transparent 42rpx,
        rgba(255, 255, 255, 0.42) 42rpx,
        rgba(255, 255, 255, 0.42) 45rpx,
        transparent 45rpx,
        transparent 60rpx
    );
}
.mood-hero--rain .mood-deco-drops,
.mood-hero--storm .mood-deco-drops {
    opacity: 1;
    animation: moodRainFall 0.9s linear infinite;
}
/* 暴雨：雨线更密 */
.mood-hero--storm .mood-deco-drops {
    background-image: repeating-linear-gradient(
        102deg,
        transparent 0rpx,
        transparent 18rpx,
        rgba(255, 255, 255, 0.6) 18rpx,
        rgba(255, 255, 255, 0.6) 21rpx,
        transparent 21rpx,
        transparent 40rpx,
        rgba(255, 255, 255, 0.45) 40rpx,
        rgba(255, 255, 255, 0.45) 43rpx,
        transparent 43rpx,
        transparent 60rpx
    );
}
@keyframes moodRainFall {
    from { background-position: 0 0; }
    to { background-position: 0 60rpx; }
}
/* 闪电（仅暴雨，闪烁） */
.mood-deco-bolt {
    position: absolute;
    right: 68rpx;
    top: 56rpx;
    font-size: 44rpx;
    line-height: 1;
    opacity: 0;
}
.mood-hero--storm .mood-deco-bolt {
    opacity: 0.9;
    animation: moodBoltFlash 2.6s ease-in-out infinite;
}
@keyframes moodBoltFlash {
    0%, 88%, 100% { opacity: 0.15; }
    92% { opacity: 0.95; }
}

/* 内容层：盖在装饰层上，保证可点 + 白底对比 */
.mood-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
}

/* 气泡（白底黑边硬阴影 + 小尾巴，文案变化时弹入） */
.mood-speech {
    position: relative;
    display: block;
    background: #ffffff;
    border: 2rpx solid #1a1a1a;
    border-radius: 16rpx;
    box-shadow: 3rpx 3rpx 0 #1a1a1a;
    padding: 14rpx 24rpx;
    margin-bottom: 20rpx;
    max-width: 480rpx;
    animation: moodSpeechPop 0.25s ease;
}
@keyframes moodSpeechPop {
    from { opacity: 0; transform: scale(0.92) translateY(6rpx); }
    to { opacity: 1; transform: scale(1) translateY(0); }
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
    font-size: 30rpx;
    font-weight: 800;
    line-height: 1.4;
    color: #1a1a1a;
    letter-spacing: 1rpx;
}

/* 宠物舞台：光晕 + 地面阴影 */
.mood-stage {
    position: relative;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    height: 320rpx;
    width: 100%;
    margin-bottom: 12rpx;
}
.mood-stage-glow {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 280rpx;
    height: 280rpx;
    margin-left: -140rpx;
    margin-top: -150rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.34);
}
.mood-stage-shadow {
    position: absolute;
    left: 50%;
    bottom: 72rpx;
    width: 180rpx;
    height: 30rpx;
    margin-left: -90rpx;
    border-radius: 50%;
    background: rgba(26, 26, 26, 0.16);
}
.mood-stage-pet {
    position: relative;
    z-index: 1;
    /* 上抬宠物，给底部「戳一戳」提示与「明日值班」胶囊留出空间，避免遮挡 */
    margin-bottom: 88rpx;
}

/* 天气底部 dock（5 个选项不再各自带黑框） */
.dock {
    display: flex;
    gap: 8rpx;
    width: 100%;
    background: rgba(255, 255, 255, 0.92);
    border: 2rpx solid #1a1a1a;
    border-radius: 24rpx;
    padding: 10rpx;
    box-shadow: 4rpx 4rpx 0 rgba(26, 26, 26, 0.22);
    box-sizing: border-box;
}
.mood-option {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    border: 2rpx solid transparent;
    border-radius: 16rpx;
    background: transparent;
    color: #1a1a1a;
    padding: 12rpx 2rpx 10rpx;
    box-sizing: border-box;
    transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}
.mood-option:active {
    transform: translate(1rpx, 1rpx);
}
.mood-option--sel {
    border-color: #1a1a1a;
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    transform: translate(-2rpx, -2rpx);
}
.mood-option--dark {
    color: #ffffff;
}
.mood-option-ico {
    font-size: 44rpx;
    line-height: 1;
}
.mood-option-label {
    font-size: 20rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1;
}

/* 固定高度 meta 行：未选中提示 / 选中 chips 同位置切换，消除跳动 */
.mood-meta {
    min-height: 60rpx;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12rpx;
    margin-top: 12rpx;
    width: 100%;
}
.mood-meta-hint {
    font-size: 20rpx;
    font-weight: 600;
    color: rgba(26, 26, 26, 0.5);
    letter-spacing: 2rpx;
}
.mood-hero--rain .mood-meta-hint,
.mood-hero--storm .mood-meta-hint {
    color: rgba(255, 255, 255, 0.7);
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
    animation: moodChipIn 0.25s ease;
}
@keyframes moodChipIn {
    from { opacity: 0; transform: translateY(8rpx); }
    to { opacity: 1; transform: translateY(0); }
}
.mood-chip--red {
    background: #cc4b37;
    color: #ffffff;
}
.mood-reselect {
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    color: #cc4b37;
    padding: 8rpx 18rpx;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.22);
    animation: moodChipIn 0.25s ease;
}
.mood-reselect:active {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(26, 26, 26, 0.22);
}
.mood-reselect-ico {
    font-size: 22rpx;
    line-height: 1;
}

/* 减少动态偏好：关闭装饰动画 */
@media (prefers-reduced-motion: reduce) {
    .mood-deco-drops,
    .mood-deco-bolt,
    .mood-hero--breeze .mood-deco-cloud,
    .mood-speech,
    .mood-chip,
    .mood-reselect {
        animation: none !important;
    }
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

/* ★ 每日一题入口（紧凑版：直角硬阴影，高度不超场景卡片） */
.daily-row {
    position: relative;
    background: #fff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    padding: 20rpx 24rpx;
    margin-bottom: 12rpx;
}
.daily-row-inner {
    position: relative;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12rpx;
}
.daily-row:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.daily-row-animals {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 60rpx;
    flex-shrink: 0;
    line-height: 1;
}
.daily-row-animal {
    position: relative;
    width: 46rpx;
    height: 46rpx;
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
    margin-top: -11rpx;
    transform: translateX(3rpx);
}
.daily-row-animal:nth-child(3) {
    z-index: 1;
    margin-top: -11rpx;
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
    font-size: 28rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 3rpx;
    line-height: 1.2;
}
.daily-row-sub {
    font-size: 20rpx;
    color: #999;
    font-weight: 500;
    letter-spacing: 1rpx;
}
.daily-row-tools {
    display: flex;
    align-items: center;
    gap: 8rpx;
    flex-shrink: 0;
}
.daily-row-icon {
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 6rpx;
    min-width: 92rpx;
    height: 56rpx;
    padding: 0 12rpx;
    border: 2rpx solid #cc4b37;
    border-radius: 0;
    background: #fffdf6;
    color: #cc4b37;
    box-shadow: 2rpx 2rpx 0 rgba(204, 75, 55, 0.35);
    box-sizing: border-box;
}
.daily-row-icon:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 0 0 0 rgba(204, 75, 55, 0.35);
}
.daily-row-icon-char {
    font-size: 22rpx;
    line-height: 1;
}
.daily-row-icon-label {
    font-size: 16rpx;
    font-weight: 900;
    color: #cc4b37;
    line-height: 1;
    letter-spacing: 1rpx;
}
.daily-row-icon-badge {
    font-size: 14rpx;
    font-weight: 900;
    color: #cc4b37;
    line-height: 1;
}
/* 未答红点 */
.daily-reddot {
    position: absolute;
    right: -4rpx;
    top: -4rpx;
    width: 16rpx;
    height: 16rpx;
    border-radius: 50%;
    background: #cc4b37;
    z-index: 10;
    display: flex;
    justify-content: center;
    align-items: center;
    animation: reddotPulse 1.8s ease-in-out infinite;
}
.daily-reddot-inner {
    width: 6rpx;
    height: 6rpx;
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

/* 场景入口：一排 6 个等宽小方块（两字短名，保留单色） */
.scene-grid {
    display: flex;
    gap: 8rpx;
    margin-bottom: 16rpx;
}

.scene-card {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 2rpx solid #1a1a1a;
    border-radius: 10rpx;
    padding: 16rpx 4rpx;
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    box-sizing: border-box;
}
.scene-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 0 0 0 #1a1a1a;
}
.scene-card-name {
    font-size: 26rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1.2;
    white-space: nowrap;
}
.scene-card-lock {
    font-size: 16rpx;
    line-height: 1;
    margin-top: 4rpx;
    opacity: 0.55;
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
.scene-card-mix-locked {
    opacity: 0.55;
}

.home-footnote {
    margin-top: 24rpx;
    font-size: 20rpx;
    color: #999;
    text-align: center;
    line-height: 1.6;
}

/* ★ 只想释放入口 */
.release-entry {
    margin-top: 20rpx;
    display: flex;
    align-items: center;
    gap: 20rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    padding: 16rpx 24rpx;
}
.release-entry:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
.release-entry-icon {
    font-size: 32rpx;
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
    font-size: 24rpx;
    font-weight: 900;
    color: #f9f8f6;
    letter-spacing: 2rpx;
    line-height: 1.3;
}
.release-entry-sub {
    font-size: 16rpx;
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
