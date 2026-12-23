<template>
    <!-- 复古印刷条分隔 -->
    <view class="rs-print-bar">
        <view class="rs-print-block"></view>
        <view class="rs-print-line"></view>
        <view class="rs-print-block"></view>
    </view>

    <!-- 顶部冷淡标签 -->
    <view class="rs-header">
        <text class="rs-header-left">{{ headerLabel }}</text>
        <text class="rs-header-right">{{ headerRight }}</text>
    </view>

    <!-- 分数中央大区（始终显示） -->
    <view class="rs-score-zone" :class="scoreMoodClass">
        <view class="rs-score-pet" aria-hidden="true">
            <text class="rs-score-pet-label">观察员</text>
            <PetMascot
                :visual="petTeam.lead.visual"
                variant="badge"
                :size="58"
                :action="resultPetAction"
            />
        </view>
        <text class="rs-score-num" :class="{ 'is-settled': scoreSettled }">{{ displayScore }}</text>
        <text v-if="scoreUnit" class="rs-score-unit">{{ scoreUnit }}</text>
        <text class="rs-score-label">{{ scoreLabel }}</text>
    </view>

    <!-- 大师勋章/其他插入项 -->
    <slot name="before-verdict" />

    <!-- ═══ 有分数 → 判词 + 释放器 ═══ -->
    <template v-if="isScored">
        <!-- 判词卡片 -->
        <view
            v-if="!hideVerdict && (clearingPhase === 'idle' || clearingPhase === 'shattering')"
            class="rs-verdict"
            :class="clearingPhase === 'shattering' ? 'rs-verdict-dissolve' : ''"
            :style="verdictStyle"
        >
            <view v-if="personaName" class="rs-persona">
                <text class="rs-persona-stamp">已确诊 · 内耗人格</text>
                <text class="rs-persona-name">「{{ personaName }}」</text>
            </view>
            <text class="rs-verdict-annot">主编批注</text>
            <text class="rs-verdict-title">{{ verdictTitle }}</text>
            <text v-if="personalDiagnosis" class="rs-verdict-diagnosis">{{ personalDiagnosis }}</text>
            <view v-if="personaPrescription" class="rs-prescription">
                <text class="rs-prescription-label">今日处方</text>
                <text class="rs-prescription-text">{{ personaPrescription }}</text>
            </view>
            <text v-if="verdictDesc" class="rs-verdict-text">{{ verdictDesc }}</text>
        </view>

        <!-- 释放按钮（闪电双主题） -->
        <view
            v-if="clearingPhase === 'idle'"
            class="rs-release-trigger"
            :class="['lt-theme', ltThemeClass]"
            :style="releaseTriggerStyle"
            @click="onVerdictTap"
        >
            <view class="lightning-layer">
                <view v-for="bolt in bolts" :key="bolt.id" class="bolt-group">
                    <view
                        v-for="(seg, si) in bolt.segments" :key="si"
                        :class="seg.className"
                        :style="segStyle(seg)"
                    />
                </view>
            </view>
            <view class="rs-trigger-btn">
                <view class="rs-trigger-ring rs-trigger-ring-outer"></view>
                <view class="rs-trigger-ring rs-trigger-ring-inner"></view>
                <view class="rs-trigger-icon"></view>
            </view>
            <text class="rs-trigger-hint">释放内耗</text>
        </view>

        <!-- 释放器 -->
        <view v-if="clearingPhase === 'releasing'" class="rs-release-stage">
            <ReleaseMachine
                :score="releaseScore"
                @started="onReleaseStarted"
                @score-update="onScoreUpdate"
                @cleared="onReleaseCleared"
            />
        </view>

        <!-- 治愈海报 -->
        <view v-if="clearingPhase === 'healing' && combo" class="rs-healing">
            <ReleasePoster
                :message="combo.msg"
                :persona-name="personaName"
                :persona-prescription="personaPrescription"
                :confetti-theme="combo.theme.id"
            />
            <view v-if="showShareBar" class="rs-share-bar">
                <text class="rs-share-bar-text">· · · · · · · · · · · · · · ·</text>
            </view>
        </view>
    </template>

    <!-- ═══ 0分 → 只显示猫咪卡片 ═══ -->
    <template v-else>
        <view class="rs-zero-egg">
            <view v-if="combo" class="rs-healing rs-healing-zero">
                <ReleasePoster
                    :message="combo.msg"
                    :persona-name="personaName"
                    :persona-prescription="personaPrescription"
                    :confetti-theme="combo.theme.id"
                />
            </view>
        </view>
    </template>

    <!-- 底部操作 -->
    <slot name="footer" />

    <!-- 新手漫游引导（一次性；由结果页 guide-enabled 开启） -->
    <GuideTour
        v-model:visible="resultGuideVisible"
        :steps="resultGuideSteps"
        storage-key="neihao_guide_result_v1"
        :scope="guideScope"
        finish-label="知道啦"
        @finish="resultGuideVisible = false"
        @skip="resultGuideVisible = false"
    />
</template>

<script setup lang="ts">
import { ref, computed, getCurrentInstance, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useRelease } from "@/composables/use-release";
import { useUnlocks } from "@/composables/use-unlocks";
import { useAnalytics } from "@/composables/use-analytics";
import ReleasePoster from "@/components/release-poster.vue";
import ReleaseMachine from "@/components/release-machine.vue";
import PetMascot from "@/components/pet-mascot.vue";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import type { PetAction } from "@/data/desktop-pets";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

const props = withDefaults(defineProps<{
    headerLabel: string;
    headerRight: string;
    score: number;
    scoreUnit?: string;
    scoreMoodClass: string;
    scoreLabel: string;
    isScored: boolean;
    verdictTitle: string;
    verdictDesc?: string;
    personalDiagnosis?: string;
    personaName?: string;
    personaPrescription?: string;
    showShareBar?: boolean;
    /** 是否用于每日一题页（影响释放器分数映射与判词卡片间距） */
    isDaily?: boolean;
    /** 隐藏判词卡片（每日诊断卡已承担洞察职责时使用） */
    hideVerdict?: boolean;
    /** 是否启用结果页新手引导（仅结果页传 true，0 分蛋场景不弹） */
    guideEnabled?: boolean;
}>(), {
    scoreUnit: "",
    personalDiagnosis: "",
    verdictDesc: "",
    personaName: "",
    personaPrescription: "",
    showShareBar: false,
    isDaily: false,
    hideVerdict: false,
    guideEnabled: false,
});

defineEmits<{
    (e: "release-started"): void;
    (e: "score-update", val: number): void;
    (e: "release-cleared"): void;
}>();

// ═══ 释放器主题（双主题随机） ═══
const { has: hasUnlock } = useUnlocks();
const { combo, randomize } = useRelease();
const { trackRelease } = useAnalytics();
const petTeam = getDailyPetTeam();
const resultPetAction = computed<PetAction>(() => {
    if (props.scoreMoodClass === "score-fever") return "sleep";
    if (props.scoreMoodClass === "score-neon") return "heart";
    return "happy";
});

// ═══ 闪电 ═══
interface BoltSeg {
    left: number;
    top: number;
    width: number;
    angle: number;
    className: string;
}
interface LightningBolt {
    id: number;
    segments: BoltSeg[];
}
const bolts = ref<LightningBolt[]>([]);
let boltIdCounter = 0;
const ltThemeClass = ref(hasUnlock("theme-exclusive") && Math.random() > 0.5 ? "theme-a" : "theme-b");
let lightningTimer: ReturnType<typeof setInterval> | null = null;

const segStyle = (seg: BoltSeg) => ({
    left: seg.left + "rpx",
    top: seg.top + "rpx",
    width: seg.width + "rpx",
    transform: `rotate(${seg.angle}deg)`,
    transformOrigin: "0 0",
});

function startLightning() {
    const cx = 210;
    const cy = 210;
    const isThemeA = ltThemeClass.value === "theme-a";

    lightningTimer = setInterval(() => {
        if (Math.random() > 0.16) return;

        const baseAngle = Math.random() * Math.PI * 2;
        const sr = 80 + Math.random() * 16;
        const er = 120 + Math.random() * 70;
        const branches = 1 + Math.floor(Math.random() * 3);
        const jitter = 0.35;

        for (let b = 0; b < branches; b++) {
            const offset = b === 0 ? 0 : (Math.random() - 0.5) * 0.9;
            const lenScale = b === 0 ? 1 : 0.35 + Math.random() * 0.55;
            const segCount = b === 0 ? 4 : 2 + Math.floor(Math.random() * 3);
            const segments: BoltSeg[] = [];

            let px = cx + Math.cos(baseAngle + offset) * sr;
            let py = cy + Math.sin(baseAngle + offset) * sr;

            for (let i = 1; i <= segCount; i++) {
                const t = i / segCount;
                const r = sr + (er - sr) * t * lenScale;
                const a = baseAngle + offset + (Math.random() - 0.5) * jitter * (0.5 + t);
                const nx = cx + Math.cos(a) * r;
                const ny = cy + Math.sin(a) * r;
                const dx = nx - px;
                const dy = ny - py;
                const segLen = Math.sqrt(dx * dx + dy * dy);
                const segAngle = Math.atan2(dy, dx) * (180 / Math.PI);

                segments.push({ left: px, top: py, width: segLen, angle: segAngle, className: "lightning-bolt" });
                if (isThemeA) {
                    segments.push({ left: px, top: py, width: segLen, angle: segAngle, className: "lightning-core" });
                }
                px = nx;
                py = ny;
            }

            const id = ++boltIdCounter;
            bolts.value.push({ id, segments });
            const life = 250 + Math.random() * 350;
            setTimeout(() => { bolts.value = bolts.value.filter((blt) => blt.id !== id); }, life);
        }
    }, 160);
}

// ═══ 释放器回调 ═══
type ClearingPhase = "idle" | "shattering" | "releasing" | "healing";
const clearingPhase = ref<ClearingPhase>("idle");

const releaseTriggerStyle = computed(() => {
    if (props.hideVerdict) return { marginTop: "0" };
    return { marginTop: isDailyPage.value ? "-80rpx" : "-200rpx" };
});

const verdictStyle = computed(() => ({
    paddingBottom: isDailyPage.value ? "80rpx" : "140rpx",
    marginBottom: isDailyPage.value ? "32rpx" : "110rpx",
}));

// 是否为每日页（由父页面显式传入，不再用文案猜测）
const isDailyPage = computed(() => props.isDaily);

/** 释放器使用的 score（组件内部统一映射为 0–100） */
const releaseScore = computed(() => {
    // 如果传进来的是百分比（有 % 单位），直接用；否则映射到 0–100
    return isDailyPage.value ? Math.round((props.score / 30) * 100) : props.score;
});

const onVerdictTap = () => {
    trackRelease("button");
    try { uni.vibrateShort(); } catch {}
    clearingPhase.value = "shattering";
    setTimeout(() => {
        clearingPhase.value = "releasing";
    }, 350);
};

// ═══ 分数动画 ═══
const animatedScore = ref(0);
const scoreSettled = ref(false);
let scoreTimer: ReturnType<typeof setInterval> | null = null;
let settleTimer: ReturnType<typeof setTimeout> | null = null;

const displayScore = computed(() => animatedScore.value);

/** 入场：内耗程度从 0 滚动到最终分数（计数器上涨，先快后慢） */
function startCountUp() {
    if (scoreTimer !== null) { clearInterval(scoreTimer); scoreTimer = null; }
    const target = props.score;
    if (target <= 0) {
        animatedScore.value = 0;
        return;
    }
    const duration = 900;
    const start = Date.now();
    scoreTimer = setInterval(() => {
        const t = Math.min((Date.now() - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
        animatedScore.value = Math.round(target * eased);
        if (t >= 1) {
            animatedScore.value = target;
            if (scoreTimer !== null) { clearInterval(scoreTimer); scoreTimer = null; }
            // 落定后轻弹一下
            scoreSettled.value = true;
            settleTimer = setTimeout(() => { scoreSettled.value = false; }, 320);
        }
    }, 30);
}

function startScoreAnimation() {
    if (scoreTimer !== null) { clearInterval(scoreTimer); scoreTimer = null; }
    const from = props.score;
    const duration = 800;
    const start = Date.now();
    scoreTimer = setInterval(() => {
        const elapsed = Date.now() - start;
        const t = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        animatedScore.value = Math.round(from * (1 - eased));
        if (t >= 1) {
            animatedScore.value = 0;
            if (scoreTimer !== null) { clearInterval(scoreTimer); scoreTimer = null; }
        }
    }, 16);
}

function onReleaseStarted() {
    startScoreAnimation();
}
function onScoreUpdate(val: number) {
    if (isDailyPage.value) {
        animatedScore.value = Math.round((val / 100) * 30);
    } else {
        animatedScore.value = val;
    }
}
function onReleaseCleared() {
    try { uni.vibrateLong(); } catch {}
    clearingPhase.value = "healing";
}

// ===== 新手漫游引导（一次性） =====
const RESULT_GUIDE_KEY = "neihao_guide_result_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const resultGuideVisible = ref(false);
const resultGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".rs-release-trigger",
        text: `读完判词，点一下这里的「释放内耗」，把今天的 ${Math.round(props.score)}% 内耗清零。`,
    },
]);
let resultGuideAttempted = false;

function maybeShowResultGuide() {
    if (resultGuideAttempted) return;
    resultGuideAttempted = true;
    if (!props.guideEnabled) return;
    if (!props.isScored) return;
    if (clearingPhase.value !== "idle") return;
    if (hasSeenGuide(RESULT_GUIDE_KEY)) return;
    resultGuideVisible.value = true;
}

onMounted(() => {
    randomize();
    startCountUp();
    setTimeout(startLightning, 200);
    nextTick(() => maybeShowResultGuide());
});

onBeforeUnmount(() => {
    if (scoreTimer !== null) clearInterval(scoreTimer);
    if (settleTimer !== null) clearTimeout(settleTimer);
    if (lightningTimer !== null) clearInterval(lightningTimer);
});
</script>

<style scoped>
/* ========================================
   共享结果区样式
   ======================================== */

/* 复古印刷条 ■——■ */
.rs-print-bar {
    display: flex;
    align-items: center;
    padding: 0 0 20rpx;
}
.rs-print-block {
    width: 10rpx;
    height: 10rpx;
    background: #24201F;
    flex-shrink: 0;
}
.rs-print-line {
    flex: 1;
    height: 2rpx;
    background: #24201F;
    margin: 0 12rpx;
}

/* 顶部冷淡标签 */
.rs-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 48rpx;
}
.rs-header-left {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 5rpx;
    color: #6F645C;
}
.rs-header-right {
    font-size: 20rpx;
    font-weight: 500;
    color: #9A8E82;
    letter-spacing: 2rpx;
}

/* 分数中央大区 */
.rs-score-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 56rpx 40rpx 44rpx;
    margin-bottom: 40rpx;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    background: #FFFDF8;
    color: #24201F;
    position: relative;
    overflow: hidden;
}

.rs-score-pet {
    position: absolute;
    top: 16rpx;
    right: 16rpx;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3rpx;
}

.rs-score-pet-label {
    color: rgba(36, 32, 31, 0.55);
    font-size: 14rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.rs-score-zone.score-neon .rs-score-pet-label {
    color: rgba(36, 32, 31, 0.6);
}
.rs-score-zone.score-fever .rs-score-pet-label {
    color: rgba(255, 253, 248, 0.85);
}

.rs-score-zone.score-faded {
    background: linear-gradient(135deg, #F4EDE2, #FFF9F0);
}
.rs-score-zone.score-faded .rs-score-num,
.rs-score-zone.score-faded .rs-score-unit,
.rs-score-zone.score-faded .rs-score-label {
    color: #6F645C;
    letter-spacing: 6rpx;
}

.rs-score-zone.score-neon {
    background: linear-gradient(180deg, #FFF6E4, #FFF0F3, #FFE9B8);
    animation: neonBreathe 8s ease-in-out infinite;
}
.rs-score-zone.score-neon .rs-score-num {
    color: #24201F;
    text-shadow:
        3rpx 0 0 #FFB8C8,
        -3rpx 0 0 #FFD34E;
}
.rs-score-zone.score-neon .rs-score-unit,
.rs-score-zone.score-neon .rs-score-label {
    color: #6F645C;
}

.rs-score-zone.score-fever {
    background: radial-gradient(
        ellipse at center,
        #FF6659 0%,
        #FF857B 45%,
        #FFB8C8 100%
    );
    animation: feverShake 0.15s ease infinite alternate;
}
.rs-score-zone.score-fever::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
    background: repeating-linear-gradient(
        0deg,
        rgba(255, 253, 248, 0.12) 0,
        rgba(255, 253, 248, 0.12) 2rpx,
        transparent 2rpx,
        transparent 6rpx
    );
}
.rs-score-zone.score-fever .rs-score-num {
    color: #FFFDF8;
    text-shadow:
        4rpx 4rpx 0 rgba(36, 32, 31, 0.35),
        -2rpx -2rpx 0 rgba(36, 32, 31, 0.15);
}
.rs-score-zone.score-fever .rs-score-unit,
.rs-score-zone.score-fever .rs-score-label {
    color: #FFFDF8;
}

.rs-score-num {
    font-size: 120rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -4rpx;
}
/* 计数落定后的轻弹 */
.rs-score-num.is-settled {
    animation: rsScoreSettle 0.32s ease;
}
@keyframes rsScoreSettle {
    0% { transform: scale(1); }
    40% { transform: scale(1.1); }
    100% { transform: scale(1); }
}
.rs-score-unit {
    font-size: 32rpx;
    font-weight: 700;
    margin-top: 4rpx;
}
.rs-score-label {
    font-size: 22rpx;
    font-weight: 500;
    margin-top: 20rpx;
    letter-spacing: 3rpx;
}

@keyframes neonBreathe {
    0%, 100% { background: linear-gradient(180deg, #FFF6E4, #FFF0F3, #FFE9B8); }
    50% { background: linear-gradient(180deg, #FFEEC6, #FFE4EC, #FFD9A0); }
}
@keyframes feverShake {
    0% { transform: translate(0, 0); }
    20% { transform: translate(-2rpx, 1rpx); }
    40% { transform: translate(2rpx, -1rpx); }
    60% { transform: translate(-1rpx, -1rpx); }
    80% { transform: translate(1rpx, 1rpx); }
    100% { transform: translate(0, 0); }
}

/* 判词卡片 */
.rs-verdict {
    background: #FFFDF8;
    padding: 44rpx 40rpx 140rpx 40rpx;
    margin-bottom: 110rpx;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    color: #24201F;
    position: relative;
    overflow: visible;
}
.rs-verdict-annot {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #FF6659;
    display: block;
    margin-bottom: 8rpx;
    text-align: center;
}
.rs-verdict-title {
    font-size: 28rpx;
    font-weight: 700;
    color: #24201F;
    display: block;
    margin-bottom: 20rpx;
    text-align: center;
    letter-spacing: 2rpx;
}

/* 人格名片（内耗人格化标题） */
.rs-persona {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 28rpx;
}
.rs-persona-stamp {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #FF6659;
    border: 2rpx solid #FF6659;
    padding: 4rpx 18rpx;
    margin-bottom: 18rpx;
    transform: rotate(-2deg);
}
.rs-persona-name {
    font-size: 46rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 4rpx;
    line-height: 1.2;
    text-align: center;
}

/* 今日处方 */
.rs-prescription {
    margin-top: 8rpx;
    margin-bottom: 24rpx;
    border-left: 4rpx solid #FF6659;
    background: rgba(255, 102, 89, 0.1);
    padding: 20rpx 24rpx;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
}
.rs-prescription-label {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #FF6659;
}
.rs-prescription-text {
    font-size: 24rpx;
    line-height: 1.8;
    color: #24201F;
    font-weight: 500;
}
.rs-verdict-diagnosis {
    font-size: 24rpx;
    line-height: 1.8;
    color: #24201F;
    display: block;
    margin-bottom: 24rpx;
    text-align: center;
    font-style: italic;
    padding: 16rpx 20rpx;
    border-left: 4rpx solid #FFD34E;
    background: rgba(255, 211, 78, 0.22);
}
.rs-verdict-text {
    font-size: 24rpx;
    line-height: 1.9;
    color: #6F645C;
    text-align: justify;
    font-weight: 500;
}

/* 判词消散动效 */
.rs-verdict-dissolve {
    animation: verdictDissolve 0.35s ease forwards;
}
@keyframes verdictDissolve {
    0% { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
    40% { opacity: 0.7; filter: blur(2rpx); }
    100% { opacity: 0; filter: blur(10rpx); transform: translateY(12rpx) scale(0.96); }
}

/* 释放器入场动效 */
.rs-release-stage {
    animation: releaseRise 0.4s ease both;
}
@keyframes releaseRise {
    from { opacity: 0; transform: translateY(32rpx) scale(0.96); filter: blur(4rpx); }
    to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
}

/* ★ 释放触发器 */
.rs-release-trigger {
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
    z-index: 5;
}

/* 闪电层 */
.lightning-layer {
    position: absolute;
    top: -120rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 420rpx;
    height: 420rpx;
    pointer-events: none;
    z-index: 1;
}

/* 双主题共用结构 */
.rs-trigger-btn {
    position: relative;
    width: 180rpx;
    height: 180rpx;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
}
.rs-release-trigger:active .rs-trigger-btn {
    transform: scale(0.92);
}
.rs-trigger-ring {
    position: absolute;
    border-radius: 50%;
    border: 2rpx solid transparent;
    pointer-events: none;
}
.rs-trigger-icon {
    position: relative;
    width: 64rpx;
    height: 64rpx;
}
.rs-trigger-icon::before {
    content: "";
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 6rpx;
    height: 36rpx;
    border-radius: 3rpx;
}
.rs-trigger-icon::after {
    content: "";
    position: absolute;
    bottom: 6rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 38rpx;
    height: 18rpx;
    border-width: 6rpx;
    border-style: solid;
    border-top: none;
    border-radius: 0 0 22rpx 22rpx;
}
.rs-trigger-hint {
    margin-top: 8rpx;
    font-size: 22rpx;
    font-weight: 700;
    letter-spacing: 6rpx;
}

@keyframes ringClockwise {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
@keyframes ringCounter {
    0% { transform: rotate(360deg); }
    100% { transform: rotate(0deg); }
}

/* 主题 A：蓝光能量 */
.lt-theme.theme-a .rs-trigger-btn {
    background: radial-gradient(circle at 45% 40%, #152244 30%, #0d1528 70%);
    box-shadow:
        0 0 24rpx rgba(40, 100, 255, 0.5),
        0 0 48rpx rgba(40, 100, 255, 0.3),
        inset 0 0 20rpx rgba(60, 140, 255, 0.2);
    animation: a-breath 2.5s ease-in-out infinite;
}
.lt-theme.theme-a:active .rs-trigger-btn {
    box-shadow: 0 0 36rpx rgba(80, 160, 255, 0.7), 0 0 72rpx rgba(40, 120, 255, 0.5);
}
@keyframes a-breath {
    0%, 100% { box-shadow: 0 0 20rpx rgba(40, 100, 255, 0.4), 0 0 40rpx rgba(40, 100, 255, 0.2); transform: scale(1); }
    50% { box-shadow: 0 0 40rpx rgba(60, 160, 255, 0.7), 0 0 80rpx rgba(60, 160, 255, 0.4), 0 0 120rpx rgba(40, 100, 255, 0.2); transform: scale(1.06); }
}
.lt-theme.theme-a .rs-trigger-ring-inner {
    width: 136rpx; height: 136rpx;
    border-top: 3rpx solid rgba(0, 220, 255, 0.8);
    border-bottom: 3rpx solid rgba(0, 220, 255, 0.8);
    border-left: 3rpx solid rgba(0, 220, 255, 0.2);
    border-right: 3rpx solid rgba(0, 220, 255, 0.2);
    filter: drop-shadow(0 0 6rpx rgba(0, 220, 255, 0.6));
    animation: ringClockwise 3s linear infinite;
}
.lt-theme.theme-a .rs-trigger-ring-outer {
    width: 162rpx; height: 162rpx;
    border-top: 2rpx solid rgba(60, 100, 255, 0.6);
    border-right: 2rpx solid rgba(60, 100, 255, 0.6);
    border-left: 2rpx solid rgba(60, 100, 255, 0.1);
    border-bottom: 2rpx solid rgba(60, 100, 255, 0.1);
    filter: drop-shadow(0 0 4rpx rgba(60, 100, 255, 0.4));
    animation: ringCounter 4s linear infinite;
}
.lt-theme.theme-a .rs-trigger-icon { animation: a-icon 3s ease-in-out infinite; }
.lt-theme.theme-a .rs-trigger-icon::before {
    background: #ffffff;
    box-shadow: 0 0 8rpx rgba(255, 255, 255, 0.6);
}
.lt-theme.theme-a .rs-trigger-icon::after {
    border-color: #ffffff;
    filter: drop-shadow(4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3)) drop-shadow(-4rpx 4rpx 4rpx rgba(255, 255, 255, 0.3));
}
@keyframes a-icon { 0%, 100% { opacity: 1; } 50% { opacity: 0.65; } }
.lt-theme.theme-a .rs-trigger-hint {
    color: #5599cc;
    text-shadow: 0 0 6rpx rgba(80, 140, 200, 0.4);
}
.lt-theme.theme-a .bolt-group {
    filter: drop-shadow(0 0 8rpx #00aaff) drop-shadow(0 0 3rpx #ffffff);
    pointer-events: none;
}
.lt-theme.theme-a .lightning-bolt {
    position: absolute; height: 3rpx; border-radius: 1.5rpx;
    background: linear-gradient(90deg, #ffffff, #b3f0ff);
    transform-origin: 0 0; pointer-events: none;
}
.lt-theme.theme-a .lightning-core {
    position: absolute; height: 1rpx; border-radius: 0.5rpx;
    background: #ffffff; transform-origin: 0 0; pointer-events: none;
}

/* 主题 B：黑白极简 */
.lt-theme.theme-b .rs-trigger-btn {
    background: radial-gradient(circle at 40% 35%, #FFFDF8 0%, #FFF6EA 50%, #FFE9C8 100%);
    box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.06), 0 0 0 1rpx rgba(0, 0, 0, 0.04), inset 0 1rpx 0 rgba(255, 255, 255, 0.8);
    animation: b-breath 3s ease-in-out infinite;
}
.lt-theme.theme-b:active .rs-trigger-btn {
    box-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.12), 0 0 0 1rpx rgba(0, 0, 0, 0.08);
}
@keyframes b-breath {
    0%, 100% { box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.06), 0 0 0 1rpx rgba(0, 0, 0, 0.04); transform: scale(1); }
    50% { box-shadow: 0 4rpx 30rpx rgba(0, 0, 0, 0.12), 0 0 0 1rpx rgba(0, 0, 0, 0.08); transform: scale(1.02); }
}
.lt-theme.theme-b .rs-trigger-ring-inner {
    width: 136rpx; height: 136rpx;
    border-top: 1rpx solid #24201F;
    border-bottom: 1rpx solid #24201F;
    border-left: 1rpx solid rgba(0, 0, 0, 0.15);
    border-right: 1rpx solid rgba(0, 0, 0, 0.15);
    filter: drop-shadow(0 0 4rpx rgba(0, 0, 0, 0.1));
    animation: ringClockwise 4s linear infinite;
}
.lt-theme.theme-b .rs-trigger-ring-outer {
    width: 162rpx; height: 162rpx;
    border-top: 1rpx solid #24201F;
    border-right: 1rpx solid #24201F;
    border-left: 1rpx solid rgba(0, 0, 0, 0.05);
    border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
    filter: drop-shadow(0 0 3rpx rgba(0, 0, 0, 0.08));
    animation: ringCounter 5s linear infinite;
}
.lt-theme.theme-b .rs-trigger-icon { animation: b-icon 4s ease-in-out infinite; }
.lt-theme.theme-b .rs-trigger-icon::before {
    background: #24201F;
    box-shadow: 0 0 4rpx rgba(0, 0, 0, 0.15);
}
.lt-theme.theme-b .rs-trigger-icon::after {
    border-color: #24201F;
    filter: drop-shadow(3rpx 3rpx 4rpx rgba(0, 0, 0, 0.15)) drop-shadow(-3rpx 3rpx 4rpx rgba(0, 0, 0, 0.15));
}
@keyframes b-icon { 0%, 100% { opacity: 1; } 50% { opacity: 0.75; } }
.lt-theme.theme-b .rs-trigger-hint { color: #6F645C; font-weight: 300; letter-spacing: 6rpx; }
.lt-theme.theme-b .bolt-group {
    filter: drop-shadow(0 0 4rpx rgba(255,255,255,0.3)) drop-shadow(0 0 8rpx rgba(255,255,255,0.1));
    pointer-events: none;
}
.lt-theme.theme-b .lightning-bolt {
    position: absolute; height: 2rpx; border-radius: 0.5rpx;
    background: #cccccc; transform-origin: 0 0; pointer-events: none;
}

/* 治愈海报 */
.rs-healing {
    display: flex;
    flex-direction: column;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    margin-bottom: 36rpx;
    width: 100%;
}
.rs-healing-zero {
    margin-top: 40rpx;
}
@keyframes healFadeIn {
    from { opacity: 0; transform: translateY(24rpx); }
    to { opacity: 1; transform: translateY(0); }
}

/* 分享分隔条 */
.rs-share-bar {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 28rpx 0 16rpx;
    user-select: none;
}
.rs-share-bar-text {
    font-size: 20rpx;
    color: #C9BFB5;
    letter-spacing: 4rpx;
    font-weight: 400;
}

/* 0分彩蛋卡片 */
.rs-zero-egg {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 48rpx;
}

/* 通用动效 */
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(16rpx); }
    to { opacity: 1; transform: translateY(0); }
}
</style>
