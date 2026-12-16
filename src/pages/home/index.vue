<template>
    <view class="nh-page">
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
                            <text class="onboard-step-title">点「开始实验」</text>
                            <text class="onboard-step-desc">先做一道今日一题，看看今天的内耗值</text>
                        </view>
                    </view>
                    <view class="onboard-step">
                        <view class="onboard-step-num">2</view>
                        <view class="onboard-step-body">
                            <text class="onboard-step-title">选场景认真（或不认真）答题</text>
                            <text class="onboard-step-desc">选 A 可能会被触发彩蛋，再点一下才算数</text>
                        </view>
                    </view>
                    <view class="onboard-step">
                        <view class="onboard-step-num">3</view>
                        <view class="onboard-step-body">
                            <text class="onboard-step-title">释放内耗</text>
                            <text class="onboard-step-desc">如果你有内耗，通过不同的玩法释放不开心</text>
                        </view>
                    </view>
                </view>
                <view class="onboard-cta" @click="dismissOnboarding">
                    <text>OK，开始实验</text>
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

        <!-- ========== Hero：品牌词标 + 黄色卡面 + 粉色吉祥物 ========== -->
        <view class="hero" :style="heroPadding">
            <!-- 品牌词标 -->
            <view class="hero-wordmark">
                <view class="hero-wordmark-line">
                    <text class="hero-wordmark-main">内耗实验室</text>
                    <view class="hero-wordmark-marks" aria-hidden="true">
                        <text class="hero-wordmark-mark hero-wordmark-mark--1">!</text>
                        <text class="hero-wordmark-mark hero-wordmark-mark--2">!</text>
                    </view>
                </view>
                <view class="hero-wordmark-sweeps" aria-hidden="true">
                    <view class="hero-wordmark-sweep hero-wordmark-sweep--1"></view>
                    <view class="hero-wordmark-sweep hero-wordmark-sweep--2"></view>
                </view>
                <text class="hero-wordmark-sub">{{ shortDateLabel }} · VOL.{{ issueNo }}</text>
            </view>

            <!-- 黄色卡面（倾斜 + 圆角 + 黑边） -->
            <view class="hero-card" :class="moodHeroClass">
                <view class="hero-card-checker" aria-hidden="true"></view>

                <!-- 气泡（沿用情绪天气 reply / 戳一戳文案） -->
                <view class="hero-bubble" :key="speechText">
                    <text class="hero-bubble-text">{{ speechText }}</text>
                </view>

                <!-- 粉色吉祥物（新主角，随情绪天气换表情/动作）+ 戳一戳提示 + 明日值班 -->
                <view class="hero-stage">
                    <view class="hero-mascot" @click.stop="pokeLead">
                        <HomeMascot :size="230" :poke-nonce="pokeNonce" :expression="mascotExpression" />
                    </view>
                    <view class="hero-poke-hint" @click.stop="pokeLead">
                        <text>{{ pokeHint }}</text>
                    </view>
                    <view class="hero-next" @click.stop="onNextDutyTap">
                        <text class="hero-next-label">明日值班</text>
                        <view class="hero-next-pet">
                            <PetMascot
                                :visual="nextPet.visual"
                                variant="badge"
                                :size="40"
                                :animated="false"
                            />
                        </view>
                        <text class="hero-next-name">{{ nextName }}</text>
                    </view>
                </view>

                <!-- 开始实验（黑色胶囊按钮，进每日一题） -->
                <view class="hero-start" @click="goDaily">
                    <text class="hero-start-play">▶</text>
                    <text class="hero-start-text">开始实验</text>
                    <text class="hero-start-arrow">›</text>
                </view>

                <!-- 情绪天气 dock（选完收起）+ 已选态 / 重新选择（收进卡面内） -->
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
                        <view class="mood-chip mood-chip--accent">今天 · {{ selectedMood.label }}</view>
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

        <!-- ========== 今日选项（3 个真实入口） ========== -->
        <view class="section">
            <view class="section-title">
                <view class="section-pill"><text>今日选项</text></view>
            </view>
            <view class="entry-row">
                <view class="entry" @click="goDaily">
                    <image class="entry-icon" :src="entryDailySrc" mode="aspectFit" />
                    <text class="entry-label">每日一题</text>
                    <view v-if="hasAnswered" class="entry-done"><text>✓</text></view>
                </view>
                <view class="entry" @click="goRelease">
                    <image class="entry-icon" :src="entryRelaxSrc" mode="aspectFit" />
                    <text class="entry-label">放松一下</text>
                </view>
                <view class="entry" @click="startQuiz">
                    <image class="entry-icon" :src="entryQuizSrc" mode="aspectFit" />
                    <text class="entry-label">内耗小测</text>
                </view>
            </view>
        </view>

        <!-- ========== 两张数据卡 ========== -->
        <view class="cards-row">
            <view class="stat-card" @click="goDaily">
                <image class="stat-card-icon" :src="calendarIconSrc" mode="aspectFit" />
                <view class="stat-card-body">
                    <text class="stat-card-title">今日已答 {{ todayAnswerCount }} 题</text>
                    <text class="stat-card-sub">再答一题，击败内耗吧！</text>
                </view>
                <text class="stat-card-chevron">›</text>
            </view>
            <view class="stat-card" @click="startQuiz">
                <image class="stat-card-icon" :src="flameIconSrc" mode="aspectFit" />
                <view class="stat-card-body">
                    <text class="stat-card-title">
                        {{ latestNeihao === null ? "内耗值 未测" : `内耗值 ${latestNeihao}%` }}
                    </text>
                    <view class="stat-card-bar">
                        <view
                            class="stat-card-bar-fill"
                            :style="{ width: (latestNeihao ?? 0) + '%' }"
                        ></view>
                    </view>
                </view>
                <text class="stat-card-chevron">›</text>
            </view>
        </view>

        <!-- ========== 像素机器人横幅（进每日一题） ========== -->
        <view class="robot-banner" @click="goDaily">
            <image class="robot-banner-img" :src="robotSrc" mode="aspectFit" />
            <view class="robot-banner-body">
                <text class="robot-banner-title">不想内耗，先来一题！</text>
                <text class="robot-banner-sub">轻松一下，生活更有趣</text>
            </view>
            <text class="robot-banner-arrow">›</text>
            <view class="robot-banner-checker" aria-hidden="true"></view>
        </view>

        <!-- ===== 好友挑战（分享落地） ===== -->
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

        <!-- ========== 六场景宫格（category_chips 配色） ========== -->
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

        <!-- ========== 日历 / 周报入口 ========== -->
        <view class="tools-row">
            <view class="tool" @click="goCalendar">
                <text class="tool-ico">📅</text>
                <text class="tool-label">日历</text>
            </view>
            <view class="tool" @click="onWeeklyClick">
                <text class="tool-ico">{{ weeklyUnlocked ? "📊" : "🔒" }}</text>
                <text class="tool-label">
                    周报<text v-if="!weeklyUnlocked" class="tool-badge">{{ totalChecked }}/7</text>
                </text>
            </view>
        </view>

        <!-- ========== 脚注 ========== -->
        <view class="home-footnote">
            <text>仅供截图发朋友圈装酷 · 不构成任何心理诊断</text>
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
} from "@/composables/use-question-generator";
import { useAnalytics } from "@/composables/use-analytics";
import { useUnlocks } from "@/composables/use-unlocks";
import { getCollectedDaysCount } from "@/composables/use-weekly-report";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import { getTodayMoodKey, setTodayMoodKey } from "@/composables/use-mood-weather";
import { getTodayAnswerCount, getLatestNeihaoValue } from "@/composables/use-home-stats";
import { getPetCoatName, type PetAction } from "@/data/desktop-pets";
import { artSrc, robotSvg, homeIcon, type MascotExpression } from "@/data/home-art";
import RewardModal from "@/components/reward-modal.vue";
import PetMascot from "@/components/pet-mascot.vue";
import HomeMascot from "@/components/home-mascot.vue";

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

// ===== 情绪天气（按天记录：当天选中态持久化，跨天自动回到未选） =====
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
// 戳一戳互动会临时覆盖气泡文案，结束后回落到情绪天气态
const pokeLine = ref("");
const speechText = computed(
    () => pokeLine.value || selectedMood.value?.reply || "今天，内耗几分？",
);
const petAction = computed<PetAction>(() => selectedMood.value?.petAction ?? "idle");
const mascotExpression = computed<MascotExpression>(() => {
    const action = petAction.value;
    return action === "happy" || action === "wave" || action === "sleep" || action === "heart"
        ? action
        : "idle";
});
const moodHeroClass = computed(() => `hero-card--${selectedMoodKey.value ?? "default"}`);

// 未选 / 重新选择时展开 dock，选完后收起
const dockVisible = computed(() => !selectedMoodKey.value || reselecting.value);

function restoreTodayMood() {
    const key = getTodayMoodKey();
    const valid = key !== null && moods.some((m) => m.key === key);
    selectedMoodKey.value = valid ? key : null;
    reselecting.value = false;
    pokeLine.value = "";
}

function selectMood(key: string) {
    selectedMoodKey.value = key;
    reselecting.value = false;
    setTodayMoodKey(key);
    pokeLine.value = "";
}

function startReselect() {
    reselecting.value = true;
}

// 同步初始化：避免首屏先显示未选态再闪回已选态
restoreTodayMood();

const petTeam = getDailyPetTeam();

// ===== 明日值班预告（右下角小头像胶囊） =====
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

// ===== 戳一戳互动（粉色吉祥物） =====
const POKE_LINES = [
    "给你比个心，今天也要对自己好点。",
    "状态不错，蹦两下给你助兴。",
    "转晕了，扶我一下。",
    "嗨，今天归我值班，有事说事。",
    "别一直盯着看，怪不好意思的。",
    "起床气还没散，先别戳。",
    "值班中，打盹不算摸鱼。",
];
const COMBO_LINES = [
    "连击 ×5，戳急眼了！",
    "连击 ×7，我要去投诉你了。",
    "连击 ×9，值班台要被你戳塌了。",
];

const pokeNonce = ref(0);
const pokeIndex = ref(0);
const tapCount = ref(0);
let lastTapAt = 0;
let pokeResetTimer: ReturnType<typeof setTimeout> | null = null;
let pokeLineTimer: ReturnType<typeof setTimeout> | null = null;

const isCombo = computed(() => tapCount.value >= 5);
const pokeHint = computed(() =>
    isCombo.value ? `连击 ×${tapCount.value}` : "戳一戳",
);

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

    let line: string;
    if (tapCount.value >= 5) {
        const level = Math.min(
            Math.floor((tapCount.value - 5) / 2),
            COMBO_LINES.length - 1,
        );
        line = COMBO_LINES[level];
    } else {
        line = POKE_LINES[pokeIndex.value % POKE_LINES.length];
        pokeIndex.value += 1;
    }

    pokeLine.value = line;
    pokeNonce.value += 1;

    if (pokeLineTimer) clearTimeout(pokeLineTimer);
    pokeLineTimer = setTimeout(() => {
        pokeLine.value = "";
        pokeLineTimer = null;
    }, 1600);
}

// ===== 品牌词标（内耗日报报头信息） =====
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

// ===== 状态栏避让（首页 navigationStyle: custom） =====
const statusBarHeight = ref(0);
function measureStatusBar() {
    try {
        const sys = uni.getSystemInfoSync() as any;
        statusBarHeight.value = Number(sys && sys.statusBarHeight) || 0;
    } catch {
        statusBarHeight.value = 0;
    }
}
measureStatusBar();
const heroPadding = computed(() => ({ paddingTop: `${statusBarHeight.value}px` }));

// ===== 今日选项 / 数据卡 / 机器人横幅的矢量素材（预转 data URL） =====
const entryDailySrc = artSrc(homeIcon("daily"));
const entryRelaxSrc = artSrc(homeIcon("relax"));
const entryQuizSrc = artSrc(homeIcon("quiz"));
const calendarIconSrc = artSrc(homeIcon("calendar"));
const flameIconSrc = artSrc(homeIcon("flame"));
const robotSrc = artSrc(robotSvg());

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

// ===== 好友分享邀请（shareResult=1 落地） =====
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

// ===== 首页数据卡统计 =====
const todayAnswerCount = ref(0);
const latestNeihao = ref<number | null>(null);

function refreshHomeStats() {
    todayAnswerCount.value = getTodayAnswerCount();
    latestNeihao.value = getLatestNeihaoValue();
}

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
    measureStatusBar();
    streak.value = getStreak();
    hasAnswered.value = hasAnsweredToday();
    totalChecked.value = getCollectedDaysCount();
    refreshHomeStats();
    checkFirstVisit();
    checkPendingReward();
});

onShow(() => {
    streak.value = getStreak();
    hasAnswered.value = hasAnsweredToday();
    totalChecked.value = getCollectedDaysCount();
    refreshHomeStats();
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

const startQuiz = () => {
    startScene("life");
};

</script>

<style>
page {
    background-color: #fff4d6;
}
</style>

<style scoped>
/* ========================================
   首页新设计稿：暖黄 + 粉色圆角卡通风
   ======================================== */
.nh-page {
    padding: 0 0 64rpx;
    background-color: #fff4d6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    box-sizing: border-box;
}

/* ===== Hero 容器 ===== */
.hero {
    padding-left: 32rpx;
    padding-right: 32rpx;
    box-sizing: border-box;
}

/* 品牌词标 */
.hero-wordmark {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
    padding: 8rpx 4rpx 20rpx;
}
.hero-wordmark-line {
    display: flex;
    align-items: center;
    gap: 10rpx;
}
.hero-wordmark-main {
    font-size: 52rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #1a1a1a;
    line-height: 1.1;
}
.hero-wordmark-marks {
    display: flex;
    align-items: flex-start;
    gap: 6rpx;
    margin-top: -18rpx;
}
.hero-wordmark-mark {
    font-size: 40rpx;
    font-weight: 900;
    line-height: 1;
    color: #1a1a1a;
    text-shadow: 0 3rpx 0 #ffd23b;
}
.hero-wordmark-mark--2 {
    margin-top: 6rpx;
}
.hero-wordmark-sub {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #8a6f4d;
}
/* 词标标题下方两道黄色扫笔下划线 */
.hero-wordmark-sweeps {
    display: flex;
    align-items: flex-start;
    gap: 10rpx;
    height: 18rpx;
    margin: 6rpx 0 6rpx;
}
.hero-wordmark-sweep {
    height: 14rpx;
    border-radius: 4rpx;
    background: #ffd23b;
    border: 2rpx solid #1a1a1a;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.18);
    transform: skewX(-24deg);
}
.hero-wordmark-sweep--1 {
    width: 96rpx;
}
.hero-wordmark-sweep--2 {
    width: 56rpx;
    margin-top: 4rpx;
}

/* 黄色卡面 */
.hero-card {
    position: relative;
    border: 3rpx solid #1a1a1a;
    border-radius: 28rpx;
    overflow: hidden;
    padding: 28rpx 28rpx 32rpx;
    background: linear-gradient(180deg, #ffe9a0 0%, #ffd75e 100%);
    box-shadow: 0 6rpx 0 rgba(26, 26, 26, 0.12);
    transform: rotate(-1deg);
    transition: background 0.4s ease;
}
.hero-card--default {
    background: linear-gradient(180deg, #ffe9a0 0%, #ffd75e 100%);
}
.hero-card--sunny {
    background: linear-gradient(180deg, #ffe07a 0%, #f6c445 100%);
}
.hero-card--breeze {
    background: linear-gradient(180deg, #d2f1e7 0%, #9dd9c5 100%);
}
.hero-card--cloudy {
    background: linear-gradient(180deg, #cbd2dc 0%, #a8b0bc 100%);
}
.hero-card--rain {
    background: linear-gradient(180deg, #9db9d3 0%, #6e8fb0 100%);
}
.hero-card--storm {
    background: linear-gradient(180deg, #63678e 0%, #4b4e6d 100%);
}

/* 卡面左下角棋盘格装饰 */
.hero-card-checker {
    position: absolute;
    left: -6rpx;
    bottom: -6rpx;
    width: 120rpx;
    height: 64rpx;
    opacity: 0.5;
    background-image: repeating-linear-gradient(
        -45deg,
        rgba(26, 26, 26, 0.16) 0,
        rgba(26, 26, 26, 0.16) 8rpx,
        transparent 8rpx,
        transparent 16rpx
    );
    pointer-events: none;
}

/* 气泡 */
.hero-bubble {
    position: relative;
    z-index: 1;
    display: inline-block;
    max-width: 420rpx;
    background: #ffffff;
    border: 3rpx solid #1a1a1a;
    border-radius: 20rpx;
    padding: 16rpx 24rpx;
    margin-bottom: 8rpx;
    box-shadow: 3rpx 3rpx 0 rgba(26, 26, 26, 0.18);
    animation: bubblePop 0.25s ease;
}
@keyframes bubblePop {
    from {
        opacity: 0;
        transform: scale(0.92) translateY(6rpx);
    }
    to {
        opacity: 1;
        transform: scale(1) translateY(0);
    }
}
.hero-bubble::after {
    content: "";
    position: absolute;
    left: 60rpx;
    bottom: -13rpx;
    width: 20rpx;
    height: 20rpx;
    background: #ffffff;
    border-right: 3rpx solid #1a1a1a;
    border-bottom: 3rpx solid #1a1a1a;
    transform: rotate(45deg);
}
.hero-bubble-text {
    font-size: 28rpx;
    font-weight: 800;
    line-height: 1.4;
    color: #1a1a1a;
    letter-spacing: 1rpx;
}

/* 吉祥物舞台 */
.hero-stage {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 8rpx;
}
.hero-mascot {
    transform: rotate(2deg);
}
.hero-poke-hint {
    margin-top: -4rpx;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44rpx;
    padding: 6rpx 22rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.22);
    font-size: 20rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    color: #1a1a1a;
}
.hero-poke-hint:active {
    opacity: 0.72;
}
.hero-next {
    position: absolute;
    right: 0;
    bottom: 44rpx;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 6rpx 14rpx 6rpx 10rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.22);
}
.hero-next-label {
    font-size: 16rpx;
    font-weight: 700;
    color: #8a6f4d;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next-pet {
    width: 40rpx;
    height: 40rpx;
    flex-shrink: 0;
}
.hero-next-name {
    font-size: 20rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next:active {
    transform: translate(1rpx, 1rpx);
}

/* 开始实验按钮 */
.hero-start {
    position: relative;
    z-index: 1;
    margin-top: 24rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    background: #1a1a1a;
    border: 3rpx solid #1a1a1a;
    border-radius: 999rpx;
    padding: 20rpx 32rpx;
    box-shadow: 0 4rpx 0 rgba(255, 255, 255, 0.55), 0 8rpx 0 rgba(26, 26, 26, 0.18);
}
.hero-start:active {
    transform: translateY(3rpx);
    box-shadow: 0 2rpx 0 rgba(255, 255, 255, 0.55), 0 4rpx 0 rgba(26, 26, 26, 0.18);
}
.hero-start-play {
    font-size: 24rpx;
    color: #ffd23b;
    line-height: 1;
}
.hero-start-text {
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #ffffff;
}
.hero-start-arrow {
    font-size: 34rpx;
    font-weight: 900;
    color: #ffd23b;
    line-height: 1;
}

/* ===== 天气 dock（收进 hero-card 内） ===== */
.dock {
    display: flex;
    gap: 8rpx;
    width: 100%;
    background: rgba(255, 255, 255, 0.92);
    border: 3rpx solid #1a1a1a;
    border-radius: 20rpx;
    padding: 10rpx;
    margin-top: 20rpx;
    box-shadow: 0 3rpx 0 rgba(26, 26, 26, 0.12);
    box-sizing: border-box;
}
.mood-option {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    border: 3rpx solid transparent;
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

/* 固定高度 meta 行：未选中提示 / 选中 chips 同位置切换 */
.mood-meta {
    min-height: 72rpx;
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
.mood-chip {
    border: 3rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    color: #1a1a1a;
    padding: 8rpx 20rpx;
    font-size: 22rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
    animation: chipIn 0.25s ease;
}
@keyframes chipIn {
    from {
        opacity: 0;
        transform: translateY(8rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
.mood-chip--accent {
    background: #ffd23b;
    color: #1a1a1a;
}
.mood-reselect {
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    color: #cc4b37;
    padding: 8rpx 18rpx;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.22);
    animation: chipIn 0.25s ease;
}
.mood-reselect:active {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(26, 26, 26, 0.22);
}
.mood-reselect-ico {
    font-size: 22rpx;
    line-height: 1;
}

/* ===== 通用 section ===== */
.section {
    padding: 28rpx 32rpx 0;
}
.section-title {
    margin-bottom: 14rpx;
}
.section-pill {
    display: inline-flex;
    padding: 10rpx 26rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffd23b;
    font-size: 22rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #1a1a1a;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.22);
}

/* 今日选项三入口 */
.entry-row {
    display: flex;
    gap: 16rpx;
}
.entry {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 22rpx;
    background: #ffffff;
    padding: 22rpx 8rpx 20rpx;
    box-sizing: border-box;
    box-shadow: 0 4rpx 0 rgba(26, 26, 26, 0.12);
}
.entry:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(26, 26, 26, 0.12);
}
.entry-icon {
    width: 88rpx;
    height: 88rpx;
    display: block;
}
.entry-label {
    font-size: 22rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 1rpx;
    line-height: 1.1;
}
.entry-done {
    position: absolute;
    right: 8rpx;
    top: 8rpx;
    width: 32rpx;
    height: 32rpx;
    border-radius: 50%;
    background: #cc4b37;
    color: #ffffff;
    font-size: 20rpx;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
}

/* ===== 数据卡 ===== */
.cards-row {
    display: flex;
    gap: 16rpx;
    padding: 24rpx 32rpx 0;
}
.stat-card {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 22rpx;
    background: #ffffff;
    padding: 20rpx 16rpx;
    box-sizing: border-box;
    box-shadow: 0 4rpx 0 rgba(26, 26, 26, 0.12);
}
.stat-card:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(26, 26, 26, 0.12);
}
.stat-card-icon {
    width: 56rpx;
    height: 56rpx;
    flex-shrink: 0;
}
.stat-card-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
}
.stat-card-title {
    font-size: 24rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1.15;
}
.stat-card-sub {
    font-size: 18rpx;
    color: #8a6f4d;
    font-weight: 500;
    letter-spacing: 1rpx;
    line-height: 1.3;
}
.stat-card-bar {
    height: 14rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #f2e3c4;
    overflow: hidden;
}
.stat-card-bar-fill {
    height: 100%;
    border-radius: 999rpx;
    background: linear-gradient(90deg, #ffd23b 0%, #ff8a3c 100%);
    transition: width 0.4s ease;
}
.stat-card-chevron {
    font-size: 40rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1;
    flex-shrink: 0;
}

/* ===== 机器人横幅 ===== */
.robot-banner {
    position: relative;
    margin: 24rpx 32rpx 0;
    display: flex;
    align-items: center;
    gap: 16rpx;
    background: #1a1a1a;
    border: 3rpx solid #1a1a1a;
    border-radius: 22rpx;
    padding: 20rpx 22rpx;
    box-sizing: border-box;
    overflow: hidden;
    box-shadow: 0 4rpx 0 rgba(26, 26, 26, 0.22);
}
.robot-banner:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(26, 26, 26, 0.22);
}
.robot-banner-img {
    width: 108rpx;
    height: 92rpx;
    flex-shrink: 0;
}
.robot-banner-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6rpx;
    position: relative;
    z-index: 1;
}
.robot-banner-title {
    font-size: 26rpx;
    font-weight: 900;
    color: #ffffff;
    letter-spacing: 1rpx;
    line-height: 1.2;
}
.robot-banner-sub {
    font-size: 20rpx;
    color: #9ee8b0;
    letter-spacing: 1rpx;
}
.robot-banner-arrow {
    font-size: 40rpx;
    font-weight: 900;
    color: #3fe05a;
    line-height: 1;
    flex-shrink: 0;
    position: relative;
    z-index: 1;
}
.robot-banner-checker {
    position: absolute;
    right: -8rpx;
    bottom: -8rpx;
    width: 96rpx;
    height: 56rpx;
    opacity: 0.35;
    background-image: repeating-linear-gradient(
        -45deg,
        #3fe05a 0,
        #3fe05a 7rpx,
        transparent 7rpx,
        transparent 14rpx
    );
    pointer-events: none;
}

/* ===== 好友挑战卡片 ===== */
.pk-card {
    margin: 24rpx 32rpx 0;
    border: 3rpx solid #1a1a1a;
    background: #ffffff;
    box-shadow: 0 4rpx 0 #cc4b37;
    padding: 24rpx 28rpx;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    animation: fadeIn 0.4s ease;
    border-radius: 22rpx;
}
.pk-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.pk-eyebrow {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
    color: #cc4b37;
}
.pk-close {
    font-size: 26rpx;
    color: #8a6f4d;
    padding: 4rpx 10rpx;
}
.pk-line {
    font-size: 26rpx;
    font-weight: 700;
    line-height: 1.5;
    margin-top: 6rpx;
    color: #1a1a1a;
}
.pk-sub {
    font-size: 20rpx;
    color: #8a6f4d;
    letter-spacing: 2rpx;
}
.pk-btn {
    margin-top: 14rpx;
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 12rpx;
    border: 3rpx solid #1a1a1a;
    background: #cc4b37;
    padding: 12rpx 28rpx;
    font-size: 24rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #ffffff;
    border-radius: 999rpx;
}
.pk-btn:active {
    opacity: 0.85;
    transform: translate(2rpx, 2rpx);
}
.pk-btn-arrow {
    color: #ffd23b;
}

/* ===== 六场景宫格 ===== */
.scene-grid {
    display: flex;
    gap: 8rpx;
    padding: 24rpx 32rpx 0;
}
.scene-card {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 3rpx solid #1a1a1a;
    border-radius: 14rpx;
    padding: 16rpx 2rpx;
    box-shadow: 0 3rpx 0 rgba(26, 26, 26, 0.14);
    box-sizing: border-box;
}
.scene-card:active {
    transform: translateY(2rpx);
    box-shadow: 0 1rpx 0 rgba(26, 26, 26, 0.14);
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

/* ===== 日历 / 周报入口 ===== */
.tools-row {
    display: flex;
    gap: 16rpx;
    padding: 24rpx 32rpx 0;
}
.tool {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 22rpx;
    background: #ffffff;
    padding: 20rpx 0;
    box-shadow: 0 4rpx 0 rgba(26, 26, 26, 0.12);
}
.tool:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(26, 26, 26, 0.12);
}
.tool-ico {
    font-size: 28rpx;
    line-height: 1;
}
.tool-label {
    font-size: 24rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 2rpx;
}
.tool-badge {
    font-size: 16rpx;
    font-weight: 900;
    color: #cc4b37;
    margin-left: 4rpx;
}

.home-footnote {
    margin-top: 28rpx;
    font-size: 20rpx;
    color: #b39b76;
    text-align: center;
    line-height: 1.6;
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
    background: #fff4d6;
    border: 3rpx solid #1a1a1a;
    box-shadow: 0 6rpx 0 rgba(26, 26, 26, 0.2);
    border-radius: 28rpx;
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
    color: #1a1a1a;
}
.onboard-sub {
    font-size: 22rpx;
    color: #8a6f4d;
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
    border: 3rpx solid #1a1a1a;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 22rpx;
    font-weight: 900;
    flex-shrink: 0;
    background: #ffd23b;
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
    color: #8a6f4d;
    line-height: 1.6;
}
.onboard-cta {
    border: 3rpx solid #1a1a1a;
    padding: 24rpx;
    text-align: center;
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    background: #1a1a1a;
    color: #fff4d6;
    border-radius: 999rpx;
}
.onboard-cta:active {
    opacity: 0.8;
}

/* ===== 通用动效 ===== */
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

@media (prefers-reduced-motion: reduce) {
    .hero-bubble,
    .mood-chip,
    .mood-reselect {
        animation: none !important;
    }
}
</style>
