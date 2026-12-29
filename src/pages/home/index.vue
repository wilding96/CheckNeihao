<template>
    <view class="nh-page">
        <!-- ============================================================
             首屏：3D 奶油风主视觉（设计稿 750×1616rpx 坐标系）
             伪 3D：.hero-stage（perspective: 1200rpx）→ .hero-world（preserve-3d）
             → 4 个绝对定位图层：底框 / 粉仓鼠 / 气泡 / 主按钮
             ⚠ stage/world 禁止任何 grouping 属性（overflow / opacity<1 / filter / isolation 等）
             ============================================================ -->
        <view class="hero" :style="heroPadding">
            <view class="hero-coords">
                <!-- 背景装饰：透视网格地面 + 地平线高光 + 柔光光晕 + 爆闪 / 四角星 / 彩纸 / 白球（2D，aria-hidden） -->
                <view class="hero-bg" aria-hidden="true">
                    <!-- 透视网格地面（2D 装饰层，在 .hero-stage 之外）：外层 2D 容器负责 perspective / 雾化遮罩 / 裁边 -->
                    <view class="bg-floor-stage">
                        <view class="bg-floor"></view>
                    </view>
                    <!-- 地平线高光：网格远端上沿的极淡横向亮带 -->
                    <view class="bg-horizon"></view>
                    <!-- 展示框后的柔光光晕（2D 层，衬在 3D 舞台后面） -->
                    <view class="stage-glow"></view>
                    <view class="deco-burst deco-burst--l">
                        <view class="deco-ray deco-ray--l1"></view>
                        <view class="deco-ray deco-ray--l2"></view>
                        <view class="deco-ray deco-ray--l3"></view>
                    </view>
                    <view class="deco-burst deco-burst--r">
                        <view class="deco-ray deco-ray--r1"></view>
                        <view class="deco-ray deco-ray--r2"></view>
                        <view class="deco-ray deco-ray--r3"></view>
                    </view>
                    <view class="deco-star deco-star--pink-r"></view>
                    <view class="deco-star deco-star--gold-l"></view>
                    <view class="deco-confetti deco-confetti--pink-top"></view>
                    <view class="deco-confetti deco-confetti--yellow-l"></view>
                    <view class="deco-confetti deco-confetti--orange-r"></view>
                    <view class="deco-confetti deco-confetti--yellow-r"></view>
                    <view class="deco-confetti deco-confetti--pink-r"></view>
                    <view class="deco-ball deco-ball--r"></view>
                    <view class="deco-ball deco-ball--l"></view>
                </view>

                <!-- 伪 3D 舞台（perspective 容器：自身无 transform、无 grouping 属性） -->
                <view class="hero-stage">
                    <view class="hero-world">
                        <!-- 层 1：黄色底框（最远，translateZ 负值） -->
                        <view class="hero-layer hero-layer--base">
                            <view class="hero-base-anim">
                                <image class="hero-base-img" :src="HOME3D_ART.tray" mode="scaleToFill" />
                            </view>
                        </view>

                        <!-- 层 2：粉仓鼠（被托盘开口下沿裁切；点本体戳一戳） -->
                        <view class="hero-layer hero-layer--mascot">
                            <view
                                class="hero-mascot-anim"
                                :class="pokeNonce > 0 ? (pokeNonce % 2 === 1 ? 'hero-mascot-anim--poke-a' : 'hero-mascot-anim--poke-b') : ''"
                                hover-class="hero-mascot--pressed"
                                :hover-stay-time="60"
                                @click.stop="pokeLead"
                            >
                                <view class="hero-mascot-clip">
                                    <image class="hero-mascot-img" :src="mascotSrc" mode="scaleToFill" />
                                </view>
                            </view>
                        </view>

                        <!-- 层 3：米色气泡（叠加在框右上；不拦截点击，尾巴指向仓鼠） -->
                        <view class="hero-layer hero-layer--bubble" aria-hidden="true">
                            <view class="hero-bubble-anim" :key="speechText">
                                <view class="hero-bubble">
                                    <text class="hero-bubble-text">{{ speechText }}</text>
                                    <view class="hero-bubble-tail"></view>
                                </view>
                            </view>
                        </view>

                        <!-- 层 4：主按钮（最前，压在底框前脸上；GuideTour 目标 .hero-start） -->
                        <view class="hero-layer hero-layer--cta">
                            <view class="hero-start-anim">
                                <view
                                    class="hero-start"
                                    hover-class="hero-start--pressed"
                                    :hover-stay-time="60"
                                    @click="onHeroStart"
                                >
                                    <image
                                        v-if="!hasAnswered"
                                        class="hero-start-img"
                                        :src="HOME3D_ART.startButton"
                                        mode="scaleToFill"
                                    />
                                    <view v-else class="hero-start-done">
                                        <text class="hero-start-done-text">看今日诊断</text>
                                        <text class="hero-start-done-chev">›</text>
                                    </view>
                                </view>
                            </view>
                        </view>
                    </view>
                </view>

                <!-- 词标（2D 层压底框顶边，z 高于舞台） -->
                <view class="hero-wordmark" aria-hidden="true">
                    <image class="hero-wordmark-img" :src="HOME3D_ART.wordmark" mode="scaleToFill" />
                </view>

                <!-- 仓鼠周围小星点（2D，压舞台之上，不挡点击） -->
                <view class="hero-sparkles" aria-hidden="true">
                    <view class="deco-star deco-star--cream-c"></view>
                    <view class="deco-star deco-star--gold-c"></view>
                    <view class="deco-star deco-star--pink-s"></view>
                </view>

                <!-- 12 连击「囤粮爆仓」粒子层（独立于带 drop-shadow 的仓鼠层） -->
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

                <!-- 机器人 + 状态行（三热区：机器人 / 今日已答 / 内耗值） -->
                <view class="hero-status">
                    <view
                        class="hero-robot"
                        hover-class="hero-robot--pressed"
                        :hover-stay-time="60"
                        @click.stop="onRobotBannerTap"
                    >
                        <image class="hero-robot-img" :src="HOME3D_ART.robot" mode="scaleToFill" />
                    </view>
                    <view class="hero-status-pill">
                        <view
                            class="hero-status-hit hero-status-hit--answered"
                            hover-class="hero-status-hit--pressed"
                            :hover-stay-time="60"
                            @click.stop="onStatAnsweredTap"
                        ><text>今日已答 {{ todayAnswerCount }} 题</text></view>
                        <text class="hero-status-sep">·</text>
                        <view
                            class="hero-status-hit hero-status-hit--neihao"
                            hover-class="hero-status-hit--pressed"
                            :hover-stay-time="60"
                            @click.stop="onStatNeihaoTap"
                        ><text>内耗值 {{ latestNeihao === null ? "未测" : latestNeihao + "%" }}</text></view>
                    </view>
                </view>

                <!-- 三件 3D 入口：云朵（情绪天气，GuideTour 目标 .mood-zone）/ 掌机（解压释放）/ 玻璃瓶（情绪寄存） -->
                <view
                    class="hero-entry hero-entry--cloud mood-zone"
                    :class="entryPopClass('cloud')"
                    hover-class="hero-entry--pressed"
                    :hover-stay-time="60"
                    @click.stop="toggleMoodPanel"
                >
                    <view class="hero-entry-float hero-entry-float--cloud">
                        <image class="hero-entry-art hero-entry-art--cloud" :src="HOME3D_ART.cloud" mode="scaleToFill" />
                    </view>
                    <view class="hero-entry-tag">
                        <text>{{ moodTagText }}</text>
                    </view>
                </view>

                <view
                    class="hero-entry hero-entry--console"
                    :class="entryPopClass('console')"
                    hover-class="hero-entry--pressed"
                    :hover-stay-time="60"
                    @click="onConsoleEntryTap"
                >
                    <view class="hero-entry-float hero-entry-float--console">
                        <image class="hero-entry-art hero-entry-art--console" :src="HOME3D_ART.console" mode="scaleToFill" />
                    </view>
                    <view class="hero-entry-label hero-entry-label--console">
                        <text>解压释放</text>
                    </view>
                </view>

                <view
                    class="hero-entry hero-entry--bottle"
                    :class="entryPopClass('bottle')"
                    hover-class="hero-entry--pressed"
                    :hover-stay-time="60"
                    @click="onBottleEntryTap"
                >
                    <view class="hero-entry-float hero-entry-float--bottle">
                        <image class="hero-entry-art hero-entry-art--bottle" :src="HOME3D_ART.bottle" mode="scaleToFill" />
                    </view>
                    <view v-if="dueCount > 0" class="hero-entry-due"><text>{{ dueCount }}</text></view>
                    <view class="hero-entry-label hero-entry-label--bottle">
                        <text>情绪寄存</text>
                    </view>
                </view>

                <!-- 脚注（沿用现有日期 / VOL 计算，不动 VOL 偏移逻辑） -->
                <view class="hero-footnote">
                    <text class="hero-footnote-meta">{{ shortDateLabel }} · VOL.{{ issueNo }}</text>
                    <text class="hero-footnote-note">「仅供截图发朋友圈装酷 · 不构成任何心理诊断」</text>
                </view>
            </view>
        </view>

        <!-- ============================================================
             首屏之下：老功能保留区（不撑高 / 不挤占首屏 375×812 框架）
             ============================================================ -->
        <view class="lower">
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
        </view>

        <!-- ========== 情绪天气浮层（fixed 弹层：必须在 .hero-stage / perspective 容器之外，挂 .nh-page 直属） ========== -->
        <view class="mood-backdrop" v-if="moodPanelOpen" @click="closeMoodPanel" @touchmove.stop.prevent></view>

        <view
            v-if="moodPanelOpen"
            class="mood-panel"
            :class="{ 'mood-panel--out': moodPanelPhase === 'out' }"
        >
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
import { ref, computed, watch, onMounted, nextTick, getCurrentInstance, onBeforeUnmount } from "vue";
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
    WEATHER_ICON,
    ICON_RAINBOW_SQUARE_SRC,
    HOME_ICON,
} from "@/data/home-art";
import { HOME3D_ART } from "@/data/home-3d-art";
import {
    HOME3D_POSE_FILE_ID,
    HOME3D_POSE_KEYS,
    HOME3D_POSE_PREFETCH_ORDER,
    MOOD_POSE,
    POKE_POSE,
    COMBO_POSE,
    ANSWERED_POSE,
    type Home3DPoseKey,
    type MoodWeatherPoseKey,
} from "@/data/home-3d-poses";
import PetMascot from "@/components/pet-mascot.vue";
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

// 五色板（背景 #FFF2DF / 主色暖黄 #F6C95D / 辅色粉 #F4A9B5 / 深色可可棕 #46352D / 辅助薄荷 #B9DCC1）
// 天气色也收敛到五色板：晴朗=暖黄、微风=薄荷、阴天=可可棕浅调（#D6C8B8）、小雨=可可棕中调、暴雨=可可棕深调
const moods: MoodWeather[] = [
    { key: "sunny", icon: WEATHER_ICON.sunny, label: "晴朗", color: "#F6C95D", dark: false, reply: "今天状态不错，去晒晒太阳吧。", petAction: "happy" },
    { key: "breeze", icon: WEATHER_ICON.breeze, label: "微风", color: "#B9DCC1", dark: false, reply: "有点飘也没关系，站稳就好。", petAction: "wave" },
    { key: "cloudy", icon: WEATHER_ICON.cloudy, label: "阴天", color: "#D6C8B8", dark: false, reply: "闷闷的，喝口水缓缓。", petAction: "sleep" },
    { key: "rain", icon: WEATHER_ICON.rain, label: "小雨", color: "#6E5A4E", dark: true, reply: "下雨也没关系，我陪你待一会儿。", petAction: "heart" },
    { key: "storm", icon: WEATHER_ICON.storm, label: "暴雨", color: "#46352D", dark: true, reply: "雨大就先躲躲，我在这儿。", petAction: "idle" },
];

const selectedMoodKey = ref<string | null>(null);
const reselecting = ref(false);
const selectedMood = computed(
    () => moods.find((m) => m.key === selectedMoodKey.value) ?? null,
);
// 戳一戳互动会临时覆盖气泡文案，结束后回落到情绪天气态
const pokeLine = ref("");
// 戳一戳临时表情（与 pokeLine 同生命周期 1.6s；null = 不覆盖情绪/已答/默认表情）
const pokePose = ref<Home3DPoseKey | null>(null);
const speechText = computed(
    () => pokeLine.value || selectedMood.value?.reply || "今天状态不错，给自己点个赞吧。",
);

// 未选 / 重新选择时展开 dock，选完后收起
const dockVisible = computed(() => !selectedMoodKey.value || reselecting.value);

// ===== 情绪天气浮层面板（云朵入口点开，选完自动收起） =====
// 状态机：closed → in（展开）→ out（收起动画）→ closed；out 期间再点云朵回到 in
type MoodPanelPhase = "closed" | "in" | "out";
const MOOD_PANEL_OUT_MS = 160;
const MOOD_COLLAPSE_DELAY_MS = 650;
const moodPanelPhase = ref<MoodPanelPhase>("closed");
const moodPanelOpen = computed(() => moodPanelPhase.value !== "closed");
// 三入口点击弹性回弹：奇偶两套「同名不同 keyframes」的类，连续点击（含连续重选）都能重播
type EntryKey = "cloud" | "console" | "bottle";
const entryPopRounds = ref<Record<EntryKey, number>>({ cloud: 0, console: 0, bottle: 0 });
function entryPopClass(key: EntryKey) {
    const round = entryPopRounds.value[key];
    if (round === 0) return "";
    return round % 2 === 1 ? "hero-entry--pop-a" : "hero-entry--pop-b";
}
function bumpEntryPop(key: EntryKey) {
    entryPopRounds.value[key] += 1;
}
let moodCollapseTimer: ReturnType<typeof setTimeout> | null = null;
let moodOutTimer: ReturnType<typeof setTimeout> | null = null;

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
    bumpEntryPop("cloud");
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
    pokePose.value = null;
}

function selectMood(key: string) {
    trackHomeEntry("mood_" + key);
    selectedMoodKey.value = key;
    reselecting.value = false;
    setTodayMoodKey(key);
    pokeLine.value = "";
    pokePose.value = null;
    // 云朵入口弹跳反馈；面板停留展示「今天 · X / 连续 N 天」后自动收起
    bumpEntryPop("cloud");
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
const HERO_BURST_COLORS = ["#F6C95D", "#F4A9B5", "#FF6659", "#B9DCC1"];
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
    let pose: Home3DPoseKey;
    let triggerBurst = false;
    if (tapCount.value >= 12) {
        line = COMBO_LINES[3];
        pose = COMBO_POSE[12];
        // 只在第 12 下放一次粒子；13+ 保持文案不再放
        triggerBurst = tapCount.value === 12;
    } else if (tapCount.value >= 9) {
        line = COMBO_LINES[2];
        pose = COMBO_POSE[9];
    } else if (tapCount.value >= 7) {
        line = COMBO_LINES[1];
        pose = COMBO_POSE[7];
    } else if (tapCount.value >= 5) {
        line = COMBO_LINES[0];
        pose = COMBO_POSE[5];
    } else {
        // 7 句戳句与 7 个表情逐句对齐（同一序号，先取后自增）
        const idx = pokeIndex.value % POKE_LINES.length;
        line = POKE_LINES[idx];
        pose = POKE_POSE[idx % POKE_POSE.length];
        pokeIndex.value += 1;
    }

    pokeLine.value = line;
    pokePose.value = pose;
    pokeNonce.value += 1;

    if (pokeLineTimer) clearTimeout(pokeLineTimer);
    pokeLineTimer = setTimeout(() => {
        pokeLine.value = "";
        pokePose.value = null;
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
    pokePose.value = null;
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

// 3D 入口：掌机 → 解压释放（relax），玻璃瓶 → 情绪寄存（locker），复用现有入口埋点
function onConsoleEntryTap() {
    bumpEntryPop("console");
    try {
        sfx.pop();
    } catch {
        // 音效失败静默
    }
    onEntryTap("relax");
}

function onBottleEntryTap() {
    bumpEntryPop("bottle");
    try {
        sfx.pop();
    } catch {
        // 音效失败静默
    }
    onEntryTap("locker");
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

// 云朵入口黄色贴纸文案：今天 · {天气}｜连续 {streak} 天（未记录时显示「未记录」）
const moodTagText = computed(() => {
    const weather = selectedMood.value?.label ?? "未记录";
    return `今天 · ${weather}｜连续 ${streak.value} 天`;
});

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

// ===== 3D 仓鼠状态表情系统（15 张云存储表情；下载优先、本地兜底） =====
// 展示优先级：戳一戳临时态（1.6s，与 pokeLine 同生命周期，含连击 4 档）> 当天情绪天气 > 今日已答 > 本地 hamster.png
// 图片仍只有模板里那一张 <image class="hero-mascot-img">，只切 src（本地缓存文件路径 / 本地默认图），
// 不做 Canvas / WebP 二次绘制，不改 3D 层结构、clip-path、滤镜与尺寸。
const POSE_CACHE_DIR = "home-3d-poses";
const POSE_PREFETCH_DELAY_MS = 600;
const POSE_PREFETCH_CONCURRENCY = 3;

// key → 当前可用的本地文件路径（持久缓存命中 / 本次会话刚下载）
const poseLocalPath = ref<Partial<Record<Home3DPoseKey, string>>>({});
// 非响应式的下载中标记，防止同一 key 重复下载（预取与按需触发共用）
const poseInflight = new Set<Home3DPoseKey>();
let posePrefetchTimer: ReturnType<typeof setTimeout> | null = null;
// 页面卸载后不再写任何状态（下载回调一律丢弃）
let poseDisposed = false;

const mascotPoseKey = computed<Home3DPoseKey | null>(() => {
    if (pokePose.value) return pokePose.value;
    const moodKey = selectedMoodKey.value as MoodWeatherPoseKey | null;
    if (moodKey && Object.prototype.hasOwnProperty.call(MOOD_POSE, moodKey)) {
        return MOOD_POSE[moodKey];
    }
    if (hasAnswered.value) return ANSWERED_POSE;
    return null;
});

const mascotSrc = computed<string>(() => {
    const key = mascotPoseKey.value;
    const local = key ? poseLocalPath.value[key] : "";
    // 还没下到 / 离线 / 下载失败：保持本地默认图（不空白不破图）
    return local || HOME3D_ART.hamster;
});

interface PoseRuntime {
    cloud: any;
    fs: any;
    userDir: string;
}

function getPoseRuntime(): PoseRuntime | null {
    if (typeof wx === "undefined" || !wx) return null;
    const cloud = (wx as any).cloud;
    if (!cloud || typeof cloud.downloadFile !== "function") return null;
    if (typeof (wx as any).getFileSystemManager !== "function") return null;
    const userDir = (wx as any).env && (wx as any).env.USER_DATA_PATH;
    if (!userDir) return null;
    try {
        return { cloud, fs: (wx as any).getFileSystemManager(), userDir };
    } catch {
        return null;
    }
}

function poseCacheFilePath(rt: PoseRuntime, key: Home3DPoseKey): string {
    return `${rt.userDir}/${POSE_CACHE_DIR}/${key}.png`;
}

// 读缓存：USER_DATA_PATH/home-3d-poses/<key>.png 已存在且非空 → 直接可用（二次启动零下载、离线可用）
function readPoseCache(rt: PoseRuntime, key: Home3DPoseKey): string | null {
    const filePath = poseCacheFilePath(rt, key);
    try {
        rt.fs.accessSync(filePath);
        const stat = typeof rt.fs.statSync === "function" ? rt.fs.statSync(filePath) : null;
        if (stat && typeof stat.size === "number" && stat.size <= 0) return null;
        return filePath;
    } catch {
        return null;
    }
}

function hydratePoseCache() {
    const rt = getPoseRuntime();
    if (!rt) return;
    const next: Partial<Record<Home3DPoseKey, string>> = { ...poseLocalPath.value };
    for (const key of HOME3D_POSE_KEYS) {
        if (next[key]) continue;
        const hit = readPoseCache(rt, key);
        if (hit) next[key] = hit;
    }
    poseLocalPath.value = next;
}

// 确保某个表情可用：命中缓存直接用；未命中则云存储 downloadFile → saveFile 持久化。
// 全程静默：失败不 toast、不打印错误，保持当前图，下次触发再重试。
function ensurePose(key: Home3DPoseKey): Promise<boolean> {
    if (poseDisposed) return Promise.resolve(false);
    if (poseLocalPath.value[key]) return Promise.resolve(true);
    if (poseInflight.has(key)) return Promise.resolve(false);
    const rt = getPoseRuntime();
    if (!rt) return Promise.resolve(false);
    const fileID = HOME3D_POSE_FILE_ID[key];
    if (!fileID) return Promise.resolve(false);

    const hit = readPoseCache(rt, key);
    if (hit) {
        poseLocalPath.value = { ...poseLocalPath.value, [key]: hit };
        return Promise.resolve(true);
    }

    poseInflight.add(key);
    return new Promise<boolean>((resolve) => {
        const finish = (ok: boolean, src?: string) => {
            poseInflight.delete(key);
            if (poseDisposed) {
                resolve(false);
                return;
            }
            if (ok && src) poseLocalPath.value = { ...poseLocalPath.value, [key]: src };
            resolve(ok);
        };
        const persist = (tempFilePath: string) => {
            const dir = `${rt.userDir}/${POSE_CACHE_DIR}`;
            const target = poseCacheFilePath(rt, key);
            try {
                rt.fs.mkdirSync(dir, true);
            } catch {
                // 目录已存在等情况静默
            }
            try {
                rt.fs.saveFile({
                    tempFilePath,
                    filePath: target,
                    success: () => finish(true, target),
                    fail: () => {
                        // 持久化失败时，本次会话先直接用临时文件路径（仍可显示）；下次触发再走下载重试持久化
                        finish(true, tempFilePath);
                    },
                });
            } catch {
                finish(true, tempFilePath);
            }
        };
        try {
            rt.cloud.downloadFile({
                fileID,
                success: (res: any) => {
                    const tempFilePath = res && res.tempFilePath;
                    if (!tempFilePath) {
                        finish(false);
                        return;
                    }
                    persist(tempFilePath);
                },
                fail: () => finish(false),
            });
        } catch {
            finish(false);
        }
    });
}

// 首屏渲染后延迟预取全部 15 张：先情绪 5 张 + 已答放大镜，再其余；并发 ≤3，不阻塞首屏
function startPosePrefetch() {
    if (poseDisposed) return;
    const rt = getPoseRuntime();
    if (!rt) return;
    const queue = HOME3D_POSE_PREFETCH_ORDER.slice();
    let active = 0;
    let cursor = 0;
    const pump = () => {
        while (!poseDisposed && active < POSE_PREFETCH_CONCURRENCY && cursor < queue.length) {
            const key = queue[cursor];
            cursor += 1;
            if (poseLocalPath.value[key] || poseInflight.has(key)) continue;
            active += 1;
            ensurePose(key).then(
                () => {
                    active -= 1;
                    pump();
                },
                () => {
                    active -= 1;
                    pump();
                },
            );
        }
    };
    pump();
}

function schedulePosePrefetch() {
    if (posePrefetchTimer !== null) clearTimeout(posePrefetchTimer);
    posePrefetchTimer = setTimeout(() => {
        posePrefetchTimer = null;
        startPosePrefetch();
    }, POSE_PREFETCH_DELAY_MS);
}

function disposePoseSystem() {
    poseDisposed = true;
    if (posePrefetchTimer !== null) {
        clearTimeout(posePrefetchTimer);
        posePrefetchTimer = null;
    }
    poseInflight.clear();
}

// 同步命中本地缓存（二次启动首帧即用缓存表情，零下载）；后续切换由 watcher 按需下载
hydratePoseCache();
watch(mascotPoseKey, (key) => {
    if (key) ensurePose(key);
});
onUnload(() => {
    disposePoseSystem();
});
onBeforeUnmount(() => {
    disposePoseSystem();
});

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
    // 首屏出来后再后台预取表情（默认帧仍是本地 hamster.png）
    schedulePosePrefetch();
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
    background-color: #FFF2DF;
}
</style>

<style scoped>
/* ========================================
   首页：3D 奶油风重做
   首屏 750×1616rpx 设计稿坐标系（.hero-coords 从屏幕顶 y=0 起算）
   伪 3D 舞台 .hero-stage（perspective: 1200rpx）→ .hero-world（preserve-3d）
   → 4 个绝对定位图层（底框 / 粉仓鼠 / 气泡 / 主按钮），各层 translateZ / rotateX / rotateY / 阴影错开
   首屏之下：今日选项 5 格 → 好友战书 → 六场景宫格 → 日历 / 周报
   ======================================== */
.nh-page {
    position: relative;
    padding: 0 0 64rpx;
    /* 五色板背景：奶油米白 #FFF2DF 为基准，向下微微加暖到沙色（#FFE9C9 / #F9DDB4 均为 #FFF2DF×#F6C95D 的浅调），Hero 之后回到 #FFF2DF */
    background: linear-gradient(
        180deg,
        #FFF2DF 0rpx,
        #FFE9C9 890rpx,
        #F9DDB4 1340rpx,
        #FBEBD5 1780rpx,
        #FFF2DF 100%
    );
    min-height: 100vh;
    color: #46352D;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    box-sizing: border-box;
}

/* ===== Hero 容器：仅负责顶部状态栏留白 + 渐变底；不设 overflow / filter / opacity，避免干扰 3D 舞台 ===== */
.hero {
    position: relative;
    /* 与 .nh-page 同一组 rpx 色标（首屏内无缝衔接），Hero 底（1340rpx）接 .nh-page 的回浅段 */
    background: linear-gradient(180deg, #FFF2DF 0rpx, #FFE9C9 890rpx, #F9DDB4 1340rpx);
    box-sizing: border-box;
}
/* 设计稿坐标系：以 44pt(88rpx) 状态栏为基准，-88rpx 抵消 .hero 的 statusBar paddingTop */
/* 竖收后 Hero 高 1340rpx（原 1466rpx）：375×812（可见约 1458rpx）首屏底部露出「今日选项」上沿 ≈94rpx */
.hero-coords {
    position: relative;
    height: 1340rpx;
    margin-top: -88rpx;
}

/* ---------- 背景装饰层（2D，z=0） ---------- */
.hero-bg {
    position: absolute;
    left: 0;
    top: 0;
    width: 750rpx;
    height: 1340rpx;
    z-index: 0;
    pointer-events: none;
}
/* 透视网格地面（替换旧斜菱形平贴网）：2D 装饰层，在 .hero-stage 之外。
   外层 .bg-floor-stage 是纯 2D 容器：负责 perspective / 雾化遮罩 / 裁边（overflow:hidden），
   内层 .bg-floor 是正交细线网格平面，绕底边 rotateX(62deg) 放倒成地面 → 近大远小 + 远端被透视压密。 */
.bg-floor-stage {
    position: absolute;
    left: 0;
    right: 0;
    top: 800rpx;
    height: 540rpx;
    overflow: hidden;
    z-index: 0;
    pointer-events: none;
    perspective: 600rpx;
    perspective-origin: 50% 0rpx;
    /* 屏幕空间雾化：近端（底部中央）实、远端（上）与左右边缘自然淡出，融进奶油背景 */
    -webkit-mask-image: radial-gradient(ellipse 72% 96% at 50% 100%, #000 42%, transparent 92%);
    mask-image: radial-gradient(ellipse 72% 96% at 50% 100%, #000 42%, transparent 92%);
}
.bg-floor {
    position: absolute;
    left: -100%;
    right: -100%;
    top: 0;
    bottom: 0;
    pointer-events: none;
    /* 正交细线网格（暖棕低透明度，隐约看出地面透视即可，不抢 3D 道具） */
    background-image:
        linear-gradient(to right, rgba(70, 53, 45, 0.10) 2rpx, transparent 2rpx),
        linear-gradient(to bottom, rgba(70, 53, 45, 0.10) 2rpx, transparent 2rpx);
    background-size: 72rpx 72rpx;
    /* 核心：绕底边放倒成透视地面（近大远小）；3D 不可用时退化为平面网格，由外层遮罩淡出 */
    transform: rotateX(62deg);
    transform-origin: bottom center;
    /* 平面内径向雾化：远端（上方）融进背景，不出现硬边 */
    -webkit-mask-image: radial-gradient(ellipse 65% 85% at 50% 85%, #000 35%, transparent 90%);
    mask-image: radial-gradient(ellipse 65% 85% at 50% 85%, #000 35%, transparent 90%);
}
/* mask 完全不支持时退化为不渲染网格地面（避免露出硬边矩形） */
@supports not ((-webkit-mask-image: radial-gradient(#000, transparent)) or (mask-image: radial-gradient(#000, transparent))) {
    .bg-floor-stage {
        display: none;
    }
}
/* 地平线高光：网格远端上沿的极淡横向亮带（微缩摄影棚打光板） */
.bg-horizon {
    position: absolute;
    left: 0;
    right: 0;
    top: 904rpx;
    height: 150rpx;
    z-index: 0;
    pointer-events: none;
    background: radial-gradient(
        ellipse 68% 100% at 50% 55%,
        rgba(255, 250, 240, 0.8) 0%,
        rgba(255, 243, 222, 0.34) 44%,
        rgba(255, 238, 210, 0) 78%
    );
}
/* 展示框后的柔光光晕（2D 层，衬在 3D 舞台后面）：让黄框浮起来，拉开前中后景 */
.stage-glow {
    position: absolute;
    top: 16%;
    left: 50%;
    width: 680rpx;
    height: 680rpx;
    transform: translateX(-50%);
    z-index: 0;
    pointer-events: none;
    background: radial-gradient(
        circle,
        rgba(255, 255, 255, 0.72) 0%,
        rgba(255, 232, 185, 0.35) 45%,
        transparent 72%
    );
    filter: blur(20rpx);
}
/* 四角星 */
.deco-star {
    position: absolute;
    background: #F6C95D;
    clip-path: polygon(50% 0%, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0% 50%, 39% 39%);
}
.deco-star--pink-r {
    left: 640rpx;
    top: 216rpx;
    width: 50rpx;
    height: 58rpx;
    background: #F4A9B5;
    transform: rotate(12deg);
}
.deco-star--gold-l {
    left: 50rpx;
    top: 784rpx;
    width: 44rpx;
    height: 50rpx;
    background: #F6C95D;
    transform: rotate(-12deg);
}
/* 爆闪射线（词标左右） */
.deco-burst {
    position: absolute;
    width: 100rpx;
    height: 100rpx;
}
.deco-burst--l {
    left: 44rpx;
    top: 160rpx;
}
.deco-burst--r {
    left: 536rpx;
    top: 116rpx;
}
.deco-ray {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 14rpx;
    height: 48rpx;
    margin: -24rpx 0 0 -7rpx;
    border-radius: 7rpx;
    background: linear-gradient(180deg, #FADB8F 0%, #F6C95D 100%);
    box-shadow: 0 3rpx 0 rgba(70, 53, 45, 0.25);
}
.deco-ray--l1 {
    transform: translate(-42rpx, -4rpx) rotate(-54deg);
}
.deco-ray--l2 {
    transform: translate(-24rpx, 32rpx) rotate(-20deg);
}
.deco-ray--l3 {
    transform: translate(12rpx, -40rpx) rotate(-84deg);
}
.deco-ray--r1 {
    transform: translate(18rpx, -44rpx) rotate(34deg);
}
.deco-ray--r2 {
    transform: translate(42rpx, 0rpx) rotate(70deg);
}
.deco-ray--r3 {
    transform: translate(34rpx, 34rpx) rotate(104deg);
}
/* 彩纸碎片 */
.deco-confetti {
    position: absolute;
    border-radius: 4rpx;
}
.deco-confetti--pink-top {
    left: 194rpx;
    top: 140rpx;
    width: 16rpx;
    height: 34rpx;
    background: #F4A9B5;
    transform: rotate(30deg);
}
.deco-confetti--yellow-l {
    left: 84rpx;
    top: 812rpx;
    width: 12rpx;
    height: 30rpx;
    background: #F6C95D;
    transform: rotate(-32deg);
}
.deco-confetti--orange-r {
    left: 620rpx;
    top: 866rpx;
    width: 24rpx;
    height: 14rpx;
    background: #F6C95D;
    transform: rotate(-22deg);
    border-radius: 10rpx 4rpx 10rpx 4rpx;
}
.deco-confetti--yellow-r {
    left: 616rpx;
    top: 270rpx;
    width: 18rpx;
    height: 12rpx;
    background: #F6C95D;
    transform: rotate(28deg);
}
.deco-confetti--pink-r {
    left: 652rpx;
    top: 486rpx;
    width: 16rpx;
    height: 12rpx;
    background: #F4A9B5;
    transform: rotate(-24deg);
}
/* 白球 */
.deco-ball {
    position: absolute;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #ffffff 0%, #FFF2DF 55%, #E8D0B0 100%);
    box-shadow: 0 4rpx 6rpx rgba(70, 53, 45, 0.25);
}
.deco-ball--r {
    left: 652rpx;
    top: 564rpx;
    width: 30rpx;
    height: 30rpx;
}
.deco-ball--l {
    left: 52rpx;
    top: 694rpx;
    width: 16rpx;
    height: 16rpx;
}

/* ---------- 伪 3D 舞台（perspective 容器：自身无 transform、无 grouping 属性） ---------- */
.hero-stage {
    position: absolute;
    left: 0;
    top: 150rpx;
    width: 750rpx;
    height: 820rpx;
    z-index: 2;
    perspective: 1200rpx;
    perspective-origin: 50% 48%;
}
.hero-world {
    position: absolute;
    left: 0;
    top: 0;
    width: 750rpx;
    height: 820rpx;
    transform-style: preserve-3d;
}
.hero-layer {
    position: absolute;
}

/* 层 1：黄色底框（最远：translateZ 负值，微小俯仰 + 左偏） */
.hero-layer--base {
    left: 24rpx;
    top: 82rpx;
    width: 664rpx;
    height: 743rpx;
    transform: rotate(-1deg) translateY(2rpx);
    transform: translate3d(0, 0, -24rpx) rotateX(3deg) rotateY(-2deg);
}
.hero-base-anim {
    width: 100%;
    height: 100%;
}
.hero-base-img {
    width: 100%;
    height: 100%;
    display: block;
    /* 光左上→影右下：接触影（实短，可可棕）+ 远影（虚长，暖棕），贴地最实 */
    filter:
        drop-shadow(3rpx 6rpx 4rpx rgba(70, 53, 45, 0.30))
        drop-shadow(8rpx 20rpx 20rpx rgba(120, 78, 36, 0.18));
}

/* 层 2：粉仓鼠（translateZ 正值浮出；放大 1.18× 并上移右移做「破框」——右爪压到黄框外沿；
   下沿仍按托盘开口斜线裁切，polygon 按放大后的坐标重算以贴合同一条开口线；点本体戳一戳） */
.hero-layer--mascot {
    left: 140rpx;
    top: 222rpx;
    width: 462rpx;
    height: 456rpx;
    transform: translateY(2rpx);
    transform: translate3d(0, 0, 24rpx) rotateX(2deg) rotateY(3deg);
}
.hero-mascot-anim {
    width: 100%;
    height: 100%;
    transform-origin: 50% 82%;
    animation: mascotIdle 3.2s ease-in-out infinite;
    transition: transform 0.14s ease;
}
.hero-mascot-clip {
    width: 100%;
    height: 100%;
    clip-path: polygon(0 0, 100% 0, 100% 77.8%, 0 88.1%);
}
.hero-mascot-img {
    width: 100%;
    height: 100%;
    display: block;
    /* 破框后的右下暖棕投影（顺着透明 PNG 真实轮廓）：接触影实短 + 远影虚长，同向光左上→影右下 */
    filter:
        drop-shadow(4rpx 8rpx 6rpx rgba(70, 53, 45, 0.26))
        drop-shadow(12rpx 18rpx 16rpx rgba(120, 78, 36, 0.26));
}
/* 按下反馈（hover-class 加在 .hero-mascot-anim 上） */
.hero-mascot--pressed {
    animation: none !important;
    transform: scale(0.955) translateY(6rpx);
}
/* 戳一戳回弹：a/b 两套同名不同 keyframes，连续点击也能重播；结束后接回 idle 漂浮 */
.hero-mascot-anim--poke-a {
    animation:
        mascotPokeA 0.5s cubic-bezier(0.34, 1.56, 0.64, 1),
        mascotIdle 3.2s ease-in-out 0.5s infinite;
}
.hero-mascot-anim--poke-b {
    animation:
        mascotPokeB 0.5s cubic-bezier(0.34, 1.56, 0.64, 1),
        mascotIdle 3.2s ease-in-out 0.5s infinite;
}
@keyframes mascotIdle {
    0%,
    100% {
        transform: translateY(0) scale(1);
    }
    50% {
        transform: translateY(-6rpx) scale(1.008);
    }
}
@keyframes mascotPokeA {
    0% {
        transform: scale(1) translateY(0);
    }
    35% {
        transform: scale(1.05) translateY(-8rpx);
    }
    65% {
        transform: scale(0.96) translateY(4rpx);
    }
    100% {
        transform: scale(1) translateY(0);
    }
}
@keyframes mascotPokeB {
    0% {
        transform: scale(1) translateY(0);
    }
    35% {
        transform: scale(1.05) translateY(-8rpx);
    }
    65% {
        transform: scale(0.96) translateY(4rpx);
    }
    100% {
        transform: scale(1) translateY(0);
    }
}

/* 层 3：米色气泡（translateZ 更高，负 rotateX 前倾；不拦截点击） */
.hero-layer--bubble {
    left: 440rpx;
    top: 176rpx;
    width: 256rpx;
    height: 122rpx;
    pointer-events: none;
    transform: rotate(-3deg) translateY(0);
    transform: translate3d(0, 0, 46rpx) rotateX(-5deg) rotateY(2deg) rotateZ(-3deg);
}
.hero-bubble-anim {
    width: 100%;
    height: 100%;
    animation: bubblePop 0.25s ease;
}
.hero-bubble {
    position: relative;
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    background: linear-gradient(180deg, #FFF6E6 0%, #FBEBD5 100%);
    border: 3rpx solid #EAD5B4;
    border-radius: 28rpx;
    padding: 10rpx 10rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow:
        6rpx 10rpx 0 rgba(120, 78, 36, 0.14),
        6rpx 14rpx 20rpx rgba(120, 78, 36, 0.18);
}
.hero-bubble-text {
    font-size: 28rpx;
    font-weight: 700;
    line-height: 1.36;
    color: #46352D;
    letter-spacing: 0;
}
.hero-bubble-tail {
    position: absolute;
    left: 52rpx;
    bottom: -12rpx;
    width: 24rpx;
    height: 24rpx;
    background: #FBEBD5;
    border-left: 3rpx solid #EAD5B4;
    border-bottom: 3rpx solid #EAD5B4;
    border-bottom-left-radius: 6rpx;
    transform: rotate(45deg);
    box-sizing: border-box;
}
@keyframes bubblePop {
    from {
        opacity: 0;
        transform: scale(0.9) translateY(8rpx);
    }
    to {
        opacity: 1;
        transform: scale(1) translateY(0);
    }
}

/* 层 4：主按钮（最近：translateZ 最大，正 rotateX 后仰；压在框前脸上） */
.hero-layer--cta {
    left: 236rpx;
    top: 602rpx;
    width: 380rpx;
    height: 152rpx;
    transform: translateY(-15rpx);
    transform: translate3d(-4rpx, -16rpx, 68rpx) rotateX(6deg) rotateY(-1deg);
}
.hero-start-anim {
    width: 100%;
    height: 100%;
}
.hero-start {
    width: 100%;
    height: 100%;
    transition: transform 0.12s ease;
}
.hero-start-img {
    width: 100%;
    height: 100%;
    display: block;
    /* 加厚按键底座感（光左上→影右下）：接触影=0 模糊实体暗边（实短）+ 远影（虚长），均为暖棕两族 */
    filter:
        drop-shadow(3rpx 6rpx 0rpx rgba(70, 53, 45, 0.32))
        drop-shadow(6rpx 18rpx 14rpx rgba(120, 78, 36, 0.30));
}
.hero-start--pressed {
    transform: translateY(4rpx) scale(0.985);
    opacity: 0.94;
}
/* 已答态：同位置同尺寸同款深棕胶囊 + 金边，文案「看今日诊断」 */
.hero-start-done {
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    border-radius: 999rpx;
    background: linear-gradient(180deg, #5A463D 0%, #4C3A31 52%, #46352D 100%);
    border: 6rpx solid #F6C95D;
    box-shadow:
        inset 0 4rpx 0 rgba(255, 255, 255, 0.14),
        inset 0 -8rpx 0 rgba(0, 0, 0, 0.18),
        0 0 0 2rpx #D9A63C,
        3rpx 6rpx 0 rgba(70, 53, 45, 0.55),
        6rpx 18rpx 14rpx rgba(120, 78, 36, 0.32);
    animation: heroStartDoneIn 0.26s ease;
}
.hero-start-done-text {
    font-size: 40rpx;
    font-weight: 900;
    color: #FFF2DF;
    letter-spacing: 4rpx;
    line-height: 1;
    text-shadow: 0 3rpx 0 rgba(0, 0, 0, 0.35);
}
.hero-start-done-chev {
    font-size: 44rpx;
    font-weight: 900;
    color: #F6C95D;
    line-height: 1;
    margin-top: -4rpx;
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

/* ---------- 词标（2D 层，z 高于舞台；-5° 倾斜） ---------- */
.hero-wordmark {
    position: absolute;
    left: 114rpx;
    top: 164rpx;
    width: 470rpx;
    height: 160rpx;
    z-index: 5;
    pointer-events: none;
    transform: rotate(-6deg);
    transform-origin: 50% 60%;
}
.hero-wordmark-img {
    width: 100%;
    height: 100%;
    display: block;
}

/* ---------- 仓鼠周围小星点（2D，z=3 压舞台之上，不挡点击） ---------- */
.hero-sparkles {
    position: absolute;
    left: 0;
    top: 0;
    width: 750rpx;
    height: 1000rpx;
    z-index: 3;
    pointer-events: none;
}
.deco-star--cream-c {
    left: 380rpx;
    top: 522rpx;
    width: 20rpx;
    height: 22rpx;
    background: #FFF2DF;
}
.deco-star--gold-c {
    left: 548rpx;
    top: 540rpx;
    width: 32rpx;
    height: 36rpx;
    background: #F6C95D;
    transform: rotate(10deg);
}
.deco-star--pink-s {
    left: 176rpx;
    top: 526rpx;
    width: 26rpx;
    height: 28rpx;
    background: #F4A9B5;
    transform: rotate(-8deg);
}

/* ---------- 12 连击「囤粮爆仓」粒子层：独立于带 drop-shadow 的仓鼠层，位置对齐仓鼠中心 ---------- */
.hero-burst-layer {
    position: absolute;
    left: 181rpx;
    top: 410rpx;
    width: 380rpx;
    height: 380rpx;
    z-index: 6;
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

/* ---------- 状态行：小机器人（76×106）+ 奶油胶囊（高 76 / 字号 26 / 自适应宽；三热区不变） ---------- */
.hero-robot {
    position: absolute;
    left: 210rpx;
    top: 966rpx;
    width: 76rpx;
    height: 106rpx;
    z-index: 5;
    transition: transform 0.14s ease;
}
.hero-robot-img {
    width: 100%;
    height: 100%;
    display: block;
    /* 光左上→影右下：接触影实短 + 远影虚长（暖棕两族） */
    filter:
        drop-shadow(2rpx 4rpx 3rpx rgba(70, 53, 45, 0.28))
        drop-shadow(5rpx 10rpx 10rpx rgba(120, 78, 36, 0.20));
}
.hero-robot--pressed {
    transform: translateY(4rpx) scale(0.94);
}
.hero-status-pill {
    position: absolute;
    right: 36rpx;
    top: 948rpx;
    width: auto;
    min-width: 420rpx;
    height: 76rpx;
    padding: 0 26rpx 0 32rpx;
    z-index: 5;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
    background: #FFF8EC;
    border-radius: 999rpx;
    box-shadow:
        4rpx 8rpx 16rpx rgba(120, 78, 36, 0.18),
        inset 0 0 0 2rpx rgba(255, 255, 255, 0.7);
    transform: rotate(-6deg);
    transform-origin: 50% 50%;
}
.hero-status-hit {
    display: flex;
    align-items: center;
    height: 76rpx;
    padding: 0 6rpx;
    box-sizing: border-box;
}
.hero-status-hit text,
.hero-status-sep {
    font-size: 26rpx;
    font-weight: 800;
    color: #46352D;
    line-height: 1;
    letter-spacing: 0;
}
.hero-status-sep {
    color: rgba(70, 53, 45, 0.5);
    padding: 0 2rpx;
}
.hero-status-hit--pressed text {
    color: rgba(70, 53, 45, 0.55);
}
.hero-status-hit--pressed {
    opacity: 0.7;
}

/* ---------- 三件 3D 入口：云朵 / 掌机 / 玻璃瓶 ----------
   三框等宽等高（200×250）三等分：left 25 / 275 / 525 → 中心 x = 125 / 375 / 625，框顶同一水平线 1024
   框内：图标底边齐平同一条水平线（y=196）且水平居中；近大远小只保留轻微尺寸差：掌机 1.06× > 云朵 1.0× > 玻璃瓶 0.95×
   三个标签（云朵黄色贴纸 / 掌机·玻璃瓶描边字）top 204、高 44、垂直居中 → 同一基线 */
.hero-entry {
    position: absolute;
    top: 1024rpx;
    width: 200rpx;
    height: 250rpx;
    z-index: 4;
}
.hero-entry--cloud {
    left: 25rpx;
}
.hero-entry--console {
    left: 275rpx;
}
.hero-entry--bottle {
    left: 525rpx;
}
/* 内层悬浮包装：只动这一层（不动 .hero-entry / .hero-layer），错峰轻微漂浮 ±4~8rpx，3.6 / 4.0 / 4.4s */
.hero-entry-float {
    position: absolute;
    transition: transform 0.14s ease;
}
.hero-entry-float--cloud {
    left: 17rpx;
    top: 34rpx;
    width: 166rpx;
    height: 162rpx;
    animation: entryFloatCloud 3.6s ease-in-out 0s infinite;
}
.hero-entry-float--console {
    left: 12.5rpx;
    top: 1rpx;
    width: 175rpx;
    height: 195rpx;
    animation: entryFloatConsole 4s ease-in-out -1.3s infinite;
}
.hero-entry-float--bottle {
    left: 37.5rpx;
    top: 47rpx;
    width: 125rpx;
    height: 149rpx;
    animation: entryFloatBottle 4.4s ease-in-out -2.7s infinite;
}
@keyframes entryFloatCloud {
    0%,
    100% {
        transform: translateY(2rpx);
    }
    50% {
        transform: translateY(-6rpx);
    }
}
@keyframes entryFloatConsole {
    0%,
    100% {
        transform: translateY(2rpx);
    }
    50% {
        transform: translateY(-4rpx);
    }
}
@keyframes entryFloatBottle {
    0%,
    100% {
        transform: translateY(2rpx);
    }
    50% {
        transform: translateY(-5rpx);
    }
}
/* 叶子图标：drop-shadow 只在这层（顺着透明 PNG 真实轮廓）；光左上→影右下，接触影实短 + 远影虚长 */
.hero-entry-art {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    transition: transform 0.14s ease, filter 0.14s ease;
}
.hero-entry-art--cloud {
    filter:
        drop-shadow(2rpx 8rpx 6rpx rgba(70, 53, 45, 0.20))
        drop-shadow(6rpx 26rpx 26rpx rgba(120, 78, 36, 0.14));
}
.hero-entry-art--console {
    filter:
        drop-shadow(3rpx 6rpx 4rpx rgba(70, 53, 45, 0.30))
        drop-shadow(5rpx 14rpx 12rpx rgba(120, 78, 36, 0.18));
}
.hero-entry-art--bottle {
    filter:
        drop-shadow(2rpx 6rpx 4rpx rgba(70, 53, 45, 0.24))
        drop-shadow(5rpx 18rpx 18rpx rgba(120, 78, 36, 0.15));
}
/* 按压反馈（hover-class 加在 .hero-entry 上，只动内部叶子，不碰容器定位；按压态仍为暖棕两族接触影 + 远影） */
.hero-entry--pressed .hero-entry-float {
    animation-play-state: paused;
}
.hero-entry--pressed .hero-entry-art {
    transform: translateY(8rpx) scale(0.955);
    filter:
        brightness(0.96)
        drop-shadow(2rpx 4rpx 4rpx rgba(70, 53, 45, 0.26))
        drop-shadow(4rpx 10rpx 10rpx rgba(120, 78, 36, 0.16));
}
.hero-entry--pressed .hero-entry-tag,
.hero-entry--pressed .hero-entry-label {
    transform: rotate(-7deg) translateY(4rpx) scale(0.97);
}
/* 云朵贴纸标签「今天 · 天气｜连续 N 天」（黄贴纸 = 主色 #F6C95D） */
.hero-entry-tag {
    position: absolute;
    left: -19rpx;
    top: 204rpx;
    width: 246rpx;
    height: 44rpx;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #F6C95D;
    border-radius: 14rpx;
    border: 2rpx solid #D9A63C;
    box-shadow:
        2rpx 4rpx 0 rgba(70, 53, 45, 0.20),
        4rpx 8rpx 12rpx rgba(120, 78, 36, 0.16);
    transform: rotate(-7deg);
    transform-origin: 50% 50%;
    white-space: nowrap;
    transition: transform 0.14s ease;
}
.hero-entry-tag text {
    font-size: 22rpx;
    font-weight: 800;
    color: #46352D;
    line-height: 1;
    letter-spacing: 0;
}
/* 掌机 / 玻璃瓶下方可可棕粗描边字（与云朵贴纸同一基线：同 top 204 / 同高 44 垂直居中） */
.hero-entry-label {
    position: absolute;
    left: 0;
    top: 204rpx;
    width: 200rpx;
    height: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
    transform: rotate(-6deg);
    transform-origin: 50% 50%;
    transition: transform 0.14s ease;
}
.hero-entry-label text {
    font-size: 30rpx;
    font-weight: 900;
    color: #46352D;
    line-height: 1;
    letter-spacing: 1rpx;
    text-shadow:
        3rpx 0 0 #FFF2DF,
        -3rpx 0 0 #FFF2DF,
        0 3rpx 0 #FFF2DF,
        0 -3rpx 0 #FFF2DF,
        2rpx 2rpx 0 #FFF2DF,
        -2rpx -2rpx 0 #FFF2DF,
        2rpx -2rpx 0 #FFF2DF,
        -2rpx 2rpx 0 #FFF2DF;
}
/* 瓶口待办角标（警示红 #FF6659 例外保留；位置仍在玻璃瓶瓶口右上） */
.hero-entry-due {
    position: absolute;
    right: 8rpx;
    top: 42rpx;
    min-width: 34rpx;
    height: 34rpx;
    padding: 0 8rpx;
    box-sizing: border-box;
    border-radius: 999rpx;
    background: #FF6659;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 3rpx solid #FFF2DF;
    box-shadow: 2rpx 4rpx 8rpx rgba(120, 78, 36, 0.28);
    z-index: 2;
}
.hero-entry-due text {
    font-size: 20rpx;
    font-weight: 900;
    line-height: 1;
}
/* 点击弹性回弹：a/b 两套同名不同 keyframes，连续点击 / 连续重选都能重播（三入口通用） */
@keyframes moodEntryPopA {
    0% {
        transform: scale(1) rotate(0deg);
    }
    35% {
        transform: scale(1.06) rotate(-1.6deg);
    }
    60% {
        transform: scale(0.97) rotate(0.6deg);
    }
    82% {
        transform: scale(1.015) rotate(0deg);
    }
    100% {
        transform: scale(1) rotate(0deg);
    }
}
@keyframes moodEntryPopB {
    0% {
        transform: scale(1) rotate(0deg);
    }
    35% {
        transform: scale(1.06) rotate(-1.6deg);
    }
    60% {
        transform: scale(0.97) rotate(0.6deg);
    }
    82% {
        transform: scale(1.015) rotate(0deg);
    }
    100% {
        transform: scale(1) rotate(0deg);
    }
}
.hero-entry--pop-a {
    animation: moodEntryPopA 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.hero-entry--pop-b {
    animation: moodEntryPopB 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* ---------- 脚注 ---------- */
.hero-footnote {
    position: absolute;
    left: 0;
    top: 1280rpx;
    width: 750rpx;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    text-align: center;
    pointer-events: none;
}
.hero-footnote-meta {
    font-size: 19rpx;
    font-weight: 600;
    color: rgba(70, 53, 45, 0.6);
    letter-spacing: 1rpx;
    line-height: 1.2;
}
.hero-footnote-note {
    font-size: 17rpx;
    font-weight: 500;
    color: rgba(70, 53, 45, 0.55);
    letter-spacing: 0.5rpx;
    line-height: 1.3;
}

/* ---------- 首屏之下：老功能保留区 ---------- */
.lower {
    position: relative;
    padding-top: 0;
}

/* ===== 今日选项（整块 cream 容器 + 黄 pill + 换一批 + 5 格竖分隔线） ===== */
.section {
    padding: 24rpx 20rpx 0;
}
.today-options {
    position: relative;
    border-radius: 34rpx;
    background: #FFFDF8;
    padding: 52rpx 10rpx 18rpx;
    box-shadow: 4rpx 10rpx 24rpx rgba(120, 78, 36, 0.14);
    box-sizing: border-box;
}
.today-options-pill {
    position: absolute;
    left: 21rpx;
    top: -16rpx;
    display: inline-flex;
    padding: 10rpx 30rpx;
    border-radius: 999rpx;
    background: #F6C95D;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #46352D;
    box-shadow: 3rpx 6rpx 14rpx rgba(120, 78, 36, 0.26);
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
    color: rgba(70, 53, 45, 0.6);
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
    background: rgba(70, 53, 45, 0.10);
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
    color: #46352D;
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
    background: #B9DCC1;
    color: #46352D;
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

/* ===== 情绪天气 · 今日值班（云朵入口点开 + 底部浮层面板；fixed 弹层挂 .nh-page 直属，不在 perspective 容器内） ===== */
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

/* 浮层面板：贴底居中弹出（原生 tabBar 之上）；不设 overflow: hidden，避免影响底部安全区 */
.mood-panel {
    position: fixed;
    left: 24rpx;
    right: 24rpx;
    bottom: 36rpx;
    bottom: calc(36rpx + env(safe-area-inset-bottom, 0px) + var(--window-bottom, 0px));
    z-index: 61;
    background: #FFFDF8;
    border: 3rpx solid #46352D;
    border-radius: 32rpx;
    box-shadow: 6rpx 6rpx 0 #46352D;
    padding: 20rpx 18rpx 18rpx;
    box-sizing: border-box;
    transform-origin: 50% 100%;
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
    color: #46352D;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    padding: 6rpx 14rpx 6rpx 10rpx;
    border: 2rpx solid #46352D;
    border-radius: 999rpx;
    background: #ffffff;
    box-shadow: 2rpx 2rpx 0 rgba(70, 53, 45, 0.16);
    flex-shrink: 0;
}
.hero-next-label {
    font-size: 16rpx;
    font-weight: 700;
    color: rgba(70, 53, 45, 0.6);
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
    color: #46352D;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.hero-next:active {
    transform: translate(1rpx, 1rpx);
}
.hero-next--pressed {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(70, 53, 45, 0.16);
}

.dock {
    display: flex;
    gap: 6rpx;
    width: 100%;
    background: #FFF6E6;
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
    color: #46352D;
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
    border-color: #46352D;
    box-shadow: 2rpx 2rpx 0 #46352D;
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
    color: rgba(70, 53, 45, 0.45);
    letter-spacing: 2rpx;
}
.mood-chip {
    border: 2rpx solid #46352D;
    border-radius: 999rpx;
    background: #B9DCC1;
    color: #46352D;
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
    background: #F6C95D;
    color: #46352D;
}
.mood-reselect {
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
    border: 2rpx solid #46352D;
    border-radius: 999rpx;
    background: #ffffff;
    color: #46352D;
    padding: 8rpx 18rpx;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1;
    box-shadow: 2rpx 2rpx 0 rgba(70, 53, 45, 0.18);
    animation: chipIn 0.25s ease;
}
.mood-reselect:active {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(70, 53, 45, 0.18);
}
.mood-reselect--pressed {
    transform: translate(1rpx, 1rpx);
    box-shadow: 0 0 0 rgba(70, 53, 45, 0.18);
    opacity: 0.9;
}
.mood-reselect-ico {
    font-size: 22rpx;
    line-height: 1;
}

/* ===== 好友挑战卡片 ===== */
.pk-card {
    margin: 24rpx 20rpx 0;
    background: #FFFDF8;
    box-shadow: 4rpx 10rpx 22rpx rgba(120, 78, 36, 0.14);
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
    color: rgba(70, 53, 45, 0.6);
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
    color: #46352D;
}
.pk-sub {
    font-size: 20rpx;
    color: rgba(70, 53, 45, 0.6);
    letter-spacing: 2rpx;
}
.pk-btn {
    margin-top: 14rpx;
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 12rpx;
    border: 3rpx solid #46352D;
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
    color: #F6C95D;
}

/* ===== 六场景宫格 ===== */
.scene-grid {
    display: flex;
    gap: 8rpx;
    padding: 24rpx 20rpx 0;
}
.scene-card {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 3rpx solid #46352D;
    border-radius: 14rpx;
    padding: 16rpx 2rpx;
    box-shadow: 2rpx 3rpx 0 rgba(70, 53, 45, 0.14);
    box-sizing: border-box;
}
.scene-card:active {
    transform: translateY(2rpx);
    box-shadow: 1rpx 1rpx 0 rgba(70, 53, 45, 0.14);
}
.scene-card--pressed {
    transform: translateY(2rpx);
    box-shadow: 1rpx 1rpx 0 rgba(70, 53, 45, 0.14);
}
.scene-card-name {
    font-size: 26rpx;
    font-weight: 900;
    color: #46352D;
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
    padding: 24rpx 20rpx 0;
}
.tool {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    border: 3rpx solid #46352D;
    border-radius: 22rpx;
    background: #FFFDF8;
    padding: 20rpx 0;
    box-shadow: 2rpx 4rpx 0 rgba(70, 53, 45, 0.12);
}
.tool:active {
    transform: translateY(2rpx);
    box-shadow: 1rpx 2rpx 0 rgba(70, 53, 45, 0.12);
}
.tool--pressed {
    transform: translateY(2rpx);
    box-shadow: 1rpx 2rpx 0 rgba(70, 53, 45, 0.12);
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
    color: #46352D;
    letter-spacing: 2rpx;
}
.tool-badge {
    font-size: 16rpx;
    font-weight: 900;
    color: #46352D;
    margin-left: 4rpx;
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
    .hero-mascot-anim,
    .hero-mascot-anim--poke-a,
    .hero-mascot-anim--poke-b,
    .hero-bubble-anim,
    .hero-start-done,
    .hero-entry-float,
    .hero-entry-float--cloud,
    .hero-entry-float--console,
    .hero-entry-float--bottle,
    .hero-entry--pop-a,
    .hero-entry--pop-b,
    .mood-chip,
    .mood-reselect,
    .mood-panel,
    .mood-panel--out,
    .mood-option--sel,
    .today-options--swap-a .today-options-row--out .today-option,
    .today-options--swap-b .today-options-row--out .today-option,
    .today-options--swap-a .today-options-row--in .today-option,
    .today-options--swap-b .today-options-row--in .today-option,
    .today-options--swap-a .today-options-swap-ico,
    .today-options--swap-b .today-options-swap-ico,
    .hero-burst-p {
        animation: none !important;
    }
    .hero-mascot-anim,
    .hero-entry-float,
    .hero-entry-art,
    .hero-entry-tag,
    .hero-entry-label,
    .hero-start {
        transition: none !important;
    }
    .hero-burst-layer {
        display: none;
    }
}
</style>
