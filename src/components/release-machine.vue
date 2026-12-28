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
        @click="onCampfireTap"
      >
        <text>{{ campfireBtnText }}</text>
      </view>
      <text class="rm-cf-stage">{{ campfireStage }}</text>
      <text class="rm-cf-hint">{{ campfireHint }}</text>
    </view>

    <!-- ═══════════ C: 泡泡纸 ═══════════ -->
    <view v-else-if="mechanism === 'bubbles'" class="rm-bb">
      <view class="rm-noise"></view>
      <view
        class="rm-bb-grid"
        @touchstart="onBubbleTouchStart"
        @touchmove.stop.prevent="onBubbleTouchMove"
        @touchend="onBubbleTouchEnd"
        @touchcancel="onBubbleTouchEnd"
      >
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
          @click="onTubClick"
        ></view>
        <!-- 排水口 -->
        <view class="rm-tb-drain"></view>
      </view>
      <text class="rm-tb-label">点击拔塞 · 放掉内耗</text>
      <text class="rm-tb-hint" :class="{ 'is-done': cleared }">{{ tubHint }}</text>
    </view>

    <!-- ═══════════ E: 摸狗狗 ═══════════ -->
    <view v-else-if="mechanism === 'puppy'" class="rm-pu">
      <view class="rm-noise"></view>
      <view class="rm-pu-stage">
        <!-- 像素狗 + 手臂（canvas 2d 逐像素绘制） -->
        <canvas
          id="puppyCanvas"
          type="2d"
          class="rm-pu-canvas"
          :class="{ 'is-happy': puppyPhase !== 'idle' }"
        ></canvas>
        <!-- 爱心粒子 -->
        <text
          v-for="h in puppyHearts"
          :key="h.id"
          class="rm-pu-heart"
          :style="{ left: h.left + '%', fontSize: h.size + 'rpx' }"
        >♥</text>
        <!-- 头顶揉搓热区：手指左右滑动累计进度 -->
        <view
          class="rm-pu-rub-zone"
          @touchstart="onPuppyRubStart"
          @touchmove.stop.prevent="onPuppyRubMove"
          @touchend="onPuppyRubEnd"
          @touchcancel="onPuppyRubEnd"
        >
          <view
            v-if="!cleared"
            class="rm-pu-rub-ring"
            :class="{ 'is-petting': puppyPhase !== 'idle' }"
          >
            <text>{{ puppyPhase === "idle" ? "揉揉" : puppyProgress + "%" }}</text>
          </view>
        </view>
      </view>
      <text class="rm-pu-hint" :class="{ 'is-done': cleared }">{{ puppyHint }}</text>
      <view class="rm-pu-progress">
        <view
          class="rm-pu-progress-fill"
          :style="{ width: puppyProgress + '%' }"
        ></view>
      </view>
    </view>

    <!-- ═══════════ F: 撕纸团 ═══════════ -->
    <view v-else-if="mechanism === 'paper'" class="rm-pp">
      <view class="rm-noise"></view>
      <text class="rm-pp-hint" :class="{ 'is-done': cleared }">{{ paperHint }}</text>
      <view class="rm-pp-stage">
        <view
          v-if="!paperBall"
          class="rm-paper-sheet"
          @touchstart="onPaperTouchStart"
          @touchmove.stop.prevent="onPaperTouchMove"
          @touchend="onPaperTouchEnd"
          @touchcancel="onPaperTouchEnd"
        >
          <view
            v-for="(strip, i) in PAPER_STRIPS"
            :key="strip"
            class="rm-pp-strip"
            :class="{ 'is-torn': paperTorn[i] }"
            @click="tearPaperStrip(i)"
          ></view>
          <text class="rm-pp-word">内耗</text>
        </view>
        <view v-else class="rm-pp-ball-wrap">
          <view
            class="rm-pp-ball"
            :class="{ 'is-thrown': paperThrown }"
            hover-class="rm-pp-ball--pressed"
            :hover-stay-time="60"
            @click="throwPaperBall"
          >
            <text class="rm-pp-ball-text">扔出去</text>
          </view>
          <text v-if="!paperThrown" class="rm-pp-ball-tip">纸条变成纸球了，点它扔出去</text>
        </view>
      </view>
      <view class="rm-pp-bar">
        <view class="rm-pp-track">
          <view class="rm-pp-fill" :style="{ width: paperPct + '%' }"></view>
        </view>
        <text class="rm-pp-pct">{{ paperPct }}%</text>
      </view>
    </view>

    <!-- ═══════════ G: 拍扁 bug ═══════════ -->
    <view v-else-if="mechanism === 'bug'" class="rm-bugs">
      <view class="rm-noise"></view>
      <view class="rm-bug-field">
        <view
          v-for="(bug, i) in BUGS"
          :key="bug.word"
          class="rm-bug-cell"
          :style="{ left: bug.left + '%', top: bug.top + '%' }"
        >
          <view
            class="rm-bug-body"
            :class="{
              'is-squashing': bugState[i] === 2,
              'is-squashed': bugState[i] === 1,
            }"
            @click="squashBug(i)"
          >
            <view class="rm-bug-shell"></view>
            <view class="rm-bug-head"></view>
            <view class="rm-bug-leg rm-bug-leg-l1"></view>
            <view class="rm-bug-leg rm-bug-leg-l2"></view>
            <view class="rm-bug-leg rm-bug-leg-r1"></view>
            <view class="rm-bug-leg rm-bug-leg-r2"></view>
            <view class="rm-bug-ant rm-bug-ant-l"></view>
            <view class="rm-bug-ant rm-bug-ant-r"></view>
            <text class="rm-bug-word">{{ bug.word }}</text>
          </view>
        </view>
        <text
          v-for="f in bugFloats"
          :key="f.id"
          class="rm-bug-float"
          :style="{ left: f.left + '%', top: f.top + '%' }"
        >啪</text>
      </view>
      <view class="rm-bug-bar">
        <view class="rm-bug-track">
          <view class="rm-bug-fill" :style="{ width: bugPct + '%' }"></view>
        </view>
        <text class="rm-bug-pct">{{ bugPct }}%</text>
      </view>
      <text class="rm-bug-hint" :class="{ 'is-done': cleared }">{{ bugHint }}</text>
    </view>

    <!-- ═══════════ H: 戳气球 ═══════════ -->
    <view v-else-if="mechanism === 'balloon'" class="rm-bl">
      <view class="rm-noise"></view>
      <view class="rm-balloon-field">
        <view
          v-for="(balloon, i) in BALLOONS"
          :key="i"
          class="rm-bl-cell"
          :style="{ left: balloon.left + '%', top: balloon.top + '%' }"
        >
          <view
            class="rm-bl-balloon"
            :class="{
              'is-popping': balloonState[i] === 2,
              'is-popped': balloonState[i] === 1,
            }"
            :style="{ '--bl-color': balloon.color }"
            @click="popBalloon(i)"
          >
            <view class="rm-bl-shine"></view>
          </view>
          <view class="rm-bl-string" :class="{ 'is-popped': balloonState[i] !== 0 }"></view>
        </view>
        <view
          v-for="c in balloonBits"
          :key="c.id"
          class="rm-bl-bit"
          :style="{
            left: c.left + '%',
            top: c.top + '%',
            background: c.color,
            '--dx': c.dx + 'px',
            '--dy': c.dy + 'px',
            '--rot': c.rot + 'deg',
          }"
        ></view>
        <text
          v-for="f in balloonFloats"
          :key="f.id"
          class="rm-bl-float"
          :style="{ left: f.left + '%', top: f.top + '%' }"
        >啪</text>
      </view>
      <view class="rm-bl-bar">
        <view class="rm-bl-track">
          <view class="rm-bl-fill" :style="{ width: balloonPct + '%' }"></view>
        </view>
        <text class="rm-bl-pct">{{ balloonPct }}%</text>
      </view>
      <text class="rm-bl-hint" :class="{ 'is-done': cleared }">{{ balloonHint }}</text>
    </view>

    <!-- 新手漫游引导（一次性；按机制各弹一次） -->
    <GuideTour
      v-model:visible="guideVisible"
      :steps="guideSteps"
      :storage-key="guideStorageKey"
      :scope="guideScope"
      finish-label="知道了"
      @finish="guideVisible = false"
      @skip="guideVisible = false"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onBeforeUnmount, onMounted, getCurrentInstance } from "vue";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";
import { sfx } from "@/utils/sfx";

const props = defineProps<{
  score: number; // 0-100
  /** 指定释放机制（自由畅玩时由用户选）；缺省则随机 */
  mechanism?: "campfire" | "bubbles" | "tub" | "puppy" | "paper" | "bug" | "balloon";
}>();

const emit = defineEmits<{
  cleared: [];
  started: [];
  'score-update': [value: number];
}>();

// 选机制：传入则用指定，否则随机（7 种机制，结果页释放器也会随机到）
const pool = ["campfire", "bubbles", "tub", "puppy", "paper", "bug", "balloon"] as const;
const mechanism = ref<"campfire" | "bubbles" | "tub" | "puppy" | "paper" | "bug" | "balloon">(
  props.mechanism ?? pool[Math.floor(Math.random() * pool.length)]
);

// ═══ 新手漫游引导（一次性；每个机制全站只弹一次） ═══
type GuideMech = "campfire" | "bubbles" | "tub" | "puppy" | "paper" | "bug" | "balloon";
const RELEASE_GUIDE_KEYS: Record<GuideMech, string> = {
  campfire: "neihao_guide_release_campfire_v1",
  bubbles: "neihao_guide_release_bubbles_v1",
  tub: "neihao_guide_release_tub_v1",
  puppy: "neihao_guide_release_puppy_v1",
  paper: "neihao_guide_release_paper_v1",
  bug: "neihao_guide_release_bug_v1",
  balloon: "neihao_guide_release_balloon_v1",
};
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;

// 触摸命中用矩形：只在 setup 缓存的组件作用域内量取，不在事件回调里取 currentInstance
type RectBox = { left: number; top: number; right: number; bottom: number };
const RECTS_REFRESH_MS = 120;

function toRectBoxes(res: any): RectBox[] {
  if (!Array.isArray(res)) return [];
  const rects: RectBox[] = [];
  for (const r of res) {
    if (
      r &&
      typeof r.left === "number" &&
      typeof r.top === "number" &&
      typeof r.right === "number" &&
      typeof r.bottom === "number"
    ) {
      rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  return rects;
}

/** selectAll(...).boundingClientRect 回调得到 rect[]，exec 回调得到 [rect[]] */
function normalizeRectResult(raw: any): RectBox[] {
  if (Array.isArray(raw) && raw.length === 1 && Array.isArray(raw[0])) {
    return toRectBoxes(raw[0]);
  }
  return toRectBoxes(raw);
}

function hitRectIndex(rects: RectBox[], clientX: number, clientY: number): number {
  return rects.findIndex(
    (r) =>
      clientX >= r.left &&
      clientX <= r.right &&
      clientY >= r.top &&
      clientY <= r.bottom,
  );
}

const guideVisible = ref(false);
const guideStorageKey = computed(() => RELEASE_GUIDE_KEYS[mechanism.value]);
const guideSteps = computed<GuideStep[]>(() => {
  const score = Math.round(props.score);
  switch (mechanism.value) {
    case "campfire":
      return [
        {
          target: ".rm-cf-btn",
          text: `点一下篝火，把今天的 ${score}% 内耗烧个干净。`,
        },
      ];
    case "bubbles":
      return [
        {
          target: ".rm-bb-grid",
          text: "手指按住滑过泡泡，连续捏爆，全部捏完就释放啦。",
        },
      ];
    case "tub":
      return [
        {
          target: ".rm-tb-plug",
          text: "点一下拔掉塞子，把内耗放掉。",
        },
      ];
    case "paper":
      return [
        {
          target: ".rm-paper-sheet",
          text: "按住纸片左右划，把它撕成一条条，撕碎烦恼。",
        },
      ];
    case "bug":
      return [
        {
          target: ".rm-bug-field",
          text: "点一下拍扁一只，把脑子里的内耗虫拍走。",
        },
      ];
    case "balloon":
      return [
        {
          target: ".rm-balloon-field",
          text: "点破每一只气球，把内耗放掉。",
        },
      ];
    default:
      return [
        {
          target: ".rm-pu-rub-zone",
          text: "手指在狗狗头顶左右滑动，揉一揉，把内耗揉走。",
        },
      ];
  }
});

onMounted(() => {
  nextTick(() => {
    if (hasSeenGuide(RELEASE_GUIDE_KEYS[mechanism.value])) return;
    guideVisible.value = true;
  });
});

const cleared = ref(false);
const isVenting = ref(false);

// 新机制（撕纸团 / 拍扁 bug / 戳气球）的延时统一登记，卸载时一并清除
const extraTimers = new Set<ReturnType<typeof setTimeout>>();
function later(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    extraTimers.delete(id);
    fn();
  }, ms);
  extraTimers.add(id);
}

// ═══ 通用：递减逻辑 ═══
let drainTimer: ReturnType<typeof setInterval> | null = null;

const startDrain = () => {
  if (cleared.value || isVenting.value) return;
  isVenting.value = true;
  drainTimer = setInterval(() => {
    const step = Math.max(1, Math.ceil(props.score / 40));
    currentScore.value = Math.max(0, currentScore.value - step);
    if (currentScore.value <= 0) {
      finish();
    }
  }, 50);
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
  } else if (mechanism.value === "puppy") {
    puppyPhase.value = "done";
    pDoneAt = Date.now();
    if (puppyHeartTimer) {
      clearInterval(puppyHeartTimer);
      puppyHeartTimer = null;
    }
    puppyHeartBurst();
  }
  setTimeout(() => emit("cleared"), 700);
};

onBeforeUnmount(() => {
  if (drainTimer) clearInterval(drainTimer);
  if (puppyHeartTimer) clearInterval(puppyHeartTimer);
  if (pRubLiftTimer) clearTimeout(pRubLiftTimer);
  if (pRafId) pCaf(pRafId);
  for (const timer of extraTimers) clearTimeout(timer);
  extraTimers.clear();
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
  if (!isVenting.value) return "点一下，让火烧干净";
  return "正在烧尽中...";
});
const campfireBtnText = computed(() => {
  if (cleared.value) return "已释放 ✓";
  if (isVenting.value) return "正在熄灭...";
  return "灭掉它";
});

const onCampfireTap = () => {
  if (cleared.value || isVenting.value) return;
  try { uni.vibrateShort(); } catch {}
  startDrain();
  emit("started");
  const ival = setInterval(() => {
    if (cleared.value) {
      clearInterval(ival);
      return;
    }
    if (currentScore.value > 66) spawnSparks(2 + Math.floor(Math.random() * 2), false);
    else if (currentScore.value > 33 && Math.random() > 0.5) spawnSparks(1, false);
    else if (Math.random() > 0.7) spawnSmokes();
  }, 600);
};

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
  return "按住滑过泡泡 · 连续捏爆 · 全部捏完释放";
});

const starPool = ["✦", "✧", "✨", "💫", "🌟"];

const popBubble = (idx: number) => {
  if (cleared.value || bubbleState.value[idx] !== 0) return;
  // 每戳破一个泡泡，短震一下
  try { uni.vibrateShort(); } catch {}
  try { sfx.pop(); } catch {}
  // 标记为正在破
  bubbleState.value[idx] = 2;
  bubblePopping.value = idx;

  // 按比例同步父组件分数（泡泡逐个清零，不用 startDrain）
  const poppedSoFar = bubbleState.value.filter((b) => b === 1).length;
  const remaining = BUBBLE_COUNT - poppedSoFar - 1;
  emit("score-update", Math.round(props.score * remaining / BUBBLE_COUNT));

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
      // 最后一个泡泡捏完，分数归零
      emit("score-update", 0);
      setTimeout(() => emit("cleared"), 500);
    }
  }, 300);
};

// 滑动连续捏爆：touchmove 用坐标命中泡泡，逐个触发 popBubble
let bubbleRects: RectBox[] = [];
let bubbleRectsMeasuredAt = 0;
let bubbleMeasuring = false;

function bubbleRectsStale() {
  return !bubbleRects.length || Date.now() - bubbleRectsMeasuredAt > RECTS_REFRESH_MS;
}

/** 量取泡泡矩形；回调收到最新 rects 后再命中（兼容小程序异步回调） */
function measureBubbleRects(cb?: (rects: RectBox[]) => void) {
  bubbleMeasuring = true;
  let done = false;
  const finish = (rects: RectBox[]) => {
    if (done) return;
    done = true;
    bubbleMeasuring = false;
    if (rects.length) {
      bubbleRects = rects;
      bubbleRectsMeasuredAt = Date.now();
    }
    if (cb) cb(rects.length ? rects : bubbleRects);
  };
  try {
    const q = uni.createSelectorQuery();
    // 复用 setup 缓存的组件作用域：事件回调里 getCurrentInstance() 为 null
    if (guideScope) q.in(guideScope as any);
    q.selectAll(".rm-bb-bub")
      .boundingClientRect((res: any) => finish(normalizeRectResult(res)))
      .exec((res: any) => finish(normalizeRectResult(res)));
    later(() => finish([]), 600);
  } catch {
    finish([]);
  }
}

function bubbleIndexAt(clientX: number, clientY: number, rects: RectBox[] = bubbleRects) {
  return hitRectIndex(rects, clientX, clientY);
}

function popBubbleAt(clientX: number, clientY: number, rects: RectBox[] = bubbleRects) {
  const idx = bubbleIndexAt(clientX, clientY, rects);
  if (idx >= 0) popBubble(idx);
  return idx >= 0;
}

function onBubbleTouchStart(event: any) {
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const { clientX, clientY } = touch;
  measureBubbleRects((rects) => {
    popBubbleAt(clientX, clientY, rects);
  });
}

function onBubbleTouchMove(event: any) {
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const { clientX, clientY } = touch;
  // 先用已有 rects 立即命中；过期或未命中时重测，回调返回后再命中（不能只在 rects 为空时才测）
  const hit = popBubbleAt(clientX, clientY);
  if ((!hit || bubbleRectsStale()) && !bubbleMeasuring) {
    measureBubbleRects((rects) => {
      popBubbleAt(clientX, clientY, rects);
    });
  }
}

function onBubbleTouchEnd() {
  // 松手即停，无需额外处理
}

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
  return "点击拔掉塞子，放掉所有焦虑";
});

const onTubClick = () => {
  if (cleared.value || isVenting.value) return;
  try { uni.vibrateShort(); } catch {}
  startDrain();
  emit("started");
};

// ═══════════ E: 摸狗狗 ═══════════
const puppyPhase = ref<"idle" | "petting" | "done">("idle");
const puppyHearts = ref<{ id: number; left: number; size: number }[]>([]);
let puppyHeartId = 0;
let puppyHeartTimer: ReturnType<typeof setInterval> | null = null;

// ── canvas 2d 像素绘制（复用 HTML 原型坐标，逻辑 384×348，顶部预留手臂空间）──
const PS = 6;
const PW = 64;
const PH = 58;
const PCX = 32;
const PDOG_DY = 8;        // 狗整体下移 8 格（48px），顶部留给手臂
const ARM_ON_Y = 9;       // 手臂落位后的手中心（逻辑 y，指尖触头顶）
const ARM_HIDDEN_Y = -80;
const PC = {
  k: "#3a2514", f: "#f2b95c", h: "#fbd68a", d: "#d98d34",
  c: "#faeed6", e: "#2b1608", w: "#ffffff", n: "#241208",
  t: "#f08a8a", r: "#e8936e", col: "#cf5240",
};
let pctx: CanvasRenderingContext2D | null = null;
let pcanvasReady = false;
let pRafId = 0;
let pPetStart = 0;
let pDoneAt = 0;
let pBlinkOn = false;
let pBlinkAt = 0;
let pNextBlink = 1600;
let pPawDrift = 0;

// rAF 跨端兜底：优先全局 requestAnimationFrame，缺失则回退 setTimeout
const pRaf = (cb: (n: number) => void): number =>
  typeof requestAnimationFrame === "function"
    ? requestAnimationFrame(cb)
    : (setTimeout(() => cb(Date.now()), 16) as unknown as number);
const pCaf = (id: number): void => {
  if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(id);
  else clearTimeout(id);
};

function ppx(x: number, y: number, col: string) {
  const g = pctx; if (!g) return;
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && x < PW && y >= 0 && y < PH) {
    g.fillStyle = col; g.fillRect(x * PS, y * PS, PS, PS);
  }
}
function prect(x: number, y: number, w: number, h: number, col: string) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) ppx(i, j, col);
}
function pell(cx: number, cy: number, rx: number, ry: number, col: string) {
  const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    if (dx * dx + dy * dy <= 1) ppx(x, y, col);
  }
}
function pmRect(x: number, y: number, w: number, h: number, col: string) {
  for (let j = y; j < y + h; j++) for (let i = 0; i < w; i++) {
    ppx(x + i, j, col); ppx(2 * PCX - (x + i), j, col);
  }
}
function pmEll(cx: number, cy: number, rx: number, ry: number, col: string) {
  const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    if (dx * dx + dy * dy <= 1) { ppx(x, y, col); ppx(2 * PCX - x, y, col); }
  }
}
function peyeCaret(cx: number, cy: number) {
  ppx(cx - 1, cy + 1, PC.e); ppx(cx, cy, PC.e); ppx(cx + 1, cy + 1, PC.e);
}

function drawPuppyDog(o: { tailWag: number; hopY: number; mood: string; blink: boolean; tongue: boolean }) {
  const g = pctx; if (!g) return;
  g.clearRect(0, 0, PW * PS, PH * PS);
  g.save();
  g.translate(0, Math.round((o.hopY + PDOG_DY) * PS));
  const tw = o.tailWag;
  // 尾巴
  pell(15, 37, 3.2, 3.2, PC.k); pell(15, 37, 2.4, 2.4, PC.d);
  pell(11.5 + tw, 33, 2.8, 2.8, PC.k); pell(11.5 + tw, 33, 2.1, 2.1, PC.f);
  pell(10 + tw * 1.5, 29, 2.4, 2.4, PC.k); pell(10 + tw * 1.5, 29, 1.8, 1.8, PC.h);
  // 身体
  pmEll(32, 33, 17, 13, PC.k);
  pmEll(32, 33, 16, 12, PC.f);
  pmEll(32, 32, 10, 8, PC.c);
  pmEll(32, 40, 9, 4, PC.d);
  // 前腿 + 爪
  pmRect(21, 34, 7, 13, PC.k);
  pmRect(22, 34, 5, 13, PC.f);
  pmEll(24, 47, 4.5, 2.6, PC.k);
  pmEll(24, 47, 3.6, 2.0, PC.c);
  // 垂耳
  pmEll(17, 13, 5.5, 8.5, PC.k);
  pmEll(17, 13, 4.5, 7.5, PC.d);
  pmEll(17, 14, 2.4, 4.5, PC.r);
  // 头
  pmEll(32, 11, 14, 12, PC.k);
  pmEll(32, 11, 13, 11, PC.f);
  pmEll(32, 7, 8, 4.5, PC.h);
  // 口鼻
  pmEll(32, 16.5, 7, 5.3, PC.c);
  // 鼻子
  pell(32, 14, 2.7, 2.2, PC.n);
  ppx(31, 13, PC.w);
  // 嘴巴
  ppx(30, 17, PC.k); ppx(34, 17, PC.k);
  ppx(31, 18, PC.k); ppx(32, 18, PC.k); ppx(33, 18, PC.k);
  // 舌头
  if (o.tongue) {
    pell(32, 20, 2.3, 2.8, PC.k);
    pell(32, 20, 1.7, 2.2, PC.t);
  }
  // 眼睛
  if (o.mood === "happy") {
    peyeCaret(25, 9); peyeCaret(39, 9);
  } else if (o.blink) {
    prect(24, 9, 4, 1, PC.e); prect(38, 9, 4, 1, PC.e);
  } else {
    pell(25, 9, 2, 2.4, PC.e); pell(39, 9, 2, 2.4, PC.e);
    ppx(24, 8, PC.w); ppx(38, 8, PC.w);
  }
  // 项圈
  prect(25, 22, 14, 2, PC.col);
  pell(32, 25, 1.6, 1.6, PC.col);
  g.restore();
}

function drawPuppyArm(cx: number, cy: number) {
  const g = pctx; if (!g) return;
  g.save();
  g.translate(cx, cy);
  g.scale(3, 3);
  g.scale(1, -1);        // 手指朝下
  g.translate(-13, -13);
  const K = "#3a2514", SK = "#f2c9a0", L = "#fbe4c2";
  const hp = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const he = (ecx: number, ecy: number, rx: number, ry: number, col: string) => {
    for (let y = Math.floor(ecy - ry); y <= Math.ceil(ecy + ry); y++)
      for (let x = Math.floor(ecx - rx); x <= Math.ceil(ecx + rx); x++) {
        const dx = (x - ecx) / rx, dy = (y - ecy) / ry;
        if (dx * dx + dy * dy <= 1) hp(x, y, col);
      }
  };
  const hr = (x: number, y: number, w: number, h2: number, col: string) => {
    for (let j = y; j < y + h2; j++) for (let i = x; i < x + w; i++) hp(i, j, col);
  };
  // 中指
  he(13.5, 4, 2.2, 2.6, K); he(13.5, 4, 1.8, 2.2, SK);
  hr(12, 6, 4, 7, K); hr(13, 6, 2, 7, SK);
  // 食指
  he(18.5, 6, 2, 2.2, K); he(18.5, 6, 1.6, 1.8, SK);
  hr(17, 8, 4, 5, K); hr(18, 8, 2, 5, SK);
  // 无名指
  he(8.5, 6, 2, 2.2, K); he(8.5, 6, 1.6, 1.8, SK);
  hr(7, 8, 4, 5, K); hr(8, 8, 2, 5, SK);
  // 小指
  he(4.5, 8, 1.8, 2, K); he(4.5, 8, 1.4, 1.6, SK);
  hr(3.5, 9, 3, 4, K); hr(4.5, 9, 2, 4, SK);
  // 掌心
  he(13, 16, 10, 5.5, K); he(13, 16, 9, 4.8, SK);
  // 拇指
  he(4, 16, 2.4, 3.6, K); he(4, 16, 1.9, 3, SK);
  // 指节高光
  hp(13, 9, L); hp(18, 10, L); hp(8, 10, L); hp(4.5, 11, L);
  g.restore();
}

function initPuppyCanvas() {
  const q = uni.createSelectorQuery();
  if (guideScope) q.in(guideScope as any);
  q.select("#puppyCanvas")
    .fields({ node: true, size: true }, (res: any) => {
      if (!res || !res.node || !res.width) return;
      const canvas = res.node as any;
      const dpr = (uni.getSystemInfoSync().pixelRatio as number) || 1;
      canvas.width = res.width * dpr;
      canvas.height = res.height * dpr;
      const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
      if (!ctx) return;
      ctx.scale((dpr * res.width) / (PW * PS), (dpr * res.height) / (PH * PS));
      pctx = ctx;
      pcanvasReady = true;
    })
    .exec();
}

function puppyTick(_now: number) {
  if (!pcanvasReady || !pctx) {
    pRafId = pRaf(puppyTick);
    return;
  }
  const now = Date.now();
  const t = now / 1000;

  // 眨眼
  if (pBlinkOn) {
    if (now - pBlinkAt > 110) pBlinkOn = false;
  } else if (now - pNextBlink > 0) {
    pBlinkOn = true; pBlinkAt = now; pNextBlink = now + 2200 + Math.random() * 2200;
  }

  let tailWag = 0, hopY = 0, mood = "normal", tongue = false;

  if (puppyPhase.value === "idle") {
    tailWag = Math.sin(t * 2.4) * 1.2;
    hopY = Math.sin(t * 1.8) * 0.14;
  } else if (puppyPhase.value === "petting") {
    tailWag = Math.sin(t * 8) * 3.0;
    hopY = Math.sin(t * 3.6) * 0.28;
    mood = "happy"; tongue = true;
  } else {
    const el = t - pDoneAt / 1000;
    tailWag = Math.sin(t * 14) * 4.4;
    mood = "happy"; tongue = true;
    hopY = el < 5 ? -Math.abs(Math.sin(el * 4.2)) * 2.6 : Math.sin(t * 3) * 0.3;
  }

  drawPuppyDog({ tailWag, hopY, mood, blink: pBlinkOn, tongue });

  // 手臂：petting 落下 + 抚摸；done 抬起
  const armCx = PCX * PS;
  if (puppyPhase.value === "petting") {
    const el = (now - pPetStart) / 1000;
    const fallT = 0.45;
    const cy = el < fallT
      ? ARM_HIDDEN_Y + (el / fallT) * (ARM_ON_Y - ARM_HIDDEN_Y)
      : ARM_ON_Y;
    const wob = el < fallT ? 0 : Math.sin(t * 7) * 10;
    drawPuppyArm(armCx + wob + pPawDrift, cy);
  } else if (puppyPhase.value === "done") {
    const el = (now - pDoneAt) / 1000;
    const lift = Math.min(el / 0.4, 1);
    const cy = ARM_ON_Y - lift * (ARM_ON_Y - ARM_HIDDEN_Y);
    if (el < 0.4) drawPuppyArm(armCx, cy);
  }

  pRafId = pRaf(puppyTick);
}

onMounted(() => {
  if (mechanism.value === "bubbles") {
    nextTick(() => measureBubbleRects());
    return;
  }
  if (mechanism.value === "paper") {
    nextTick(() => measurePaperRects());
    return;
  }
  if (mechanism.value !== "puppy") return;
  initPuppyCanvas();
  pRafId = pRaf(puppyTick);
});

const puppyProgress = ref(0);
const puppyTouching = ref(false);

const puppyHint = computed(() => {
  if (cleared.value) return "✦ 摸摸就满足了 · 内耗已释放 ✓";
  if (puppyPhase.value === "petting" && puppyTouching.value) {
    return `正在揉搓… ${puppyProgress.value}%`;
  }
  if (puppyProgress.value > 0) {
    return `继续揉搓 · 已摸 ${puppyProgress.value}%`;
  }
  return "手指在狗狗头顶左右滑动揉搓";
});

const spawnPuppyHeart = (burst = false) => {
  const id = ++puppyHeartId;
  puppyHearts.value.push({
    id,
    left: burst ? 18 + Math.random() * 64 : 30 + Math.random() * 40,
    size: burst ? 30 + Math.random() * 32 : 26 + Math.random() * 18,
  });
  setTimeout(() => {
    puppyHearts.value = puppyHearts.value.filter((h) => h.id !== id);
  }, 1600);
};

const puppyHeartBurst = () => {
  for (let i = 0; i < 8; i++) {
    setTimeout(() => spawnPuppyHeart(true), i * 70);
  }
};

// 揉搓累计进度：左右滑动累积像素距离，达标即释放
const PUPPY_RUB_TARGET = 560;
let pRubStartX = 0;
let pRubLastX = 0;
let pRubDistance = 0;
let pHeartLastAt = 0;
let pRubLiftTimer: ReturnType<typeof setTimeout> | null = null;

function startPuppyRub() {
  if (puppyPhase.value !== "petting") {
    puppyPhase.value = "petting";
    pPetStart = Date.now();
    isVenting.value = true;
    emit("started");
  }
}

function onPuppyRubStart(event: any) {
  if (cleared.value) return;
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  puppyTouching.value = true;
  pRubStartX = touch.clientX;
  pRubLastX = touch.clientX;
  startPuppyRub();
  try { uni.vibrateShort(); } catch {}
}

function onPuppyRubMove(event: any) {
  if (cleared.value || !puppyTouching.value) return;
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const dx = Math.abs(touch.clientX - pRubLastX);
  if (dx < 1) return;
  pRubLastX = touch.clientX;
  pRubDistance += dx;
  // 手指在头顶左右摆动的横向偏移，驱动手臂跟随
  pPawDrift = Math.max(-20, Math.min(20, (touch.clientX - pRubStartX) * 0.8));

  const progress = Math.min(100, Math.round((pRubDistance / PUPPY_RUB_TARGET) * 100));
  puppyProgress.value = progress;
  // 剩余内耗同步给父组件（结果页展示会跟随归零）
  emit("score-update", Math.round(props.score * (1 - progress / 100)));

  const now = Date.now();
  if (now - pHeartLastAt > 130) {
    pHeartLastAt = now;
    spawnPuppyHeart(false);
  }

  if (progress >= 100) {
    puppyProgress.value = 100;
    emit("score-update", 0);
    finish();
  }
}

function onPuppyRubEnd() {
  puppyTouching.value = false;
  isVenting.value = false;
  pRubStartX = 0;
  pPawDrift = 0;
  if (pRubLiftTimer) clearTimeout(pRubLiftTimer);
  pRubLiftTimer = setTimeout(() => {
    if (!puppyTouching.value && puppyPhase.value === "petting" && !cleared.value) {
      puppyPhase.value = "idle";
    }
  }, 600);
}

// ═══════════ F: 撕纸团 ═══════════
const PAPER_STRIPS = [0, 1, 2, 3, 4, 5, 6, 7];
const paperTorn = ref<boolean[]>(Array(PAPER_STRIPS.length).fill(false));
const paperBall = ref(false);
const paperThrown = ref(false);
let paperStarted = false;

const paperTornCount = computed(() => paperTorn.value.filter(Boolean).length);
const paperPct = computed(() =>
  Math.round((paperTornCount.value / PAPER_STRIPS.length) * 100),
);
const paperHint = computed(() => {
  if (cleared.value) return "✦ 扔掉了 · 内耗已释放 ✓";
  if (paperThrown.value) return "纸球飞出去啦…";
  if (paperBall.value) return "纸球捏好了，点它扔出去";
  if (paperTornCount.value > 0) {
    return `继续撕 · 已撕 ${paperTornCount.value} / ${PAPER_STRIPS.length}`;
  }
  return "按住纸片左右划，或逐条点，把它撕碎";
});

function tearPaperStrip(idx: number) {
  if (cleared.value || paperBall.value || paperTorn.value[idx]) return;
  if (!paperStarted) {
    paperStarted = true;
    emit("started");
  }
  try { uni.vibrateShort(); } catch {}
  paperTorn.value[idx] = true;
  const torn = paperTorn.value.filter(Boolean).length;
  emit(
    "score-update",
    Math.round((props.score * Math.max(0, PAPER_STRIPS.length - torn)) / PAPER_STRIPS.length),
  );
  if (torn >= PAPER_STRIPS.length) {
    later(() => {
      paperBall.value = true;
    }, 380);
  }
}

function throwPaperBall() {
  if (cleared.value || paperThrown.value || !paperBall.value) return;
  paperThrown.value = true;
  try { uni.vibrateShort(); } catch {}
  cleared.value = true;
  emit("score-update", 0);
  later(() => emit("cleared"), 560);
}

let paperRects: RectBox[] = [];
let paperRectsMeasuredAt = 0;
let paperMeasuring = false;

function paperRectsStale() {
  return !paperRects.length || Date.now() - paperRectsMeasuredAt > RECTS_REFRESH_MS;
}

/** 量取纸片矩形；回调收到最新 rects 后再命中（兼容小程序异步回调） */
function measurePaperRects(cb?: (rects: RectBox[]) => void) {
  paperMeasuring = true;
  let done = false;
  const finish = (rects: RectBox[]) => {
    if (done) return;
    done = true;
    paperMeasuring = false;
    if (rects.length) {
      paperRects = rects;
      paperRectsMeasuredAt = Date.now();
    }
    if (cb) cb(rects.length ? rects : paperRects);
  };
  try {
    const q = uni.createSelectorQuery();
    // 复用 setup 缓存的组件作用域：事件回调里 getCurrentInstance() 为 null
    if (guideScope) q.in(guideScope as any);
    q.selectAll(".rm-pp-strip")
      .boundingClientRect((res: any) => finish(normalizeRectResult(res)))
      .exec((res: any) => finish(normalizeRectResult(res)));
    later(() => finish([]), 600);
  } catch {
    // 量不到矩形时仍支持逐条点击
    finish([]);
  }
}

function paperIndexAt(clientX: number, clientY: number, rects: RectBox[] = paperRects) {
  return hitRectIndex(rects, clientX, clientY);
}

function tearPaperAt(clientX: number, clientY: number, rects: RectBox[] = paperRects) {
  const idx = paperIndexAt(clientX, clientY, rects);
  if (idx >= 0) tearPaperStrip(idx);
  return idx >= 0;
}

function onPaperTouchStart(event: any) {
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const { clientX, clientY } = touch;
  // touchstart 重新测量，等矩形回调返回后再命中，避免首帧用旧坐标
  measurePaperRects((rects) => {
    tearPaperAt(clientX, clientY, rects);
  });
}

function onPaperTouchMove(event: any) {
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  const { clientX, clientY } = touch;
  // 先用已有 rects 立即命中，滑过即连续撕条；过期或未命中时重测，回调返回后再命中
  const hit = tearPaperAt(clientX, clientY);
  if ((!hit || paperRectsStale()) && !paperMeasuring) {
    measurePaperRects((rects) => {
      tearPaperAt(clientX, clientY, rects);
    });
  }
}

function onPaperTouchEnd() {
  // 松手即停
}

// ═══════════ G: 拍扁 bug ═══════════
const BUGS = [
  { word: "内耗", left: 8, top: 8 },
  { word: "想太多", left: 58, top: 4 },
  { word: "纠结", left: 32, top: 25 },
  { word: "比较", left: 76, top: 32 },
  { word: "后悔", left: 6, top: 46 },
  { word: "担心", left: 45, top: 52 },
  { word: "脑补", left: 73, top: 66 },
  { word: "较劲", left: 20, top: 70 },
];
const bugState = ref<number[]>(Array(BUGS.length).fill(0)); // 0 活 1 已拍扁 2 正在拍
const bugFloats = ref<{ id: number; left: number; top: number }[]>([]);
let bugFloatId = 0;
let bugStarted = false;

const bugDoneCount = computed(() => bugState.value.filter((s) => s === 1).length);
const bugPct = computed(() => Math.round((bugDoneCount.value / BUGS.length) * 100));
const bugHint = computed(() => {
  if (cleared.value) return "✦ 拍干净了 · 内耗已释放 ✓";
  if (bugDoneCount.value > 0) {
    return `继续拍 · 还剩 ${BUGS.length - bugDoneCount.value} 只`;
  }
  return "点一下拍扁一只，把内耗虫拍走";
});

function spawnBugFloat(bug: { left: number; top: number }) {
  const id = ++bugFloatId;
  bugFloats.value.push({ id, left: bug.left + 3, top: bug.top });
  later(() => {
    bugFloats.value = bugFloats.value.filter((f) => f.id !== id);
  }, 650);
}

function squashBug(idx: number) {
  if (cleared.value || bugState.value[idx] !== 0) return;
  if (!bugStarted) {
    bugStarted = true;
    emit("started");
  }
  try { uni.vibrateShort(); } catch {}
  try { sfx.crack(); } catch {}
  bugState.value[idx] = 2;
  spawnBugFloat(BUGS[idx]);
  later(() => {
    bugState.value[idx] = 1;
    const done = bugState.value.filter((s) => s === 1).length;
    if (done >= BUGS.length) {
      cleared.value = true;
      emit("score-update", 0);
      later(() => emit("cleared"), 560);
    } else {
      emit(
        "score-update",
        Math.round((props.score * (BUGS.length - done)) / BUGS.length),
      );
    }
  }, 260);
}

// ═══════════ H: 戳气球 ═══════════
const BALLOON_COLORS = ["#FF6659", "#FFD34E", "#7FD8B0", "#7DB8F0", "#FFB8C8"];
const BALLOONS = [
  { left: 2, top: 0 },
  { left: 36, top: 2 },
  { left: 70, top: 0 },
  { left: 16, top: 20 },
  { left: 50, top: 22 },
  { left: 78, top: 32 },
  { left: 2, top: 42 },
  { left: 34, top: 48 },
  { left: 65, top: 54 },
  { left: 18, top: 68 },
].map((pos, i) => ({ ...pos, color: BALLOON_COLORS[i % BALLOON_COLORS.length] }));
const balloonState = ref<number[]>(Array(BALLOONS.length).fill(0));
const balloonFloats = ref<{ id: number; left: number; top: number }[]>([]);
const balloonBits = ref<
  { id: number; left: number; top: number; color: string; dx: number; dy: number; rot: number }[]
>([]);
let balloonFloatId = 0;
let balloonBitId = 0;
let balloonStarted = false;

const balloonDoneCount = computed(
  () => balloonState.value.filter((s) => s === 1).length,
);
const balloonPct = computed(() =>
  Math.round((balloonDoneCount.value / BALLOONS.length) * 100),
);
const balloonHint = computed(() => {
  if (cleared.value) return "✦ 全戳破了 · 内耗已释放 ✓";
  if (balloonDoneCount.value > 0) {
    return `继续戳 · 还剩 ${BALLOONS.length - balloonDoneCount.value} 只`;
  }
  return "点破每一只气球，把内耗放掉";
});

function spawnBalloonPop(idx: number) {
  const balloon = BALLOONS[idx];
  const fid = ++balloonFloatId;
  balloonFloats.value.push({ id: fid, left: balloon.left + 4, top: balloon.top - 2 });
  later(() => {
    balloonFloats.value = balloonFloats.value.filter((f) => f.id !== fid);
  }, 650);
  for (let k = 0; k < 4; k += 1) {
    const id = ++balloonBitId;
    const angle = (Math.PI * 2 * k) / 4 + Math.random() * 0.8;
    balloonBits.value.push({
      id,
      left: balloon.left + 7,
      top: balloon.top + 6,
      color: balloon.color,
      dx: Math.round(Math.cos(angle) * (36 + Math.random() * 36)),
      dy: Math.round(Math.sin(angle) * (36 + Math.random() * 36)),
      rot: Math.round(-60 + Math.random() * 120),
    });
    later(() => {
      balloonBits.value = balloonBits.value.filter((b) => b.id !== id);
    }, 560);
  }
}

function popBalloon(idx: number) {
  if (cleared.value || balloonState.value[idx] !== 0) return;
  if (!balloonStarted) {
    balloonStarted = true;
    emit("started");
  }
  try { uni.vibrateShort(); } catch {}
  try { sfx.crack(); } catch {}
  balloonState.value[idx] = 2;
  spawnBalloonPop(idx);
  later(() => {
    balloonState.value[idx] = 1;
    const done = balloonState.value.filter((s) => s === 1).length;
    if (done >= BALLOONS.length) {
      cleared.value = true;
      emit("score-update", 0);
      later(() => emit("cleared"), 560);
    } else {
      emit(
        "score-update",
        Math.round((props.score * (BALLOONS.length - done)) / BALLOONS.length),
      );
    }
  }, 280);
}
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
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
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
  border: 2rpx solid #24201F;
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
  border: 3rpx solid #24201F;
  border-radius: 999rpx;
  box-shadow: 6rpx 6rpx 0 #24201F;
  background: #FFD34E;
  color: #24201F;
  font-size: 24rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  transition: all 0.1s;
}
.rm-cf-btn:active {
  transform: translate(3rpx, 3rpx);
  box-shadow: 2rpx 2rpx 0 #24201F;
}
.rm-cf-btn.is-venting {
  background: #FF6659;
  color: #FFFDF8;
  box-shadow: 3rpx 3rpx 0 #24201F;
  border-color: #24201F;
}
.rm-cf-btn.is-done {
  background: #F0E9DF;
  color: #9A8E82;
  border-color: #C9BFB5;
  box-shadow: none;
  pointer-events: none;
}

.rm-cf-stage {
  margin-top: 16rpx;
  font-size: 26rpx;
  font-weight: 700;
  color: #6F645C;
  letter-spacing: 1rpx;
}
.rm-cf-hint {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
}

/* ═══════════ C: 泡泡纸 ═══════════ */
.rm-bb {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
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
  border: 2rpx solid #24201F;
  background: radial-gradient(circle at 35% 28%, #ffffff, #F4EDE2 65%);
  box-shadow: inset -2rpx -4rpx 8rpx rgba(0,0,0,0.06), inset 4rpx 2rpx 8rpx rgba(255,255,255,0.7);
  transition: all 0.1s;
}
.rm-bb-bub:active { transform: scale(0.92); }
.rm-bb-bub.is-popping {
  animation: bbPop 0.3s ease forwards;
}
.rm-bb-bub.is-popped {
  background: #E5DACA;
  box-shadow: none;
  border-color: rgba(36, 32, 31, 0.12);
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
  background: #F3E3C8;
  border-radius: 999rpx;
  overflow: hidden;
}
.rm-bb-fill {
  height: 100%;
  background: #FF6659;
  transition: width 0.3s;
}
.rm-bb-pct {
  font-size: 24rpx;
  font-weight: 900;
  min-width: 56rpx;
  text-align: right;
}
.rm-bb-hint {
  margin-top: 14rpx;
  font-size: 24rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
}

/* ═══════════ D: 水槽 ═══════════ */
.rm-tb {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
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
  border: 3rpx solid #24201F;
  border-top-left-radius: 56rpx;
  border-top-right-radius: 56rpx;
  border-bottom: 8rpx solid #24201F;
  background: #F5F1EA;
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 -2rpx 0 #24201F;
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
  color: #24201F;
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
  border: 3rpx solid #24201F;
  border-top: none;
  border-radius: 0 0 12rpx 12rpx;
  background: #6F645C;
  z-index: 2;
}
.rm-tb-plug {
  position: absolute;
  bottom: 12rpx;
  left: 50%;
  margin-left: -20rpx;
  width: 40rpx;
  height: 28rpx;
  background: #24201F;
  border-radius: 4rpx 4rpx 8rpx 8rpx;
  z-index: 3;
  transition: transform 0.3s, opacity 0.3s;
  box-shadow: 0 3rpx 0 rgba(36, 32, 31, 0.5);
}
.rm-tb-plug::after {
  content: "";
  position: absolute;
  top: -12rpx;
  left: 50%;
  margin-left: -4rpx;
  width: 8rpx;
  height: 14rpx;
  border: 2rpx solid #24201F;
  border-bottom: none;
  border-radius: 3rpx 3rpx 0 0;
}
.rm-tb-plug.is-pulled {
  transform: translateY(-40rpx) rotate(-15deg);
  opacity: 0.3;
}

.rm-tb-label {
  margin-top: 28rpx;
  font-size: 26rpx;
  color: #6F645C;
  font-weight: 500;
  letter-spacing: 1rpx;
}
.rm-tb-hint {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
  transition: color 0.3s;
}
.rm-tb-hint.is-done { color: #24201F; font-weight: 700; }

/* ═══════════ E: 摸狗狗 ═══════════ */
.rm-pu {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
  background:
    radial-gradient(ellipse at 80% 0%, rgba(255, 200, 110, 0.20) 0%, transparent 55%),
    radial-gradient(ellipse at 0% 100%, rgba(240, 170, 80, 0.14) 0%, transparent 50%),
    linear-gradient(135deg, #fff9ef 0%, #fdf0da 100%);
  padding: 20rpx 28rpx 32rpx;
  position: relative;
}
.rm-pu-stage {
  position: relative;
  width: 100%;
  height: 580rpx;
  overflow: hidden;
}
/* 像素狗 canvas（宽高比需保持 384:348，避免变形） */
.rm-pu-canvas {
  position: absolute;
  left: 50%;
  top: 0;
  transform: translateX(-50%);
  width: 640rpx;
  height: 580rpx;
}
.rm-pu-canvas.is-happy {
  animation: puHappy 0.5s ease-in-out infinite alternate;
}
@keyframes puHappy {
  0% { transform: translateX(-50%) translateY(0) rotate(-1.5deg); }
  100% { transform: translateX(-50%) translateY(-8rpx) rotate(1.5deg); }
}
/* 爱心粒子 */
.rm-pu-heart {
  position: absolute;
  top: 24rpx;
  color: #FF6659;
  pointer-events: none;
  z-index: 6;
  animation: puHeartFloat 1.6s ease-out forwards;
}
@keyframes puHeartFloat {
  0% { opacity: 0; transform: translateY(0) scale(0.4); }
  15% { opacity: 1; transform: translateY(-12rpx) scale(1.15); }
  100% { opacity: 0; transform: translateY(-160rpx) scale(0.9); }
}
/* 提示 + 揉搓进度 */
.rm-pu-hint {
  margin-top: 14rpx;
  font-size: 24rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
  transition: color 0.3s;
  text-align: center;
}
.rm-pu-hint.is-done { color: #24201F; font-weight: 700; }
.rm-pu-rub-zone {
  position: absolute;
  left: 50%;
  top: 120rpx;
  width: 300rpx;
  height: 260rpx;
  margin-left: -150rpx;
  z-index: 7;
}
.rm-pu-rub-ring {
  position: absolute;
  left: 50%;
  top: 40rpx;
  width: 96rpx;
  height: 96rpx;
  margin-left: -48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed rgba(36, 32, 31, 0.4);
  border-radius: 50%;
  background: rgba(255, 253, 248, 0.8);
  color: #24201F;
  font-size: 20rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  pointer-events: none;
  transition: transform 0.25s ease, opacity 0.25s ease;
}
.rm-pu-rub-ring.is-petting {
  transform: scale(1.08);
  border-style: solid;
  border-color: #FF6659;
  color: #FF6659;
}
.rm-pu-progress {
  margin-top: 14rpx;
  width: 340rpx;
  height: 8rpx;
  border: 2rpx solid #24201F;
  border-radius: 999rpx;
  overflow: hidden;
  background: #F3E3C8;
  box-sizing: border-box;
}
.rm-pu-progress-fill {
  height: 100%;
  background: #FF6659;
  transition: width 0.12s linear;
}

/* ═══════════ F: 撕纸团 ═══════════ */
.rm-pp {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
  background:
    radial-gradient(ellipse at 20% 0%, rgba(255, 214, 160, 0.22) 0%, transparent 55%),
    radial-gradient(ellipse at 100% 100%, rgba(210, 180, 120, 0.14) 0%, transparent 50%),
    linear-gradient(135deg, #fffbf2 0%, #f6eedd 100%);
  padding: 32rpx 28rpx 28rpx;
  position: relative;
}
.rm-pp-hint {
  position: relative;
  z-index: 2;
  font-size: 24rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
  margin-bottom: 20rpx;
  text-align: center;
  transition: color 0.3s;
}
.rm-pp-hint.is-done { color: #24201F; font-weight: 700; }
.rm-pp-stage {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 420rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rm-paper-sheet {
  position: relative;
  display: flex;
  width: 420rpx;
  height: 340rpx;
  border: 3rpx solid #24201F;
  border-radius: 12rpx;
  overflow: hidden;
  box-shadow: 6rpx 6rpx 0 rgba(36, 32, 31, 0.18);
  background: #FFFDF8;
  touch-action: none;
  transform: rotate(-2deg);
}
.rm-pp-strip {
  flex: 1;
  height: 100%;
  border-right: 2rpx dashed rgba(36, 32, 31, 0.35);
  background: linear-gradient(180deg, #FFFDF8 0%, #FBF3E4 100%);
  transition: background-color 0.15s;
  box-sizing: border-box;
}
.rm-pp-strip:last-child { border-right: none; }
.rm-pp-strip:active { background: #FFE9B8; }
.rm-pp-strip.is-torn {
  background: transparent;
  border-right-color: transparent;
  animation: ppTearAway 0.38s ease forwards;
  pointer-events: none;
}
@keyframes ppTearAway {
  0% { opacity: 1; transform: translateY(0) rotate(0deg); }
  100% { opacity: 0; transform: translateY(120rpx) rotate(9deg); }
}
.rm-pp-word {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  margin-top: -42rpx;
  text-align: center;
  font-size: 78rpx;
  font-weight: 900;
  color: #24201F;
  letter-spacing: 10rpx;
  line-height: 1.1;
  pointer-events: none;
}
.rm-pp-ball-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
}
.rm-pp-ball {
  position: relative;
  width: 220rpx;
  height: 220rpx;
  border-radius: 50%;
  border: 4rpx solid #24201F;
  background: radial-gradient(circle at 34% 28%, #FFFDF8 0%, #F1E4CB 55%, #E2CFAC 100%);
  box-shadow: 8rpx 8rpx 0 rgba(36, 32, 31, 0.25), inset -14rpx -10rpx 0 rgba(36, 32, 31, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: ppBallIn 0.32s ease;
}
.rm-pp-ball::before,
.rm-pp-ball::after {
  content: "";
  position: absolute;
  background: rgba(36, 32, 31, 0.28);
  border-radius: 999rpx;
}
.rm-pp-ball::before { left: 42rpx; top: 86rpx; width: 70rpx; height: 4rpx; transform: rotate(-24deg); }
.rm-pp-ball::after { right: 40rpx; bottom: 78rpx; width: 64rpx; height: 4rpx; transform: rotate(28deg); }
.rm-pp-ball-text {
  position: relative;
  z-index: 2;
  font-size: 30rpx;
  font-weight: 900;
  color: #24201F;
  letter-spacing: 4rpx;
}
.rm-pp-ball--pressed { transform: scale(0.95); }
.rm-pp-ball.is-thrown {
  animation: ppThrow 0.56s cubic-bezier(0.3, 0.7, 0.4, 1) forwards;
  pointer-events: none;
}
@keyframes ppBallIn {
  from { opacity: 0; transform: scale(0.4) rotate(-30deg); }
  to { opacity: 1; transform: scale(1) rotate(0deg); }
}
@keyframes ppThrow {
  0% { transform: translate(0, 0) scale(1) rotate(0deg); opacity: 1; }
  35% { transform: translate(120rpx, -120rpx) scale(0.9) rotate(160deg); opacity: 1; }
  100% { transform: translate(320rpx, -300rpx) scale(0.35) rotate(520deg); opacity: 0; }
}
.rm-pp-ball-tip {
  font-size: 22rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
}
.rm-pp-bar,
.rm-bug-bar,
.rm-bl-bar {
  position: relative;
  z-index: 2;
  margin-top: 8rpx;
  width: 340rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.rm-pp-track,
.rm-bug-track,
.rm-bl-track {
  flex: 1;
  height: 8rpx;
  background: #F3E3C8;
  border-radius: 999rpx;
  overflow: hidden;
}
.rm-pp-fill,
.rm-bug-fill,
.rm-bl-fill {
  height: 100%;
  background: #FF6659;
  transition: width 0.25s;
  border-radius: 999rpx;
}
.rm-pp-pct,
.rm-bug-pct,
.rm-bl-pct {
  font-size: 24rpx;
  font-weight: 900;
  min-width: 56rpx;
  text-align: right;
  color: #24201F;
}

/* ═══════════ G: 拍扁 bug ═══════════ */
.rm-bugs {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
  background:
    radial-gradient(ellipse at 80% 0%, rgba(130, 220, 170, 0.20) 0%, transparent 55%),
    radial-gradient(ellipse at 0% 100%, rgba(90, 190, 150, 0.12) 0%, transparent 50%),
    linear-gradient(135deg, #f6fff9 0%, #e9f8ef 100%);
  padding: 24rpx 20rpx 28rpx;
  position: relative;
}
.rm-bug-field {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 600rpx;
}
.rm-bug-cell {
  position: absolute;
  width: 140rpx;
  height: 120rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rm-bug-body {
  position: relative;
  width: 120rpx;
  height: 104rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s;
}
.rm-bug-body:active { transform: scale(0.94); }
.rm-bug-shell {
  position: absolute;
  left: 12rpx;
  top: 26rpx;
  width: 96rpx;
  height: 72rpx;
  border-radius: 50%;
  border: 3rpx solid #24201F;
  background: radial-gradient(circle at 35% 28%, #FFB3A9 0%, #FF7A6D 70%);
  box-shadow: inset -6rpx -6rpx 0 rgba(36, 32, 31, 0.10);
}
.rm-bug-head {
  position: absolute;
  left: 41rpx;
  top: 6rpx;
  width: 38rpx;
  height: 32rpx;
  border-radius: 50%;
  border: 3rpx solid #24201F;
  background: #FFD34E;
  z-index: 2;
  box-sizing: border-box;
}
.rm-bug-head::before,
.rm-bug-head::after {
  content: "";
  position: absolute;
  top: 10rpx;
  width: 6rpx;
  height: 6rpx;
  border-radius: 50%;
  background: #24201F;
}
.rm-bug-head::before { left: 7rpx; }
.rm-bug-head::after { right: 7rpx; }
.rm-bug-leg {
  position: absolute;
  width: 34rpx;
  height: 4rpx;
  border-radius: 999rpx;
  background: #24201F;
  z-index: 0;
}
.rm-bug-leg-l1 { left: -8rpx; top: 40rpx; transform: rotate(24deg); }
.rm-bug-leg-l2 { left: -8rpx; top: 74rpx; transform: rotate(-24deg); }
.rm-bug-leg-r1 { right: -8rpx; top: 40rpx; transform: rotate(-24deg); }
.rm-bug-leg-r2 { right: -8rpx; top: 74rpx; transform: rotate(24deg); }
.rm-bug-ant {
  position: absolute;
  top: -6rpx;
  width: 22rpx;
  height: 4rpx;
  border-radius: 999rpx;
  background: #24201F;
}
.rm-bug-ant-l { left: 34rpx; transform: rotate(-42deg); }
.rm-bug-ant-r { right: 34rpx; transform: rotate(42deg); }
.rm-bug-word {
  position: relative;
  z-index: 3;
  margin-top: 22rpx;
  font-size: 22rpx;
  font-weight: 900;
  color: #FFFDF8;
  letter-spacing: 1rpx;
  text-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.35);
  white-space: nowrap;
}
.rm-bug-body.is-squashing {
  animation: bugSquash 0.26s ease forwards;
  pointer-events: none;
}
.rm-bug-body.is-squashed {
  opacity: 0;
  pointer-events: none;
}
@keyframes bugSquash {
  0% { transform: scale(1, 1); opacity: 1; }
  45% { transform: scale(1.32, 0.22) translateY(30rpx); opacity: 1; }
  100% { transform: scale(1.4, 0.12) translateY(38rpx); opacity: 0; }
}
.rm-bug-float,
.rm-bl-float {
  position: absolute;
  z-index: 8;
  font-size: 30rpx;
  font-weight: 900;
  color: #24201F;
  pointer-events: none;
  animation: rmPopFloat 0.65s ease-out forwards;
}
@keyframes rmPopFloat {
  0% { opacity: 0; transform: translate(-50%, 0) scale(0.6); }
  25% { opacity: 1; transform: translate(-50%, -16rpx) scale(1.15); }
  100% { opacity: 0; transform: translate(-50%, -70rpx) scale(1); }
}
.rm-bug-hint,
.rm-bl-hint {
  position: relative;
  z-index: 2;
  margin-top: 14rpx;
  font-size: 24rpx;
  color: #6F645C;
  letter-spacing: 1rpx;
  text-align: center;
}
.rm-bug-hint.is-done,
.rm-bl-hint.is-done { color: #24201F; font-weight: 700; }

/* ═══════════ H: 戳气球 ═══════════ */
.rm-bl {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 4rpx solid #24201F;
  border-radius: 28rpx;
  box-shadow: 8rpx 8rpx 0 #24201F;
  background:
    radial-gradient(ellipse at 20% 0%, rgba(255, 160, 180, 0.20) 0%, transparent 55%),
    radial-gradient(ellipse at 100% 100%, rgba(255, 200, 120, 0.14) 0%, transparent 50%),
    linear-gradient(135deg, #fff8fa 0%, #ffedf2 100%);
  padding: 24rpx 20rpx 28rpx;
  position: relative;
}
.rm-balloon-field {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 660rpx;
}
.rm-bl-cell {
  position: absolute;
  width: 128rpx;
  height: 172rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.rm-bl-balloon {
  position: relative;
  width: 96rpx;
  height: 112rpx;
  border-radius: 50% 50% 50% 50% / 46% 46% 54% 54%;
  border: 3rpx solid #24201F;
  background:
    radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 34%),
    var(--bl-color, #FF6659);
  box-shadow: inset -8rpx -8rpx 0 rgba(36, 32, 31, 0.10), 4rpx 6rpx 0 rgba(36, 32, 31, 0.14);
  transition: transform 0.1s;
  box-sizing: border-box;
}
.rm-bl-balloon::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -10rpx;
  width: 0;
  height: 0;
  margin-left: -8rpx;
  border-left: 8rpx solid transparent;
  border-right: 8rpx solid transparent;
  border-top: 12rpx solid #24201F;
}
.rm-bl-balloon:active { transform: scale(0.94); }
.rm-bl-shine {
  position: absolute;
  left: 16rpx;
  top: 18rpx;
  width: 12rpx;
  height: 24rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.85);
  transform: rotate(-18deg);
}
.rm-bl-string {
  width: 3rpx;
  height: 44rpx;
  background: #24201F;
  border-radius: 999rpx;
  margin-top: 8rpx;
  transition: opacity 0.12s ease;
}
.rm-bl-string.is-popped { opacity: 0; }
.rm-bl-balloon.is-popping { animation: blPop 0.28s ease forwards; }
.rm-bl-balloon.is-popped { opacity: 0; pointer-events: none; }
@keyframes blPop {
  0% { transform: scale(1); opacity: 1; }
  45% { transform: scale(1.28); opacity: 0.95; }
  100% { transform: scale(1.5) translateY(-12rpx); opacity: 0; }
}
.rm-bl-bit {
  position: absolute;
  z-index: 7;
  width: 14rpx;
  height: 14rpx;
  border-radius: 3rpx;
  pointer-events: none;
  opacity: 0;
  animation: blBitFly 0.56s ease-out forwards;
}
@keyframes blBitFly {
  0% { opacity: 1; transform: translate(0, 0) rotate(0deg); }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(var(--rot)); }
}
</style>
