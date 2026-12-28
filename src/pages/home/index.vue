<template>
    <view class="nh-page">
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

                <!-- 12 连击「囤粮爆仓」彩蛋：一次性粒子层（独立于带 drop-shadow 的 .hero-mascot） -->
                <view v-if="burstParticles.length" class="hero-burst-layer" aria-hidden="true">
                    <text
                        v-for="p in burstParticles"
                        :key="p.id"
                        class="hero-burst-p"
                        :class="'hero-burst-p--' + p.variant"
                        :style="{
                            left: p.left + 'rpx',
                            top: p.top + 'rpx',
                            color: p.color,
                            fontSize: p.size + 'rpx',
                            animationDelay: p.delay + 'ms',
                            '--dx': p.dx + 'rpx',
                            '--dy': p.dy + 'rpx',
                            '--rot': p.rot + 'deg',
                            '--i': p.i,
                        }"
                    >{{ p.char }}</text>
                </view>

                <!-- 黄卡右上角两个黄色「!!」（仓鼠头顶上方） -->
                <image class="hero-marks" :src="HERO_MARKS_SRC" mode="aspectFit" aria-hidden="true" />

                <!-- 居中开始实验按钮（未答态原图 / 已答态切图「看今日诊断」，同尺寸同盒子） -->
                <view
                    class="hero-start"
                    hover-class="hero-start--pressed"
                    :hover-stay-time="60"
                    @click="onHeroStart"
                >
                    <image v-if="!hasAnswered" class="hero-start-img" :src="START_BUTTON_SRC" mode="widthFix" />
                    <!-- 已答态切图自带「看今日诊断」文字 -->
                    <image v-else class="hero-start-img hero-start-img--done" :src="START_BUTTON_DONE_SRC" mode="widthFix" />
                </view>
            </view>
        </view>

        <!-- ========== 今日选项（5 格整块容器 + 竖分隔线） ========== -->
        <view class="section">
            <view class="today-options" :class="swapRootClass">
                <view class="today-options-pill"><text>今日选项</text></view>
                <view class="today-options-swap" hover-class="today-options-swap--pressed" :hover-stay-time="60" @click="onSwapEntries">
                    <text>换一批</text>
                    <text class="today-options-swap-ico">↻</text>
                </view>
                <view class="today-options-row" :class="swapPhaseClass">
                    <template v-for="(entry, i) in displayEntries" :key="entry.key">
                        <view v-if="i > 0" class="today-options-divider" aria-hidden="true"></view>
                        <view
                            class="today-option"
                            :class="'today-option--slot-' + i"
                            hover-class="today-option--pressed"
                            :hover-stay-time="60"
                            @click="onEntryTap(entry.key)"
                        >
                            <view class="today-option-icon-wrap">
                                <image class="today-option-icon" :src="entry.icon" mode="aspectFit" />
                                <view v-if="entry.key === 'daily' && hasAnswered" class="entry-done"><text>✓</text></view>
                                <view v-if="entry.key === 'locker' && dueCount > 0" class="entry-due"><text>{{ dueCount }}</text></view>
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
                <image v-if="!cell && !isMixUnlocked" class="scene-card-lock scene-card-lock--img" src="/static/home-art/icon_lock.png" mode="aspectFit" />
            </view>
        </view>

        <!-- ========== 日历 / 周报入口 ========== -->
        <view class="tools-row">
            <view class="tool" hover-class="tool--pressed" :hover-stay-time="60" @click="onToolCalendarTap">
                <image
                    class="tool-ico tool-ico--img"
                    src="/static/home-art/icon_calendar.png"
                    mode="aspectFit"
                />
                <text class="tool-label">日历</text>
            </view>
            <view class="tool" hover-class="tool--pressed" :hover-stay-time="60" @click="onToolWeeklyTap">
                <image
                    v-if="weeklyUnlocked"
                    class="tool-ico tool-ico--img"
                    src="/static/home-art/icon_chart.png"
                    mode="aspectFit"
                />
                <image v-else class="tool-ico tool-ico--img" src="/static/home-art/icon_lock.png" mode="aspectFit" />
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

        <!-- ========== 情绪天气 · 今日值班（右下角悬浮按钮 + 浮层面板） ========== -->
        <view class="mood-backdrop" v-if="moodPanelOpen" @click="closeMoodPanel" @touchmove.stop.prevent></view>

        <view
            v-if="moodPanelOpen"
            class="mood-panel"
            :class="{ 'mood-panel--out': moodPanelPhase === 'out' }"
        >
            <view class="mood-panel-tail" aria-hidden="true"></view>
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
                    <image class="mood-option-ico mood-option-ico--img" :src="m.icon" mode="aspectFit" />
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

        <view
            class="mood-zone mood-fab"
            :class="{
                'mood-fab--idle': fabIdle,
                'mood-fab--open': moodPanelOpen,
                'mood-fab--pop-a': fabPopRound > 0 && fabPopRound % 2 === 1,
                'mood-fab--pop-b': fabPopRound > 0 && fabPopRound % 2 === 0,
            }"
            hover-class="mood-fab--pressed"
            :hover-stay-time="60"
            @click.stop="toggleMoodPanel"
        >
            <image class="mood-fab-ico" :src="fabWeatherIcon" mode="aspectFit" />
            <view
                class="mood-fab-tag"
                :class="{ 'mood-fab-tag--dark': fabTagDark }"
                :style="fabTagStyle"
            >
                <text>{{ fabTagText }}</text>
            </view>
            <view v-if="!selectedMood" class="mood-fab-dot" aria-hidden="true">
                <text>记</text>
            </view>
        </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="homeGuideVisible"
            :steps="homeGuideSteps"
            storage-key="neihao_guide_home_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="homeGuideVisible = false"
            @skip="homeGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, getCurrentInstance, onBeforeUnmount } from "vue";
import { scenes as sceneList } from "@/data/questions";
import { onLoad, onShow, onHide, onUnload, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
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
import { getDueWorryCount } from "@/composables/use-worry-locker";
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
    START_BUTTON_DONE_SRC,
    WEATHER_ICON,
    HERO_MARKS_SRC,
    ROBOT_SRC,
    ICON_RAINBOW_SQUARE_SRC,
    HOME_ICON,
    type MascotPose,
} from "@/data/home-art";
import PetMascot from "@/components/pet-mascot.vue";
import HomeMascot from "@/components/home-mascot.vue";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";
import { sfx } from "@/utils/sfx";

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
    { key: "sunny", icon: WEATHER_ICON.sunny, label: "晴朗", color: "#F6C445", dark: false, reply: "今天状态不错，去晒晒太阳吧。", petAction: "happy" },
    { key: "breeze", icon: WEATHER_ICON.breeze, label: "微风", color: "#9DD9C5", dark: false, reply: "有点飘也没关系，站稳就好。", petAction: "wave" },
    { key: "cloudy", icon: WEATHER_ICON.cloudy, label: "阴天", color: "#A8B0BC", dark: false, reply: "闷闷的，喝口水缓缓。", petAction: "sleep" },
    { key: "rain", icon: WEATHER_ICON.rain, label: "小雨", color: "#6E8FB0", dark: true, reply: "下雨也没关系，我陪你待一会儿。", petAction: "heart" },
    { key: "storm", icon: WEATHER_ICON.storm, label: "暴雨", color: "#4B4E6D", dark: true, reply: "雨大就先躲躲，我在这儿。", petAction: "idle" },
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
    if (tapCount.value >= 12) return "star"; // 12 连击彩蛋：抱星星（复用 mascot_star）
    if (isCombo.value) return "back"; // 连击：转身不理你
    if (pokeLine.value) return "peek"; // 单次戳：探出头
    return MOOD_POSE[selectedMoodKey.value ?? ""] ?? "main";
});

// 未选 / 重新选择时展开 dock，选完后收起
const dockVisible = computed(() => !selectedMoodKey.value || reselecting.value);

// ===== 情绪天气浮层面板（FAB 点开，选完自动收起） =====
// 状态机：closed → in（展开）→ out（收起动画）→ closed；out 期间再点 FAB 回到 in
type MoodPanelPhase = "closed" | "in" | "out";
const MOOD_PANEL_OUT_MS = 160;
const MOOD_COLLAPSE_DELAY_MS = 650;
const moodPanelPhase = ref<MoodPanelPhase>("closed");
const moodPanelOpen = computed(() => moodPanelPhase.value !== "closed");
// FAB 选中弹跳用奇偶两套「同名不同 keyframes」的类，连续重选也能重播
const fabPopRound = ref(0);
let moodCollapseTimer: ReturnType<typeof setTimeout> | null = null;
let moodOutTimer: ReturnType<typeof setTimeout> | null = null;

// FAB 展示：未选用晴天图标 + 「情绪天气」黄标；已选显示所选天气图标 + 天气色标签
const fabWeatherIcon = computed(() => selectedMood.value?.icon ?? WEATHER_ICON.sunny);
const fabTagText = computed(() => selectedMood.value?.label ?? "情绪天气");
const fabTagStyle = computed(() =>
    selectedMood.value ? { backgroundColor: selectedMood.value.color } : null,
);
const fabTagDark = computed(() => !!selectedMood.value?.dark);
const fabIdle = computed(() => !selectedMood.value && !moodPanelOpen.value);

function clearMoodPanelTimers() {
    if (moodCollapseTimer !== null) {
        clearTimeout(moodCollapseTimer);
        moodCollapseTimer = null;
    }
    if (moodOutTimer !== null) {
        clearTimeout(moodOutTimer);
        moodOutTimer = null;
    }
}

function resetMoodPanel() {
    clearMoodPanelTimers();
    moodPanelPhase.value = "closed";
    reselecting.value = false;
}

function startMoodPanelOut() {
    if (moodPanelPhase.value !== "in") return;
    if (moodOutTimer !== null) {
        clearTimeout(moodOutTimer);
        moodOutTimer = null;
    }
    // reduced-motion 直接显隐，不等收起动画
    if (prefersReducedMotion()) {
        moodPanelPhase.value = "closed";
        reselecting.value = false;
        return;
    }
    moodPanelPhase.value = "out";
    moodOutTimer = setTimeout(() => {
        moodOutTimer = null;
        moodPanelPhase.value = "closed";
        reselecting.value = false;
    }, MOOD_PANEL_OUT_MS);
}

function closeMoodPanel() {
    if (moodCollapseTimer !== null) {
        clearTimeout(moodCollapseTimer);
        moodCollapseTimer = null;
    }
    startMoodPanelOut();
}

function toggleMoodPanel() {
    if (moodPanelPhase.value === "in") {
        closeMoodPanel();
        return;
    }
    if (moodOutTimer !== null) {
        clearTimeout(moodOutTimer);
        moodOutTimer = null;
    }
    const reopening = moodPanelPhase.value === "out";
    moodPanelPhase.value = "in";
    if (!reopening) {
        try {
            sfx.pop();
        } catch {
            // 音效失败静默
        }
    }
}

function restoreTodayMood() {
    const key = getTodayMoodKey();
    const valid = key !== null && moods.some((m) => m.key === key);
    selectedMoodKey.value = valid ? key : null;
    resetMoodPanel();
    pokeLine.value = "";
}

function selectMood(key: string) {
    trackHomeEntry("mood_" + key);
    selectedMoodKey.value = key;
    reselecting.value = false;
    setTodayMoodKey(key);
    pokeLine.value = "";
    // FAB 弹跳反馈；面板停留展示「今天 · X / 连续 N 天」后自动收起
    fabPopRound.value += 1;
    try {
        sfx.ding();
    } catch {
        // 音效失败静默
    }
    if (moodCollapseTimer !== null) {
        clearTimeout(moodCollapseTimer);
        moodCollapseTimer = null;
    }
    if (moodOutTimer !== null) {
        clearTimeout(moodOutTimer);
        moodOutTimer = null;
    }
    if (moodPanelPhase.value === "out") moodPanelPhase.value = "in";
    if (moodPanelPhase.value === "in") {
        moodCollapseTimer = setTimeout(() => {
            moodCollapseTimer = null;
            startMoodPanelOut();
        }, MOOD_COLLAPSE_DELAY_MS);
    }
}

function startReselect() {
    trackHomeEntry("mood_reselect");
    reselecting.value = true;
    if (moodCollapseTimer !== null) {
        clearTimeout(moodCollapseTimer);
        moodCollapseTimer = null;
    }
    if (moodPanelPhase.value === "out") {
        if (moodOutTimer !== null) {
            clearTimeout(moodOutTimer);
            moodOutTimer = null;
        }
        moodPanelPhase.value = "in";
    }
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
    "连击 ×12，囤的瓜子全爆仓啦！",
];

const pokeNonce = ref(0);
const pokeIndex = ref(0);
const tapCount = ref(0);
let lastTapAt = 0;
let pokeResetTimer: ReturnType<typeof setTimeout> | null = null;
let pokeLineTimer: ReturnType<typeof setTimeout> | null = null;

// 12 连击「囤粮爆仓」一次性粒子（10 颗，只动 transform/opacity）
interface HeroBurstParticle {
    id: number;
    i: number;
    variant: number;
    char: string;
    left: number;
    top: number;
    dx: number;
    dy: number;
    rot: number;
    delay: number;
    size: number;
    color: string;
}
const HERO_BURST_CHARS = ["🌰", "🥜", "🌻", "✨", "●", "◆"];
const HERO_BURST_COLORS = ["#FFD34E", "#FFB8C8", "#FF6659", "#FFA670"];
const HERO_BURST_MS = 1400;
const burstParticles = ref<HeroBurstParticle[]>([]);
let burstSeq = 0;
let burstTimer: ReturnType<typeof setTimeout> | null = null;

function spawnBurst() {
    if (burstTimer !== null) {
        clearTimeout(burstTimer);
        burstTimer = null;
    }
    const list: HeroBurstParticle[] = [];
    for (let i = 0; i < 10; i += 1) {
        const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.6;
        const dist = 120 + Math.random() * 110;
        const dx = Math.round(Math.cos(angle) * dist);
        const dy = Math.round(Math.sin(angle) * dist - 60 - Math.random() * 50);
        list.push({
            id: ++burstSeq,
            i,
            variant: (i % 3) + 1,
            char: HERO_BURST_CHARS[(i + Math.floor(Math.random() * HERO_BURST_CHARS.length)) % HERO_BURST_CHARS.length],
            left: Math.round(150 + Math.random() * 80),
            top: Math.round(150 + Math.random() * 80),
            dx,
            dy,
            rot: Math.round(-180 + Math.random() * 360),
            delay: i * 30,
            size: 26 + Math.round(Math.random() * 16),
            color: HERO_BURST_COLORS[i % HERO_BURST_COLORS.length],
        });
    }
    burstParticles.value = list;
    burstTimer = setTimeout(() => {
        burstTimer = null;
        burstParticles.value = [];
    }, HERO_BURST_MS);
}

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
    let triggerBurst = false;
    if (tapCount.value >= 12) {
        line = COMBO_LINES[3];
        // 只在第 12 下放一次粒子；13+ 保持文案不再放
        triggerBurst = tapCount.value === 12;
    } else if (tapCount.value >= 9) {
        line = COMBO_LINES[2];
    } else if (tapCount.value >= 7) {
        line = COMBO_LINES[1];
    } else if (tapCount.value >= 5) {
        line = COMBO_LINES[0];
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

    if (triggerBurst) spawnBurst();
}

function clearHomeFxTimers() {
    if (burstTimer !== null) {
        clearTimeout(burstTimer);
        burstTimer = null;
    }
    burstParticles.value = [];
    if (pokeResetTimer !== null) {
        clearTimeout(pokeResetTimer);
        pokeResetTimer = null;
    }
    if (pokeLineTimer !== null) {
        clearTimeout(pokeLineTimer);
        pokeLineTimer = null;
    }
    resetSwapIdle();
    resetMoodPanel();
}

onHide(() => {
    clearHomeFxTimers();
    tapCount.value = 0;
    pokeLine.value = "";
});

onUnload(() => {
    clearHomeFxTimers();
    tapCount.value = 0;
    pokeLine.value = "";
});

onBeforeUnmount(() => {
    clearHomeFxTimers();
});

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

// ===== 今日选项（候选池 10 个，每批展示 5 格，「换一批」环形轮换并本地持久化） =====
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
    locker: { key: "locker", label: "寄存柜", icon: HOME_ICON.locker },
    weatherjar: { key: "weatherjar", label: "天气瓶", icon: HOME_ICON.weatherjar },
    popup: { key: "popup", label: "脑内弹窗", icon: HOME_ICON.popup },
};
// offset 0 = 设计稿原 5 格（首次/无存档）；读回上次批次在 onMounted
const entryOffset = ref(0);
const orderedEntries = computed(() =>
    getEntryBatch(entryOffset.value).map((key) => entryDefs[key]),
);
// 「换一批」老虎机两段式：out（旧排 5 格按列错峰滚出）→ 切新批 → in（新排 5 格依次滚入回弹落定）。
// 阶段用 class 驱动；奇偶两套「同名不同 keyframes」保证连点/连续两轮都能重播（不重建节点、不改 :key）。
// 每段都 < 600ms，整段 220 + 500 = 720ms；所有动画只动 transform / opacity。
type SwapPhase = "idle" | "out" | "in";
const SWAP_OUT_MS = 140;
const SWAP_OUT_STEP_MS = 20;
const SWAP_IN_MS = 300;
const SWAP_IN_STEP_MS = 50;
const SWAP_OUT_TOTAL_MS = SWAP_OUT_MS + SWAP_OUT_STEP_MS * 4; // 220ms
const SWAP_IN_TOTAL_MS = SWAP_IN_MS + SWAP_IN_STEP_MS * 4; // 500ms
const swapPhase = ref<SwapPhase>("idle");
const swapRound = ref(0);
// 非 idle 时的渲染快照：out 阶段持有被换下的旧排，in 阶段持有新排（idle 回落到 orderedEntries）
const swapSnapshot = ref<Entry[] | null>(null);
let swapOutTimer: ReturnType<typeof setTimeout> | null = null;
let swapInTimer: ReturnType<typeof setTimeout> | null = null;
const displayEntries = computed<Entry[]>(
    () => swapSnapshot.value ?? orderedEntries.value,
);
const swapRootClass = computed(() => {
    if (swapRound.value === 0) return "";
    return swapRound.value % 2 === 1 ? "today-options--swap-a" : "today-options--swap-b";
});
const swapPhaseClass = computed(() => {
    if (swapPhase.value === "out") return "today-options-row--out";
    if (swapPhase.value === "in") return "today-options-row--in";
    return "";
});

// H5 命中 reduced-motion 时直接换数据、不设延迟；小程序端无可靠 window.matchMedia（可能缺失/恒 false），
// 这里按未开启处理，由 CSS @media (prefers-reduced-motion: reduce) 关动画 + 两段 timer 总时长兜底。
function prefersReducedMotion(): boolean {
    try {
        if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
            return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        }
    } catch {
        // 环境不支持 matchMedia：按未开启处理
    }
    return false;
}

function clearSwapTimers() {
    if (swapOutTimer !== null) {
        clearTimeout(swapOutTimer);
        swapOutTimer = null;
    }
    if (swapInTimer !== null) {
        clearTimeout(swapInTimer);
        swapInTimer = null;
    }
}

// 清理（onHide / onUnload / onBeforeUnmount）与 reduced-motion 兜底：phase 复位 idle，显示回到最新 orderedEntries
function resetSwapIdle() {
    clearSwapTimers();
    swapPhase.value = "idle";
    swapSnapshot.value = null;
}

// 寄存柜到期件数（首页 onShow 刷新，>0 时在「寄存柜」格右上角显示小圆点）
const dueCount = ref(0);
function refreshDueCount() {
    dueCount.value = getDueWorryCount();
}

function onSwapEntries() {
    // 每次点击都照旧前进一批、持久化并埋点一次（与动画阶段无关，连点不丢数据）
    const outgoing = displayEntries.value.slice();
    const next = nextEntryOffset(entryOffset.value);
    entryOffset.value = saveHomeEntryOffset(next);
    trackHomeEntry("swap", { offset: entryOffset.value });

    // 重入：清掉上一轮 timer，从当前正在展示的那一排立刻重新滚出，结束后落入最新的 orderedEntries
    clearSwapTimers();
    if (prefersReducedMotion()) {
        swapPhase.value = "idle";
        swapSnapshot.value = null;
        return;
    }

    swapSnapshot.value = outgoing;
    swapRound.value += 1;
    swapPhase.value = "out";
    swapOutTimer = setTimeout(() => {
        swapOutTimer = null;
        swapSnapshot.value = orderedEntries.value.slice();
        swapPhase.value = "in";
        swapInTimer = setTimeout(() => {
            swapInTimer = null;
            swapPhase.value = "idle";
            swapSnapshot.value = null;
        }, SWAP_IN_TOTAL_MS);
    }, SWAP_OUT_TOTAL_MS);
}

function onEntryTap(key: HomeEntryKey) {
    trackHomeEntry(key);
    if (key === "daily") goDaily();
    else if (key === "relax") goRelease();
    else if (key === "fish") goRelease("fish");
    else if (key === "quiz") startQuiz();
    else if (key === "rank") onWeeklyClick("rank");
    else if (key === "calendar") goCalendar();
    else if (key === "locker") uni.navigateTo({ url: "/pages/locker/index" });
    else if (key === "weatherjar") uni.navigateTo({ url: "/pages/weather-jar/index" });
    else if (key === "popup") uni.navigateTo({ url: "/pages/popup/index" });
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

// ===== 新手漫游引导（一次性） =====
const HOME_GUIDE_KEY = "neihao_guide_home_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const homeGuideVisible = ref(false);
const homeGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".hero-start",
        text: hasAnswered.value
            ? "点这里回看今天的诊断。"
            : "点这里开始今天的「每日一题」，30 秒看出今天的内耗值。",
    },
    {
        target: ".today-options",
        text: "这 5 格是快捷入口；点右上角「换一批」还能轮出日历、心情卡等其它入口。",
    },
    {
        target: ".mood-zone",
        text: "顺手记一下今天的心情——不用答题，点一下就存。",
    },
    {
        target: ".scene-grid",
        text: "想测别的场景点这里；「混题模式」累计打卡 14 天解锁。",
    },
]);

function maybeShowHomeGuide() {
    if (hasSeenGuide(HOME_GUIDE_KEY)) return;
    homeGuideVisible.value = true;
}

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
    refreshDueCount();
    nextTick(() => {
        maybeShowHomeGuide();
    });
});

onShow(() => {
    streak.value = getStreak();
    hasAnswered.value = hasAnsweredToday();
    totalChecked.value = getCollectedDaysCount();
    refreshHomeStats();
    refreshDueCount();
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
    color: #24201F;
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
    border: 3rpx solid #24201F;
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
    border: 3rpx solid #24201F;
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
    border-right: 3rpx solid #24201F;
    border-bottom: 3rpx solid #24201F;
    transform: rotate(45deg);
}
.hero-bubble-text {
    font-size: 32rpx;
    font-weight: 900;
    line-height: 1.32;
    color: #24201F;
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

/* 12 连击「囤粮爆仓」粒子层：位置盒对齐 .hero-mascot，绝不放进带 drop-shadow 的仓鼠容器 */
.hero-burst-layer {
    position: absolute;
    right: -4rpx;
    top: -66rpx;
    width: 380rpx;
    height: 380rpx;
    z-index: 2;
    pointer-events: none;
}
.hero-burst-p {
    position: absolute;
    line-height: 1;
    font-weight: 900;
    opacity: 0;
    pointer-events: none;
}
.hero-burst-p--1 {
    animation: burstUp1 0.95s cubic-bezier(0.16, 0.84, 0.44, 1) both;
}
.hero-burst-p--2 {
    animation: burstUp2 1.05s cubic-bezier(0.16, 0.84, 0.44, 1) both;
}
.hero-burst-p--3 {
    animation: burstUp3 1.1s cubic-bezier(0.16, 0.84, 0.44, 1) both;
}
/* 三段式：中心 scale(.3) 透明 → 喷出 scale(1.15) → 扩散回落透明（只动 transform/opacity） */
@keyframes burstUp1 {
    0% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(0, 0) scale(0.3) rotate(0deg);
    }
    28% {
        opacity: 1;
        transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(1.15) rotate(var(--rot));
    }
    100% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(var(--dx), calc(var(--dy) + 90rpx)) scale(0.7) rotate(var(--rot));
    }
}
@keyframes burstUp2 {
    0% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(0, 0) scale(0.3) rotate(0deg);
    }
    28% {
        opacity: 1;
        transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(1.15) rotate(var(--rot));
    }
    100% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(var(--dx), calc(var(--dy) + 120rpx)) scale(0.6) rotate(var(--rot));
    }
}
@keyframes burstUp3 {
    0% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(0, 0) scale(0.3) rotate(0deg);
    }
    28% {
        opacity: 1;
        transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(1.15) rotate(var(--rot));
    }
    100% {
        opacity: 0;
        transform: translate(-50%, -50%) translate(var(--dx), calc(var(--dy) + 70rpx)) scale(0.85) rotate(var(--rot));
    }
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

/* 已答态：owner 1223 切图「看今日诊断」，与未答态共用 .hero-start-img 盒子（310×107rpx） */
.hero-start-img--done {
    animation: heroStartDoneIn 0.26s ease;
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
    color: #24201F;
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
    display: inline-block;
    font-size: 28rpx;
    line-height: 1;
}
.today-options-row {
    display: flex;
    align-items: stretch;
}
/* 换一批：老虎机两段式（旧排按列错峰滚出 → 新排 5 格依次滚入回弹落定）
   - out: .today-option 140ms ease-in，每列延迟 20ms（总 220ms）
   - in:  .today-option 300ms，每列延迟 50ms（总 500ms）
   - 奇偶两套「同名不同 keyframes」保证连点/连续两轮必重播；fill-mode: both 让延迟期间停在各段起点
   - 只动 transform / opacity；不加 overflow / 模糊 / will-change */
.today-options--swap-a .today-options-row--out .today-option {
    animation: slotCellOutA 0.14s ease-in both;
}
.today-options--swap-b .today-options-row--out .today-option {
    animation: slotCellOutB 0.14s ease-in both;
}
.today-options--swap-a .today-options-row--in .today-option {
    animation: slotCellInA 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.today-options--swap-b .today-options-row--in .today-option {
    animation: slotCellInB 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
}
/* 按列错峰：从左到右 out 每列 +20ms / in 每列 +50ms（选择器带根奇偶类，特异性与上面一致且在后覆盖 delay） */
.today-options--swap-a .today-options-row--out .today-option--slot-0,
.today-options--swap-b .today-options-row--out .today-option--slot-0 {
    animation-delay: 0ms;
}
.today-options--swap-a .today-options-row--out .today-option--slot-1,
.today-options--swap-b .today-options-row--out .today-option--slot-1 {
    animation-delay: 20ms;
}
.today-options--swap-a .today-options-row--out .today-option--slot-2,
.today-options--swap-b .today-options-row--out .today-option--slot-2 {
    animation-delay: 40ms;
}
.today-options--swap-a .today-options-row--out .today-option--slot-3,
.today-options--swap-b .today-options-row--out .today-option--slot-3 {
    animation-delay: 60ms;
}
.today-options--swap-a .today-options-row--out .today-option--slot-4,
.today-options--swap-b .today-options-row--out .today-option--slot-4 {
    animation-delay: 80ms;
}
.today-options--swap-a .today-options-row--in .today-option--slot-0,
.today-options--swap-b .today-options-row--in .today-option--slot-0 {
    animation-delay: 0ms;
}
.today-options--swap-a .today-options-row--in .today-option--slot-1,
.today-options--swap-b .today-options-row--in .today-option--slot-1 {
    animation-delay: 50ms;
}
.today-options--swap-a .today-options-row--in .today-option--slot-2,
.today-options--swap-b .today-options-row--in .today-option--slot-2 {
    animation-delay: 100ms;
}
.today-options--swap-a .today-options-row--in .today-option--slot-3,
.today-options--swap-b .today-options-row--in .today-option--slot-3 {
    animation-delay: 150ms;
}
.today-options--swap-a .today-options-row--in .today-option--slot-4,
.today-options--swap-b .today-options-row--in .today-option--slot-4 {
    animation-delay: 200ms;
}
@keyframes slotCellOutA {
    0% {
        opacity: 1;
        transform: translateY(0);
    }
    100% {
        opacity: 0;
        transform: translateY(-52rpx);
    }
}
@keyframes slotCellOutB {
    0% {
        opacity: 1;
        transform: translateY(0);
    }
    100% {
        opacity: 0;
        transform: translateY(-52rpx);
    }
}
@keyframes slotCellInA {
    0% {
        opacity: 0;
        transform: translateY(52rpx);
    }
    30% {
        opacity: 1;
        transform: translateY(-6rpx);
    }
    55% {
        opacity: 1;
        transform: translateY(2rpx);
    }
    78% {
        opacity: 1;
        transform: translateY(-1rpx);
    }
    100% {
        opacity: 1;
        transform: translateY(0);
    }
}
@keyframes slotCellInB {
    0% {
        opacity: 0;
        transform: translateY(52rpx);
    }
    30% {
        opacity: 1;
        transform: translateY(-6rpx);
    }
    55% {
        opacity: 1;
        transform: translateY(2rpx);
    }
    78% {
        opacity: 1;
        transform: translateY(-1rpx);
    }
    100% {
        opacity: 1;
        transform: translateY(0);
    }
}
/* ↻ 与整段换批（约 0.72s）对齐转一圈 */
.today-options--swap-a .today-options-swap-ico {
    animation: swapIcoSpinA 0.72s cubic-bezier(0.22, 1, 0.36, 1);
}
.today-options--swap-b .today-options-swap-ico {
    animation: swapIcoSpinB 0.72s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes swapIcoSpinA {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
}
@keyframes swapIcoSpinB {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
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
    color: #24201F;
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
    background: #FF6659;
    color: #ffffff;
    font-size: 18rpx;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
}
/* 寄存柜到期件数小圆点（有到期件才显示） */
.entry-due {
    position: absolute;
    right: -10rpx;
    top: -8rpx;
    min-width: 30rpx;
    height: 30rpx;
    padding: 0 6rpx;
    box-sizing: border-box;
    border-radius: 999rpx;
    background: #FF6659;
    color: #ffffff;
    font-size: 18rpx;
    font-weight: 900;
    line-height: 30rpx;
    text-align: center;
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
    color: #24201F;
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
    color: #24201F;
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
    background: #24201F;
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

/* ===== 情绪天气 · 今日值班（右下角悬浮按钮 + 浮层面板） ===== */
/* 透明遮罩：点面板外任意处收起；盖在页面内容之上、面板之下 */
.mood-backdrop {
    position: fixed;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 58;
    background: transparent;
}

/* FAB：贴纸硬阴影圆形按钮，原生 tabBar（webview 外）之上 36rpx；H5 叠 --window-bottom 避开 DOM tabBar */
.mood-fab {
    position: fixed;
    right: 24rpx;
    bottom: 36rpx;
    bottom: calc(36rpx + env(safe-area-inset-bottom, 0px) + var(--window-bottom, 0px));
    z-index: 62;
    width: 112rpx;
    height: 112rpx;
    border-radius: 999rpx;
    background: #fffdf8;
    border: 3rpx solid #24201F;
    box-shadow: 5rpx 5rpx 0 #24201F;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2rpx;
    box-sizing: border-box;
}
.mood-fab:active,
.mood-fab--pressed {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.mood-fab-ico {
    width: 48rpx;
    height: 48rpx;
    display: block;
    transition: transform 0.2s ease;
}
.mood-fab--open .mood-fab-ico {
    transform: rotate(-8deg);
}
.mood-fab-tag {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 3rpx 12rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #ffd23b;
    color: #24201F;
    font-size: 18rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: 1rpx;
    white-space: nowrap;
    box-sizing: border-box;
}
.mood-fab-tag--dark {
    color: #ffffff;
}
/* 未记录提示徽标：右上角「记」 */
.mood-fab-dot {
    position: absolute;
    top: -4rpx;
    right: -4rpx;
    min-width: 30rpx;
    height: 30rpx;
    padding: 0 6rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #ffd23b;
    color: #24201F;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18rpx;
    font-weight: 900;
    line-height: 1;
    box-sizing: border-box;
    z-index: 1;
}
/* 选中弹跳：a/b 两套同名不同 keyframes，连续重选也能重播 */
@keyframes moodFabPopA {
    0% {
        transform: scale(1);
    }
    45% {
        transform: scale(1.12);
    }
    100% {
        transform: scale(1);
    }
}
@keyframes moodFabPopB {
    0% {
        transform: scale(1);
    }
    45% {
        transform: scale(1.12);
    }
    100% {
        transform: scale(1);
    }
}
.mood-fab--pop-a {
    animation: moodFabPopA 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.mood-fab--pop-b {
    animation: moodFabPopB 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}
/* 未记录且面板未开时的轻微漂浮（≤8rpx，只动 transform） */
@keyframes moodFabFloat {
    0%,
    100% {
        transform: translateY(0);
    }
    50% {
        transform: translateY(-8rpx);
    }
}
.mood-fab--idle {
    animation: moodFabFloat 2.8s ease-in-out infinite;
}

/* 浮层面板：FAB 上方弹出，小尾巴指向 FAB；不设 overflow: hidden 以露出尾巴 */
.mood-panel {
    position: fixed;
    left: 24rpx;
    right: 24rpx;
    bottom: 36rpx;
    bottom: calc(36rpx + 112rpx + 22rpx + env(safe-area-inset-bottom, 0px) + var(--window-bottom, 0px));
    z-index: 61;
    background: #fffdf8;
    border: 3rpx solid #24201F;
    border-radius: 32rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
    padding: 20rpx 18rpx 18rpx;
    box-sizing: border-box;
    transform-origin: right bottom;
    animation: moodPanelIn 0.26s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.mood-panel--out {
    animation: moodPanelOut 0.16s ease-in both;
}
@keyframes moodPanelIn {
    from {
        opacity: 0;
        transform: translateY(18rpx) scale(0.94);
    }
    to {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}
@keyframes moodPanelOut {
    from {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
    to {
        opacity: 0;
        transform: translateY(12rpx) scale(0.96);
    }
}
.mood-panel-tail {
    position: absolute;
    right: 44rpx;
    bottom: -15rpx;
    width: 26rpx;
    height: 26rpx;
    background: #fffdf8;
    border-right: 3rpx solid #24201F;
    border-bottom: 3rpx solid #24201F;
    transform: rotate(45deg);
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
    color: #24201F;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    padding: 6rpx 14rpx 6rpx 10rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #ffffff;
    box-shadow: 2rpx 2rpx 0 rgba(36, 32, 31, 0.16);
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
    color: #24201F;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next:active {
    transform: translate(1rpx, 1rpx);
}
.hero-next--pressed {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(36, 32, 31, 0.16);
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
    border-radius: 18rpx;
    background: transparent;
    color: #24201F;
    padding: 10rpx 2rpx 8rpx;
    box-sizing: border-box;
    transition: background-color 0.2s ease, transform 0.2s ease;
}
.mood-option:active {
    transform: translate(1rpx, 1rpx);
}
.mood-option--pressed {
    opacity: 0.86;
    transform: translate(1rpx, 1rpx);
}
.mood-option--sel {
    border-color: #24201F;
    box-shadow: 2rpx 2rpx 0 #24201F;
    transform: translate(-2rpx, -2rpx);
    animation: moodOptionPop 0.28s ease;
}
@keyframes moodOptionPop {
    0% {
        transform: translate(-2rpx, -2rpx) scale(0.96);
    }
    50% {
        transform: translate(-2rpx, -2rpx) scale(1.04);
    }
    100% {
        transform: translate(-2rpx, -2rpx) scale(1);
    }
}
.mood-option--dark {
    color: #ffffff;
}
.mood-option-ico {
    font-size: 40rpx;
    line-height: 1;
}
.mood-option-ico--img {
    width: 48rpx;
    height: 48rpx;
    display: block;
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
    color: rgba(36, 32, 31, 0.45);
    letter-spacing: 2rpx;
}
.mood-chip {
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #ffffff;
    color: #24201F;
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
    color: #24201F;
}
.mood-reselect {
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #ffffff;
    color: #FF6659;
    padding: 8rpx 18rpx;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
    box-shadow: 2rpx 2rpx 0 rgba(36, 32, 31, 0.18);
    animation: chipIn 0.25s ease;
}
.mood-reselect:active {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(36, 32, 31, 0.18);
}
.mood-reselect--pressed {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(36, 32, 31, 0.18);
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
    color: #FF6659;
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
    color: #24201F;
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
    border: 3rpx solid #24201F;
    background: #FF6659;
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
    border: 3rpx solid #24201F;
    border-radius: 14rpx;
    padding: 16rpx 2rpx;
    box-shadow: 0 3rpx 0 rgba(36, 32, 31, 0.14);
    box-sizing: border-box;
}
.scene-card:active {
    transform: translateY(2rpx);
    box-shadow: 0 1rpx 0 rgba(36, 32, 31, 0.14);
}
.scene-card--pressed {
    transform: translateY(2rpx);
    box-shadow: 0 1rpx 0 rgba(36, 32, 31, 0.14);
}
.scene-card-name {
    font-size: 26rpx;
    font-weight: 900;
    color: #24201F;
    line-height: 1.2;
    white-space: nowrap;
}
.scene-card-lock {
    font-size: 16rpx;
    line-height: 1;
    margin-top: 4rpx;
    opacity: 0.55;
}
.scene-card-lock--img {
    width: 28rpx;
    height: 28rpx;
    display: block;
    margin-top: 4rpx;
    opacity: 1;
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
    border: 3rpx solid #24201F;
    border-radius: 22rpx;
    background: #fffdf8;
    padding: 20rpx 0;
    box-shadow: 0 4rpx 0 rgba(36, 32, 31, 0.12);
}
.tool:active {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.12);
}
.tool--pressed {
    transform: translateY(2rpx);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.12);
}
.tool-ico {
    font-size: 28rpx;
    line-height: 1;
    height: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;
}
.tool-ico--img {
    width: 44rpx;
    height: 44rpx;
    display: block;
}
.tool-label {
    font-size: 24rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 2rpx;
}
.tool-badge {
    font-size: 16rpx;
    font-weight: 900;
    color: #FF6659;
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
    .mood-fab,
    .mood-fab--idle,
    .mood-fab--pop-a,
    .mood-fab--pop-b,
    .mood-panel,
    .mood-panel--out,
    .mood-option--sel,
    .hero-start-img--done,
    .today-options--swap-a .today-options-row--out .today-option,
    .today-options--swap-b .today-options-row--out .today-option,
    .today-options--swap-a .today-options-row--in .today-option,
    .today-options--swap-b .today-options-row--in .today-option,
    .today-options--swap-a .today-options-swap-ico,
    .today-options--swap-b .today-options-swap-ico,
    .hero-burst-p {
        animation: none !important;
    }
    .mood-fab-ico {
        transition: none !important;
    }
    .hero-burst-layer {
        display: none;
    }
}
</style>
