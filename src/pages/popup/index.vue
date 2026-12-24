<template>
    <view class="pp-page">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <TopNavBar
            title="脑内弹窗拦截器"
            :tag="phase === 'playing' ? `已关 ${closedIds.length}/${popups.length}` : '脑内小剧场'"
            variant="cream"
            @back="goBack"
        />

        <view class="pp-body">
            <view class="pp-window">
                <view class="pp-titlebar">
                    <view class="pp-titlebar-dots">
                        <view class="pp-dot pp-dot--a"></view>
                        <view class="pp-dot pp-dot--b"></view>
                        <view class="pp-dot pp-dot--c"></view>
                    </view>
                    <text class="pp-titlebar-title">{{ BRAIN_POPUP_TITLE }}</text>
                </view>

                <!-- 初始态 -->
                <view v-if="phase === 'idle'" class="pp-start">
                    <text class="pp-desc">{{ POPUP_INTRO_LINE }}</text>
                    <text class="pp-sub">今天有 12 个脑内弹窗，其中 3 个要多点一下才会关。</text>
                    <text v-if="todayReport" class="pp-done">今天已关掉 {{ todayReport.count }} 个脑内弹窗</text>
                    <view
                        class="pp-start-btn"
                        hover-class="pp-start-btn--pressed"
                        :hover-stay-time="60"
                        @click="startRound"
                    >
                        <text>{{ todayReport ? "再拦一轮" : "开始拦截" }}</text>
                    </view>
                </view>

                <!-- 舞台区：初始态为示例预览，进行中为弹窗堆叠，完成后为报告 -->
                <view class="pp-stage" :class="{ 'is-playing': phase === 'playing' }">
                    <view v-if="phase === 'idle'" class="pp-demo">
                        <view class="pp-demo-card">
                            <view class="pp-card-bar">
                                <text class="pp-card-title">{{ BRAIN_POPUP_TITLE }}</text>
                                <view class="pp-close pp-close--demo"><text>✕</text></view>
                            </view>
                            <text class="pp-card-text">{{ popups[0]?.text }}</text>
                        </view>
                        <text class="pp-demo-tip">等下它们会一个个冒出来，点右上角 ✕ 关掉</text>
                    </view>

                    <template v-else-if="phase === 'playing'">
                        <view class="pp-progress-row">
                            <text class="pp-progress-label">已关 {{ closedIds.length }} / {{ popups.length }}</text>
                            <view class="pp-progress-track">
                                <view class="pp-progress-fill" :style="{ width: progressPct + '%' }"></view>
                            </view>
                        </view>
                        <view class="pp-playfield">
                            <view
                                v-for="(item, idx) in visiblePopups"
                                :key="item.id"
                                class="pp-card"
                                :class="{
                                    'is-closing': closingIds.includes(item.id),
                                    'is-closed': closedIds.includes(item.id),
                                    'is-shaking': shakeId === item.id,
                                }"
                                :style="cardStyle(idx)"
                            >
                                <view class="pp-card-bar">
                                    <text class="pp-card-title">{{ BRAIN_POPUP_TITLE }}</text>
                                    <view
                                        class="pp-close"
                                        hover-class="pp-close--pressed"
                                        :hover-stay-time="60"
                                        @click.stop="onClose(item)"
                                    >
                                        <text>✕</text>
                                    </view>
                                </view>
                                <text class="pp-card-text">{{ item.text }}</text>
                                <text v-if="hintCardId === item.id" class="pp-prime-hint">再点一次</text>
                            </view>
                            <text
                                v-for="f in floats"
                                :key="f.id"
                                class="pp-float"
                                :style="{ left: f.left + '%', top: f.top + '%' }"
                            >{{ f.text }}</text>
                        </view>
                    </template>

                    <view v-else class="pp-report">
                        <text class="pp-report-title">今日拦截报告</text>
                        <view class="pp-report-row">
                            <text class="pp-report-label">拦截</text>
                            <text class="pp-report-value">{{ reportCount }} 个</text>
                        </view>
                        <view class="pp-report-row">
                            <text class="pp-report-label">漏网</text>
                            <text class="pp-report-value">1 条</text>
                        </view>
                        <view class="pp-report-escaped">
                            <text class="pp-report-escaped-label">漏网的那条</text>
                            <text class="pp-report-escaped-text">「{{ escapedText }}」</text>
                        </view>
                        <text class="pp-report-ending">{{ reportEnding }}</text>
                        <view class="pp-report-actions">
                            <view
                                class="pp-btn pp-btn--primary"
                                hover-class="pp-btn--pressed"
                                :hover-stay-time="60"
                                @click="startRound"
                            >
                                <text>再拦一轮</text>
                            </view>
                            <view
                                class="pp-btn"
                                hover-class="pp-btn--pressed"
                                :hover-stay-time="60"
                                @click="goHome"
                            >
                                <text>回首页</text>
                            </view>
                        </view>
                    </view>
                </view>
            </view>

            <text class="pp-footnote">{{ POPUP_DISCLAIMER }}</text>
        </view>

        <GuideTour
            v-model:visible="guideVisible"
            :steps="guideSteps"
            storage-key="neihao_guide_popup_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="guideVisible = false"
            @skip="guideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { onShareAppMessage, onShow } from "@dcloudio/uni-app";
import TopNavBar from "@/components/top-nav-bar.vue";
import GuideTour from "@/components/guide-tour.vue";
import {
    BRAIN_POPUP_TITLE,
    POPUP_DISCLAIMER,
    POPUP_FLOAT_LINES,
    POPUP_INTRO_LINE,
    POPUP_REPORT_ENDINGS,
} from "@/data/brain-popups";
import {
    getDailyPopups,
    getEscapedPopupText,
    getTodayPopupReport,
    pickReportEnding,
    popupDateKey,
    resolvePopupShowAction,
    savePopupReport,
    type BrainPopupItem,
    type BrainPopupReport,
} from "@/composables/use-brain-popup";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

type Phase = "idle" | "playing" | "report";

const bootNow = new Date();
const phase = ref<Phase>("idle");
const popups = ref<BrainPopupItem[]>(getDailyPopups(bootNow));
const todayReport = ref<BrainPopupReport | null>(getTodayPopupReport(bootNow));
// 当前画面所属日期：idle = 今天；playing/report = 本轮开始那天
const viewDateKey = ref(popupDateKey(bootNow));
// 本轮开始时间快照：弹窗集、报告日期、结语共用同一天
let roundStartedAt: Date | null = null;

const visibleCount = ref(0);
const closingIds = ref<string[]>([]);
const closedIds = ref<string[]>([]);
const primedIds = ref<string[]>([]);
const shakeId = ref<string | null>(null);
const hintCardId = ref<string | null>(null);
const floats = ref<{ id: number; text: string; left: number; top: number }[]>([]);
let floatId = 0;

const reportCount = ref(0);
const escapedText = ref("");
const reportEnding = ref("");

const visiblePopups = computed(() => popups.value.slice(0, visibleCount.value));
const progressPct = computed(() => {
  if (!popups.value.length) return 0;
  return Math.round((closedIds.value.length / popups.value.length) * 100);
});

// 全部 setTimeout 统一登记，页面卸载时清除（不用 setInterval）
const timers: ReturnType<typeof setTimeout>[] = [];

function clearTimers() {
  while (timers.length) {
    const id = timers.pop();
    if (id !== undefined) clearTimeout(id);
  }
}

function trackTimer(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    const idx = timers.indexOf(id);
    if (idx >= 0) timers.splice(idx, 1);
    fn();
  }, ms);
  timers.push(id);
}

function cardStyle(idx: number) {
  const dx = ((idx % 5) - 2) * 10;
  const dy = ((idx % 4) - 1.5) * 8;
  const rot = [-3, 2.4, -1.8, 3, -2.2, 1.6][idx % 6];
  return {
    "--dx": `${dx}rpx`,
    "--dy": `${dy}rpx`,
    "--rot": `${rot}deg`,
    zIndex: idx + 1,
  };
}

function vibrate() {
  try {
    uni.vibrateShort();
  } catch {
    // 非小程序端无震动，静默
  }
}

function resetRoundState() {
  visibleCount.value = 0;
  closingIds.value = [];
  closedIds.value = [];
  primedIds.value = [];
  shakeId.value = null;
  hintCardId.value = null;
  floats.value = [];
  reportCount.value = 0;
  escapedText.value = "";
  reportEnding.value = "";
}

function startRound() {
  clearTimers();
  const now = new Date();
  roundStartedAt = now;
  viewDateKey.value = popupDateKey(now);
  popups.value = getDailyPopups(now);
  phase.value = "playing";
  resetRoundState();

  // 弹窗按顺序冒出来：首张立即入场，之后每 ~420ms 一张
  popups.value.forEach((_, idx) => {
    trackTimer(() => {
      visibleCount.value = Math.max(visibleCount.value, idx + 1);
    }, 40 + idx * 420);
  });
}

function spawnFloat(item: BrainPopupItem) {
  const idx = popups.value.findIndex((p) => p.id === item.id);
  const id = ++floatId;
  const text = POPUP_FLOAT_LINES[Math.floor(Math.random() * POPUP_FLOAT_LINES.length)];
  floats.value.push({
    id,
    text,
    left: 22 + ((Math.max(0, idx) % 4) * 16) + Math.floor(Math.random() * 8),
    top: 16 + ((Math.max(0, idx) * 7) % 14),
  });
  trackTimer(() => {
    floats.value = floats.value.filter((f) => f.id !== id);
  }, 720);
}

function finishRound() {
  const now = new Date();
  // 跨午夜完成时：弹窗集、报告日期、结语都按本轮开始那天
  const roundDate = roundStartedAt ?? now;
  const escaped = getEscapedPopupText(popups.value);
  escapedText.value = escaped;
  reportCount.value = popups.value.length;
  reportEnding.value = pickReportEnding(POPUP_REPORT_ENDINGS, roundDate);
  const saved = savePopupReport(
    { count: popups.value.length, escapedText: escaped },
    now,
    roundDate,
  );
  viewDateKey.value = saved.dateKey;
  todayReport.value = getTodayPopupReport(now);
  trackTimer(() => {
    phase.value = "report";
  }, 420);
}

function onClose(item: BrainPopupItem) {
  if (phase.value !== "playing") return;
  if (closedIds.value.includes(item.id) || closingIds.value.includes(item.id)) return;

  // 顽固弹窗：第一次只抖动 + 气泡提示，第二次才真正关掉
  if (item.stubborn && !primedIds.value.includes(item.id)) {
    primedIds.value = [...primedIds.value, item.id];
    shakeId.value = item.id;
    hintCardId.value = item.id;
    vibrate();
    trackTimer(() => {
      if (shakeId.value === item.id) shakeId.value = null;
    }, 460);
    trackTimer(() => {
      if (hintCardId.value === item.id) hintCardId.value = null;
    }, 1200);
    return;
  }

  shakeId.value = null;
  hintCardId.value = null;
  closingIds.value = [...closingIds.value, item.id];
  spawnFloat(item);
  vibrate();
  trackTimer(() => {
    closingIds.value = closingIds.value.filter((id) => id !== item.id);
    closedIds.value = [...closedIds.value, item.id];
    if (closedIds.value.length >= popups.value.length) {
      finishRound();
    }
  }, 260);
}

function goHome() {
  uni.switchTab({ url: "/pages/home/index" });
}

// ===== 新手引导 =====
const POPUP_GUIDE_KEY = "neihao_guide_popup_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const guideVisible = ref(false);
const guideSteps: GuideStep[] = [
  {
    target: ".pp-start",
    text: "点「开始拦截」，把今天的 12 个脑内弹窗一个个关掉。",
  },
  {
    target: ".pp-stage",
    text: "弹窗会按顺序冒出来；点右上角 ✕ 关掉，遇到顽固的多点一下。",
  },
];

onMounted(() => {
  nextTick(() => {
    if (hasSeenGuide(POPUP_GUIDE_KEY)) return;
    guideVisible.value = true;
  });
});

function refreshIdle(now: Date) {
  popups.value = getDailyPopups(now);
  todayReport.value = getTodayPopupReport(now);
  viewDateKey.value = popupDateKey(now);
}

function resetToIdle(now: Date) {
  clearTimers();
  roundStartedAt = null;
  resetRoundState();
  phase.value = "idle";
  refreshIdle(now);
}

onShow(() => {
  const now = new Date();
  const todayKey = popupDateKey(now);
  const action = resolvePopupShowAction(phase.value, viewDateKey.value, todayKey);
  if (action === "refresh-idle") {
    refreshIdle(now);
  } else if (action === "reset-idle") {
    // 报告态跨日后不再当作「今天」展示，回到 idle 重建今日弹窗
    resetToIdle(now);
  }
});

onBeforeUnmount(() => {
  clearTimers();
});

const goBack = () => {
  if (getCurrentPages().length <= 1) {
    uni.reLaunch({ url: "/pages/home/index" });
    return;
  }
  uni.navigateBack({
    fail: () => uni.reLaunch({ url: "/pages/home/index" }),
  });
};

onShareAppMessage(() => ({
  title: "我今天关掉了 12 个脑内弹窗",
  path: "/pages/home/index",
}));
</script>

<style>
page {
    background-color: #FFF6EA;
}
</style>

<style scoped>
.pp-page {
    background-color: #FFF6EA;
    min-height: 100vh;
    color: #24201F;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    position: relative;
}
.page-paper-bg {
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
}
.page-paper-glow {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 380rpx;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(180deg, #FFEEC6 0%, rgba(255, 238, 198, 0) 100%);
}
.pp-body {
    position: relative;
    z-index: 1;
    padding: 24rpx 40rpx 80rpx;
}

/* 页面内「脑内小剧场」卡片（不是系统窗口） */
.pp-window {
    position: relative;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    background: #FFFDF8;
    overflow: hidden;
    margin-bottom: 30rpx;
}
.pp-titlebar {
    display: flex;
    align-items: center;
    gap: 14rpx;
    padding: 14rpx 20rpx;
    background: #24201F;
    color: #FFFDF8;
}
.pp-titlebar-dots {
    display: flex;
    gap: 8rpx;
    flex-shrink: 0;
}
.pp-dot {
    width: 14rpx;
    height: 14rpx;
    border-radius: 50%;
}
.pp-dot--a { background: #FF6659; }
.pp-dot--b { background: #FFD34E; }
.pp-dot--c { background: #7FD8B0; }
.pp-titlebar-title {
    font-size: 23rpx;
    font-weight: 900;
    color: #FFFDF8;
    letter-spacing: 2rpx;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

/* ===== 初始态 ===== */
.pp-start {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14rpx;
    padding: 34rpx 26rpx 18rpx;
    text-align: center;
}
.pp-desc {
    font-size: 28rpx;
    font-weight: 900;
    line-height: 1.5;
    color: #24201F;
    letter-spacing: 1rpx;
}
.pp-sub {
    font-size: 22rpx;
    font-weight: 600;
    color: #6F645C;
    letter-spacing: 0.5rpx;
    line-height: 1.5;
}
.pp-done {
    margin-top: 4rpx;
    padding: 8rpx 20rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFF4D8;
    font-size: 22rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
}
.pp-start-btn {
    margin-top: 10rpx;
    padding: 22rpx 76rpx;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FF6659;
    color: #FFFDF8;
    font-size: 27rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
}
.pp-start-btn--pressed {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
    opacity: 0.94;
}

/* 舞台区 */
.pp-stage {
    padding: 0 22rpx 26rpx;
}
.pp-stage.is-playing {
    padding: 18rpx 16rpx 22rpx;
}

/* 初始示例 */
.pp-demo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16rpx;
    padding: 6rpx 0 4rpx;
}
.pp-demo-card {
    width: 88%;
    border: 3rpx solid #24201F;
    border-radius: 18rpx;
    background: #FFFDF8;
    box-shadow: 5rpx 5rpx 0 rgba(36, 32, 31, 0.85);
    overflow: hidden;
    transform: rotate(-2deg);
    box-sizing: border-box;
}
.pp-demo-tip {
    font-size: 21rpx;
    color: #8A7560;
    letter-spacing: 1rpx;
    text-align: center;
}

/* 弹窗卡公共样式 */
.pp-card-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
    padding: 10rpx 14rpx 10rpx 18rpx;
    background: #FFD34E;
    border-bottom: 3rpx solid #24201F;
}
.pp-card-title {
    font-size: 22rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}
.pp-close {
    width: 60rpx;
    height: 60rpx;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 3rpx solid #24201F;
    border-radius: 50%;
    background: #FF6659;
    color: #FFFDF8;
    font-size: 28rpx;
    font-weight: 900;
    line-height: 1;
    box-shadow: 3rpx 3rpx 0 #24201F;
    box-sizing: border-box;
}
.pp-close--pressed {
    transform: translate(2rpx, 2rpx);
    box-shadow: 1rpx 1rpx 0 #24201F;
    opacity: 0.9;
}
.pp-close--demo {
    pointer-events: none;
    opacity: 0.9;
}
.pp-card-text {
    display: block;
    padding: 26rpx 22rpx 30rpx;
    font-size: 30rpx;
    font-weight: 900;
    line-height: 1.4;
    color: #24201F;
    letter-spacing: 1rpx;
}

/* 进行中 */
.pp-progress-row {
    display: flex;
    align-items: center;
    gap: 14rpx;
    margin-bottom: 14rpx;
}
.pp-progress-label {
    font-size: 21rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.pp-progress-track {
    flex: 1;
    height: 10rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #F3E3C8;
    overflow: hidden;
    box-sizing: border-box;
}
.pp-progress-fill {
    height: 100%;
    background: #FF6659;
    transition: width 0.25s ease;
}
.pp-playfield {
    position: relative;
    width: 100%;
    height: 560rpx;
}
.pp-card {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    width: 90%;
    margin: -104rpx auto 0;
    border: 3rpx solid #24201F;
    border-radius: 18rpx;
    background: #FFFDF8;
    box-shadow: 6rpx 6rpx 0 #24201F;
    overflow: hidden;
    box-sizing: border-box;
    transform: translate(var(--dx, 0rpx), var(--dy, 0rpx)) rotate(var(--rot, 0deg));
    animation: ppCardIn 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes ppCardIn {
    0% { opacity: 0; transform: translate(0, 40rpx) scale(0.88) rotate(0deg); }
    100% {
        opacity: 1;
        transform: translate(var(--dx, 0rpx), var(--dy, 0rpx)) rotate(var(--rot, 0deg));
    }
}
.pp-card.is-shaking {
    animation: ppShake 0.44s ease;
}
@keyframes ppShake {
    0% { transform: translate(var(--dx, 0rpx), var(--dy, 0rpx)) rotate(var(--rot, 0deg)); }
    20% { transform: translate(calc(var(--dx, 0rpx) - 10rpx), var(--dy, 0rpx)) rotate(-3deg); }
    40% { transform: translate(calc(var(--dx, 0rpx) + 10rpx), var(--dy, 0rpx)) rotate(3deg); }
    60% { transform: translate(calc(var(--dx, 0rpx) - 7rpx), var(--dy, 0rpx)) rotate(-2deg); }
    80% { transform: translate(calc(var(--dx, 0rpx) + 5rpx), var(--dy, 0rpx)) rotate(1.5deg); }
    100% { transform: translate(var(--dx, 0rpx), var(--dy, 0rpx)) rotate(var(--rot, 0deg)); }
}
.pp-card.is-closing {
    animation: ppCardOut 0.26s ease forwards;
    pointer-events: none;
}
@keyframes ppCardOut {
    0% {
        opacity: 1;
        transform: translate(var(--dx, 0rpx), var(--dy, 0rpx)) rotate(var(--rot, 0deg)) scale(1);
    }
    100% {
        opacity: 0;
        transform: translate(var(--dx, 0rpx), calc(var(--dy, 0rpx) - 24rpx)) rotate(var(--rot, 0deg)) scale(0.84);
    }
}
.pp-card.is-closed {
    display: none;
}
.pp-prime-hint {
    position: absolute;
    right: 24rpx;
    bottom: 16rpx;
    padding: 4rpx 16rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFB8C8;
    font-size: 20rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
    animation: ppHintPop 0.22s ease;
}
@keyframes ppHintPop {
    from { opacity: 0; transform: scale(0.7); }
    to { opacity: 1; transform: scale(1); }
}
.pp-float {
    position: absolute;
    z-index: 60;
    padding: 4rpx 16rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFFDF8;
    font-size: 24rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
    pointer-events: none;
    animation: ppFloatUp 0.7s ease-out forwards;
}
@keyframes ppFloatUp {
    0% { opacity: 0; transform: translate(-50%, -50%) scale(0.6); }
    25% { opacity: 1; transform: translate(-50%, -70%) scale(1.1); }
    100% { opacity: 0; transform: translate(-50%, -140%) scale(1); }
}

/* ===== 报告态 ===== */
.pp-report {
    display: flex;
    flex-direction: column;
    gap: 14rpx;
    padding: 12rpx 4rpx 4rpx;
}
.pp-report-title {
    text-align: center;
    font-size: 34rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 5rpx;
    margin-bottom: 6rpx;
}
.pp-report-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 12rpx 18rpx;
    border: 2rpx solid #24201F;
    border-radius: 16rpx;
    background: #FFF9F0;
}
.pp-report-label {
    font-size: 23rpx;
    font-weight: 800;
    color: #6F645C;
    letter-spacing: 2rpx;
}
.pp-report-value {
    font-size: 30rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
}
.pp-report-escaped {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    padding: 14rpx 18rpx;
    border: 3rpx dashed #24201F;
    border-radius: 16rpx;
    background: #FFF1EC;
}
.pp-report-escaped-label {
    font-size: 20rpx;
    font-weight: 800;
    color: #FF6659;
    letter-spacing: 2rpx;
}
.pp-report-escaped-text {
    font-size: 27rpx;
    font-weight: 900;
    color: #24201F;
    line-height: 1.4;
    letter-spacing: 0.5rpx;
}
.pp-report-ending {
    margin-top: 4rpx;
    padding: 16rpx 20rpx;
    border-left: 8rpx solid #FFD34E;
    border-radius: 0 16rpx 16rpx 0;
    background: #FFF4D8;
    font-size: 26rpx;
    font-weight: 800;
    line-height: 1.55;
    color: #24201F;
    letter-spacing: 0.5rpx;
}
.pp-report-actions {
    display: flex;
    gap: 14rpx;
    margin-top: 12rpx;
}
.pp-btn {
    flex: 1;
    padding: 20rpx 0;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFFDF8;
    color: #24201F;
    font-size: 25rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    box-shadow: 5rpx 5rpx 0 #24201F;
}
.pp-btn--primary {
    background: #FF6659;
    color: #FFFDF8;
}
.pp-btn--pressed {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
    opacity: 0.94;
}

.pp-footnote {
    display: block;
    text-align: center;
    font-size: 20rpx;
    color: #A69684;
    letter-spacing: 1rpx;
}

@media (prefers-reduced-motion: reduce) {
    .pp-card,
    .pp-card.is-shaking,
    .pp-prime-hint,
    .pp-float {
        animation: none !important;
    }
    .pp-card.is-closing {
        opacity: 0;
    }
}
</style>
