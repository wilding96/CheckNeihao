<template>
    <view class="poster-wrap">
        <view
            v-if="saving"
            class="poster-saving-mask"
            @touchmove.stop.prevent
            @click.stop
        >
            <view class="poster-saving-box">
                <view class="poster-saving-spin"></view>
                <text class="poster-saving-text">正在生成海报…</text>
                <text class="poster-saving-sub">印刷装帧中 · 请稍候</text>
            </view>
        </view>
        <view class="poster">
            <!-- 上下撕票齿（纯 radial-gradient，零图片） -->
            <view class="poster-teeth poster-teeth--top"></view>
            <view class="poster-teeth poster-teeth--bottom"></view>

            <!-- 噪点颗粒层 -->
            <view class="poster-noise"></view>

            <!-- 右上角朱砂印章：已阅 / RELEASED -->
            <view class="poster-stamp" aria-hidden="true">
                <text class="poster-stamp-cn">已阅</text>
                <text class="poster-stamp-en">RELEASED</text>
            </view>

            <!-- 彩纸层 -->
            <view class="confetti-layer">
                <text
                    v-for="(e, i) in confettiParticles"
                    :key="i"
                    class="confetti-p"
                    :class="'c' + ((i % 9) + 1)"
                    :style="{
                        fontSize: e.size + 'rpx',
                        left: e.left + '%',
                        animationDelay: e.delay + 's',
                    }"
                >
                    {{ e.char }}
                </text>
            </view>

            <!-- 小票抬头 -->
            <view class="receipt-head">
                <text class="receipt-head-title">内耗实验室</text>
                <text class="receipt-head-sub">NEI HAO LAB · 情绪回收小票</text>
                <text class="receipt-head-no">{{ ticketNo }}</text>
            </view>

            <view class="receipt-rule"></view>

            <!-- 确诊人格（保留诊断信息） -->
            <view v-if="personaName" class="receipt-persona">
                <text class="receipt-persona-label">确诊人格</text>
                <text class="receipt-persona-name">「{{ personaName }}」</text>
            </view>

            <!-- 治愈主文 -->
            <text v-if="personaPrescription" class="poster-rx-label">今日处方</text>
            <text class="poster-text">{{ displayMessage }}</text>

            <!-- 宠物（戳一戳互动） -->
            <view
                class="poster-pet is-interactive"
                :style="petBgStyle"
                @click="triggerPetAction()"
            >
                <view class="pet-motion" :class="'action-' + activeAction">
                    <image
                        :src="petSvg"
                        mode="aspectFit"
                        class="poster-pet-img"
                    />
                    <view v-if="actionParticles.length" class="pet-action-effects">
                        <text
                            v-for="(particle, i) in actionParticles"
                            :key="actionParticleKey + '-' + i"
                            class="pet-particle"
                            :style="particle.style"
                        >{{ particle.char }}</text>
                    </view>
                </view>
                <text class="pet-action-label">
                    {{ currentActionLabel }}
                </text>
            </view>

            <!-- 底部伪条形码 + 编号 -->
            <view class="receipt-barcode"></view>
            <text class="receipt-serial">{{ ticketNo }}</text>

            <!-- 底部：二维码(左下) -->
            <view class="poster-footer">
                <view class="poster-qr-group">
                    <view class="poster-qr">
                        <image
                            :src="qrSrc"
                            mode="aspectFit"
                            class="poster-qr-img"
                        />
                    </view>
                    <text class="poster-hint">长按识别 · 一起测测</text>
                </view>
            </view>

            <canvas type="2d" id="posterCanvas" class="poster-canvas"></canvas>
        </view>
        <view class="poster-save" :class="{ 'is-saving': saving }" @click="savePoster">
            <text>{{ saving ? '保存中…' : '保存海报' }}</text>
        </view>

        <!-- 新手漫游引导（一次性） -->
        <GuideTour
            v-model:visible="posterGuideVisible"
            :steps="posterGuideSteps"
            storage-key="neihao_guide_release_poster_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="posterGuideVisible = false"
            @skip="posterGuideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, ref, nextTick, onBeforeUnmount, onMounted, getCurrentInstance } from "vue";
import { themeConfetti } from "@/data/release-themes";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import {
    applyPetAction,
    buildDesktopPetSvg,
    drawDesktopPetToCanvas,
    getPetAction,
    getPetActions,
    getPetPalette,
    svgToDataUrl,
    type PetAction,
    type PetVisual,
} from "@/data/desktop-pets";
import qrSrc from "@/static/erweima.jpg";
import GuideTour from "@/components/guide-tour.vue";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

const props = defineProps<{
    message: string;
    personaName?: string;
    personaPrescription?: string;
    confettiTheme?: string;
}>();

// 海报主文：有人格处方时用处方（诊断书），否则回落到随机治愈语
const displayMessage = computed(() => props.personaPrescription || props.message);

// 宠物伴侣：海报展示今日值班小队的主角
const petTeam = getDailyPetTeam();
const pet = computed<PetVisual>(() => petTeam.lead.visual);

const activeAction = ref<PetAction>("idle");
const actionParticleKey = ref(0);
const actionParticles = ref<Array<{ char: string; style: Record<string, string> }>>([]);
let actionTimer: ReturnType<typeof setTimeout> | undefined;

const actionVisual = computed<PetVisual>(() =>
    applyPetAction(pet.value, activeAction.value),
);
const petSvg = computed(() => svgToDataUrl(buildDesktopPetSvg(actionVisual.value)));
const currentActionLabel = computed(() =>
    activeAction.value === "idle" ? "轻点互动" : getPetAction(activeAction.value).label,
);

function clearPetActionTimer() {
    if (actionTimer) {
        clearTimeout(actionTimer);
        actionTimer = undefined;
    }
}

function spawnPetParticles(kind?: string) {
    actionParticles.value = [];
    if (!kind) return;

    const sets: Record<string, string[]> = {
        hearts: ["❤", "♡", "❤"],
        stars: ["✦", "✧", "★"],
        sparkles: ["✦", "✧", "·"],
        anger: ["!", "!", "•"],
        sleep: ["Z", "z", "💤"],
        mud: ["•", "·", "●"],
        scratch: ["✦", "♡", "·"],
    };
    const colors: Record<string, string> = {
        hearts: "#e65b72",
        stars: "#c08a28",
        sparkles: "#8c745c",
        anger: "#d55a3f",
        sleep: "#746f8f",
        mud: "#9a6a3e",
        scratch: "#b2784a",
    };
    const chars = sets[kind] ?? sets.sparkles;
    const count = kind === "sleep" ? 3 : 6;
    actionParticleKey.value += 1;
    actionParticles.value = Array.from({ length: count }, (_, i) => ({
        char: chars[i % chars.length],
        style: {
            left: `${36 + Math.random() * 34}%`,
            top: `${42 + Math.random() * 28}%`,
            color: colors[kind] ?? colors.sparkles,
            fontSize: `${15 + Math.floor(Math.random() * 11)}px`,
            animationDelay: `${i * 0.06}s`,
            animationDuration: `${0.9 + Math.random() * 0.45}s`,
        },
    }));
}

function triggerPetAction(action?: PetAction) {
    clearPetActionTimer();

    const available = getPetActions(pet.value.species).filter((item) => item.id !== "idle");
    const nextAction =
        action ??
        available[Math.floor(Math.random() * available.length)]?.id ??
        "happy";
    const definition = getPetAction(nextAction);
    if (definition.species && definition.species !== pet.value.species) return;

    activeAction.value = nextAction;
    spawnPetParticles(definition.effect);
    if (definition.duration > 0) {
        actionTimer = setTimeout(() => {
            activeAction.value = "idle";
            actionParticles.value = [];
            actionTimer = undefined;
        }, definition.duration);
    }
}

onBeforeUnmount(clearPetActionTimer);

function colorWithAlpha(hex: string, alpha: number): string {
    const normalized = hex.replace("#", "");
    if (normalized.length !== 6) return `rgba(235,159,39,${alpha})`;
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

// 宠物背景色：跟随当前毛色
const petBgStyle = computed(() => {
    const body = getPetPalette(pet.value).body || "#EB9F27";
    return { backgroundColor: colorWithAlpha(body, 0.14) };
});

const confettiParticles = computed(() => {
    const set =
        themeConfetti[props.confettiTheme ?? "default"] ??
        themeConfetti.default;
    return set.map((char) => ({
        char,
        size: 24 + Math.floor(Math.random() * 20),
        delay: Math.random() * 0.35,
        left: 10 + Math.floor(Math.random() * 80),
    }));
});
const instance = getCurrentInstance();
const saving = ref(false);

// ===== 新手漫游引导（一次性） =====
const POSTER_GUIDE_KEY = "neihao_guide_release_poster_v1";
const guideScope = instance ? instance.proxy : undefined;
const posterGuideVisible = ref(false);
const posterGuideSteps = computed<GuideStep[]>(() => [
    {
        target: ".poster-pet",
        text: "戳戳它，会有反应。",
    },
    {
        target: ".poster-save",
        text: "保存这一页发给朋友，或长按识别一起测测。",
    },
]);

onMounted(() => {
    nextTick(() => {
        if (hasSeenGuide(POSTER_GUIDE_KEY)) return;
        posterGuideVisible.value = true;
    });
});

// ===== 小票编号（动态日期 + 物种码 + 三位流水） =====
const SPECIES_CODE: Record<string, string> = { cat: "CAT", pig: "PIG", bear: "BEAR" };
const DAY_MS = 86400000;

function pad2(value: number): string {
    return String(value).padStart(2, "0");
}

function dayIndexOf(date: Date): number {
    return Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
    );
}

const ticketNo = computed(() => {
    const d = new Date();
    const ymd = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    const code = SPECIES_CODE[pet.value.species] ?? "CAT";
    const serial = String(dayIndexOf(d) % 1000).padStart(3, "0");
    return `NO.${ymd}-${code}-${serial}`;
});

function splitText(ctx: any, text: string, maxWidth: number): string[] {
    const lines: string[] = [];
    for (const raw of String(text).split("\n")) {
        let line = "";
        for (const ch of raw) {
            if (ctx.measureText(line + ch).width > maxWidth && line) {
                lines.push(line);
                line = ch;
            } else {
                line += ch;
            }
        }
        lines.push(line);
    }
    return lines;
}

function loadImage(canvas: any, src: string): Promise<any> {
    return new Promise((resolve, reject) => {
        const img = canvas.createImage();
        img.onload = () => resolve(img);
        img.onerror = (e: any) => reject(e);
        img.src = src;
    });
}

// ── 撕票齿：上下各一排深色半圆（与 DOM 的 radial-gradient 一致） ──
function drawReceiptTeeth(ctx: any, paperW: number, paperH: number, toothR: number) {
    ctx.fillStyle = "#24201F";
    const gap = toothR * 2;
    for (let x = toothR; x < paperW; x += gap) {
        ctx.beginPath();
        ctx.arc(x, 0, toothR, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill();
    }
    for (let x = toothR; x < paperW; x += gap) {
        ctx.beginPath();
        ctx.arc(x, paperH, toothR, Math.PI, 2 * Math.PI, false);
        ctx.closePath();
        ctx.fill();
    }
}

// ── 虚线分隔条 ──
function drawDashedRule(ctx: any, s: number, paperW: number, y: number) {
    ctx.strokeStyle = "#24201F";
    ctx.lineWidth = 2 * s;
    ctx.setLineDash([10 * s, 8 * s]);
    ctx.beginPath();
    ctx.moveTo(40 * s, y);
    ctx.lineTo(paperW - 40 * s, y);
    ctx.stroke();
    ctx.setLineDash([]);
}

// ── 伪条形码：宽度不等的竖条循环 ──
function drawBarcode(ctx: any, x: number, y: number, w: number, h: number) {
    const pattern = [4, 2, 3, 1, 4, 1, 2, 3, 1, 4, 2, 3, 1, 4, 2, 1, 3, 4, 1, 2, 4, 1, 3, 2];
    ctx.fillStyle = "#24201F";
    let bx = x;
    let i = 0;
    while (bx < x + w - 2) {
        const bw = Math.max(1, pattern[i % pattern.length]);
        ctx.fillRect(bx, y, bw, h);
        bx += bw + 2;
        i += 1;
    }
}

// ── 右上角朱砂印章 ──
function drawStamp(ctx: any, s: number, paperW: number) {
    const cx = paperW - 96 * s;
    const cy = 92 * s;
    const size = 128 * s;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-12 * Math.PI) / 180);

    ctx.strokeStyle = "#FF6659";
    ctx.lineWidth = 3 * s;
    ctx.strokeRect(-size / 2, -size / 2, size, size);

    ctx.lineWidth = 1.5 * s;
    const inset = 8 * s;
    ctx.strokeRect(-size / 2 + inset, -size / 2 + inset, size - inset * 2, size - inset * 2);

    ctx.fillStyle = "#FF6659";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 " + Math.round(40 * s) + "px sans-serif";
    ctx.fillText("已阅", 0, -8 * s);
    ctx.font = "700 " + Math.round(16 * s) + "px monospace";
    ctx.fillText("RELEASED", 0, 28 * s);

    ctx.restore();
}

async function drawPoster(ctx: any, canvas: any, W: number, H: number, visual: PetVisual) {
    const s = W / 750;
    const shadow = 8 * s;
    const paperW = W - shadow;
    const paperH = H - shadow;
    const padX = 40 * s;
    const padBottom = 48 * s;
    const toothR = 12 * s;
    const cx = paperW / 2;

    // 纸底 + 硬偏移阴影（与 App 视觉一致）
    ctx.fillStyle = "#24201F";
    ctx.fillRect(shadow, shadow, paperW, paperH);
    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, 0, paperW, paperH);

    drawReceiptTeeth(ctx, paperW, paperH, toothR);

    // 底部固定块（自下而上排）：二维码 → 编号 → 条形码
    const qrSize = 110 * s;
    const qrX = padX;
    const qrY = paperH - padBottom - qrSize;
    const serialY = qrY - 34 * s;
    const barcodeH = 60 * s;
    const barcodeY = serialY - 16 * s - barcodeH;

    ctx.textBaseline = "top";
    ctx.textAlign = "center";
    let y = 56 * s;

    ctx.fillStyle = "#24201F";
    ctx.font = "900 " + Math.round(44 * s) + "px sans-serif";
    ctx.fillText("内耗实验室", cx, y);
    y += 58 * s;

    ctx.fillStyle = "#6F645C";
    ctx.font = "700 " + Math.round(20 * s) + "px monospace";
    ctx.fillText("NEI HAO LAB · 情绪回收小票", cx, y);
    y += 32 * s;

    ctx.fillStyle = "#8B7F74";
    ctx.font = Math.round(18 * s) + "px monospace";
    ctx.fillText(ticketNo.value, cx, y);
    y += 30 * s;

    drawDashedRule(ctx, s, paperW, y);
    y += 26 * s;

    ctx.textAlign = "left";
    if (props.personaName) {
        ctx.fillStyle = "#FF6659";
        ctx.font = "900 " + Math.round(28 * s) + "px sans-serif";
        ctx.fillText("确诊人格 · 「" + props.personaName + "」", padX, y);
        y += 46 * s;
    }
    if (props.personaPrescription) {
        ctx.fillStyle = "#FF6659";
        ctx.font = "900 " + Math.round(18 * s) + "px monospace";
        ctx.fillText("今日处方", padX, y);
        y += 32 * s;
    }

    ctx.fillStyle = "#24201F";
    ctx.font = Math.round(28 * s) + "px sans-serif";
    const lineH = 46 * s;
    const textMaxW = paperW - padX * 2;
    for (const ln of splitText(ctx, displayMessage.value, textMaxW)) {
        ctx.fillText(ln, padX, y);
        y += lineH;
    }
    y += 8 * s;

    // 宠物（居中；空间不足则收缩）
    let petSize = 180 * s;
    const maxPetBottom = barcodeY - 16 * s;
    if (y + petSize > maxPetBottom) {
        petSize = Math.max(120 * s, maxPetBottom - y);
    }
    const petBg = (petBgStyle.value && petBgStyle.value.backgroundColor) || "rgba(235,159,39,0.12)";
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = petBg;
    ctx.beginPath();
    ctx.arc(cx, y + petSize / 2, petSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    try {
        const pad = 20 * s;
        drawDesktopPetToCanvas(ctx, visual, cx - petSize / 2 + pad, y + pad, petSize - pad * 2, petSize - pad * 2);
    } catch { /* 宠物绘制失败不阻断 */ }

    // 底部：条形码 + 编号 + 二维码
    drawBarcode(ctx, padX, barcodeY, paperW - padX * 2, barcodeH);

    ctx.textAlign = "center";
    ctx.fillStyle = "#24201F";
    ctx.font = "700 " + Math.round(18 * s) + "px monospace";
    ctx.fillText(ticketNo.value, cx, serialY);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(qrX, qrY, qrSize, qrSize);
    ctx.strokeStyle = "#24201F";
    ctx.lineWidth = 2 * s;
    ctx.strokeRect(qrX, qrY, qrSize, qrSize);

    try {
        const img = await loadImage(canvas, qrSrc);
        ctx.drawImage(img, qrX + 6 * s, qrY + 6 * s, qrSize - 12 * s, qrSize - 12 * s);
    } catch { /* QR 缺失不阻断 */ }

    ctx.fillStyle = "#8B7F74";
    ctx.font = Math.round(18 * s) + "px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("扫码 · 一起测测", qrX, qrY + qrSize + 10 * s);

    // 右上角朱砂印章
    drawStamp(ctx, s, paperW);
}

async function savePoster() {
    if (saving.value) return;
    saving.value = true;
    try {
        const inst = instance;
        const query = uni.createSelectorQuery() as any;
        if (inst) query.in(inst.proxy as any);

        const results: any = await new Promise((resolve, reject) => {
            query
                .select("#posterCanvas").fields({ node: true, size: true })
                .select(".poster").boundingClientRect()
                .exec((res: any) => {
                    if (res && res[0] && res[0].node && res[1] && res[1].width && res[1].height) {
                        resolve(res);
                    } else {
                        reject(new Error("poster not ready"));
                    }
                });
        });

        const canvas: any = results[0].node;
        const posterRect: any = results[1];
        const W = 750;
        const ratio = posterRect.height / posterRect.width;
        const H = Math.max(1, Math.round(W * ratio));
        canvas.width = W;
        canvas.height = H;

        const ctx = canvas.getContext("2d");
        const visualForSave: PetVisual = { ...actionVisual.value };
        await drawPoster(ctx, canvas, W, H, visualForSave);

        const tempFilePath: string = await new Promise((resolve, reject) => {
            (uni as any).canvasToTempFilePath({
                canvas,
                x: 0,
                y: 0,
                width: W,
                height: H,
                destWidth: W,
                destHeight: H,
                success: (r: any) => resolve(r.tempFilePath),
                fail: (e: any) => reject(e),
            });
        });

        await new Promise<void>((resolve, reject) => {
            uni.saveImageToPhotosAlbum({
                filePath: tempFilePath,
                success: () => resolve(),
                fail: (e: any) => reject(e),
            });
        });

        uni.showToast({ title: "已保存到相册", icon: "none" });
    } catch (e: any) {
        const msg = (e && e.errMsg) || (e && e.message) || "";
        if (msg.includes("auth") || msg.includes("authorize") || msg.includes("deny")) {
            uni.showModal({
                title: "需要授权",
                content: "请在设置中允许保存到相册",
                confirmText: "去设置",
                success: (r) => { if (r.confirm) uni.openSetting(); },
            });
        } else {
            uni.showToast({ title: "保存失败，请重试", icon: "none" });
        }
    } finally {
        saving.value = false;
    }
}
</script>

<style scoped>
.poster {
    position: relative;
    border: 3rpx solid #24201F;
    padding: 64rpx 40rpx 44rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
    background: #FFFDF8;
    overflow: hidden;
    animation: posterIn 0.5s ease;
    margin-bottom: 36rpx;
    width: 100%;
    box-sizing: border-box;
}

/* ── 撕票齿（纯 radial-gradient） ── */
.poster-teeth {
    position: absolute;
    left: 0;
    right: 0;
    height: 16rpx;
    pointer-events: none;
    z-index: 7;
    background-image: radial-gradient(
        circle at 16rpx 0,
        #24201F 16rpx,
        transparent 16.5rpx
    );
    background-size: 32rpx 16rpx;
    background-repeat: repeat-x;
}
.poster-teeth--top {
    top: 0;
}
.poster-teeth--bottom {
    bottom: 0;
    background-image: radial-gradient(
        circle at 16rpx 16rpx,
        #24201F 16rpx,
        transparent 16.5rpx
    );
}

/* ── 右上角朱砂印章 ── */
.poster-stamp {
    position: absolute;
    top: 44rpx;
    right: 36rpx;
    z-index: 8;
    width: 132rpx;
    height: 132rpx;
    border: 4rpx solid #FF6659;
    border-radius: 6rpx;
    box-shadow: inset 0 0 0 3rpx rgba(255, 102, 89, 0.28);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #FF6659;
    transform: rotate(-12deg);
    opacity: 0.92;
}
.poster-stamp-cn {
    font-size: 40rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: 6rpx;
}
.poster-stamp-en {
    margin-top: 6rpx;
    font-size: 14rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

/* ── 噪点颗粒 ── */
.poster-noise {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
    opacity: 0.5;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    background-repeat: repeat;
    background-size: 120px 120px;
    mix-blend-mode: multiply;
}

@keyframes posterIn {
    from {
        opacity: 0;
        transform: translateY(12rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* ── 小票抬头 ── */
.receipt-head {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    padding: 0 128rpx;
}
.receipt-head-title {
    font-size: 44rpx;
    font-weight: 900;
    letter-spacing: 6rpx;
    line-height: 1.1;
    color: #24201F;
}
.receipt-head-sub {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #6F645C;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}
.receipt-head-no {
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #8B7F74;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

.receipt-rule {
    height: 2rpx;
    margin: 22rpx 0 20rpx;
    background-image: repeating-linear-gradient(
        90deg,
        #24201F 0,
        #24201F 12rpx,
        transparent 12rpx,
        transparent 22rpx
    );
}

/* ── 确诊人格 ── */
.receipt-persona {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: baseline;
    gap: 12rpx;
    margin-bottom: 14rpx;
}
.receipt-persona-label {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #FF6659;
    flex-shrink: 0;
}
.receipt-persona-name {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #24201F;
}

/* ── 今日处方标签 ── */
.poster-rx-label {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #FF6659;
    display: block;
    margin-bottom: 6rpx;
    position: relative;
    z-index: 2;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

/* ── 主文案 ── */
.poster-text {
    font-size: 28rpx;
    font-weight: 400;
    line-height: 1.9;
    white-space: pre-line;
    position: relative;
    z-index: 2;
    color: #24201F;
    padding-top: 10rpx;
}

/* ── 宠物（戳一戳互动） ── */
.poster-pet {
    position: relative;
    z-index: 1;
    margin: 16rpx auto 0;
    width: 220rpx;
    height: 220rpx;
    pointer-events: none;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
}
.poster-pet.is-interactive {
    pointer-events: auto;
}
.pet-motion {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform-origin: 50% 84%;
}
.poster-pet-img {
    width: 100%;
    height: 100%;
}
.pet-action-effects {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
}
.pet-particle {
    position: absolute;
    opacity: 0;
    font-weight: 700;
    line-height: 1;
    text-shadow: 0 2rpx 8rpx rgba(255, 255, 255, 0.75);
    animation-name: petParticleRise;
    animation-timing-function: ease-out;
    animation-fill-mode: forwards;
}
.pet-action-label {
    position: absolute;
    left: 50%;
    bottom: -4rpx;
    transform: translateX(-50%);
    padding: 5rpx 13rpx;
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.82);
    color: #6F645C;
    font-size: 18rpx;
    line-height: 1.3;
    white-space: nowrap;
    pointer-events: none;
}

.pet-motion.action-idle {
    animation: petIdle 3.8s ease-in-out infinite;
}
.pet-motion.action-heart {
    animation: petHeart 1.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.pet-motion.action-happy {
    animation: petHappy 1.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.pet-motion.action-spin {
    animation: petSpin 1.1s cubic-bezier(0.3, 0.7, 0.25, 1);
}
.pet-motion.action-wave {
    animation: petWave 1.4s ease-in-out;
}
.pet-motion.action-shy {
    animation: petShy 1.5s ease-in-out;
}
.pet-motion.action-grumpy {
    animation: petGrumpy 1.1s ease-in-out;
}
.pet-motion.action-sleep {
    animation: petSleep 2.4s ease-in-out;
}
.pet-motion.action-mud_roll {
    animation: petMudRoll 1.7s cubic-bezier(0.3, 0.7, 0.25, 1);
}
.pet-motion.action-back_scratch {
    animation: petBackScratch 1.55s ease-in-out;
}

@keyframes petIdle {
    0%, 100% { transform: translateY(0) scale(1); }
    50% { transform: translateY(-3rpx) scale(1.012); }
}
@keyframes petHeart {
    0%, 100% { transform: scale(1); }
    22% { transform: scale(0.95); }
    50% { transform: scale(1.08); }
    72% { transform: scale(1.02); }
}
@keyframes petHappy {
    0%, 100% { transform: translateY(0) scale(1); }
    18% { transform: translateY(5rpx) scale(1.03, 0.94); }
    48% { transform: translateY(-28rpx) scale(0.98, 1.04); }
    72% { transform: translateY(3rpx) scale(1.04, 0.96); }
}
@keyframes petSpin {
    0% { transform: rotate(0deg) scale(1); }
    38% { transform: rotate(155deg) scale(0.88); }
    72% { transform: rotate(320deg) scale(0.92); }
    100% { transform: rotate(360deg) scale(1); }
}
@keyframes petWave {
    0%, 100% { transform: rotate(0deg) translateY(0); }
    22% { transform: rotate(-5deg) translateY(-4rpx); }
    44% { transform: rotate(5deg) translateY(0); }
    62% { transform: rotate(-4deg) translateY(-3rpx); }
    80% { transform: rotate(3deg) translateY(0); }
}
@keyframes petShy {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    26% { transform: translateY(4rpx) rotate(-4deg) scale(0.98); }
    58% { transform: translateY(1rpx) rotate(4deg) scale(0.985); }
}
@keyframes petGrumpy {
    0%, 100% { transform: translateX(0) rotate(0); }
    16% { transform: translateX(-7rpx) rotate(-1deg); }
    32% { transform: translateX(7rpx) rotate(1deg); }
    48% { transform: translateX(-5rpx) rotate(-1deg); }
    64% { transform: translateX(4rpx) rotate(1deg); }
}
@keyframes petSleep {
    0%, 100% { transform: translateY(2rpx) scale(1, 0.985); }
    50% { transform: translateY(5rpx) scale(1.012, 0.97); }
}
@keyframes petMudRoll {
    0%, 100% { transform: translate(0, 0) rotate(0) scale(1); }
    22% { transform: translate(-15rpx, 9rpx) rotate(-18deg) scale(1.02, 0.95); }
    50% { transform: translate(12rpx, 12rpx) rotate(175deg) scale(0.95, 1.02); }
    76% { transform: translate(-5rpx, 5rpx) rotate(330deg) scale(1.02, 0.96); }
}
@keyframes petBackScratch {
    0%, 100% { transform: translateX(0) rotate(0); }
    20% { transform: translateX(-17rpx) rotate(-2deg); }
    40% { transform: translateX(17rpx) rotate(2deg); }
    60% { transform: translateX(-13rpx) rotate(-1.5deg); }
    80% { transform: translateX(10rpx) rotate(1.5deg); }
}
@keyframes petParticleRise {
    0% { transform: translateY(10rpx) scale(0.7); opacity: 0; }
    18% { opacity: 0.95; }
    100% { transform: translateY(-120rpx) scale(1.08); opacity: 0; }
}

/* ── 底部伪条形码 + 编号 ── */
.receipt-barcode {
    position: relative;
    z-index: 2;
    height: 64rpx;
    margin: 20rpx 0 8rpx;
    background-image: repeating-linear-gradient(
        90deg,
        #24201F 0,
        #24201F 4rpx,
        transparent 4rpx,
        transparent 8rpx,
        #24201F 8rpx,
        #24201F 10rpx,
        transparent 10rpx,
        transparent 13rpx,
        #24201F 13rpx,
        #24201F 18rpx,
        transparent 18rpx,
        transparent 20rpx
    );
}
.receipt-serial {
    position: relative;
    z-index: 2;
    display: block;
    text-align: center;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #24201F;
    margin-bottom: 18rpx;
}

/* ── 底部：二维码 ── */
.poster-footer {
    position: relative;
    z-index: 2;
}
.poster-qr-group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6rpx;
}
.poster-qr {
    width: 120rpx;
    height: 120rpx;
    border: 2rpx solid #24201F;
    background: #FFFDF8;
    overflow: hidden;
}
.poster-qr-img {
    width: 100%;
    height: 100%;
}
.poster-hint {
    margin-left: 15rpx;
    font-size: 20rpx;
    color: #8B7F74;
    letter-spacing: 2rpx;
}

/* ── 彩纸 ── */
.confetti-layer {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 5;
}
.confetti-p {
    position: absolute;
    opacity: 0;
}
.c1 {
    animation: b1 2s ease forwards;
}
.c2 {
    animation: b2 2s ease forwards;
    animation-delay: 0.06s;
}
.c3 {
    animation: b3 2.2s ease forwards;
    animation-delay: 0.1s;
}
.c4 {
    animation: b1 2.4s ease forwards;
    animation-delay: 0.14s;
}
.c5 {
    animation: b2 2.6s ease forwards;
    animation-delay: 0.08s;
}
.c6 {
    animation: b3 2.3s ease forwards;
    animation-delay: 0.12s;
}
.c7 {
    animation: b1 2s ease forwards;
    animation-delay: 0.18s;
}
.c8 {
    animation: b2 2.5s ease forwards;
    animation-delay: 0.16s;
}
.c9 {
    animation: b3 2.1s ease forwards;
    animation-delay: 0.04s;
}

@keyframes b1 {
    0% {
        opacity: 0;
        transform: translateY(0) scale(0) rotate(0deg);
    }
    10% {
        opacity: 1;
        transform: translateY(-25px) scale(1.5) rotate(30deg);
    }
    30% {
        opacity: 0.9;
        transform: translateY(-80px) scale(1.2) rotate(120deg);
    }
    60% {
        opacity: 0.5;
        transform: translateY(-150px) scale(0.6) rotate(280deg);
    }
    100% {
        opacity: 0;
        transform: translateY(-210px) scale(0.1) rotate(420deg);
    }
}
@keyframes b2 {
    0% {
        opacity: 0;
        transform: translateY(0) scale(0) rotate(0deg);
    }
    10% {
        opacity: 1;
        transform: translateY(-25px) scale(1.5) rotate(-30deg);
    }
    30% {
        opacity: 0.9;
        transform: translateY(-80px) scale(1.2) rotate(-120deg);
    }
    60% {
        opacity: 0.5;
        transform: translateY(-150px) scale(0.6) rotate(-280deg);
    }
    100% {
        opacity: 0;
        transform: translateY(-210px) scale(0.1) rotate(-420deg);
    }
}
@keyframes b3 {
    0% {
        opacity: 0;
        transform: translateY(0) scale(0) rotate(0deg);
    }
    10% {
        opacity: 1;
        transform: translateY(-30px) scale(1.6) rotate(15deg);
    }
    30% {
        opacity: 0.9;
        transform: translateY(-90px) scale(1.3) rotate(80deg);
    }
    60% {
        opacity: 0.5;
        transform: translateY(-180px) scale(0.6) rotate(200deg);
    }
    100% {
        opacity: 0;
        transform: translateY(-250px) scale(0.1) rotate(360deg);
    }
}

/* 保存海报按钮状态 + 隐藏 canvas */
.poster-wrap { display: flex; flex-direction: column; width: 100%; }
.poster-save {
    margin-top: 4rpx;
    padding: 24rpx;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFD34E;
    color: #24201F;
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
}
.poster-save:active {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}
.poster-save.is-saving { opacity: 0.6; pointer-events: none; }
.poster-canvas { position: fixed; left: -9999px; top: 0; width: 750px; height: 1200px; }

/* 保存遮罩：印刷风边框 Loading，防误触返回 / 重复点击 */
.poster-saving-mask {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 3000;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(36, 32, 31, 0.38);
}
.poster-saving-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14rpx;
    padding: 48rpx 56rpx;
    border: 3rpx solid #24201F;
    border-radius: 20rpx;
    background: #FFFDF8;
    box-shadow: 4rpx 4rpx 0 #24201F;
}
.poster-saving-spin {
    width: 48rpx;
    height: 48rpx;
    border: 4rpx solid #24201F;
    border-top-color: transparent;
    border-radius: 50%;
    animation: posterSavingSpin 0.8s linear infinite;
}
.poster-saving-text {
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #24201F;
}
.poster-saving-sub {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #8B7F74;
}
@keyframes posterSavingSpin {
    to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
    .pet-motion,
    .pet-particle,
    .confetti-p {
        animation: none !important;
    }
}
</style>
