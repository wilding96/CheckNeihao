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
                <view class="onboard-cta" hover-class="onboard-cta--pressed" :hover-stay-time="60" @click="dismissOnboarding">
                    <text>OK，开始实验</text>
                </view>
            </view>
        </view>

        <!-- ========== Hero：浅奶油暖黄渐变顶 + 词标 + 倾斜黄卡（全站奶油风） ========== -->
        <view class="hero" :style="heroPadding">
            <view class="hero-wordmark">
                <image class="hero-wordmark-img" :src="WORDMARK_SRC" mode="widthFix" />
            </view>

            <view class="hero-card">
                <view class="hero-card-bg" aria-hidden="true">
                    <view class="hero-card-stripes"></view>
                    <view class="hero-card-checker"></view>
                </view>

                <!-- 白气泡 -->
                <view class="hero-bubble" :key="speechText">
                    <text class="hero-bubble-text">{{ speechText }}</text>
                </view>

                <!-- 右上角粉仓鼠（点本体戳一戳） -->
                <view class="hero-mascot" hover-class="hero-mascot--pressed" :hover-stay-time="60" @click.stop="pokeLead">
                    <HomeMascot :size="380" :poke-nonce="pokeNonce" :pose="mascotPose" />
                </view>

                <!-- 黄卡右上角两个黄色「!!」（仓鼠头顶上方） -->
                <image class="hero-marks" :src="HERO_MARKS_SRC" mode="aspectFit" aria-hidden="true" />

                <!-- 居中开始实验按钮（未答态原图 / 已答态 CSS 同款胶囊「看今日诊断」） -->
                <view
                    class="hero-start"
                    :class="{ 'hero-start--done': hasAnswered }"
                    hover-class="hero-start--pressed"
                    :hover-stay-time="60"
                    @click="onHeroStart"
                >
                    <image v-if="!hasAnswered" class="hero-start-img" :src="START_BUTTON_SRC" mode="widthFix" />
                    <view v-else class="hero-start-done">
                        <view class="hero-start-done-play"></view>
                        <text class="hero-start-done-text">看今日诊断</text>
                        <view class="hero-start-done-arrow"></view>
                    </view>
                </view>
            </view>
        </view>

        <!-- ========== 今日选项（5 格整块容器 + 竖分隔线） ========== -->
        <view class="section">
            <view class="today-options">
                <view class="today-options-pill"><text>今日选项</text></view>
                <view class="today-options-swap" hover-class="today-options-swap--pressed" :hover-stay-time="60" @click="onSwapEntries">
                    <text>换一批</text>
                    <text class="today-options-swap-ico">↻</text>
                </view>
                <view class="today-options-row">
                    <template v-for="(entry, i) in orderedEntries" :key="entry.key">
                        <view v-if="i > 0" class="today-options-divider" aria-hidden="true"></view>
                        <view class="today-option" hover-class="today-option--pressed" :hover-stay-time="60" @click="onEntryTap(entry.key)">
                            <view class="today-option-icon-wrap">
                                <image class="today-option-icon" :src="entry.icon" mode="aspectFit" />
                                <view v-if="entry.key === 'daily' && hasAnswered" class="entry-done"><text>✓</text></view>
                            </view>
                            <text class="today-option-label">{{ entry.label }}</text>
                        </view>
                    </template>
                </view>
            </view>
        </view>

        <!-- ========== 两张数据卡 ========== -->
        <view class="cards-row">
            <view class="stat-card" hover-class="stat-card--pressed" :hover-stay-time="60" @click="onStatAnsweredTap">
                <image class="stat-card-icon" :src="HOME_ICON.calendar" mode="aspectFit" />
                <view class="stat-card-body">
                    <text class="stat-card-title">今日已答 {{ todayAnswerCount }} 题</text>
                    <text class="stat-card-sub">{{ hasAnswered ? "今日已打卡，明天再来" : "再答一题，击败内耗吧！" }}</text>
                </view>
                <text class="stat-card-chevron">›</text>
            </view>
            <view class="stat-card" hover-class="stat-card--pressed" :hover-stay-time="60" @click="onStatNeihaoTap">
                <image class="stat-card-icon" :src="HOME_ICON.flame" mode="aspectFit" />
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

        <!-- ========== 像素机器人横幅（未答进每日一题 / 已答去心情卡） ========== -->
        <view class="robot-banner" hover-class="robot-banner--pressed" :hover-stay-time="60" @click="onRobotBannerTap">
            <image class="robot-banner-img" :src="ROBOT_SRC" mode="aspectFit" />
            <view class="robot-banner-body">
                <text class="robot-banner-title">{{ hasAnswered ? "今日已打卡，去心情卡抽一张" : "不想内耗，先来一题！" }}</text>
                <text class="robot-banner-sub">{{ hasAnswered ? "每天一张，收进你的展柜" : "轻松一下，生活更有趣" }}</text>
            </view>
            <text class="robot-banner-arrow">›</text>
            <view class="robot-banner-checker" aria-hidden="true"></view>
        </view>

        <!-- ========== 情绪天气 · 今日值班（老功能后置） ========== -->
        <view class="mood-zone">
            <view class="mood-zone-head">
                <text class="mood-zone-title">情绪天气 · 今日值班</text>
                <view class="hero-next" hover-class="hero-next--pressed" :hover-stay-time="60" @click.stop="onNextDutyTap">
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
                    hover-class="mood-option--pressed"
                    :hover-stay-time="60"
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
                    <view class="mood-reselect" hover-class="mood-reselect--pressed" :hover-stay-time="60" @click="startReselect">
                        <text class="mood-reselect-ico">↺</text>
                        <text>重新选择</text>
                    </view>
                </template>
                <text v-else class="mood-meta-hint">点一下，不用答题</text>
            </view>
        </view>

        <!-- ===== 好友挑战（分享落地） ===== -->
        <view v-if="pkInvite" class="pk-card">
            <view class="pk-head">
                <text class="pk-eyebrow">⚡ 好友战书</text>
                <text class="pk-close" hover-class="pk-close--pressed" :hover-stay-time="60" @click="pkInvite = null">✕</text>
            </view>
            <text class="pk-line">TA 的「{{ pkInvite.sceneName }}」内耗值 {{ pkInvite.score }}%</text>
            <text class="pk-sub">不服？来测测你的内耗值</text>
            <view class="pk-btn" hover-class="pk-btn--pressed" :hover-stay-time="60" @click="acceptPk">
                <text>接受挑战</text>
                <text class="pk-btn-arrow">→</text>
            </view>
        </view>

        <!-- ========== 六场景宫格 ========== -->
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
                hover-class="scene-card--pressed"
                :hover-stay-time="60"
                @click="cell ? onSceneCardTap(cell.id) : onMixClick()"
            >
                <text class="scene-card-name">{{ cell ? cell.short : "混题" }}</text>
                <text v-if="!cell && !isMixUnlocked" class="scene-card-lock">🔒</text>
            </view>
        </view>

        <!-- ========== 日历 / 周报入口 ========== -->
        <view class="tools-row">
            <view class="tool" hover-class="tool--pressed" :hover-stay-time="60" @click="onToolCalendarTap">
                <text class="tool-ico">📅</text>
                <text class="tool-label">日历</text>
            </view>
            <view class="tool" hover-class="tool--pressed" :hover-stay-time="60" @click="onToolWeeklyTap">
                <text class="tool-ico">{{ weeklyUnlocked ? "📊" : "🔒" }}</text>
                <text class="tool-label">
                    周报<text v-if="!weeklyUnlocked" class="tool-badge">{{ totalChecked }}/7</text>
                </text>
            </view>
        </view>

        <!-- ========== 脚注 ========== -->
        <view class="home-footnote">
            <text class="home-footnote-meta">{{ shortDateLabel }} · VOL.{{ issueNo }}</text>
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
import {
    getEntryBatch,
    loadHomeEntryOffset,
    saveHomeEntryOffset,
    nextEntryOffset,
    pickNextQuizScene,
    type HomeEntryKey,
} from "@/composables/use-home-entries";
import { getPetCoatName, type PetAction } from "@/data/desktop-pets";
import {
    WORDMARK_SRC,
    START_BUTTON_SRC,
    HERO_MARKS_SRC,
    ROBOT_SRC,
    ICON_RAINBOW_SQUARE_SRC,
    HOME_ICON,
    type MascotPose,
} from "@/data/home-art";
import PetMascot from "@/components/pet-mascot.vue";
import HomeMascot from "@/components/home-mascot.vue";

const { trackPageView, trackSceneSelect, trackShare, trackHomeEntry } = useAnalytics();
const { has: hasUnlock } = useUnlocks();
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
    () => pokeLine.value || selectedMood.value?.reply || "今天状态不错，给自己点个赞吧。",
);

// 天气 → 吉祥物姿态（素材包 4 姿态）
const MOOD_POSE: Record<string, MascotPose> = {
    sunny: "star", // 晴朗：抱星星
    cloudy: "peek", // 阴天：探头
    rain: "main", // 小雨：正面陪你
    storm: "main", // 暴雨：正面
    breeze: "main", // 微风：正面
};
const mascotPose = computed<MascotPose>(() => {
    if (isCombo.value) return "back"; // 连击：转身不理你
    if (pokeLine.value) return "peek"; // 单次戳：探出头
    return MOOD_POSE[selectedMoodKey.value ?? ""] ?? "main";
});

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
    trackHomeEntry("mood_" + key);
    selectedMoodKey.value = key;
    reselecting.value = false;
    setTodayMoodKey(key);
    pokeLine.value = "";
}

function startReselect() {
    trackHomeEntry("mood_reselect");
    reselecting.value = true;
}

// 同步初始化：避免首屏先显示未选态再闪回已选态
restoreTodayMood();

const petTeam = getDailyPetTeam();

// ===== 明日值班预告 =====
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
    trackHomeEntry("mood_next_duty");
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

// ===== 今日选项（候选池 7 个，每批展示 5 格，「换一批」环形轮换并本地持久化） =====
interface Entry {
    key: HomeEntryKey;
    label: string;
    icon: string;
}
const entryDefs: Record<HomeEntryKey, Entry> = {
    daily: { key: "daily", label: "每日一题", icon: HOME_ICON.daily },
    relax: { key: "relax", label: "放松一下", icon: HOME_ICON.relax },
    fish: { key: "fish", label: "摸鱼模式", icon: HOME_ICON.planet },
    quiz: { key: "quiz", label: "内耗小测", icon: HOME_ICON.quiz },
    rank: { key: "rank", label: "排行榜", icon: HOME_ICON.trophy },
    calendar: { key: "calendar", label: "日历", icon: HOME_ICON.calendar },
    mood: { key: "mood", label: "心情卡", icon: ICON_RAINBOW_SQUARE_SRC },
};
// offset 0 = 设计稿原 5 格（首次/无存档）；读回上次批次在 onMounted
const entryOffset = ref(0);
const orderedEntries = computed(() =>
    getEntryBatch(entryOffset.value).map((key) => entryDefs[key]),
);

function onSwapEntries() {
    const next = nextEntryOffset(entryOffset.value);
    entryOffset.value = saveHomeEntryOffset(next);
    trackHomeEntry("swap", { offset: entryOffset.value });
}

function onEntryTap(key: HomeEntryKey) {
    trackHomeEntry(key);
    if (key === "daily") goDaily();
    else if (key === "relax") goRelease();
    else if (key === "fish") goRelease("fish");
    else if (key === "quiz") startQuiz();
    else if (key === "rank") onWeeklyClick("rank");
    else if (key === "calendar") goCalendar();
    else goMoodCard();
}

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

// ===== 打卡奖励：已由每日一题「挑战完成」屏承接（reward_shown_date 由该屏写入），首页不再弹旧 RewardModal =====

// ===== 场景选择 =====
const startScene = (id: string) => {
    trackSceneSelect(id);
    uni.navigateTo({
        url: "/pages/quiz/index?sceneId=" + id,
    });
};

const onSceneCardTap = (id: string) => {
    trackHomeEntry("scene_" + id);
    startScene(id);
};

const onMixClick = () => {
    if (isMixUnlocked.value) {
        trackHomeEntry("scene_mix");
        uni.navigateTo({ url: "/pages/quiz/index?sceneId=mix" });
    } else {
        trackHomeEntry("mix_locked", { streak: streak.value });
        const progress = Math.min(streak.value, 14);
        uni.showToast({ title: `打卡 ${progress}/14 天解锁混题`, icon: "none" });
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

const onToolCalendarTap = () => {
    trackHomeEntry("tool_calendar");
    goCalendar();
};

const onWeeklyClick = (from: "weekly" | "rank" = "weekly") => {
    if (!weeklyUnlocked.value) {
        const title =
            from === "rank"
                ? `打卡满 7 天解锁周报 · 排行榜（当前 ${totalChecked.value}/7）`
                : `打卡满 7 天解锁周报（当前 ${totalChecked.value}/7）`;
        uni.showToast({ title, icon: "none" });
        return;
    }
    uni.navigateTo({ url: "/pages/weekly/index" });
};

const onToolWeeklyTap = () => {
    trackHomeEntry("tool_weekly");
    onWeeklyClick("weekly");
};

onMounted(() => {
    measureStatusBar();
    entryOffset.value = loadHomeEntryOffset();
    streak.value = getStreak();
    hasAnswered.value = hasAnsweredToday();
    totalChecked.value = getCollectedDaysCount();
    refreshHomeStats();
    checkFirstVisit();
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

const goMoodCard = () => {
    uni.switchTab({
        url: "/pages/mood-card/index",
    });
};

const goRelease = (mode?: "fish") => {
    uni.navigateTo({
        url: mode === "fish" ? "/pages/release/index?mode=fish" : "/pages/release/index",
    });
};

// ===== 首页主入口（按今日是否已答切换去处 + 埋点） =====
const onHeroStart = () => {
    trackHomeEntry("hero_start", { state: hasAnswered.value ? "done" : "todo" });
    goDaily();
};

const onRobotBannerTap = () => {
    const state = hasAnswered.value ? "done" : "todo";
    trackHomeEntry("robot_banner", { state });
    if (hasAnswered.value) goMoodCard();
    else goDaily();
};

const onStatAnsweredTap = () => {
    trackHomeEntry("stat_answered");
    goDaily();
};

const onStatNeihaoTap = () => {
    trackHomeEntry("stat_neihao");
    startQuiz();
};

// 内耗小测：从 5 个场景随机抽一个（连续两次不重复），不走 mix
const QUIZ_SCENE_IDS = sceneList.map((s) => s.id);
const startQuiz = () => {
    const sceneId = pickNextQuizScene(QUIZ_SCENE_IDS);
    if (sceneId) startScene(sceneId);
};

</script>

<style>
page {
    background-color: #fbe6cd;
}
</style>

<style scoped>
/* ========================================
   首页：100% 对齐设计稿布局
   浅奶油暖黄渐变顶 → 倾斜黄卡 → 今日选项 5 格 → 数据卡 2 张 → 机器人横幅 → 底栏
   ======================================== */
.nh-page {
    padding: 0 0 64rpx;
    background-color: #fbe6cd;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    box-sizing: border-box;
}

/* ===== Hero：浅奶油 → 暖黄渐变顶 + 词标 + 倾斜黄卡 ===== */
.hero {
    position: relative;
    padding-left: 24rpx;
    padding-right: 24rpx;
    padding-bottom: 18rpx;
    background: linear-gradient(
        180deg,
        #fff9f0 0%,
        #fff4dc 44%,
        #fbe6cd 76%
    );
    box-sizing: border-box;
}

/* 品牌词标（素材包原图，略叠黄卡） */
.hero-wordmark {
    position: relative;
    z-index: 4;
    display: flex;
    justify-content: flex-start;
    padding: 18rpx 0 0 6rpx;
    margin-bottom: -38rpx;
}
.hero-wordmark-img {
    width: 384rpx;
    height: 153rpx;
    display: block;
    transform: rotate(-3deg);
    transform-origin: left center;
}

/* 黄卡（约 700×322rpx，右高左低的倾斜，贴纸软阴影） */
.hero-card {
    position: relative;
    width: 702rpx;
    height: 322rpx;
    margin: 0 auto;
    border-radius: 34rpx;
    border: 3rpx solid #1a1a1a;
    background: linear-gradient(180deg, #ffe27a 0%, #ffd14d 100%);
    box-shadow:
        0 0 0 5rpx #fffdf8,
        0 18rpx 30rpx rgba(150, 100, 30, 0.28);
    transform: rotate(-3deg);
    box-sizing: border-box;
    overflow: visible;
}

/* 卡面装饰层（负责裁剪棋盘格 / 斜条纹） */
.hero-card-bg {
    position: absolute;
    inset: 0;
    border-radius: 32rpx;
    overflow: hidden;
    pointer-events: none;
}
/* 右上斜条纹 */
.hero-card-stripes {
    position: absolute;
    right: -30rpx;
    top: -30rpx;
    width: 240rpx;
    height: 240rpx;
    opacity: 0.28;
    background-image: repeating-linear-gradient(
        -45deg,
        #fff6c9 0,
        #fff6c9 10rpx,
        transparent 10rpx,
        transparent 26rpx
    );
}
/* 左下棋盘格 */
.hero-card-checker {
    position: absolute;
    left: 26rpx;
    bottom: 14rpx;
    width: 150rpx;
    height: 100rpx;
    opacity: 0.6;
    background-image:
        linear-gradient(45deg, #f5b321 25%, transparent 25%, transparent 75%, #f5b321 75%),
        linear-gradient(45deg, #f5b321 25%, transparent 25%, transparent 75%, #f5b321 75%);
    background-size: 34rpx 34rpx;
    background-position: 0 0, 17rpx 17rpx;
}

/* 白气泡（左上） */
.hero-bubble {
    position: absolute;
    left: 20rpx;
    top: 50rpx;
    z-index: 2;
    width: 306rpx;
    box-sizing: border-box;
    background: #ffffff;
    border: 3rpx solid #1a1a1a;
    border-radius: 26rpx;
    padding: 18rpx 20rpx;
    box-shadow: 4rpx 5rpx 0 rgba(120, 80, 20, 0.22);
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
    right: 54rpx;
    bottom: -13rpx;
    width: 22rpx;
    height: 22rpx;
    background: #ffffff;
    border-right: 3rpx solid #1a1a1a;
    border-bottom: 3rpx solid #1a1a1a;
    transform: rotate(45deg);
}
.hero-bubble-text {
    font-size: 32rpx;
    font-weight: 900;
    line-height: 1.32;
    color: #1a1a1a;
    letter-spacing: 1rpx;
}

/* 右上角粉仓鼠（头顶超出卡上边） */
.hero-mascot {
    position: absolute;
    right: -4rpx;
    top: -66rpx;
    z-index: 3;
    width: 380rpx;
    height: 380rpx;
    transform: rotate(2deg);
    filter: drop-shadow(0 8rpx 10rpx rgba(120, 80, 30, 0.22));
}
.hero-mascot:active {
    opacity: 0.92;
}
.hero-mascot--pressed {
    opacity: 0.9;
}

/* 黄卡右上角两个黄色「!!」贴纸（悬在仓鼠头顶上方，随卡一起倾斜） */
.hero-marks {
    position: absolute;
    left: 537rpx;
    top: -98rpx;
    z-index: 3;
    width: 78rpx;
    height: 84rpx;
    /* 浅奶油底上补一点暖棕投影，让黄色「!!」贴纸边缘不发虚 */
    filter: drop-shadow(0 4rpx 2rpx rgba(120, 80, 30, 0.36));
    pointer-events: none;
}

/* 开始实验（约卡宽 44%，居中） */
.hero-start {
    position: absolute;
    left: 50%;
    bottom: 8rpx;
    z-index: 4;
    width: 310rpx;
    transform: translateX(-50%);
}
.hero-start-img {
    width: 310rpx;
    height: 107rpx;
    display: block;
}
.hero-start:active {
    transform: translateX(-50%) translateY(3rpx);
}
.hero-start--pressed {
    transform: translateX(-50%) translateY(3rpx);
    opacity: 0.94;
}

/* 已答态：CSS 画的同款黑底黄边白字胶囊（对齐 start_button 原图：可见胶囊 ≈290×86rpx，上留 ~11rpx） */
.hero-start--done {
    height: 107rpx;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 15rpx;
    box-sizing: border-box;
}
.hero-start-done {
    width: 282rpx;
    height: 78rpx;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7rpx;
    background: #1a1a1a;
    border: 4rpx solid #ffd34e;
    border-radius: 999rpx;
    /* 贴纸式双圈（黑缝 + 外细黄圈）+ 右下硬阴影：可见外沿 ≈290×86rpx */
    box-shadow: 0 0 0 2rpx #1a1a1a, 0 0 0 4rpx #ffd34e, 6rpx 6rpx 0 #1a1a1a;
    animation: heroStartDoneIn 0.26s ease;
}
.hero-start-done-play {
    width: 0;
    height: 0;
    border-style: solid;
    border-width: 14rpx 0 14rpx 24rpx;
    border-color: transparent transparent transparent #ffffff;
    margin-right: 1rpx;
}
.hero-start-done-text {
    font-size: 32rpx;
    font-weight: 900;
    color: #ffffff;
    letter-spacing: 1rpx;
    line-height: 1;
    white-space: nowrap;
}
.hero-start-done-arrow {
    width: 16rpx;
    height: 16rpx;
    box-sizing: border-box;
    border-right: 6rpx solid #ffd34e;
    border-bottom: 6rpx solid #ffd34e;
    border-bottom-right-radius: 3rpx;
    transform: rotate(-45deg);
    margin-left: 1rpx;
    margin-right: 2rpx;
}
@keyframes heroStartDoneIn {
    from {
        opacity: 0;
        transform: scale(0.92) translateY(4rpx);
    }
    to {
        opacity: 1;
        transform: scale(1) translateY(0);
    }
}

/* ===== 今日选项（整块 cream 容器 + 黄 pill + 换一批 + 5 格竖分隔线） ===== */
.section {
    padding: 30rpx 20rpx 0;
}
.today-options {
    position: relative;
    border-radius: 34rpx;
    background: #fffdf8;
    padding: 52rpx 10rpx 18rpx;
    box-shadow: 0 10rpx 24rpx rgba(150, 110, 50, 0.14);
    box-sizing: border-box;
}
.today-options-pill {
    position: absolute;
    left: 21rpx;
    top: -16rpx;
    display: inline-flex;
    padding: 10rpx 30rpx;
    border-radius: 999rpx;
    background: #ffd23b;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #1a1a1a;
    box-shadow: 0 6rpx 14rpx rgba(210, 160, 30, 0.34);
}
.today-options-swap {
    position: absolute;
    right: 28rpx;
    top: 18rpx;
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
    font-size: 22rpx;
    font-weight: 600;
    color: #746e68;
    letter-spacing: 1rpx;
    padding: 4rpx 6rpx;
}
.today-options-swap:active {
    opacity: 0.65;
}
.today-options-swap--pressed {
    opacity: 0.6;
    transform: translateY(1rpx);
}
.today-options-swap-ico {
    font-size: 28rpx;
    line-height: 1;
}
.today-options-row {
    display: flex;
    align-items: stretch;
}
.today-options-divider {
    width: 2rpx;
    margin: 18rpx 0;
    background: #eee2cf;
    flex-shrink: 0;
}
.today-option {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    padding: 2rpx 2rpx 0;
    box-sizing: border-box;
}
.today-option:active {
    transform: translateY(2rpx);
}
.today-option--pressed {
    transform: translateY(2rpx);
    opacity: 0.82;
}
.today-option-icon-wrap {
    position: relative;
    width: 84rpx;
    height: 84rpx;
}
.today-option-icon {
    width: 84rpx;
    height: 84rpx;
    display: block;
}
.today-option-label {
    font-size: 22rpx;
    font-weight: 700;
    color: #1a1a1a;
    letter-spacing: 0;
    line-height: 1.1;
    white-space: nowrap;
}
.entry-done {
    position: absolute;
    right: -8rpx;
    top: -8rpx;
    width: 30rpx;
    height: 30rpx;
    border-radius: 50%;
    background: #cc4b37;
    color: #ffffff;
    font-size: 18rpx;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
}

/* ===== 数据卡（奶油底 + 图标 + 暖黄进度条 + 右 chevron） ===== */
.cards-row {
    display: flex;
    gap: 16rpx;
    padding: 18rpx 20rpx 0;
}
.stat-card {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10rpx;
    border-radius: 28rpx;
    background: #fffdf8;
    padding: 16rpx 14rpx;
    box-sizing: border-box;
    box-shadow: 0 10rpx 22rpx rgba(150, 110, 50, 0.12);
}
.stat-card:active {
    transform: translateY(2rpx);
}
.stat-card--pressed {
    transform: translateY(2rpx);
    box-shadow: 0 4rpx 12rpx rgba(150, 110, 50, 0.12);
}
.stat-card-icon {
    width: 54rpx;
    height: 54rpx;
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
    white-space: nowrap;
}
.stat-card-sub {
    font-size: 16rpx;
    color: #8a7560;
    font-weight: 500;
    letter-spacing: 0;
    line-height: 1.3;
    white-space: nowrap;
}
.stat-card-bar {
    height: 12rpx;
    border-radius: 999rpx;
    background: #f3e3c8;
    overflow: hidden;
}
.stat-card-bar-fill {
    height: 100%;
    border-radius: 999rpx;
    background: linear-gradient(90deg, #ffd23b 0%, #ff8a3c 100%);
    transition: width 0.4s ease;
}
.stat-card-chevron {
    font-size: 38rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1;
    flex-shrink: 0;
}

/* ===== 机器人横幅 ===== */
.robot-banner {
    position: relative;
    margin: 18rpx 20rpx 0;
    display: flex;
    align-items: center;
    gap: 14rpx;
    background: #1a1a1a;
    border-radius: 28rpx;
    padding: 14rpx 20rpx;
    box-sizing: border-box;
    overflow: hidden;
    box-shadow: 0 10rpx 20rpx rgba(60, 40, 20, 0.22);
}
.robot-banner:active {
    transform: translateY(2rpx);
}
.robot-banner--pressed {
    transform: translateY(2rpx);
    opacity: 0.94;
    box-shadow: 0 4rpx 12rpx rgba(60, 40, 20, 0.2);
}
.robot-banner-img {
    width: 96rpx;
    height: 81rpx;
    flex-shrink: 0;
}
.robot-banner-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4rpx;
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
    right: -10rpx;
    bottom: -10rpx;
    width: 120rpx;
    height: 70rpx;
    opacity: 0.55;
    background-image:
        linear-gradient(45deg, #3fe05a 25%, transparent 25%, transparent 75%, #3fe05a 75%),
        linear-gradient(45deg, #3fe05a 25%, transparent 25%, transparent 75%, #3fe05a 75%);
    background-size: 26rpx 26rpx;
    background-position: 0 0, 13rpx 13rpx;
    pointer-events: none;
}

/* ===== 情绪天气 · 今日值班（老功能后置区块） ===== */
.mood-zone {
    margin: 22rpx 20rpx 0;
    border-radius: 28rpx;
    background: #fffdf8;
    padding: 20rpx 18rpx;
    box-shadow: 0 10rpx 22rpx rgba(150, 110, 50, 0.12);
    box-sizing: border-box;
}
.mood-zone-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
    margin-bottom: 14rpx;
}
.mood-zone-title {
    font-size: 22rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    padding: 6rpx 14rpx 6rpx 10rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.16);
    flex-shrink: 0;
}
.hero-next-label {
    font-size: 16rpx;
    font-weight: 700;
    color: #8a7560;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next-pet {
    width: 38rpx;
    height: 38rpx;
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
.hero-next--pressed {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(26, 26, 26, 0.16);
}

.dock {
    display: flex;
    gap: 6rpx;
    width: 100%;
    background: #fdf6e9;
    border-radius: 20rpx;
    padding: 8rpx;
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
    padding: 10rpx 2rpx 8rpx;
    box-sizing: border-box;
    transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}
.mood-option:active {
    transform: translate(1rpx, 1rpx);
}
.mood-option--pressed {
    opacity: 0.86;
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
    font-size: 40rpx;
    line-height: 1;
}
.mood-option-label {
    font-size: 20rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1;
}

.mood-meta {
    min-height: 56rpx;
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
    color: rgba(26, 26, 26, 0.45);
    letter-spacing: 2rpx;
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
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #ffffff;
    color: #cc4b37;
    padding: 8rpx 18rpx;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
    box-shadow: 2rpx 2rpx 0 rgba(26, 26, 26, 0.18);
    animation: chipIn 0.25s ease;
}
.mood-reselect:active {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(26, 26, 26, 0.18);
}
.mood-reselect--pressed {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(26, 26, 26, 0.18);
    opacity: 0.9;
}
.mood-reselect-ico {
    font-size: 22rpx;
    line-height: 1;
}

/* ===== 好友挑战卡片 ===== */
.pk-card {
    margin: 22rpx 20rpx 0;
    background: #fffdf8;
    box-shadow: 0 10rpx 22rpx rgba(150, 110, 50, 0.14);
    padding: 24rpx 28rpx;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    animation: fadeIn 0.4s ease;
    border-radius: 28rpx;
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
    color: #8a7560;
    padding: 4rpx 10rpx;
}
.pk-close--pressed {
    opacity: 0.5;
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
    color: #8a7560;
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
.pk-btn--pressed {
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
    padding: 22rpx 20rpx 0;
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
.scene-card--pressed {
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
    padding: 22rpx 20rpx 0;
}
.tool {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    border: 3rpx solid #1a1a1a;
    border-radius: 22rpx;
    background: #fffdf8;
    padding: 20rpx 0;
    box-shadow: 0 4rpx 0 rgba(26, 26, 26, 0.12);
}
.tool:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(26, 26, 26, 0.12);
}
.tool--pressed {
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
    margin-top: 26rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6rpx;
    font-size: 20rpx;
    color: #b39b76;
    text-align: center;
    line-height: 1.6;
}
.home-footnote-meta {
    font-size: 18rpx;
    font-weight: 600;
    letter-spacing: 2rpx;
    color: #b39b76;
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
.onboard-cta--pressed {
    opacity: 0.82;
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
    .mood-reselect,
    .hero-start-done {
        animation: none !important;
    }
}
</style>
