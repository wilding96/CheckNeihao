<template>
  <view class="rm-zone" :class="'rm-' + mechanism">
    <!-- ═══════════ B: 篝火 ═══════════ -->
    <view v-if="mechanism === 'campfire'" class="rm-cf">
      <view class="rm-noise"></view>
      <view class="rm-cf-fire" :class="campfireClass">
        <!-- 火焰层 -->
        <view class="rm-cf-flame rm-cf-flame-l"></view>
        <view class="rm-cf-flame rm-cf-flame-m"></view>
        <view class="rm-cf-flame rm-cf-flame-s"></view>
        <!-- 火星 -->
        <view
          v-for="s in sparks"
          :key="s.id"
          class="rm-cf-spark"
          :style="{
            left: s.left + '%',
            bottom: s.bottom + '%',
            '--ex': s.ex + 'px',
            '--ey': s.ey + 'px',
            animationDuration: s.dur + 's',
            backgroundColor: s.clr,
            width: s.w + 'px',
            height: s.h + 'px',
          }"
        ></view>
        <!-- 烟雾 -->
        <text
          v-for="sm in smokes"
          :key="sm.id"
          class="rm-cf-smoke"
          :style="{
            left: sm.left + '%',
            '--sx': sm.sx + 'px',
            animationDuration: sm.dur + 's',
          }"
        >♨</text>
        <!-- 发光 -->
        <view class="rm-cf-glow" :style="{ opacity: campfireGlow }"></view>
        <!-- 释放闪光 -->
        <view v-if="showFlash" class="rm-cf-flash"></view>
      </view>
      <!-- 柴堆 -->
      <view class="rm-cf-logs">
        <view class="rm-cf-log rm-cf-log1"></view>
        <view class="rm-cf-log rm-cf-log2"></view>
        <view class="rm-cf-log rm-cf-log3"></view>
      </view>
      <!-- 按钮 -->
      <view
        class="rm-cf-btn"
        :class="{ 'is-venting': isVenting, 'is-done': cleared }"
        @touchstart.prevent="onCampfireStart"
        @touchmove.prevent
        @touchend.prevent="onCampfireEnd"
        @touchcancel.prevent="onCampfireEnd"
        @mousedown="onCampfireStart"
        @mouseup="onCampfireEnd"
        @mouseleave="onCampfireEnd"
      >
        <text>{{ campfireBtnText }}</text>
      </view>
      <text class="rm-cf-stage">{{ campfireStage }}</text>
      <text class="rm-cf-hint">{{ campfireHint }}</text>
    </view>

    <!-- ═══════════ C: 泡泡纸 ═══════════ -->
    <view v-else-if="mechanism === 'bubbles'" class="rm-bb">
      <view class="rm-noise"></view>
      <view class="rm-bb-grid">
        <view
          v-for="(b, i) in bubbleState"
          :key="i"
          class="rm-bb-cell"
        >
          <view
            class="rm-bb-bub"
            :class="{
              'is-popped': b === 1,
              'is-popping': b === 2 && bubblePopping === i,
            }"
            @click="popBubble(i)"
          ></view>
          <!-- 星星反馈 -->
          <text
            v-if="bubblePopping === i && b === 2"
            class="rm-bb-star"
            :style="starStyle"
          >{{ starChar }}</text>
        </view>
      </view>
      <view class="rm-bb-bar">
        <view class="rm-bb-track">
          <view
            class="rm-bb-fill"
            :style="{ width: bubblePct + '%' }"
          ></view>
        </view>
        <text class="rm-bb-pct">{{ bubblePct }}%</text>
      </view>
      <text class="rm-bb-hint">{{ bubbleHint }}</text>
    </view>

    <!-- ═══════════ D: 水槽 ═══════════ -->
    <view v-else-if="mechanism === 'tub'" class="rm-tb">
      <view class="rm-noise"></view>
      <view class="rm-tb-tub">
        <!-- 水面波浪（CSS 动画） -->
        <view class="rm-tb-wave rm-tb-wave1"></view>
        <view class="rm-tb-wave rm-tb-wave2"></view>
        <!-- 水体 -->
        <view
          class="rm-tb-water"
          :style="{
            height: tubWaterH + '%',
            opacity: cleared ? 0 : 1,
          }"
        ></view>
        <!-- 分数 -->
        <text class="rm-tb-score" :class="{ 'is-cleared': cleared }">{{ tubDisplay }}</text>
        <!-- 塞子 -->
        <view
          class="rm-tb-plug"
          :class="{ 'is-pulled': isVenting }"
          @touchstart.prevent="onTubStart"
          @touchmove.prevent
          @touchend.prevent="onTubEnd"
          @touchcancel.prevent="onTubEnd"
          @mousedown="onTubStart"
          @mouseup="onTubEnd"
          @mouseleave="onTubEnd"
        ></view>
        <!-- 排水口 -->
        <view class="rm-tb-drain"></view>
      </view>
      <text class="rm-tb-label">长按拔塞 · 放掉内耗</text>
      <text class="rm-tb-hint" :class="{ 'is-done': cleared }">{{ tubHint }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from "vue";

const props = defineProps<{
  score: number; // 0-100
}>();

const emit = defineEmits<{
  cleared: [];
}>();

// 随机选机制 (B/C/D)
const pool = ["campfire", "bubbles", "tub"] as const;
const mechanism = ref<"campfire" | "bubbles" | "tub">(
  pool[Math.floor(Math.random() * pool.length)]
);

const cleared = ref(false);
const isVenting = ref(false);

// ═══ 通用：递减逻辑 ═══
let drainTimer: ReturnType<typeof setInterval> | null = null;

const startDrain = () => {
  if (cleared.value || isVenting.value) return;
  isVenting.value = true;
  drainTimer = setInterval(() => {
    if (!isVenting.value) return;
    const step = Math.max(1, Math.ceil(props.score / 40));
    currentScore.value = Math.max(0, currentScore.value - step);
    if (currentScore.value <= 0) {
      finish();
    }
  }, 50);
};

const stopDrain = () => {
  isVenting.value = false;
};

const currentScore = ref(props.score);

const finish = () => {
  isVenting.value = false;
  cleared.value = true;
  if (drainTimer) {
    clearInterval(drainTimer);
    drainTimer = null;
  }
  if (mechanism.value === "campfire") {
    showFlash.value = true;
    sparkBurst();
  }
  setTimeout(() => emit("cleared"), 700);
};

onBeforeUnmount(() => {
  if (drainTimer) clearInterval(drainTimer);
});

// ═══════════ B: 篝火 ═══════════
let sparkId = 0;
let smokeId = 0;
const sparks = ref<
  { id: number; left: number; bottom: number; ex: number; ey: number; dur: number; clr: string; w: number; h: number }[]
>([]);
const smokes = ref<{ id: number; left: number; sx: number; dur: number }[]>([]);
const showFlash = ref(false);

const spawnSparks = (count: number, wide: boolean) => {
  for (let i = 0; i < count; i++) {
    const id = ++sparkId;
    const s = {
      id,
      left: 35 + Math.random() * 30,
      bottom: wide ? 15 + Math.random() * 55 : 45 + Math.random() * 35,
      ex: (wide ? -70 : -30) + Math.random() * (wide ? 140 : 60),
      ey: -50 - Math.random() * (wide ? 80 : 50),
      dur: 0.5 + Math.random() * 0.6,
      clr: ["#ffcc33", "#ff8800", "#fff4aa"][Math.floor(Math.random() * 3)],
      w: wide ? 3 + Math.random() * 5 : 4,
      h: wide ? 3 + Math.random() * 5 : 4,
    };
    sparks.value.push(s);
    setTimeout(() => {
      sparks.value = sparks.value.filter((x) => x.id !== id);
    }, 950);
  }
};

const spawnSmokes = () => {
  for (let i = 0; i < 2; i++) {
    const id = ++smokeId;
    smokes.value.push({
      id,
      left: 35 + Math.random() * 30,
      sx: -20 + Math.random() * 40,
      dur: 0.6 + Math.random() * 0.6,
    });
    setTimeout(() => {
      smokes.value = smokes.value.filter((x) => x.id !== id);
    }, 1050);
  }
};

const sparkBurst = () => spawnSparks(12, true);

// 火焰档位 → CSS class
const campfireClass = computed(() => {
  const s = currentScore.value;
  if (cleared.value) return "cf-dead";
  if (s <= 0) return "cf-dead";
  if (s <= 33) return "cf-low";
  if (s <= 66) return "cf-mellow";
  return "cf-intense";
});
const campfireGlow = computed(() =>
  currentScore.value > 66 ? "1" : currentScore.value > 33 ? "0.6" : "0.25"
);
const campfireStage = computed(() => {
  const s = currentScore.value;
  if (cleared.value) return "✦ 灰飞烟灭";
  if (s <= 0) return "✦ 灰飞烟灭";
  if (s <= 33) return "💨 余烬将灭";
  if (s <= 66) return "🪵 火焰渐熄";
  return "🔥 烈焰燃烧";
});
const campfireHint = computed(() => {
  if (cleared.value) return "内耗烧尽了 · 干干净净";
  if (!isVenting.value) return "按住按钮 · 让火自然熄灭";
  return "松手会复燃 · 别放开";
});
const campfireBtnText = computed(() => {
  if (cleared.value) return "已释放 ✓";
  if (isVenting.value) return "正在燃尽...";
  return "按灭火苗";
});

const onCampfireStart = () => {
  if (cleared.value) return;
  startDrain();
  // 定期溅火星（性能友好——只在按住时低频率触发）
  const ival = setInterval(() => {
    if (!isVenting.value || cleared.value) {
      clearInterval(ival);
      return;
    }
    if (currentScore.value > 66) spawnSparks(2 + Math.floor(Math.random() * 2), false);
    else if (currentScore.value > 33 && Math.random() > 0.5) spawnSparks(1, false);
    else if (Math.random() > 0.7) spawnSmokes();
  }, 600);
  const stop = () => { clearInterval(ival); };
  const origEnd = onCampfireEnd;
  onCampfireEnd = () => { stop(); origEnd(); };
};
// eslint-disable-next-line prefer-const
let onCampfireEnd = () => stopDrain();

// ═══════════ C: 泡泡纸 ═══════════
const BUBBLE_COUNT = 12;
const bubbleState = ref<number[]>(Array(BUBBLE_COUNT).fill(0)); // 0=未捏 1=已破 2=正在破
const bubblePopping = ref<number | null>(null);
const starChar = ref("");
const starStyle = ref({});

const bubblePct = computed(() => {
  const popped = bubbleState.value.filter((b) => b === 1).length;
  return Math.round((popped / BUBBLE_COUNT) * 100);
});
const bubbleHint = computed(() => {
  const popped = bubbleState.value.filter((b) => b === 1).length;
  if (popped >= BUBBLE_COUNT) return "✦ 全部捏碎 · 内耗已释放 ✓";
  return "逐个捏碎泡泡 · 全部捏完释放";
});

const starPool = ["✦", "✧", "✨", "💫", "🌟"];

const popBubble = (idx: number) => {
  if (cleared.value || bubbleState.value[idx] !== 0) return;
  // 标记为正在破
  bubbleState.value[idx] = 2;
  bubblePopping.value = idx;

  // 星星参数
  starChar.value = starPool[Math.floor(Math.random() * starPool.length)];
  starStyle.value = {
    "--sx": (-20 + Math.random() * 40) + "px",
    "--sy": (-40 - Math.random() * 30) + "px",
    fontSize: 22 + Math.random() * 16 + "px",
    animationDuration: 0.4 + Math.random() * 0.4 + "s",
  };

  setTimeout(() => {
    bubbleState.value[idx] = 1; // 标记为已破
    bubblePopping.value = null;
    // 检查是否全部捏完
    if (bubbleState.value.filter((b) => b === 1).length >= BUBBLE_COUNT) {
      cleared.value = true;
      setTimeout(() => emit("cleared"), 500);
    }
  }, 300);
};

// ═══════════ D: 水槽 ═══════════
const tubWaterH = computed(() => {
  const s = currentScore.value;
  return Math.max(0, s * 0.8 + 5);
});
const tubDisplay = computed(() => {
  if (cleared.value) return "0";
  return currentScore.value;
});
const tubHint = computed(() => {
  if (cleared.value) return "✦ 内耗已排空 ✓";
  if (isVenting.value) return "正在排水...";
  return "按住红色塞子往上拔";
});

const onTubStart = () => {
  if (cleared.value) return;
  startDrain();
};
const onTubEnd = () => stopDrain();
</script>

<style scoped>
/* ═══════════ 公共包装 ═══════════ */
.rm-zone {
  position: relative;
  margin-bottom: 28rpx;
}

/* 噪点纹理（纯 CSS，小程序兼容，不用 mix-blend-mode） */
.rm-noise {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  opacity: 0.5;
  background-image:
    radial-gradient(rgba(0,0,0,0.11) 1px, transparent 1px),
    radial-gradient(rgba(255,255,255,0.13) 1px, transparent 1px);
  background-size: 6px 6px, 9px 9px;
  background-position: 0 0, 3px 3px;
}

/* ═══════════ B: 篝火 ═══════════ */
.rm-cf {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 2rpx solid #1a1a1a;
  box-shadow: 4rpx 4rpx 0 #1a1a1a;
  background:
    radial-gradient(ellipse at 80% 0%, rgba(255,180,100,0.18) 0%, transparent 55%),
    radial-gradient(ellipse at 0% 100%, rgba(255,80,40,0.12) 0%, transparent 50%),
    linear-gradient(135deg, #fffaf4 0%, #fff5e8 100%);
  padding: 36rpx 28rpx 32rpx;
  position: relative;
}

.rm-cf-fire {
  position: relative;
  width: 140rpx;
  height: 160rpx;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 2;
}

/* 三层火焰 */
.rm-cf-flame {
  position: absolute;
  bottom: 0;
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  transform-origin: bottom center;
  will-change: transform;
}
.rm-cf-flame-l {
  width: 98rpx;
  height: 130rpx;
  background: radial-gradient(ellipse at 40% 30%, #fff4cc 0%, #ff9933 40%, #cc4400 70%, #882200 100%);
  z-index: 3;
  filter: blur(4rpx);
  animation: cfFlameL 0.25s ease-in-out infinite alternate;
}
.rm-cf-flame-m {
  width: 64rpx;
  height: 88rpx;
  background: radial-gradient(ellipse at 40% 25%, #ffeebb 0%, #ff8833 50%, #cc3300 100%);
  z-index: 4;
  filter: blur(2rpx);
  animation: cfFlameM 0.2s ease-in-out infinite alternate;
}
.rm-cf-flame-s {
  width: 36rpx;
  height: 48rpx;
  background: radial-gradient(ellipse at 40% 20%, #ffeecc 0%, #ffcc33 50%, #ff8800 100%);
  z-index: 5;
  animation: cfFlameS 0.12s ease-in-out infinite alternate;
}

/* 强度档位 */
.cf-intense .rm-cf-flame-l { animation-duration: 0.12s; }
.cf-intense .rm-cf-flame-m { animation-duration: 0.1s; }
.cf-mellow .rm-cf-flame-l { width: 70rpx; height: 88rpx; }
.cf-mellow .rm-cf-flame-m { width: 50rpx; height: 62rpx; }
.cf-low .rm-cf-flame-l { width: 44rpx; height: 46rpx; opacity: 0.5; }
.cf-low .rm-cf-flame-m { width: 34rpx; height: 40rpx; }
.cf-low .rm-cf-flame-s { width: 24rpx; height: 30rpx; }
.cf-dead .rm-cf-flame-l { opacity: 0; transform: scaleY(0); transition: all 0.3s; }
.cf-dead .rm-cf-flame-m { opacity: 0; transform: scaleY(0); transition: all 0.3s 0.1s; }
.cf-dead .rm-cf-flame-s { opacity: 0; transform: scaleY(0); transition: all 0.3s 0.15s; }

@keyframes cfFlameL {
  0% { transform: scaleY(1) scaleX(1) translateX(-1rpx); }
  100% { transform: scaleY(1.06) scaleX(0.92) translateX(1rpx); }
}
@keyframes cfFlameM {
  0% { transform: scaleY(1) scaleX(1) translateY(0); }
  100% { transform: scaleY(1.08) scaleX(0.9) translateY(-3rpx); }
}
@keyframes cfFlameS {
  0% { transform: scaleY(1) scaleX(1); }
  100% { transform: scaleY(1.15) scaleX(0.85) translateY(-1rpx); }
}

/* 火星 */
.rm-cf-spark {
  position: absolute;
  border-radius: 50%;
  opacity: 0;
  pointer-events: none;
  z-index: 6;
  animation: cfSparkFly 0.9s ease-out forwards;
}
@keyframes cfSparkFly {
  0% { opacity: 1; transform: translate(0, 0) scale(1); }
  50% { opacity: 0.7; transform: translate(var(--ex), var(--ey)) scale(0.5); }
  100% { opacity: 0; transform: translate(calc(var(--ex) * 1.8), calc(var(--ey) * 1.3)) scale(0); }
}

/* 烟雾 */
.rm-cf-smoke {
  position: absolute;
  bottom: 0;
  font-size: 32rpx;
  opacity: 0;
  pointer-events: none;
  z-index: 6;
  animation: cfSmokeRise 1s ease-out forwards;
}
@keyframes cfSmokeRise {
  0% { opacity: 0.5; transform: translate(0, 0) scale(0.3); }
  50% { opacity: 0.3; transform: translate(var(--sx), -40rpx) scale(1); }
  100% { opacity: 0; transform: translate(calc(var(--sx) * 1.5), -70rpx) scale(0.5); }
}

.rm-cf-glow {
  position: absolute;
  bottom: 20rpx;
  left: 50%;
  margin-left: -60rpx;
  width: 120rpx;
  height: 40rpx;
  background: radial-gradient(ellipse, rgba(255,100,20,0.15) 0%, transparent 70%);
  pointer-events: none;
  z-index: 2;
  transition: opacity 0.5s;
}
.rm-cf-flash {
  position: absolute;
  bottom: 0;
  left: 50%;
  margin-left: -80rpx;
  width: 160rpx;
  height: 140rpx;
  background: radial-gradient(ellipse, rgba(255,200,50,0.6) 0%, rgba(255,100,20,0.3) 30%, transparent 70%);
  opacity: 0;
  pointer-events: none;
  z-index: 7;
  animation: cfFlash 0.7s ease forwards;
}
@keyframes cfFlash {
  0% { opacity: 1; transform: scale(0.3); }
  40% { opacity: 1; transform: scale(1.8); }
  100% { opacity: 0; transform: scale(2.5); }
}

/* 柴堆 */
.rm-cf-logs {
  position: relative;
  width: 150rpx;
  height: 50rpx;
  margin-top: -16rpx;
}
.rm-cf-log {
  position: absolute;
  background: linear-gradient(90deg, #b09070, #c8a880, #b09070);
  border: 2rpx solid #1a1a1a;
  border-radius: 10rpx;
}
.rm-cf-log1 {
  width: 108rpx;
  height: 18rpx;
  bottom: 0;
  left: 20rpx;
  transform: rotate(-6deg);
}
.rm-cf-log2 {
  width: 108rpx;
  height: 18rpx;
  bottom: 8rpx;
  left: 16rpx;
  transform: rotate(8deg);
}
.rm-cf-log3 {
  width: 84rpx;
  height: 14rpx;
  bottom: 18rpx;
  left: 28rpx;
  transform: rotate(-2deg);
}

/* 按钮 */
.rm-cf-btn {
  margin-top: 12rpx;
  padding: 16rpx 44rpx;
  border: 2rpx solid #1a1a1a;
  box-shadow: 3rpx 3rpx 0 #1a1a1a;
  background: #fff;
  font-size: 24rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  transition: all 0.1s;
}
.rm-cf-btn:active {
  transform: translate(2rpx, 2rpx);
  box-shadow: 1rpx 1rpx 0 #1a1a1a;
}
.rm-cf-btn.is-venting {
  background: #1a1a1a;
  color: #f9f8f6;
  box-shadow: 3rpx 3rpx 0 #cc4b37;
  border-color: #cc4b37;
}
.rm-cf-btn.is-done {
  background: #f0efea;
  color: #999;
  border-color: #999;
  box-shadow: none;
  pointer-events: none;
}

.rm-cf-stage {
  margin-top: 16rpx;
  font-size: 24rpx;
  font-weight: 700;
  color: #999;
  letter-spacing: 1rpx;
}
.rm-cf-hint {
  margin-top: 6rpx;
  font-size: 20rpx;
  color: #bbb;
  letter-spacing: 1rpx;
}

/* ═══════════ C: 泡泡纸 ═══════════ */
.rm-bb {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 2rpx solid #1a1a1a;
  box-shadow: 4rpx 4rpx 0 #1a1a1a;
  background:
    radial-gradient(ellipse at 20% 10%, rgba(120,200,255,0.15) 0%, transparent 50%),
    radial-gradient(ellipse at 100% 100%, rgba(180,130,255,0.12) 0%, transparent 55%),
    linear-gradient(135deg, #f8faff 0%, #f3f0ff 100%);
  padding: 36rpx 28rpx 32rpx;
  position: relative;
}
.rm-bb-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16rpx;
  width: 360rpx;
}
.rm-bb-cell {
  aspect-ratio: 1;
  position: relative;
}
.rm-bb-bub {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2rpx solid #1a1a1a;
  background: radial-gradient(circle at 35% 28%, #ffffff, #eae8e4 65%);
  box-shadow: inset -2rpx -4rpx 8rpx rgba(0,0,0,0.06), inset 4rpx 2rpx 8rpx rgba(255,255,255,0.7);
  transition: all 0.1s;
}
.rm-bb-bub:active { transform: scale(0.92); }
.rm-bb-bub.is-popping {
  animation: bbPop 0.3s ease forwards;
}
.rm-bb-bub.is-popped {
  background: #ddd;
  box-shadow: none;
  border-color: #ccc;
  transform: scale(0.8);
  opacity: 0.25;
  pointer-events: none;
}
@keyframes bbPop {
  0% { transform: scale(1); opacity: 1; }
  25% { transform: scale(1.2); opacity: 0.8; }
  50% { transform: scale(1.3); opacity: 0.5; }
  100% { transform: scale(0.7); opacity: 0.15; }
}

.rm-bb-star {
  position: absolute;
  top: 50%;
  left: 50%;
  font-size: 48rpx;
  pointer-events: none;
  z-index: 5;
  opacity: 0;
  animation: bbStarFly 0.7s ease-out forwards;
}
@keyframes bbStarFly {
  0% { opacity: 1; transform: translate(0, 0) scale(0.5) rotate(0deg); }
  40% { opacity: 1; transform: translate(var(--sx), var(--sy)) scale(1.3) rotate(180deg); }
  100% { opacity: 0; transform: translate(calc(var(--sx) * 2), calc(var(--sy) * 1.8)) scale(0.3) rotate(360deg); }
}

.rm-bb-bar {
  margin-top: 28rpx;
  width: 340rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.rm-bb-track {
  flex: 1;
  height: 6rpx;
  background: #e8e6e0;
}
.rm-bb-fill {
  height: 100%;
  background: #1a1a1a;
  transition: width 0.3s;
}
.rm-bb-pct {
  font-size: 24rpx;
  font-weight: 900;
  min-width: 56rpx;
  text-align: right;
}
.rm-bb-hint {
  margin-top: 12rpx;
  font-size: 20rpx;
  color: #bbb;
  letter-spacing: 1rpx;
}

/* ═══════════ D: 水槽 ═══════════ */
.rm-tb {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 2rpx solid #1a1a1a;
  box-shadow: 4rpx 4rpx 0 #1a1a1a;
  background:
    radial-gradient(ellipse at 0% 0%, rgba(80,200,190,0.18) 0%, transparent 50%),
    radial-gradient(ellipse at 100% 100%, rgba(60,120,200,0.12) 0%, transparent 55%),
    linear-gradient(135deg, #f6fffe 0%, #edf5ff 100%);
  padding: 28rpx 28rpx 20rpx;
  position: relative;
}
.rm-tb-tub {
  width: 280rpx;
  height: 224rpx;
  border: 3rpx solid #1a1a1a;
  border-top-left-radius: 56rpx;
  border-top-right-radius: 56rpx;
  border-bottom: 8rpx solid #1a1a1a;
  background: #f5f4f0;
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 -2rpx 0 #1a1a1a;
}

/* 波浪水面（CSS 双伪元素模拟） */
.rm-tb-wave {
  position: absolute;
  left: -50%;
  width: 200%;
  height: 12rpx;
  pointer-events: none;
  z-index: 3;
  transition: top 0.4s ease;
}
.rm-tb-wave1 {
  top: 20%;
  background: repeating-linear-gradient(
    90deg,
    rgba(90,210,200,0.15) 0rpx,
    rgba(90,210,200,0.05) 12rpx,
    rgba(90,210,200,0.15) 24rpx
  );
  animation: tbWave1 2.4s ease-in-out infinite;
}
.rm-tb-wave2 {
  top: calc(20% + 4rpx);
  background: repeating-linear-gradient(
    90deg,
    rgba(60,180,170,0.1) 0rpx,
    transparent 16rpx,
    rgba(60,180,170,0.1) 32rpx
  );
  animation: tbWave2 3s ease-in-out infinite;
}
@keyframes tbWave1 {
  0%, 100% { transform: translateX(-4rpx); }
  50% { transform: translateX(4rpx); }
}
@keyframes tbWave2 {
  0%, 100% { transform: translateX(6rpx); }
  50% { transform: translateX(-6rpx); }
}

.rm-tb-water {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  background: linear-gradient(
    0deg,
    rgba(60,180,170,0.3) 0%,
    rgba(90,210,200,0.25) 50%,
    rgba(120,230,220,0.2) 100%
  );
  border-radius: 0 0 50rpx 50rpx;
  transition: height 0.4s ease, opacity 0.4s;
}

.rm-tb-score {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 64rpx;
  font-weight: 900;
  color: #1a1a1a;
  text-shadow: 0 0 8rpx rgba(255,255,255,0.5);
  z-index: 5;
  pointer-events: none;
  transition: all 0.4s;
}
.rm-tb-score.is-cleared {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.5);
}

.rm-tb-drain {
  position: absolute;
  bottom: -16rpx;
  left: 50%;
  margin-left: -24rpx;
  width: 48rpx;
  height: 24rpx;
  border: 3rpx solid #1a1a1a;
  border-top: none;
  border-radius: 0 0 12rpx 12rpx;
  background: #555;
  z-index: 2;
}
.rm-tb-plug {
  position: absolute;
  bottom: 12rpx;
  left: 50%;
  margin-left: -20rpx;
  width: 40rpx;
  height: 28rpx;
  background: #1a1a1a;
  border-radius: 4rpx 4rpx 8rpx 8rpx;
  z-index: 3;
  transition: transform 0.3s, opacity 0.3s;
  box-shadow: 0 3rpx 0 #000;
}
.rm-tb-plug::after {
  content: "";
  position: absolute;
  top: -12rpx;
  left: 50%;
  margin-left: -4rpx;
  width: 8rpx;
  height: 14rpx;
  border: 2rpx solid #1a1a1a;
  border-bottom: none;
  border-radius: 3rpx 3rpx 0 0;
}
.rm-tb-plug.is-pulled {
  transform: translateY(-40rpx) rotate(-15deg);
  opacity: 0.3;
}

.rm-tb-label {
  margin-top: 28rpx;
  font-size: 22rpx;
  color: #999;
  font-weight: 500;
  letter-spacing: 1rpx;
}
.rm-tb-hint {
  margin-top: 6rpx;
  font-size: 20rpx;
  color: #bbb;
  letter-spacing: 1rpx;
  transition: color 0.3s;
}
.rm-tb-hint.is-done { color: #1a1a1a; font-weight: 700; }
</style>
