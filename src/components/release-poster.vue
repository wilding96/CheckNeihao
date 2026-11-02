<template>
    <view class="poster-wrap">
        <view class="poster">
        <!-- 噪点颗粒层 -->
        <view class="poster-noise"></view>

        <!-- 裁切标记（印刷四角） -->
        <view class="poster-trim poster-trim-tl"></view>
        <view class="poster-trim poster-trim-tr"></view>
        <view class="poster-trim poster-trim-bl"></view>
        <view class="poster-trim poster-trim-br"></view>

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

        <!-- 猫（右侧放大）+ 背景底色 -->
        <view
            class="poster-cat"
            :class="{ 'is-interactive': revealPhase === 'revealed' }"
            :style="catBgStyle"
            @click="triggerPetAction()"
        >
            <view class="pet-motion" :class="'action-' + activeAction">
                <!-- 宠物（普通款直接显示；稀有款揭晓后显示） -->
                <image
                    v-if="revealPhase === 'revealed'"
                    :src="catSvg"
                    mode="aspectFit"
                    class="poster-cat-img"
                    :class="{ 'is-revealed': revealPhase === 'revealed' }"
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
            <text v-if="revealPhase === 'revealed'" class="pet-action-label">
                {{ currentActionLabel }}
            </text>
            <!-- 拆盲盒：抖动 → 闪光 -->
            <view v-if="revealPhase !== 'revealed'" class="rarity-reveal">
                <view v-if="revealPhase === 'box'" class="rarity-box">
                    <text class="rarity-box-gift">🎁</text>
                    <text class="rarity-box-q">?</text>
                </view>
                <view v-if="revealPhase === 'flash'" class="rarity-flash" :class="{ 'is-rare': isShiny }"></view>
            </view>
            <!-- 稀有度标签 -->
            <view
                v-if="isShiny && revealPhase === 'revealed' && rarity"
                class="rarity-tag"
                :class="'rarity-' + rarity.toLowerCase()"
            >
                <text class="rarity-tag-label">{{ rarity }}</text>
                <text class="rarity-tag-title">{{ title }}</text>
            </view>
            <!-- 异色闪光星星（揭晓后） -->
            <view v-if="isShiny && revealPhase === 'revealed'" class="shiny-sparks">
                <text
                    v-for="(s, i) in sparkStars"
                    :key="i"
                    class="spark-star"
                    :class="'st' + ((i % 5) + 1)"
                    :style="s.style"
                >{{ s.char }}</text>
            </view>
        </view>

        <!-- 诊断书抬头（人格化） -->
        <view v-if="personaName" class="poster-head">
            <text class="poster-head-kicker">NEI HAO · 内耗诊断书</text>
            <text class="poster-head-stamp">已确诊 · 「{{ personaName }}」</text>
        </view>

        <!-- 治愈主文 -->
        <text v-if="personaPrescription" class="poster-rx-label">今日处方</text>
        <text class="poster-text">{{ displayMessage }}</text>

        <!-- 底部：二维码(左下) + 截屏保存(下方) -->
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
    </view>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount, getCurrentInstance } from "vue";
import { themeConfetti } from "@/data/release-themes";
import { useCatGenerator, svgToDataUrl } from "@/composables/use-cat-generator";
import {
    applyPetAction,
    buildDesktopPetSvg,
    drawDesktopPetToCanvas,
    getPetAction,
    getPetActions,
    getPetPalette,
    type PetAction,
    type PetVisual,
} from "@/data/desktop-pets";
import qrSrc from "@/static/erweima.jpg";

const props = defineProps<{
    message: string;
    personaName?: string;
    personaPrescription?: string;
    confettiTheme?: string;
    forceShiny?: boolean;
    forceRare?: boolean;
}>();

// 海报主文：有人格处方时用处方（诊断书），否则回落到随机治愈语
const displayMessage = computed(() => props.personaPrescription || props.message);

const { pet, genome, randomize, isShiny, rarity, title, setForceShiny } = useCatGenerator(undefined, props.forceShiny ?? false);

watch(() => props.forceShiny, (v) => {
    setForceShiny(v ?? false);
});

// ===== 拆盲盒揭示：抖动 → 闪光 → 揭晓 =====
type RevealPhase = "box" | "flash" | "revealed";
const revealPhase = ref<RevealPhase>("revealed");

function startReveal() {
    revealPhase.value = "box";
    setTimeout(() => { revealPhase.value = "flash"; }, 750);
    setTimeout(() => { revealPhase.value = "revealed"; }, 1200);
}

onMounted(() => {
    randomize();
    let forceRare = props.forceRare;
    try {
        if (uni.getStorageSync("force_rare") === "1") forceRare = true;
    } catch { /* 静默 */ }
    if (forceRare) {
        // 调试：强制 UR 稀有猫（霓虹缅因）
        genome.value = { ...genome.value, schemeIdx: 8 };
    }
    startReveal();
});

const activeAction = ref<PetAction>("idle");
const actionParticleKey = ref(0);
const actionParticles = ref<Array<{ char: string; style: Record<string, string> }>>([]);
let actionTimer: ReturnType<typeof setTimeout> | undefined;

const actionVisual = computed<PetVisual>(() =>
    applyPetAction(pet.value, activeAction.value),
);
const catSvg = computed(() => svgToDataUrl(buildDesktopPetSvg(actionVisual.value)));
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
    if (revealPhase.value !== "revealed") return;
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

// 异色闪光星星
const STAR_CHARS = ["✦", "✧", "✦", "✨", "✧", "✦", "★", "✧", "✦", "⚝", "✧", "✦"];
const STAR_POSITIONS = [
  { l: -2, t: 5 }, { l: 28, t: -2 }, { l: 58, t: 3 }, { l: 87, t: -1 },
  { l: -2, t: 28 }, { l: 94, t: 14 }, { l: -1, t: 52 }, { l: 95, t: 42 },
  { l: 4, t: 78 }, { l: 88, t: 74 }, { l: 22, t: 96 }, { l: 68, t: 95 },
];
const sparkStars = computed(() =>
  STAR_CHARS.map((ch, i) => {
    const pos = STAR_POSITIONS[i];
    const size = 12 + ((i * 5) % 10);
    const dur = (1.8 + ((i * 0.37) % 2.2)).toFixed(2);
    const del = (i * 0.19).toFixed(2);
    return {
      char: ch,
      style: {
        left: pos.l + "%",
        top: pos.t + "%",
        fontSize: size + "px",
        "--dur": dur + "s",
        "--del": del + "s",
      },
    };
  }),
);

function colorWithAlpha(hex: string, alpha: number): string {
    const normalized = hex.replace("#", "");
    if (normalized.length !== 6) return `rgba(235,159,39,${alpha})`;
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

// 宠物背景色：跟随当前毛色
const catBgStyle = computed(() => {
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

function wrapText(ctx: any, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const lines: string[] = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + i * lineHeight);
  }
}

function loadImage(canvas: any, src: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const img = canvas.createImage();
    img.onload = () => resolve(img);
    img.onerror = (e: any) => reject(e);
    img.src = src;
  });
}

function drawTrimMarks(ctx: any, s: number, w: number, h: number) {
  const len = 24 * s;
  const off = 8 * s;
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(off, off + len); ctx.lineTo(off, off); ctx.lineTo(off + len, off);
  ctx.moveTo(w - off - len, off); ctx.lineTo(w - off, off); ctx.lineTo(w - off, off + len);
  ctx.moveTo(off, h - off - len); ctx.lineTo(off, h - off); ctx.lineTo(off + len, h - off);
  ctx.moveTo(w - off - len, h - off); ctx.lineTo(w - off, h - off); ctx.lineTo(w - off, h - off - len);
  ctx.stroke();
}

async function drawPoster(ctx: any, canvas: any, W: number, H: number, visual: PetVisual) {
  const s = W / 750;
  const padX = 40 * s;
  const padTop = 64 * s;
  const padBottom = 40 * s;
  const shadow = 8 * s;

  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(shadow, shadow, W - shadow, H - shadow);

  ctx.fillStyle = "#f9f8f6";
  ctx.fillRect(0, 0, W - shadow, H - shadow);

  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 2 * s;
  ctx.strokeRect(1 * s, 1 * s, W - shadow - 2 * s, H - shadow - 2 * s);

  drawTrimMarks(ctx, s, W - shadow, H - shadow);

  ctx.textBaseline = "top";

  const catSize = 340 * s;
  const catCx = (W - shadow) - padX - catSize / 2;
  const catCy = (H - shadow) / 2;
  const catBg = (catBgStyle.value && catBgStyle.value.backgroundColor) || "rgba(235,159,39,0.12)";
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = catBg;
  ctx.beginPath();
  ctx.arc(catCx, catCy, catSize / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  try {
    const pad = 60 * s;
        drawDesktopPetToCanvas(ctx, visual, catCx - catSize / 2 + pad, catCy - catSize / 2 + pad, catSize - pad * 2, catSize - pad * 2);
    } catch { /* 宠物绘制失败不阻断 */ }

  ctx.fillStyle = "#888";
  ctx.font = "bold " + Math.round(20 * s) + "px sans-serif";
  ctx.fillText("NEI HAO · 内耗诊断书", padX, padTop);

  if (props.personaName) {
    ctx.fillStyle = "#cc4b37";
    ctx.font = "bold " + Math.round(32 * s) + "px sans-serif";
    ctx.fillText("已确诊 · 「" + props.personaName + "」", padX, padTop + 30 * s);
  }

  ctx.fillStyle = "#333";
  ctx.font = "italic " + Math.round(30 * s) + "px sans-serif";
  const textMaxW = (W - shadow) - padX - 180 * s - 20 * s;
  wrapText(ctx, displayMessage.value, padX, padTop + 96 * s, textMaxW, 44 * s);

  const qrSize = 120 * s;
  const qrX = padX;
  const qrY = (H - shadow) - padBottom - qrSize;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX, qrY, qrSize, qrSize);
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 2 * s;
  ctx.strokeRect(qrX, qrY, qrSize, qrSize);

  try {
    const img = await loadImage(canvas, qrSrc);
    ctx.drawImage(img, qrX + 6 * s, qrY + 6 * s, qrSize - 12 * s, qrSize - 12 * s);
  } catch { /* QR 缺失不阻断 */ }

  ctx.fillStyle = "#888";
  ctx.font = Math.round(20 * s) + "px sans-serif";
  ctx.fillText("扫码 · 一起测测", qrX, qrY + qrSize + 10 * s);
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
    border: 2rpx solid #1a1a1a;
    padding: 64rpx 40rpx 40rpx;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    background: #f9f8f6;
    overflow: hidden;
    animation: posterIn 0.5s ease;
    margin-bottom: 36rpx;
    width: 100%;
    box-sizing: border-box;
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

/* ── 裁切标记（印刷四角） ── */
.poster-trim {
    position: absolute;
    width: 24rpx;
    height: 24rpx;
    pointer-events: none;
    z-index: 6;
}
.poster-trim-tl { top: 8rpx; left: 8rpx; border-top: 3rpx solid #1a1a1a; border-left: 3rpx solid #1a1a1a; }
.poster-trim-tr { top: 8rpx; right: 8rpx; border-top: 3rpx solid #1a1a1a; border-right: 3rpx solid #1a1a1a; }
.poster-trim-bl { bottom: 8rpx; left: 8rpx; border-bottom: 3rpx solid #1a1a1a; border-left: 3rpx solid #1a1a1a; }
.poster-trim-br { bottom: 8rpx; right: 8rpx; border-bottom: 3rpx solid #1a1a1a; border-right: 3rpx solid #1a1a1a; }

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

/* ── 猫（右侧放大 + 半透明底色） ── */
.poster-cat {
    position: absolute;
    right: 0rpx;
    top: 50%;
    transform: translateY(-50%);
    width: 340rpx;
    height: 340rpx;
    opacity: 0.85;
    pointer-events: none;
    z-index: 1;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 60rpx;
}
.poster-cat.is-interactive {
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
.poster-cat-img {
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
    color: #806b5e;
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

/* ===== 拆盲盒揭示 ===== */
.rarity-reveal {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 4;
}
.rarity-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    animation: rarityBoxOpen 0.75s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.rarity-box-gift {
    font-size: 84rpx;
    line-height: 1;
    animation: rarityGiftBounce 0.35s ease-in-out infinite alternate;
}
.rarity-box-q {
    font-size: 44rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1;
    margin-top: 8rpx;
    animation: rarityQPulse 0.7s ease-in-out infinite;
}
.rarity-flash {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: radial-gradient(circle, #fff 0%, #f7f7f3 42%, transparent 72%);
    animation: rarityFlash 0.45s ease-out forwards;
}
.rarity-flash.is-rare {
    background: radial-gradient(circle, #fff 0%, #ffe9a8 42%, #ffb84d 66%, transparent 82%);
}
.poster-cat-img.is-revealed {
    animation: rarityReveal 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.rarity-tag {
    position: absolute;
    top: -8rpx;
    right: -8rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2rpx;
    padding: 8rpx 14rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 2rpx 2rpx 0 rgba(0, 0, 0, 0.35);
    z-index: 6;
    animation: rarityTagDrop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s both;
}
.rarity-tag-label {
    font-size: 26rpx;
    font-weight: 900;
    color: #fff;
    letter-spacing: 2rpx;
    line-height: 1;
    text-shadow: 0 1rpx 0 rgba(0, 0, 0, 0.2);
}
.rarity-tag-title {
    font-size: 18rpx;
    font-weight: 700;
    color: #1a1a1a;
    line-height: 1;
}
.rarity-sr { background: #6db1ff; }
.rarity-ssr { background: #ffb84d; }
.rarity-ur { background: #c98bff; }

@keyframes rarityBoxOpen {
    0% { transform: rotate(0deg) scale(1); opacity: 1; }
    12% { transform: rotate(-8deg) scale(1); }
    28% { transform: rotate(8deg) scale(1.04); }
    44% { transform: rotate(-6deg) scale(1.08); }
    60% { transform: rotate(4deg) scale(1.12); }
    78% { transform: rotate(0deg) scale(1.25); opacity: 1; }
    100% { transform: scale(1.45); opacity: 0; }
}
@keyframes rarityGiftBounce {
    from { transform: translateY(0); }
    to { transform: translateY(-14rpx); }
}
@keyframes rarityQPulse {
    0%, 100% { opacity: 0.35; transform: scale(1); }
    50% { opacity: 1; transform: scale(1.18); }
}
@keyframes rarityFlash {
    0% { opacity: 0; transform: scale(0.2); }
    25% { opacity: 1; transform: scale(1.5); }
    100% { opacity: 0; transform: scale(2.4); }
}
@keyframes rarityReveal {
    0% { opacity: 0; transform: scale(0.15) translateY(70rpx); }
    50% { opacity: 1; transform: scale(1.22) translateY(-18rpx); }
    72% { transform: scale(0.92) translateY(5rpx); }
    88% { transform: scale(1.04) translateY(-2rpx); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes rarityTagDrop {
    0% { opacity: 0; transform: translateY(-46rpx) scale(0.4); }
    60% { opacity: 1; transform: translateY(6rpx) scale(1.08); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
}

/* ── 诊断书抬头（人格化） ── */
.poster-head {
    position: relative;
    z-index: 2;
    margin-bottom: 20rpx;
    padding-bottom: 16rpx;
    border-bottom: 2rpx solid #1a1a1a;
    display: flex;
    flex-direction: column;
    gap: 6rpx;
    padding-right: 180rpx;
}
.poster-head-kicker {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 3rpx;
    color: #888;
}
.poster-head-stamp {
    font-size: 32rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #cc4b37;
}

/* ── 今日处方标签 ── */
.poster-rx-label {
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    color: #cc4b37;
    display: block;
    margin-bottom: 6rpx;
    position: relative;
    z-index: 2;
}

/* ── 主文案 ── */
.poster-text {
    font-size: 30rpx;
    font-weight: 400;
    line-height: 2;
    white-space: pre-line;
    position: relative;
    z-index: 2;
    color: #333;
    font-style: italic;
    padding-top: 12rpx;
    padding-right: 180rpx;
}

/* ── 底部：二维码 + 截屏保存（左下角） ── */
.poster-footer {
    margin-top: 56rpx;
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
    border: 2rpx solid #1a1a1a;
    background: #fff;
    overflow: hidden;
}
.poster-qr-img {
    width: 100%;
    height: 100%;
}
.poster-hint {
    margin-left: 15rpx;
    font-size: 20rpx;
    color: #888;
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

/* ── 异色闪光星星 ── */
.shiny-sparks {
    position: absolute;
    top: -14px;
    left: -14px;
    width: calc(100% + 28px);
    height: calc(100% + 28px);
    pointer-events: none;
    z-index: 6;
    overflow: visible;
}
.spark-star {
    position: absolute;
    opacity: 0;
    animation: sparkleTwinkle var(--dur) ease-in-out infinite;
    animation-delay: var(--del);
}
.st1 { animation: sparkleTwinkle 2s ease-in-out infinite; }
.st2 { animation: sparkleTwinkle 2.2s ease-in-out infinite; }
.st3 { animation: sparkleTwinkle 1.8s ease-in-out infinite; }
.st4 { animation: sparkleTwinkle 2.5s ease-in-out infinite; }
.st5 { animation: sparkleTwinkle 2.1s ease-in-out infinite; }
@keyframes sparkleTwinkle {
    0%, 100% { opacity: 0; transform: scale(0.2) rotate(0deg); }
    25% { opacity: 1; transform: scale(1.15) rotate(60deg); }
    50% { opacity: 0.2; transform: scale(0.6) rotate(120deg); }
    75% { opacity: 0.85; transform: scale(1.05) rotate(180deg); }
}
/* 保存海报按钮状态 + 隐藏 canvas */
.poster-wrap { display: flex; flex-direction: column; width: 100%; }
.poster-save {
    margin-top: 4rpx;
    padding: 24rpx;
    text-align: center;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    font-size: 26rpx;
    font-weight: 700;
    letter-spacing: 4rpx;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}
.poster-save:active {
    opacity: 0.85;
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
.poster-save.is-saving { opacity: 0.6; pointer-events: none; }
.poster-canvas { position: fixed; left: -9999px; top: 0; width: 750px; height: 1200px; }

@media (prefers-reduced-motion: reduce) {
    .pet-motion,
    .pet-particle,
    .rarity-box,
    .rarity-box-gift,
    .rarity-box-q,
    .rarity-flash,
    .poster-cat-img.is-revealed,
    .rarity-tag,
    .confetti-p,
    .spark-star {
        animation: none !important;
    }
}
</style>
