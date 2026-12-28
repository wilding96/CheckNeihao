<template>
    <view class="diag-host">
    <view class="diag-screen animate-fade">
        <!-- 顶部深色诊断卡 -->
        <view class="diag-dark">
            <view class="diag-dark-top">
                <view class="diag-pill">
                    <text class="diag-pill-text">今日诊断</text>
                </view>
                <!-- 设计稿外功能占位：释放一下 + 分享（轻量入口，不占骨架） -->
                <view class="diag-tools">
                    <view class="diag-release" hover-class="diag-tool--pressed" @click="$emit('release')">
                        <text>释放一下</text>
                        <text class="diag-release-arrow">›</text>
                    </view>
                    <view class="diag-share" hover-class="diag-tool--pressed" @click="$emit('share')">
                        <text class="diag-share-icon">↗</text>
                    </view>
                </view>
            </view>
            <!-- 浅色纸面：刮开/揭晓/回看后看到的是纸底深字，不再是一片黑底 -->
            <view class="diag-scratch-paper">
                <text class="diag-quote" :class="{ 'diag-scratch-text--hidden': scratchTextHidden }">「{{ insight }}」</text>
                <text v-if="roast && roast !== insight" class="diag-roast" :class="{ 'diag-scratch-text--hidden': scratchTextHidden }">{{ roast }}</text>
            </view>
            <text class="diag-sign">— 来自内耗实验室</text>
            <!-- 刮刮乐盖布：只盖住浅色纸面（quote/roast 所在容器），不挡顶部工具条与落款 -->
            <canvas
                v-if="scratchCanvasVisible"
                id="diagScratchCanvas"
                type="2d"
                class="diag-scratch-canvas"
                :class="scratchCanvasClass"
                :style="scratchCanvasStyle"
                @touchstart="onScratchStart"
                @touchmove.stop.prevent="onScratchMove"
                @touchend="onScratchEnd"
                @touchcancel="onScratchEnd"
            ></canvas>
        </view>

        <!-- 奶油白大卡 -->
        <view class="diag-card">
            <!-- 手绘感诊断印章（1223 P1 切图，三档自带倾斜/底色/硬阴影，按 band 换图） -->
            <view class="diag-stamp">
                <image class="diag-stamp-img" :src="stampSrc" mode="aspectFit" />
            </view>

            <view class="diag-days">
                <text class="diag-days-num">{{ streak }}</text>
                <text class="diag-days-unit">天</text>
            </view>
            <text class="diag-days-desc">
                你持续内耗已达 <text class="diag-days-red">{{ streak }}</text> 天
            </text>
            <text class="diag-date">{{ dateLabel }}</text>

            <view class="diag-level-pill">
                <text class="diag-level-pill-text">内耗等级</text>
            </view>

            <view class="diag-levels">
                <view class="diag-level" :class="{ 'is-today': band === 'high' }">
                    <image class="diag-level-icon" :src="HOME_ICON.flame" mode="aspectFit" />
                    <text class="diag-level-name">极度内耗</text>
                    <text class="diag-level-days">{{ counts.high }}天</text>
                </view>
                <view class="diag-level" :class="{ 'is-today': band === 'mid' }">
                    <image class="diag-level-icon diag-level-icon--bed" :src="HOME_ICON.relax" mode="aspectFit" />
                    <text class="diag-level-name">轻度内耗</text>
                    <text class="diag-level-days">{{ counts.mid }}天</text>
                </view>
                <view class="diag-level" :class="{ 'is-today': band === 'low' }">
                    <image class="diag-level-icon diag-level-icon--rainbow" :src="ICON_RAINBOW_SRC" mode="aspectFit" />
                    <text class="diag-level-name">内耗正常</text>
                    <text class="diag-level-days">{{ counts.low }}天</text>
                </view>
            </view>

            <view class="diag-know" hover-class="diag-know--pressed" @click="$emit('know')">
                <text class="diag-know-text">知道了</text>
                <text class="diag-know-arrow">›</text>
            </view>
        </view>

        <!-- 按钮下方小字（真实业务文案，替代设计稿乱码） -->
        <view class="diag-today-line">
            <view class="diag-line-seg"></view>
            <text class="diag-today-text">今日已打卡 · 连续 {{ streak }} 天</text>
            <view class="diag-line-seg"></view>
        </view>

        <!-- 订阅每日打卡提醒 -->
        <view class="diag-subscribe" hover-class="diag-subscribe--pressed" @click="$emit('subscribe')">
            <text class="diag-bell">🔔</text>
            <text class="diag-subscribe-text">{{ subscribeLabel }}</text>
        </view>
    </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="diagnosisGuideVisible"
            :steps="diagnosisGuideSteps"
            storage-key="neihao_guide_daily_diagnosis_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="diagnosisGuideVisible = false"
            @skip="diagnosisGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { HOME_ICON, ICON_RAINBOW_SRC } from "@/data/home-art";
import type { NeihaoBand, NeihaoLevelCounts } from "@/composables/use-question-generator";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";
import { sfx } from "@/utils/sfx";

const props = withDefaults(defineProps<{
    insight: string;
    roast: string;
    band: NeihaoBand;
    streak: number;
    dateLabel: string;
    counts: NeihaoLevelCounts;
    subscribeLabel: string;
    /** 点「知道了」后是否进入挑战完成屏（决定引导文案） */
    willShowComplete?: boolean;
}>(), {
    willShowComplete: true,
});

defineEmits<{
    (e: "know"): void;
    (e: "release"): void;
    (e: "share"): void;
    (e: "subscribe"): void;
}>();

/** 印章图：三档切图（过于/内耗!、轻度/内耗!、内耗/正常!） */
const STAMP_SRC: Record<NeihaoBand, string> = {
    high: "/static/daily/stamp-high.png",
    mid: "/static/daily/stamp-mid.png",
    low: "/static/daily/stamp-low.png",
};
const stampSrc = computed(() => STAMP_SRC[props.band]);

// ===== 新手漫游引导（一次性） =====
const DIAGNOSIS_GUIDE_KEY = "neihao_guide_daily_diagnosis_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const diagnosisGuideVisible = ref(false);
const diagnosisGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".diag-release",
        text: "不想只看诊断？点这里去「只想释放」捏泡泡、揉狗狗。",
    },
    {
        target: ".diag-know",
        text: props.willShowComplete
            ? "点「知道了」看今天的挑战完成奖励。"
            : "点「知道了」回首页。",
    },
]);

// ===== 刮刮乐揭晓「今日诊断」（canvas 2d；拿不到 canvas / 尺寸 0 时静默降级为直接展示文字） =====
const SCRATCH_STORAGE_KEY = "neihao_diag_scratch_date";
const SCRATCH_ARM_DELAY_MS = 380;
const SCRATCH_AUTO_REVEAL_MS = 3000;
const SCRATCH_BRUSH_RADIUS = 20;
const SCRATCH_GRID_CELL = 10;
const SCRATCH_REVEAL_RATIO = 0.45;
const SCRATCH_REVEAL_MS = 320;

type ScratchPhase = "idle" | "armed" | "revealing" | "done" | "unavailable";

interface BoxRect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

/** H5 可探测 prefers-reduced-motion（命中直接终态）；MP 无可靠接口，靠 3s 自动揭晓 + 直接揭晓兜底 */
function prefersReducedMotion(): boolean {
    try {
        return (
            typeof window !== "undefined" &&
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        );
    } catch {
        return false;
    }
}

function readScratchRevealedToday(): boolean {
    try {
        return uni.getStorageSync(SCRATCH_STORAGE_KEY) === new Date().toDateString();
    } catch {
        return false;
    }
}

function writeScratchDayKey(): void {
    try {
        uni.setStorageSync(SCRATCH_STORAGE_KEY, new Date().toDateString());
    } catch {
        /* 静默 */
    }
}

function toBoxRect(raw: any): BoxRect | null {
    if (
        raw &&
        typeof raw.left === "number" &&
        typeof raw.top === "number" &&
        typeof raw.right === "number" &&
        typeof raw.bottom === "number"
    ) {
        return { left: raw.left, top: raw.top, right: raw.right, bottom: raw.bottom };
    }
    return null;
}

const reduceMotion = prefersReducedMotion();
// 当天已揭晓（回看）或 reduced-motion → 直接终态：无 canvas、无定时器
const scratchPhase = ref<ScratchPhase>(
    reduceMotion || readScratchRevealedToday() ? "done" : "idle",
);
const scratchCanvasVisible = ref(false);
const scratchCanvasReady = ref(false);
const scratchRect = ref<{ left: number; top: number; width: number; height: number } | null>(null);
const scratchTextHidden = computed(
    () => scratchPhase.value === "idle" || scratchPhase.value === "armed",
);
const scratchCanvasClass = computed(() => ({
    "is-preparing": !scratchCanvasReady.value,
    "is-revealed": scratchPhase.value === "revealing" || scratchPhase.value === "done",
}));
const scratchCanvasStyle = computed(() => {
    const r = scratchRect.value;
    if (!r) return {};
    return {
        left: r.left + "px",
        top: r.top + "px",
        width: r.width + "px",
        height: r.height + "px",
    };
});

let scratchMountedAt = 0;
let scratchUnmounted = false;
let scratchMeasuring = false;
let armTimer: ReturnType<typeof setTimeout> | null = null;
let measureTimer: ReturnType<typeof setTimeout> | null = null;
let initTimer: ReturnType<typeof setTimeout> | null = null;
let rectTimer: ReturnType<typeof setTimeout> | null = null;
let scratchAutoTimer: ReturnType<typeof setTimeout> | null = null;
let revealTimer: ReturnType<typeof setTimeout> | null = null;

// canvas 运行时状态（普通变量，不参与响应式）
let scratchCtx: CanvasRenderingContext2D | null = null;
let scratchGrid: Uint8Array | null = null;
let scratchGridCols = 0;
let scratchGridRows = 0;
let scratchGridMarked = 0;
let scratchGridTotal = 0;
let scratchHotspot: { x: number; y: number; w: number; h: number } | null = null;
let scratchClientRect: BoxRect | null = null;
let scratchStrokeActive = false;
let scratchLastPoint: { x: number; y: number } | null = null;
let scratchPendingPoint: { x: number; y: number } | null = null;
let scratchRafId: number | null = null;
let scratchSession = 0;

// rAF 跨端兜底：优先全局 requestAnimationFrame，缺失则回退 setTimeout
function sRaf(cb: () => void): number {
    if (typeof requestAnimationFrame === "function") {
        return requestAnimationFrame(() => cb());
    }
    return setTimeout(cb, 16) as unknown as number;
}

function sCaf(id: number): void {
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(id);
    else clearTimeout(id);
}

function clearScratchTimers(): void {
    if (armTimer !== null) {
        clearTimeout(armTimer);
        armTimer = null;
    }
    if (measureTimer !== null) {
        clearTimeout(measureTimer);
        measureTimer = null;
    }
    if (initTimer !== null) {
        clearTimeout(initTimer);
        initTimer = null;
    }
    if (rectTimer !== null) {
        clearTimeout(rectTimer);
        rectTimer = null;
    }
    if (scratchAutoTimer !== null) {
        clearTimeout(scratchAutoTimer);
        scratchAutoTimer = null;
    }
    if (revealTimer !== null) {
        clearTimeout(revealTimer);
        revealTimer = null;
    }
    if (scratchRafId !== null) {
        sCaf(scratchRafId);
        scratchRafId = null;
    }
}

function releaseScratchCanvas(): void {
    scratchCtx = null;
    scratchGrid = null;
    scratchGridCols = 0;
    scratchGridRows = 0;
    scratchGridMarked = 0;
    scratchGridTotal = 0;
    scratchHotspot = null;
    scratchClientRect = null;
    scratchStrokeActive = false;
    scratchLastPoint = null;
    scratchPendingPoint = null;
    scratchCanvasReady.value = false;
}

/** 测不到 canvas / 尺寸为 0 / 绘制异常：终态直接展示文字（不写当天键，下次仍可重试） */
function skipScratch(): void {
    scratchCanvasVisible.value = false;
    scratchRect.value = null;
    scratchPhase.value = "unavailable";
    releaseScratchCanvas();
}

/** 量 .diag-dark / 顶栏 / 浅色纸面 / 落款，用相对差抵消淡入位移 */
function measureDiagnosisRects(cb: (res: any[]) => void): void {
    let settled = false;
    const finish = (res: any[]) => {
        if (settled) return;
        settled = true;
        if (measureTimer !== null) {
            clearTimeout(measureTimer);
            measureTimer = null;
        }
        scratchMeasuring = false;
        cb(Array.isArray(res) ? res : []);
    };
    try {
        const q = uni.createSelectorQuery();
        // 复用 setup 缓存的组件作用域：测量回调里不再取组件实例
        if (guideScope) q.in(guideScope as any);
        q.select(".diag-dark").boundingClientRect();
        q.select(".diag-dark-top").boundingClientRect();
        q.select(".diag-scratch-paper").boundingClientRect();
        q.select(".diag-sign").boundingClientRect();
        q.exec((res: any) => finish(res));
        if (!settled) measureTimer = setTimeout(() => finish([]), 600);
    } catch {
        scratchMeasuring = false;
        cb([]);
    }
}

function tryArmScratch(): void {
    if (scratchUnmounted || scratchPhase.value !== "idle" || scratchMeasuring) return;
    if (diagnosisGuideVisible.value) return;
    scratchMeasuring = true;
    measureDiagnosisRects((res) => {
        if (scratchUnmounted || scratchPhase.value !== "idle") return;
        const dark = toBoxRect(res[0]);
        const topBar = toBoxRect(res[1]);
        const paper = toBoxRect(res[2]);
        const sign = toBoxRect(res[3]);
        if (!dark || !topBar || !paper || !sign) {
            skipScratch();
            return;
        }
        const pad = 6;
        let left = paper.left - pad;
        let top = paper.top - pad;
        let right = paper.right + pad;
        let bottom = paper.bottom + pad;
        left = Math.max(left, dark.left + 4);
        top = Math.max(top, topBar.bottom + 2);
        right = Math.min(right, dark.right - 4);
        bottom = Math.min(bottom, sign.top - 2);
        const width = Math.round(right - left);
        const height = Math.round(bottom - top);
        if (!(width >= 60 && height >= 24)) {
            skipScratch();
            return;
        }
        scratchRect.value = {
            left: Math.round(left - dark.left),
            top: Math.round(top - dark.top),
            width,
            height,
        };
        scratchCanvasVisible.value = true;
        nextTick(() => initScratchCanvas());
    });
}

function initScratchCanvas(): void {
    if (scratchUnmounted || scratchPhase.value !== "idle") return;
    let settled = false;
    const finish = (res: any) => {
        if (settled) return;
        settled = true;
        if (initTimer !== null) {
            clearTimeout(initTimer);
            initTimer = null;
        }
        if (scratchUnmounted || scratchPhase.value !== "idle") return;
        if (!setupScratchCanvas(res)) skipScratch();
    };
    try {
        const q = uni.createSelectorQuery();
        if (guideScope) q.in(guideScope as any);
        q.select("#diagScratchCanvas")
            .fields({ node: true, size: true }, (res: any) => finish(res))
            .exec((res: any) => finish(Array.isArray(res) ? res[0] : res));
        if (!settled) initTimer = setTimeout(() => finish(null), 600);
    } catch {
        finish(null);
    }
}

function setupScratchCanvas(res: any): boolean {
    try {
        if (!res || !res.node) return false;
        const width = Number(res.width) || 0;
        const height = Number(res.height) || 0;
        if (width <= 0 || height <= 0) return false;
        const canvas = res.node;
        let dpr = 1;
        try {
            const sys = uni.getSystemInfoSync() as any;
            dpr = Number(sys && sys.pixelRatio) || 1;
        } catch {
            dpr = 1;
        }
        dpr = Math.min(Math.max(dpr, 1), 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
        if (!ctx) return false;
        ctx.scale(dpr, dpr);
        scratchCtx = ctx;
        if (!drawScratchCover(ctx, width, height)) {
            scratchCtx = null;
            return false;
        }
        initScratchGrid(width, height);
        scratchCanvasReady.value = true;
        scratchPhase.value = "armed";
        resetScratchAutoTimer();
        return true;
    } catch {
        scratchCtx = null;
        return false;
    }
}

/** 盖布：source-over 一次性画满不透明暖色（渐变 + 斜纹 + 圆点）+ 文案 + 右下角「直接揭晓 ›」热区 */
function drawScratchCover(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
    try {
        ctx.globalCompositeOperation = "source-over";
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, "#FFD34E");
        grad.addColorStop(0.55, "#FFC73F");
        grad.addColorStop(1, "#FFB64A");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // 斜纹
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = "#FFF6EA";
        ctx.lineWidth = 6;
        for (let x = -h; x < w + h; x += 22) {
            ctx.beginPath();
            ctx.moveTo(x, h);
            ctx.lineTo(x + h, 0);
            ctx.stroke();
        }
        ctx.restore();

        // 圆点
        ctx.save();
        ctx.fillStyle = "rgba(255, 246, 234, 0.45)";
        let row = 0;
        for (let y = 12; y < h; row += 1, y += 24) {
            const offset = row % 2 === 0 ? 10 : 22;
            for (let x = offset; x < w; x += 24) {
                ctx.beginPath();
                ctx.arc(x, y, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();

        // 主文案
        const mainSize = w < 220 ? 14 : 16;
        ctx.fillStyle = "#24201F";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold " + mainSize + "px sans-serif";
        ctx.fillText("刮开看今日诊断", w / 2, h / 2 - 2);

        // 右下角「直接揭晓 ›」+ 记录 CSS px 热区
        const hint = "直接揭晓 ›";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        let hintW = 78;
        try {
            if (typeof ctx.measureText === "function") {
                const measured = ctx.measureText(hint);
                if (measured && typeof measured.width === "number" && measured.width > 0) {
                    hintW = measured.width;
                }
            }
        } catch {
            hintW = 78;
        }
        const hx = Math.max(8, w - hintW - 10);
        const hy = h - 10;
        ctx.fillStyle = "rgba(36, 32, 31, 0.72)";
        ctx.fillText(hint, hx, hy);
        ctx.strokeStyle = "rgba(36, 32, 31, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, hy + 3);
        ctx.lineTo(hx + hintW, hy + 3);
        ctx.stroke();
        scratchHotspot = { x: hx - 8, y: hy - 12, w: hintW + 16, h: 18 };
        return true;
    } catch {
        return false;
    }
}

function initScratchGrid(w: number, h: number): void {
    scratchGridCols = Math.max(1, Math.ceil(w / SCRATCH_GRID_CELL));
    scratchGridRows = Math.max(1, Math.ceil(h / SCRATCH_GRID_CELL));
    scratchGrid = new Uint8Array(scratchGridCols * scratchGridRows);
    scratchGridMarked = 0;
    scratchGridTotal = scratchGridCols * scratchGridRows;
}

/** 网格粗算进度（只标格心，不读像素）：覆盖 >= 45% → 自动全揭 */
function markScratchAt(x: number, y: number, radius: number): void {
    if (!scratchGrid || scratchPhase.value !== "armed") return;
    const cell = SCRATCH_GRID_CELL;
    const c0 = Math.max(0, Math.floor((x - radius) / cell));
    const c1 = Math.min(scratchGridCols - 1, Math.floor((x + radius) / cell));
    const r0 = Math.max(0, Math.floor((y - radius) / cell));
    const r1 = Math.min(scratchGridRows - 1, Math.floor((y + radius) / cell));
    const r2 = radius * radius;
    for (let r = r0; r <= r1; r += 1) {
        const cy = (r + 0.5) * cell;
        for (let c = c0; c <= c1; c += 1) {
            const idx = r * scratchGridCols + c;
            if (scratchGrid[idx]) continue;
            const cx = (c + 0.5) * cell;
            const dx = cx - x;
            const dy = cy - y;
            if (dx * dx + dy * dy <= r2) {
                scratchGrid[idx] = 1;
                scratchGridMarked += 1;
            }
        }
    }
    if (scratchGridTotal > 0 && scratchGridMarked / scratchGridTotal >= SCRATCH_REVEAL_RATIO) {
        revealScratch("user");
    }
}

function eraseScratchPoint(x: number, y: number): void {
    const ctx = scratchCtx;
    if (!ctx) return;
    const radius = SCRATCH_BRUSH_RADIUS;
    try {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } catch {
        /* 静默 */
    }
    markScratchAt(x, y, radius);
}

function eraseScratchSegment(x0: number, y0: number, x1: number, y1: number): void {
    const ctx = scratchCtx;
    if (!ctx) return;
    const radius = SCRATCH_BRUSH_RADIUS;
    try {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = radius * 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.restore();
    } catch {
        /* 静默 */
    }
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.max(1, Math.ceil(dist / (radius * 0.6)));
    for (let i = 1; i <= steps; i += 1) {
        if (scratchPhase.value !== "armed") return;
        const t = i / steps;
        markScratchAt(x0 + dx * t, y0 + dy * t, radius);
    }
}

function clearScratchAutoTimer(): void {
    if (scratchAutoTimer !== null) {
        clearTimeout(scratchAutoTimer);
        scratchAutoTimer = null;
    }
}

/** armed 后 3000ms 无任何触摸 → 自动揭晓；每次 touchstart/move/end 重置 */
function resetScratchAutoTimer(): void {
    clearScratchAutoTimer();
    if (scratchUnmounted || scratchPhase.value !== "armed") return;
    scratchAutoTimer = setTimeout(() => {
        scratchAutoTimer = null;
        revealScratch("auto");
    }, SCRATCH_AUTO_REVEAL_MS);
}

function revealScratch(source: "user" | "auto"): void {
    if (scratchPhase.value !== "armed") return;
    scratchPhase.value = "revealing";
    clearScratchAutoTimer();
    scratchStrokeActive = false;
    scratchLastPoint = null;
    scratchPendingPoint = null;
    if (scratchRafId !== null) {
        sCaf(scratchRafId);
        scratchRafId = null;
    }
    writeScratchDayKey();
    if (source === "user") {
        // 手势 / 「直接揭晓」触发才有反馈（自动兜底不响不震）
        try { uni.vibrateShort(); } catch {}
        try { sfx.whoosh(); } catch {}
    }
    if (revealTimer !== null) clearTimeout(revealTimer);
    revealTimer = setTimeout(() => {
        revealTimer = null;
        if (scratchUnmounted) return;
        scratchPhase.value = "done";
        scratchCanvasVisible.value = false;
        scratchRect.value = null;
        releaseScratchCanvas();
    }, SCRATCH_REVEAL_MS);
}

function measureScratchCanvasRect(cb: (rect: BoxRect | null) => void): void {
    let settled = false;
    const finish = (res: any) => {
        if (settled) return;
        settled = true;
        if (rectTimer !== null) {
            clearTimeout(rectTimer);
            rectTimer = null;
        }
        cb(toBoxRect(res));
    };
    try {
        const q = uni.createSelectorQuery();
        if (guideScope) q.in(guideScope as any);
        q.select("#diagScratchCanvas")
            .boundingClientRect((res: any) => finish(res))
            .exec((res: any) => finish(Array.isArray(res) ? res[0] : res));
        if (!settled) rectTimer = setTimeout(() => finish(null), 600);
    } catch {
        finish(null);
    }
}

function onScratchStart(e: any): void {
    if (scratchPhase.value !== "armed") return;
    const touch = e && e.touches && e.touches[0];
    if (!touch) return;
    resetScratchAutoTimer();
    const clientX = Number(touch.clientX);
    const clientY = Number(touch.clientY);
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
    const session = ++scratchSession;
    scratchStrokeActive = false;
    scratchLastPoint = null;
    scratchPendingPoint = null;
    measureScratchCanvasRect((rect) => {
        if (scratchUnmounted || scratchPhase.value !== "armed" || session !== scratchSession) return;
        if (!rect) return;
        scratchClientRect = rect;
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const hot = scratchHotspot;
        if (hot && x >= hot.x && x <= hot.x + hot.w && y >= hot.y && y <= hot.y + hot.h) {
            revealScratch("user");
            return;
        }
        scratchStrokeActive = true;
        scratchLastPoint = { x, y };
        eraseScratchPoint(x, y);
    });
}

function flushScratchMove(): void {
    scratchRafId = null;
    const point = scratchPendingPoint;
    scratchPendingPoint = null;
    if (!point || !scratchStrokeActive || scratchPhase.value !== "armed") return;
    const last = scratchLastPoint;
    if (last) eraseScratchSegment(last.x, last.y, point.x, point.y);
    else eraseScratchPoint(point.x, point.y);
    scratchLastPoint = point;
}

function onScratchMove(e: any): void {
    if (scratchPhase.value !== "armed") return;
    resetScratchAutoTimer();
    const touch = e && e.touches && e.touches[0];
    if (!touch) return;
    const rect = scratchClientRect;
    if (!rect || !scratchStrokeActive) return;
    const x = Number(touch.clientX) - rect.left;
    const y = Number(touch.clientY) - rect.top;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    scratchPendingPoint = { x, y };
    if (scratchRafId === null) {
        scratchRafId = sRaf(flushScratchMove);
    }
}

function onScratchEnd(): void {
    if (scratchPhase.value === "armed") resetScratchAutoTimer();
    scratchStrokeActive = false;
    scratchLastPoint = null;
    scratchPendingPoint = null;
    if (scratchRafId !== null) {
        sCaf(scratchRafId);
        scratchRafId = null;
    }
}

function scheduleArmScratch(): void {
    if (scratchUnmounted || scratchPhase.value !== "idle") return;
    if (diagnosisGuideVisible.value) return;
    if (armTimer !== null) return;
    const elapsed = Date.now() - scratchMountedAt;
    const wait = Math.max(0, SCRATCH_ARM_DELAY_MS - elapsed);
    if (wait <= 0) {
        tryArmScratch();
        return;
    }
    armTimer = setTimeout(() => {
        armTimer = null;
        tryArmScratch();
    }, wait);
}

watch(diagnosisGuideVisible, (visible) => {
    if (!visible) scheduleArmScratch();
});

onMounted(() => {
    scratchMountedAt = Date.now();
    nextTick(() => {
        if (hasSeenGuide(DIAGNOSIS_GUIDE_KEY)) {
            scheduleArmScratch();
            return;
        }
        diagnosisGuideVisible.value = true;
    });
});

onBeforeUnmount(() => {
    scratchUnmounted = true;
    clearScratchTimers();
    // 用户没刮就点走了（还停在 idle / armed）：写当天键，下次进入直出
    if (scratchPhase.value === "idle" || scratchPhase.value === "armed") {
        writeScratchDayKey();
    }
    scratchCanvasVisible.value = false;
    releaseScratchCanvas();
});
</script>

<style scoped>
.diag-screen {
    padding: 20rpx 28rpx 80rpx;
    box-sizing: border-box;
    position: relative;
    z-index: 2;
}

/* ── 顶部深色诊断卡 ── */
.diag-dark {
    position: relative;
    background: #262120;
    border-radius: 32rpx;
    padding: 28rpx 30rpx 26rpx;
    box-shadow: 6rpx 8rpx 0 rgba(36, 32, 31, 0.16);
    box-sizing: border-box;
}
.diag-dark-top {
    position: relative;
    z-index: 3;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
}
.diag-pill {
    display: inline-flex;
    align-items: center;
    padding: 6rpx 22rpx;
    background: #ff7a6e;
    border-radius: 12rpx;
}
.diag-pill-text {
    font-size: 22rpx;
    font-weight: 800;
    color: #2b1512;
    letter-spacing: 2rpx;
}
.diag-tools {
    display: flex;
    align-items: center;
    gap: 10rpx;
}
.diag-release {
    display: inline-flex;
    align-items: center;
    gap: 2rpx;
    padding: 6rpx 16rpx;
    border: 2rpx solid rgba(255, 246, 234, 0.3);
    border-radius: 999rpx;
    color: #ffd34e;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
}
.diag-release-arrow {
    font-size: 26rpx;
    line-height: 1;
}
.diag-share {
    width: 44rpx;
    height: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2rpx solid rgba(255, 246, 234, 0.3);
    border-radius: 50%;
    color: #fff6ea;
}
.diag-share-icon {
    font-size: 24rpx;
    font-weight: 800;
    line-height: 1;
}
.diag-tool--pressed {
    opacity: 0.6;
}
/* 浅色纸面：承载诊断正文，刮开/揭晓/回看都是浅底深字（深色其余部分保持原样） */
.diag-scratch-paper {
    position: relative;
    z-index: 1;
    margin-top: 22rpx;
    padding: 26rpx 24rpx;
    background: #fff6ea;
    border-radius: 24rpx;
    box-sizing: border-box;
    box-shadow: inset 0 0 0 2rpx rgba(36, 32, 31, 0.06);
}
.diag-quote {
    display: block;
    margin-top: 0;
    font-size: 40rpx;
    font-weight: 900;
    line-height: 1.5;
    letter-spacing: 1rpx;
    color: #24201f;
    transition: opacity 0.22s ease;
}
.diag-roast {
    display: block;
    margin-top: 14rpx;
    font-size: 24rpx;
    font-weight: 500;
    line-height: 1.65;
    color: rgba(36, 32, 31, 0.68);
    transition: opacity 0.22s ease;
}
.diag-scratch-text--hidden {
    opacity: 0;
}
.diag-sign {
    position: relative;
    z-index: 3;
    display: block;
    margin-top: 18rpx;
    text-align: right;
    font-size: 22rpx;
    font-weight: 600;
    color: rgba(255, 246, 234, 0.75);
    letter-spacing: 1rpx;
}

/* 刮刮乐盖布 canvas：绝对定位盖住浅色纸面（位置/尺寸运行时量取，圆角同纸面） */
.diag-scratch-canvas {
    position: absolute;
    z-index: 2;
    display: block;
    border-radius: 24rpx;
    touch-action: none;
    opacity: 1;
    transition: opacity 0.3s ease;
}
.diag-scratch-canvas.is-preparing {
    visibility: hidden;
}
.diag-scratch-canvas.is-revealed {
    opacity: 0;
    pointer-events: none;
}

/* ── 奶油白大卡 ── */
.diag-card {
    position: relative;
    margin-top: 20rpx;
    background: #fffdf7;
    border: 2rpx solid rgba(36, 32, 31, 0.08);
    border-radius: 36rpx;
    padding: 36rpx 22rpx 32rpx;
    box-shadow: 0 8rpx 0 rgba(234, 215, 183, 0.55);
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
}

/* 手绘感诊断印章（切图自带倾斜/底色/硬阴影，容器保持 164rpx 盒子不改总高） */
.diag-stamp {
    width: 164rpx;
    height: 164rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    flex-shrink: 0;
}
.diag-stamp-img {
    width: 190rpx;
    height: 190rpx;
    display: block;
    flex-shrink: 0;
}

.diag-days {
    display: flex;
    align-items: baseline;
    justify-content: center;
    margin-top: 18rpx;
    line-height: 1;
}
.diag-days-num {
    font-size: 112rpx;
    font-weight: 900;
    color: #24201f;
    line-height: 0.95;
}
.diag-days-unit {
    margin-left: 10rpx;
    font-size: 46rpx;
    font-weight: 800;
    color: #24201f;
}
.diag-days-desc {
    margin-top: 18rpx;
    font-size: 28rpx;
    font-weight: 600;
    color: #4a423c;
    letter-spacing: 1rpx;
}
.diag-days-red {
    color: #ff6659;
    font-weight: 900;
}
.diag-date {
    margin-top: 8rpx;
    font-size: 24rpx;
    font-weight: 500;
    color: #9a8e82;
    letter-spacing: 1rpx;
}

.diag-level-pill {
    margin-top: 26rpx;
    padding: 8rpx 44rpx;
    background: #ffb8c8;
    border-radius: 999rpx;
}
.diag-level-pill-text {
    font-size: 24rpx;
    font-weight: 800;
    color: #24201f;
    letter-spacing: 2rpx;
}

.diag-levels {
    width: 100%;
    display: flex;
    gap: 12rpx;
    margin-top: 20rpx;
}
.diag-level {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20rpx 6rpx 16rpx;
    background: #fff8ec;
    border: 2rpx solid rgba(36, 32, 31, 0.14);
    border-radius: 20rpx;
    box-sizing: border-box;
    transition:
        background-color 0.2s ease,
        box-shadow 0.2s ease;
}
.diag-level.is-today {
    background: #fff1c2;
    border: 3rpx solid #24201f;
    box-shadow: 4rpx 4rpx 0 #ffd34e;
}
.diag-level-icon {
    width: 60rpx;
    height: 60rpx;
}
.diag-level-icon--bed {
    width: 70rpx;
    height: 60rpx;
}
.diag-level-icon--rainbow {
    width: 74rpx;
    height: 56rpx;
}
.diag-level-name {
    margin-top: 8rpx;
    font-size: 24rpx;
    font-weight: 800;
    color: #24201f;
    white-space: nowrap;
}
.diag-level-days {
    margin-top: 2rpx;
    font-size: 22rpx;
    font-weight: 500;
    color: #9a8e82;
}

/* 黑底黄边白字胶囊按钮：知道了 › */
.diag-know {
    margin-top: 32rpx;
    width: 76%;
    height: 88rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
    background: #24201f;
    border: 4rpx solid #ffd34e;
    border-radius: 999rpx;
    box-shadow:
        0 8rpx 0 rgba(36, 32, 31, 0.22),
        inset 0 -4rpx 0 rgba(255, 211, 78, 0.28);
    box-sizing: border-box;
}
.diag-know--pressed {
    transform: translate(2rpx, 4rpx);
    box-shadow:
        0 4rpx 0 rgba(36, 32, 31, 0.22),
        inset 0 -4rpx 0 rgba(255, 211, 78, 0.28);
}
.diag-know-text {
    font-size: 32rpx;
    font-weight: 900;
    color: #fff6ea;
    letter-spacing: 2rpx;
}
.diag-know-arrow {
    font-size: 40rpx;
    font-weight: 900;
    color: #ffd34e;
    line-height: 1;
}

/* 今日已打卡 · 连续 N 天 */
.diag-today-line {
    margin: 26rpx 0 18rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12rpx;
}
.diag-line-seg {
    width: 34rpx;
    height: 4rpx;
    background: #ff6659;
    border-radius: 999rpx;
}
.diag-today-text {
    font-size: 22rpx;
    font-weight: 700;
    color: #ff6659;
    letter-spacing: 1rpx;
}

/* 白色胶囊：订阅每日打卡提醒 */
.diag-subscribe {
    margin: 0 auto;
    width: 64%;
    height: 78rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    background: #fffdf8;
    border: 3rpx solid rgba(36, 32, 31, 0.18);
    border-radius: 999rpx;
    box-shadow: 0 6rpx 0 rgba(36, 32, 31, 0.08);
    box-sizing: border-box;
}
.diag-subscribe--pressed {
    transform: translate(2rpx, 3rpx);
    box-shadow: 0 2rpx 0 rgba(36, 32, 31, 0.08);
}
.diag-bell {
    font-size: 26rpx;
    line-height: 1;
}
.diag-subscribe-text {
    font-size: 26rpx;
    font-weight: 700;
    color: #24201f;
    letter-spacing: 1rpx;
}

.animate-fade {
    animation: diagFadeIn 0.35s ease forwards;
}
@keyframes diagFadeIn {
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
    .diag-screen.animate-fade {
        animation: none !important;
    }
    .diag-quote,
    .diag-roast,
    .diag-scratch-canvas {
        transition: none !important;
    }
}
</style>
