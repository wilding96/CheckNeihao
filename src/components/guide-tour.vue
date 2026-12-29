<template>
    <view
        v-if="active && layout && currentStep"
        ref="rootRef"
        class="guide-root"
        @click.stop
        @touchmove.stop.prevent
    >
        <!-- 聚光遮罩：4 块固定矩形围出高亮洞，位置变化走 280ms 缓动 -->
        <view class="guide-mask" :style="maskStyles.top"></view>
        <view class="guide-mask" :style="maskStyles.bottom"></view>
        <view class="guide-mask" :style="maskStyles.left"></view>
        <view class="guide-mask" :style="maskStyles.right"></view>

        <!-- 洞内透明拦截层：拦截点击 / 滑动，避免穿透到页面 -->
        <view
            class="guide-hole-guard"
            :style="holeStyle"
            @click.stop
            @touchmove.stop.prevent
        ></view>

        <!-- 暖黄呼吸高亮框 -->
        <view class="guide-ring" :style="holeStyle"></view>

        <!-- 奶油贴纸讲解气泡（每步重新入场） -->
        <view
            ref="bubbleRef"
            :key="stepIndex"
            class="guide-bubble"
            :style="bubbleStyle"
            @click.stop
        >
            <image class="guide-character" :src="character" mode="widthFix" />

            <view class="guide-head">
                <text v-if="currentStep.title" class="guide-title">{{ currentStep.title }}</text>
                <view class="guide-dots">
                    <view
                        v-for="(s, i) in steps"
                        :key="i"
                        class="guide-dot"
                        :class="{ 'guide-dot--active': i === stepIndex }"
                    ></view>
                </view>
            </view>

            <text class="guide-text">{{ currentStep.text }}</text>

            <view class="guide-actions" :class="{ 'guide-actions--last': isLastStep }">
                <view class="guide-links">
                    <text
                        class="guide-skip"
                        @click.stop="onSkip"
                    >{{ skipLabel }}</text>
                    <text
                        class="guide-ignore"
                        @click.stop="onIgnoreAll"
                    >{{ ignoreLabel }}</text>
                </view>
                <view
                    class="guide-next"
                    hover-class="guide-next--pressed"
                    :hover-stay-time="60"
                    @click.stop="onNext"
                >
                    <text class="guide-next-text">{{ isLastStep ? finishLabel : "下一步" }}</text>
                </view>
            </view>

            <view class="guide-tail" :class="tailClass" :style="tailStyle"></view>
        </view>
    </view>
</template>

<script setup lang="ts">
import {
    computed,
    getCurrentInstance,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    watch,
} from "vue";
import {
    hasSeenGuide,
    markAllGuidesIgnored,
    markGuideSeen,
    type GuideStep,
} from "@/composables/use-guide";

const props = withDefaults(
    defineProps<{
        /** 由宿主控制显示（支持 v-model:visible） */
        visible: boolean;
        /** 引导步骤列表 */
        steps: GuideStep[];
        /** 一次性进度 key，例：neihao_guide_home_v1 */
        storageKey: string;
        /** 目标节点所在组件实例的 getCurrentInstance()?.proxy */
        scope: any;
        /** 讲解员仓鼠图片 */
        character?: string;
        /** 最后一步主按钮文案 */
        finishLabel?: string;
        /** 跳过按钮文案 */
        skipLabel?: string;
        /** 不再提示按钮文案（点击后全局忽略所有引导） */
        ignoreLabel?: string;
    }>(),
    {
        character: "/static/home-art/mascot_peek.png",
        finishLabel: "知道啦",
        skipLabel: "跳过",
        ignoreLabel: "不再提示",
    },
);

const emit = defineEmits<{
    (e: "update:visible", value: boolean): void;
    (e: "finish"): void;
    (e: "skip"): void;
}>();

interface TargetRect {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
}

interface HoleBox {
    left: number;
    top: number;
    width: number;
    height: number;
}

interface BubbleBox {
    left: number;
    top: number;
    width: number;
    /** 尾巴所在边：top = 气泡在洞下方（尾巴朝上）；bottom = 气泡在洞上方（尾巴朝下） */
    side: "top" | "bottom";
    /** 尾巴中心相对气泡左边的偏移（px） */
    arrowLeft: number;
}

interface GuideLayout {
    hole: HoleBox;
    bubble: BubbleBox;
    vw: number;
    vh: number;
}

interface ViewportInfo {
    w: number;
    h: number;
    sb: number;
}

const active = ref(false);
const stepIndex = ref(0);
const layout = ref<GuideLayout | null>(null);
const rootRef = ref<any>(null);
const bubbleRef = ref<any>(null);
const selfInstance = getCurrentInstance();

/** 自动重试 / 滚动等待的定时器集合（统一可取消，不使用 setInterval） */
const pending = new Set<{ timer: ReturnType<typeof setTimeout>; resolve: (ok: boolean) => void }>();
let runToken = 0;

const currentStep = computed<GuideStep | null>(
    () => props.steps[stepIndex.value] ?? null,
);
const isLastStep = computed(
    () => stepIndex.value >= props.steps.length - 1,
);

const px = (value: number) => `${Math.round(value * 100) / 100}px`;
const rpxToPx = (rpx: number, vw: number) => (rpx * vw) / 750;

/* ===================== 定时器与取消 ===================== */

function wait(ms: number): Promise<boolean> {
    return new Promise((resolve) => {
        let entry: { timer: ReturnType<typeof setTimeout>; resolve: (ok: boolean) => void };
        const timer = setTimeout(() => {
            pending.delete(entry);
            resolve(true);
        }, ms);
        entry = { timer, resolve };
        pending.add(entry);
    });
}

function clearPending() {
    pending.forEach((entry) => {
        clearTimeout(entry.timer);
        entry.resolve(false);
    });
    pending.clear();
}

/* ===================== 视口与测量 ===================== */

function getViewport(): ViewportInfo {
    // #ifdef H5
    // H5 的 uni windowHeight 不含 DOM 版 tabBar，遮罩需要盖住整个可视视口
    try {
        if (typeof window !== "undefined") {
            const w = Number(window.innerWidth) || 0;
            const h = Number(window.innerHeight) || 0;
            if (w > 0 && h > 0) return { w, h, sb: 0 };
        }
    } catch {
        // 回落到 uni API
    }
    // #endif
    try {
        const sys: any = uni.getSystemInfoSync();
        const w = Number(sys && sys.windowWidth) || 375;
        const h = Number(sys && sys.windowHeight) || 667;
        const sb = Number(sys && sys.statusBarHeight) || 0;
        return { w, h, sb };
    } catch {
        return { w: 375, h: 667, sb: 0 };
    }
}

function normalizeRect(res: any): TargetRect | null {
    if (!res || typeof res.left !== "number" || typeof res.top !== "number") {
        return null;
    }
    const width = Number(res.width) || 0;
    const height = Number(res.height) || 0;
    if (width <= 0 && height <= 0) return null;
    const left = res.left;
    const top = res.top;
    const right = typeof res.right === "number" ? res.right : left + width;
    const bottom = typeof res.bottom === "number" ? res.bottom : top + height;
    return {
        left,
        top,
        right,
        bottom,
        width: right - left || width,
        height: bottom - top || height,
    };
}

function measureTargetByDom(target: string, scope: any): TargetRect | null {
    // #ifdef H5
    // H5 的 uni 选择器查询会扣掉原生导航栏高度，和 fixed 遮罩坐标系不一致；
    // 直接用 DOM 矩形（真实视口坐标）更准确。
    try {
        if (typeof document === "undefined") return null;
        const host: any = scope && scope.$el;
        let el: any = null;
        if (host && typeof host.querySelector === "function") {
            try {
                el = host.querySelector(target);
            } catch {
                el = null;
            }
        }
        if (!el) el = document.querySelector(target);
        if (!el || typeof el.getBoundingClientRect !== "function") return null;
        return normalizeRect(el.getBoundingClientRect());
    } catch {
        return null;
    }
    // #endif
    // #ifndef H5
    return null;
    // #endif
}

function measureTarget(target: string, scope: any): Promise<TargetRect | null> {
    // #ifdef H5
    const domRect = measureTargetByDom(target, scope);
    if (domRect) return Promise.resolve(domRect);
    // #endif
    return new Promise((resolve) => {
        let done = false;
        const finish = (res: any) => {
            if (done) return;
            done = true;
            if (!res || typeof res.left !== "number" || typeof res.top !== "number") {
                resolve(null);
                return;
            }
            const width = Number(res.width) || 0;
            const height = Number(res.height) || 0;
            if (width <= 0 && height <= 0) {
                resolve(null);
                return;
            }
            const left = res.left;
            const top = res.top;
            const right = typeof res.right === "number" ? res.right : left + width;
            const bottom = typeof res.bottom === "number" ? res.bottom : top + height;
            resolve({
                left,
                top,
                right,
                bottom,
                width: right - left || width,
                height: bottom - top || height,
            });
        };
        try {
            const query: any = scope
                ? uni.createSelectorQuery().in(scope)
                : uni.createSelectorQuery();
            query
                .select(target)
                .boundingClientRect((res: any) => finish(res))
                .exec((res: any) => {
                    if (Array.isArray(res) && res.length) finish(res[0]);
                    else finish(null);
                });
        } catch {
            finish(null);
        }
    });
}

async function getPageScrollTop(): Promise<number> {
    const fromQuery = new Promise<number>((resolve) => {
        try {
            const query: any = uni.createSelectorQuery();
            query
                .selectViewport()
                .scrollOffset((res: any) => resolve(Number(res && res.scrollTop) || 0))
                .exec((res: any) => {
                    if (Array.isArray(res) && res[0]) {
                        resolve(Number(res[0].scrollTop) || 0);
                    } else {
                        resolve(0);
                    }
                });
        } catch {
            resolve(0);
        }
    });
    // 某些端 selectViewport 不回调时兜底，避免流程卡住
    const fallback = wait(120).then(() => 0);
    return Promise.race([fromQuery, fallback]);
}

/** 重试等待目标出现（optional 立即跳过；其余每 120ms 重试，最多约 1.2s） */
async function waitForTarget(
    step: GuideStep,
    token: number,
): Promise<TargetRect | null> {
    for (let attempt = 0; attempt <= 10; attempt++) {
        const rect = await measureTarget(step.target, props.scope);
        if (token !== runToken || !active.value) return null;
        if (rect) return rect;
        if (step.optional) return null;
        if (attempt === 10) return null;
        const ok = await wait(120);
        if (!ok || token !== runToken || !active.value) return null;
    }
    return null;
}

/** 找到目标；若不在视口内，先滚动到安全位置再重测 */
async function locateTarget(
    step: GuideStep,
    token: number,
): Promise<TargetRect | null> {
    let rect = await waitForTarget(step, token);
    if (!rect || token !== runToken || !active.value) return null;

    const vp = getViewport();
    const topLimit = vp.sb + 8;
    const bottomLimit = vp.h - 24;
    if (rect.top < topLimit || rect.bottom > bottomLimit) {
        const scrollTop = await getPageScrollTop();
        if (token !== runToken || !active.value) return null;
        const targetScroll = Math.max(0, scrollTop + rect.top - (vp.sb + 80));
        try {
            uni.pageScrollTo({ scrollTop: targetScroll, duration: 240 });
        } catch {
            // 非页面环境不支持滚动时继续用当前位置
        }
        const waited = await wait(280);
        if (!waited || token !== runToken || !active.value) return null;
        const remeasured = await measureTarget(step.target, props.scope);
        if (token !== runToken || !active.value) return null;
        if (remeasured) rect = remeasured;
    }
    return rect;
}

/* ===================== 几何计算 ===================== */

/** 高目标时洞最多占可用视口高的 50%（从目标顶部起截短，不切目标顶部） */
const HOLE_MAX_RATIO = 0.5;
/** 洞超过可用视口高的 38% 视为高目标：优先截短洞让气泡留在下方 */
const HOLE_TALL_RATIO = 0.38;
/** 气泡与洞的间距（rpx）：尾巴约 16rpx、阴影 8rpx、仓鼠约 52rpx，留足 12rpx 以上净空 */
const BUBBLE_GAP_RPX = 56;
/** 气泡高度首次估算（rpx），渲染后会用实测高度再校一次 */
const BUBBLE_ESTIMATE_RPX = 320;
/**
 * 洞裁短容差（rpx，375 宽约 10px）：只为 1–10px 的细缝裁短会把高亮环下沿切进目标底，
 * 此时宁可保留完整目标、把气泡挪到上方（有空间时），不再为细缝牺牲目标底。
 */
const HOLE_TRIM_TOLERANCE_RPX = 20;

function computeHole(rect: TargetRect, vp: ViewportInfo): HoleBox {
    const pad = rpxToPx(12, vp.w);
    let left = Math.max(0, rect.left - pad);
    let top = Math.max(0, rect.top - pad);
    let right = Math.min(vp.w, rect.right + pad);
    let bottom = Math.min(vp.h, rect.bottom + pad);

    // 目标超高：洞从目标顶部起截为可用高度的 50%（仅超出 ≤ 容差时保留完整目标底）
    const available = Math.max(1, vp.h - vp.sb);
    const maxH = available * HOLE_MAX_RATIO;
    const slack = rpxToPx(HOLE_TRIM_TOLERANCE_RPX, vp.w);
    if (bottom - top > maxH + slack) {
        top = Math.max(top, vp.sb);
        bottom = Math.min(bottom, top + maxH);
    }
    if (right < left) right = left;
    if (bottom < top) bottom = top;

    return { left, top, width: right - left, height: bottom - top };
}

/**
 * 计算气泡位置；若上下都放不下，会把洞从底部收短，
 * 保证气泡（含尾巴/阴影）与洞之间保留完整 gap，不再贴底重叠。
 */
function computeBubble(
    holeInput: HoleBox,
    vp: ViewportInfo,
    bubbleH: number,
): { hole: HoleBox; bubble: BubbleBox } {
    const width = Math.max(1, Math.min(rpxToPx(620, vp.w), vp.w - rpxToPx(64, vp.w)));
    const marginX = rpxToPx(32, vp.w);
    const gap = rpxToPx(BUBBLE_GAP_RPX, vp.w);
    const topSafe = vp.sb + rpxToPx(16, vp.w);
    const bottomSafe = vp.h - rpxToPx(16, vp.w);
    const available = Math.max(1, vp.h - vp.sb);

    let hole = holeInput;
    const centerX = hole.left + hole.width / 2;

    let left = centerX - width / 2;
    const maxLeft = Math.max(marginX, vp.w - marginX - width);
    left = Math.min(Math.max(left, marginX), maxLeft);

    const belowTopFor = (h: HoleBox) => h.top + h.height + gap;
    const aboveTopFor = (h: HoleBox) => h.top - gap - bubbleH;
    const fitsBelow = (h: HoleBox) => belowTopFor(h) + bubbleH <= bottomSafe;
    const fitsAbove = (h: HoleBox) => aboveTopFor(h) >= topSafe;

    let side: "top" | "bottom" = "top";
    let top: number;

    if (fitsBelow(hole)) {
        side = "top";
        top = belowTopFor(hole);
    } else if (fitsAbove(hole)) {
        // 高目标优先保持气泡在下方：把洞下沿收到气泡顶以上（顶部保持不动）
        const allowedBottom = bottomSafe - bubbleH - gap;
        const trimmedHeight = allowedBottom - hole.top;
        const minUseful = Math.min(
            hole.height,
            Math.max(rpxToPx(160, vp.w), available * 0.35),
        );
        // 裁短量只够切掉一条细缝（≤ 容差）时不裁：保留完整洞，把气泡挪到上方，
        // 避免高亮环下沿把目标底切掉几像素
        const trimSlack = rpxToPx(HOLE_TRIM_TOLERANCE_RPX, vp.w);
        const trimAmount = hole.height - trimmedHeight;
        if (
            hole.height > available * HOLE_TALL_RATIO &&
            trimmedHeight >= minUseful &&
            trimAmount > trimSlack
        ) {
            hole = { ...hole, height: trimmedHeight };
            side = "top";
            top = belowTopFor(hole);
        } else {
            side = "bottom";
            top = aboveTopFor(hole);
        }
    } else {
        // 上下都放不下：同样把洞从底部收短后放下方，避免气泡与洞重叠
        const allowedBottom = bottomSafe - bubbleH - gap;
        const trimmedHeight = allowedBottom - hole.top;
        if (trimmedHeight > 0) {
            hole = { ...hole, height: Math.min(hole.height, trimmedHeight) };
            side = "top";
            top = belowTopFor(hole);
        } else {
            // 极端矮屏兜底：气泡贴安全边，洞收到最小高度
            const maxTop = bottomSafe - bubbleH;
            top = maxTop < topSafe ? topSafe : maxTop;
            const maxHoleBottom = top - gap;
            if (maxHoleBottom > hole.top) {
                hole = {
                    ...hole,
                    height: Math.min(hole.height, maxHoleBottom - hole.top),
                };
                side = "top";
            } else {
                hole = { ...hole, height: 0 };
                side = "bottom";
                top = Math.max(topSafe, hole.top - gap - bubbleH);
            }
        }
    }

    const maxTop = bottomSafe - bubbleH;
    top = maxTop < topSafe ? topSafe : Math.min(Math.max(top, topSafe), maxTop);

    const minArrow = rpxToPx(48, vp.w);
    const maxArrow = Math.max(minArrow, width - minArrow);
    const arrowLeft = Math.min(Math.max(centerX - left, minArrow), maxArrow);

    return {
        hole,
        bubble: { left, top, width, side, arrowLeft },
    };
}

function computeGuideLayout(
    rect: TargetRect,
    vp: ViewportInfo,
    bubbleH: number,
): GuideLayout {
    const baseHole = computeHole(rect, vp);
    const fitted = computeBubble(baseHole, vp, bubbleH);
    return {
        hole: fitted.hole,
        bubble: fitted.bubble,
        vw: vp.w,
        vh: vp.h,
    };
}

/* ===================== H5：把 fixed 根节点挪到 body，脱离祖先 transform ===================== */

function ensureOverlayOnBody() {
    // #ifdef H5
    try {
        const el: any = rootRef.value && rootRef.value.$el ? rootRef.value.$el : rootRef.value;
        if (el && typeof document !== "undefined" && el.parentNode && el.parentNode !== document.body) {
            document.body.appendChild(el);
        }
    } catch {
        // 挪动失败时保持在原位置
    }
    // #endif
}

async function measureBubbleHeight(): Promise<number> {
    // H5：直接读布局高度（offsetHeight 不受入场 scale 动画影响）
    const el: any = bubbleRef.value && bubbleRef.value.$el ? bubbleRef.value.$el : bubbleRef.value;
    if (el && typeof el.offsetHeight === "number" && el.offsetHeight > 0) {
        return el.offsetHeight;
    }
    if (selfInstance && selfInstance.proxy) {
        const rect = await measureTarget(".guide-bubble", selfInstance.proxy);
        if (rect && rect.height > 0) return rect.height;
    }
    return 0;
}

async function applyLayout(rect: TargetRect, token: number) {
    const vp = getViewport();
    const estimated = rpxToPx(BUBBLE_ESTIMATE_RPX, vp.w);
    layout.value = computeGuideLayout(rect, vp, estimated);

    await nextTick();
    if (token !== runToken || !active.value) return;
    ensureOverlayOnBody();

    const measured = await measureBubbleHeight();
    if (token !== runToken || !active.value) return;
    if (measured > 0 && layout.value) {
        layout.value = computeGuideLayout(rect, vp, measured);
    }
}

/**
 * 宿主页面常有 0.3–0.9s 的入场动画 / 图片撑开，首次测量后目标还可能位移。
 * 在头 1.2s 内补测几次（沿用可取消的 wait，不用 setInterval），目标稳定后自动对齐。
 */
async function refineLayoutWhileSettling(step: GuideStep, token: number) {
    let elapsed = 0;
    for (const at of [360, 760, 1120]) {
        const ok = await wait(at - elapsed);
        elapsed = at;
        if (!ok || token !== runToken || !active.value) return;
        if (!currentStep.value || currentStep.value.target !== step.target) return;
        const rect = await measureTarget(step.target, props.scope);
        if (!rect || token !== runToken || !active.value || !layout.value) return;
        const vp = getViewport();
        const measured = await measureBubbleHeight();
        if (token !== runToken || !active.value) return;
        const next = computeGuideLayout(
            rect,
            vp,
            measured > 0 ? measured : rpxToPx(BUBBLE_ESTIMATE_RPX, vp.w),
        );
        const cur = layout.value;
        const changed =
            Math.abs(cur.hole.left - next.hole.left) > 1 ||
            Math.abs(cur.hole.top - next.hole.top) > 1 ||
            Math.abs(cur.hole.width - next.hole.width) > 1 ||
            Math.abs(cur.hole.height - next.hole.height) > 1 ||
            Math.abs(cur.bubble.top - next.bubble.top) > 1 ||
            Math.abs(cur.bubble.left - next.bubble.left) > 1 ||
            cur.bubble.side !== next.bubble.side;
        if (!changed) continue;
        layout.value = next;
    }
}

/* ===================== 流程控制 ===================== */

async function goToStep(start: number, token: number) {
    if (start >= props.steps.length) {
        finishWithoutTarget();
        return;
    }
    for (let i = start; i < props.steps.length; i++) {
        const step = props.steps[i];
        if (!step) continue;
        const rect = await locateTarget(step, token);
        if (token !== runToken || !active.value) return;
        if (rect) {
            stepIndex.value = i;
            await applyLayout(rect, token);
            if (token === runToken && active.value) {
                void refineLayoutWhileSettling(step, token);
            }
            return;
        }
    }
    if (token !== runToken || !active.value) return;
    finishWithoutTarget();
}

function startTour() {
    if (active.value) return;
    if (hasSeenGuide(props.storageKey)) {
        emit("update:visible", false);
        return;
    }
    if (!props.steps || props.steps.length === 0) {
        markGuideSeen(props.storageKey);
        emit("update:visible", false);
        return;
    }
    active.value = true;
    stepIndex.value = 0;
    layout.value = null;
    const token = ++runToken;
    nextTick(() => {
        if (token === runToken && active.value) {
            goToStep(0, token);
        }
    });
}

function stopTour() {
    active.value = false;
    layout.value = null;
    clearPending();
    runToken++;
}

/** 全部步骤都找不到可用目标：关闭并写 key，避免每次进来空跑 */
function finishWithoutTarget() {
    markGuideSeen(props.storageKey);
    active.value = false;
    layout.value = null;
    clearPending();
    runToken++;
    emit("update:visible", false);
}

function onNext() {
    if (!active.value) return;
    if (isLastStep.value) {
        markGuideSeen(props.storageKey);
        active.value = false;
        layout.value = null;
        clearPending();
        runToken++;
        emit("update:visible", false);
        emit("finish");
        return;
    }
    clearPending();
    const token = ++runToken;
    goToStep(stepIndex.value + 1, token);
}

/** 用户主动关闭引导（跳过 / 不再提示）：写当前 key，按现有收尾流程关闭并通知宿主 */
function closeByUser(ignoreAll: boolean) {
    if (!active.value) return;
    if (ignoreAll) markAllGuidesIgnored();
    markGuideSeen(props.storageKey);
    active.value = false;
    layout.value = null;
    clearPending();
    runToken++;
    emit("update:visible", false);
    emit("skip");
}

function onSkip() {
    closeByUser(false);
}

/** 不再提示：全局忽略全站所有引导（neihao_guide_all_ignored_v1）+ 当前 key */
function onIgnoreAll() {
    closeByUser(true);
}

/* ===================== 样式绑定 ===================== */

const maskStyles = computed(() => {
    const l = layout.value;
    if (!l) {
        return { top: {}, bottom: {}, left: {}, right: {} };
    }
    const right = l.hole.left + l.hole.width;
    const bottom = l.hole.top + l.hole.height;
    return {
        top: { left: "0px", top: "0px", width: px(l.vw), height: px(l.hole.top) },
        bottom: {
            left: "0px",
            top: px(bottom),
            width: px(l.vw),
            height: px(Math.max(0, l.vh - bottom)),
        },
        left: {
            left: "0px",
            top: px(l.hole.top),
            width: px(l.hole.left),
            height: px(l.hole.height),
        },
        right: {
            left: px(right),
            top: px(l.hole.top),
            width: px(Math.max(0, l.vw - right)),
            height: px(l.hole.height),
        },
    };
});

const holeStyle = computed(() => {
    const l = layout.value;
    if (!l) return {};
    return {
        left: px(l.hole.left),
        top: px(l.hole.top),
        width: px(l.hole.width),
        height: px(l.hole.height),
    };
});

const bubbleStyle = computed(() => {
    const l = layout.value;
    if (!l) return {};
    return {
        left: px(l.bubble.left),
        top: px(l.bubble.top),
        width: px(l.bubble.width),
    };
});

const tailClass = computed(() =>
    layout.value && layout.value.bubble.side === "bottom"
        ? "guide-tail--bottom"
        : "guide-tail--top",
);

const tailStyle = computed(() => {
    const l = layout.value;
    if (!l) return {};
    return {
        left: px(l.bubble.arrowLeft - rpxToPx(14, l.vw)),
    };
});

/* ===================== 生命周期 ===================== */

watch(
    () => props.visible,
    (visible) => {
        if (visible) startTour();
        else stopTour();
    },
);

onMounted(() => {
    if (props.visible) startTour();
});

onBeforeUnmount(() => {
    const wasActive = active.value;
    active.value = false;
    layout.value = null;
    clearPending();
    runToken++;
    // 卸载/中途离开不写 key，只同步关闭
    if (wasActive) emit("update:visible", false);
});
</script>

<style scoped>
.guide-root {
    position: fixed;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 2000;
    overflow: hidden;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* ===== 聚光遮罩（4 块固定矩形） ===== */
.guide-mask {
    position: fixed;
    background: rgba(20, 16, 14, 0.62);
    pointer-events: none;
    transition:
        top 280ms cubic-bezier(0.22, 1, 0.36, 1),
        left 280ms cubic-bezier(0.22, 1, 0.36, 1),
        width 280ms cubic-bezier(0.22, 1, 0.36, 1),
        height 280ms cubic-bezier(0.22, 1, 0.36, 1);
    animation: guide-mask-in 180ms ease-out both;
}
@keyframes guide-mask-in {
    from {
        opacity: 0;
    }
    to {
        opacity: 1;
    }
}

/* 洞内透明拦截层：阻止点击/滑动穿透 */
.guide-hole-guard {
    position: fixed;
    background: transparent;
}

/* ===== 暖黄呼吸高亮框 ===== */
.guide-ring {
    position: fixed;
    box-sizing: border-box;
    border: 4rpx solid #FFD34E;
    border-radius: 24rpx;
    pointer-events: none;
    transition:
        top 280ms cubic-bezier(0.22, 1, 0.36, 1),
        left 280ms cubic-bezier(0.22, 1, 0.36, 1),
        width 280ms cubic-bezier(0.22, 1, 0.36, 1),
        height 280ms cubic-bezier(0.22, 1, 0.36, 1);
    animation: guide-ring-pulse 1.8s ease-out infinite;
}
@keyframes guide-ring-pulse {
    0% {
        box-shadow: 0 0 0 0 rgba(255, 211, 78, 0.55);
    }
    100% {
        box-shadow: 0 0 0 16rpx rgba(255, 211, 78, 0);
    }
}

/* ===== 奶油贴纸讲解气泡 ===== */
.guide-bubble {
    position: fixed;
    box-sizing: border-box;
    background: #FFFDF8;
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    padding: 28rpx 28rpx 24rpx;
    transform: rotate(-1.2deg);
    animation: guide-bubble-in 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes guide-bubble-in {
    from {
        opacity: 0;
        transform: translateY(16rpx) scale(0.94) rotate(-1.2deg);
    }
    to {
        opacity: 1;
        transform: translateY(0) scale(1) rotate(-1.2deg);
    }
}

.guide-character {
    position: absolute;
    top: -52rpx;
    left: -12rpx;
    width: 132rpx;
    height: auto;
    display: block;
    z-index: 2;
    pointer-events: none;
    filter: drop-shadow(0 4rpx 4rpx rgba(36, 32, 31, 0.22));
}

.guide-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
    min-height: 32rpx;
    margin-bottom: 12rpx;
    padding-left: 150rpx;
}
.guide-title {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    font-weight: 900;
    color: #24201F;
    line-height: 1.3;
}

.guide-dots {
    display: flex;
    align-items: center;
    gap: 10rpx;
    flex-shrink: 0;
    margin-left: auto;
}
.guide-dot {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
    background: #D9CDBD;
    transition: width 200ms ease, background-color 200ms ease;
}
.guide-dot--active {
    width: 24rpx;
    height: 12rpx;
    border-radius: 999rpx;
    background: #FFD34E;
    border: 3rpx solid #24201F;
    box-sizing: border-box;
}

.guide-text {
    display: block;
    font-size: 26rpx;
    line-height: 1.55;
    font-weight: 500;
    color: #4A3F36;
}

.guide-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 16rpx;
    margin-top: 24rpx;
}
/* item 87：最后一步同样「左：跳过 / 不再提示，右：知道啦」，不再单独右对齐 */
.guide-actions--last {
    justify-content: space-between;
}
.guide-links {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    flex-shrink: 0;
    gap: 4rpx;
    min-width: 0;
}
.guide-skip,
.guide-ignore {
    font-size: 24rpx;
    font-weight: 700;
    color: #7A6552;
    line-height: 1.2;
    padding: 18rpx 18rpx;
    white-space: nowrap;
}
.guide-next {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    height: 72rpx;
    padding: 0 36rpx;
    box-sizing: border-box;
    background: #FFD34E;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
    transition: transform 120ms ease, box-shadow 120ms ease;
}
.guide-next-text {
    font-size: 26rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
    white-space: nowrap;
}
.guide-next--pressed {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}

/* ===== 气泡尾巴（28rpx 方块旋转 45°） ===== */
.guide-tail {
    position: absolute;
    width: 28rpx;
    height: 28rpx;
    box-sizing: border-box;
    background: #FFFDF8;
    transform: rotate(45deg);
    z-index: 1;
}
.guide-tail--top {
    top: -18rpx;
    border-top: 4rpx solid #24201F;
    border-left: 4rpx solid #24201F;
}
.guide-tail--bottom {
    bottom: -18rpx;
    border-bottom: 4rpx solid #24201F;
    border-right: 4rpx solid #24201F;
}

@media (prefers-reduced-motion: reduce) {
    .guide-mask,
    .guide-ring,
    .guide-bubble,
    .guide-dot {
        animation: none !important;
        transition: none !important;
    }
}
</style>
