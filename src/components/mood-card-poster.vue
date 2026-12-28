<template>
    <view class="mcp-root">
        <canvas
            type="2d"
            id="moodCardPosterCanvas"
            class="mood-card-poster-canvas"
        ></canvas>
        <view
            v-if="saving"
            class="mcp-saving"
            @touchmove.stop.prevent
            @click.stop
        >
            <view class="mcp-saving-box">
                <view class="mcp-saving-spin"></view>
                <text class="mcp-saving-text">正在生成分享图…</text>
                <text class="mcp-saving-sub">印刷装帧中 · 请稍候</text>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { getCurrentInstance, ref } from "vue";
import normalFront from "@/static/mood-cards/front-normal.jpg";
import eggFront from "@/static/mood-cards/front-egg.jpg";
import {
    MOOD_CARD_PRESCRIPTIONS,
    MOOD_CARD_SPECIES_LABEL,
    formatMoodCardEdition,
    isSecretMoodCardKind,
    parseMoodCardSequence,
    type MoodCard,
} from "@/data/mood-cards";
import {
    drawDesktopPetToCanvas,
    type PetVisual,
} from "@/data/desktop-pets";

const props = defineProps<{
    card: MoodCard | null;
}>();

const instance = getCurrentInstance();
const saving = ref(false);

function roundedRect(
    ctx: any,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
    ctx.lineTo(x + radius, y + h);
    ctx.arcTo(x, y + h, x, y + h - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
}

function loadImage(canvas: any, src: string): Promise<any> {
    return new Promise((resolve, reject) => {
        const img = canvas.createImage();
        img.onload = () => resolve(img);
        img.onerror = (e: any) => reject(e);
        img.src = src;
    });
}

function splitText(
    ctx: any,
    text: string,
    maxWidth: number,
): string[] {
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
    return lines;
}

function drawDashedLine(
    ctx: any,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color = "rgba(44, 35, 26, 0.55)",
) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
}

function drawNotch(ctx: any, x: number, y: number, r: number) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawBarcode(
    ctx: any,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
) {
    const pattern = [
        4, 2, 3, 1, 4, 1, 2, 3, 1, 4, 2, 3, 1, 4, 2, 1, 3, 4, 1, 2, 4, 1, 3, 2,
    ];
    ctx.save();
    ctx.fillStyle = color;
    let bx = x;
    let i = 0;
    while (bx < x + w - 2) {
        const bw = Math.max(1.5, pattern[i % pattern.length]);
        ctx.fillRect(bx, y, bw, h);
        bx += bw + 2.4;
        i += 1;
    }
    ctx.restore();
}

function drawKraftBackground(ctx: any, W: number, H: number) {
    ctx.fillStyle = "#c8a675";
    ctx.fillRect(0, 0, W, H);

    // 牛皮纸纤维纹理
    ctx.save();
    ctx.strokeStyle = "rgba(102, 76, 44, 0.12)";
    ctx.lineWidth = 1;
    for (let y = 12; y < H; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y + ((y / 14) % 2 === 0 ? 0 : 3));
        ctx.lineTo(W, y + ((y / 14) % 2 === 0 ? 2 : -2));
        ctx.stroke();
    }
    ctx.fillStyle = "rgba(255, 245, 225, 0.08)";
    for (let i = 0; i < 90; i += 1) {
        const x = (i * 137) % W;
        const y = (i * 271) % H;
        ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();

    // 外框
    ctx.save();
    ctx.strokeStyle = "rgba(44, 35, 26, 0.72)";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = "rgba(44, 35, 26, 0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.restore();
}

async function drawSharePoster(
    ctx: any,
    canvas: any,
    W: number,
    H: number,
    card: MoodCard,
) {
    const secret = isSecretMoodCardKind(card.kind);
    const duo = card.kind === "duo";
    const seq = parseMoodCardSequence(card.serial);
    const edition = formatMoodCardEdition(card.kind, seq);
    const dateText = card.dateKey.replace(/-/g, ".");
    const ink = "#2c231a";

    drawKraftBackground(ctx, W, H);

    // ── 顶部：今日情绪鉴定 · 日期 ──
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(44, 35, 26, 0.66)";
    ctx.font = "700 15px monospace";
    ctx.fillText("NEI HAO LAB · TRADING CARD", W / 2, 46);

    ctx.fillStyle = ink;
    ctx.font = "900 44px sans-serif";
    ctx.fillText("今日情绪鉴定", W / 2, 76);

    ctx.fillStyle = "rgba(44, 35, 26, 0.78)";
    ctx.font = "600 21px monospace";
    ctx.fillText(`${dateText} · ${edition}`, W / 2, 136);

    drawDashedLine(ctx, 44, 186, W - 44, 186);
    drawNotch(ctx, 0, 186, 15);
    drawNotch(ctx, W, 186, 15);

    // ── 透明磨砂卡砖 ──
    const sleeve = { x: 51, y: 208, w: 648, h: 852, r: 40 };
    ctx.save();
    roundedRect(ctx, sleeve.x, sleeve.y, sleeve.w, sleeve.h, sleeve.r);
    ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "rgba(44, 35, 26, 0.18)";
    ctx.lineWidth = 1;
    roundedRect(
        ctx,
        sleeve.x + 8,
        sleeve.y + 8,
        sleeve.w - 16,
        sleeve.h - 16,
        sleeve.r - 8,
    );
    ctx.stroke();
    ctx.restore();

    // 卡片落影
    const cardRect = {
        x: 75,
        y: 234,
        w: 600,
        h: 800,
        r: 26,
    };
    ctx.save();
    roundedRect(
        ctx,
        cardRect.x + 8,
        cardRect.y + 12,
        cardRect.w,
        cardRect.h,
        cardRect.r,
    );
    ctx.fillStyle = "rgba(48, 34, 20, 0.28)";
    ctx.fill();
    ctx.restore();

    // ── 卡面 ──
    ctx.save();
    roundedRect(ctx, cardRect.x, cardRect.y, cardRect.w, cardRect.h, cardRect.r);
    ctx.clip();

    const frontSrc = secret ? eggFront : normalFront;
    try {
        const img = await loadImage(canvas, frontSrc);
        ctx.drawImage(img, cardRect.x, cardRect.y, cardRect.w, cardRect.h);
    } catch {
        ctx.fillStyle = secret ? "#efe9df" : "#f5f4f0";
        ctx.fillRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h);
    }

    if (secret) {
        // 全息边缘 + 银色金属内描边
        const gradient = ctx.createLinearGradient(
            cardRect.x,
            cardRect.y,
            cardRect.x + cardRect.w,
            cardRect.y + cardRect.h,
        );
        gradient.addColorStop(0, "rgba(104, 232, 255, 0.88)");
        gradient.addColorStop(0.34, "rgba(170, 142, 255, 0.88)");
        gradient.addColorStop(0.64, "rgba(255, 146, 214, 0.88)");
        gradient.addColorStop(1, "rgba(112, 236, 214, 0.88)");
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 14;
        roundedRect(ctx, cardRect.x + 6, cardRect.y + 6, cardRect.w - 12, cardRect.h - 12, cardRect.r - 6);
        ctx.stroke();

        ctx.strokeStyle = "rgba(214, 219, 229, 0.95)";
        ctx.lineWidth = 2;
        roundedRect(ctx, cardRect.x + 20, cardRect.y + 20, cardRect.w - 40, cardRect.h - 40, 14);
        ctx.stroke();

        const glow = ctx.createRadialGradient(
            cardRect.x + cardRect.w * 0.5,
            cardRect.y + cardRect.h * 0.36,
            20,
            cardRect.x + cardRect.w * 0.5,
            cardRect.y + cardRect.h * 0.36,
            cardRect.w * 0.6,
        );
        glow.addColorStop(0, "rgba(150, 232, 255, 0.2)");
        glow.addColorStop(0.5, "rgba(196, 162, 255, 0.12)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h);
    } else {
        // 暖米白 + 版画斜线网点
        ctx.fillStyle = "rgba(245, 244, 240, 0.58)";
        ctx.fillRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h);
        ctx.save();
        ctx.strokeStyle = "rgba(70, 58, 46, 0.075)";
        ctx.lineWidth = 1.5;
        for (let offset = -cardRect.h; offset < cardRect.w; offset += 9) {
            ctx.beginPath();
            ctx.moveTo(cardRect.x + offset, cardRect.y + cardRect.h);
            ctx.lineTo(cardRect.x + offset + cardRect.h, cardRect.y);
            ctx.stroke();
        }
        ctx.fillStyle = "rgba(70, 58, 46, 0.08)";
        for (let gy = 0; gy < cardRect.h; gy += 12) {
            for (let gx = 0; gx < cardRect.w; gx += 12) {
                ctx.beginPath();
                ctx.arc(cardRect.x + gx + 3, cardRect.y + gy + 3, 1.1, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // 瑞士网格双线框
    const fx = cardRect.x + 32;
    const fy = cardRect.y + 26;
    const fw = cardRect.w - 64;
    const fh = cardRect.h - 52;
    ctx.strokeStyle = secret
        ? "rgba(70, 62, 54, 0.55)"
        : "rgba(43, 36, 30, 0.6)";
    ctx.lineWidth = 3;
    roundedRect(ctx, fx, fy, fw, fh, 12);
    ctx.stroke();
    ctx.strokeStyle = secret
        ? "rgba(214, 219, 229, 0.68)"
        : "rgba(43, 36, 30, 0.34)";
    ctx.lineWidth = 1;
    roundedRect(ctx, fx + 6, fy + 6, fw - 12, fh - 12, 8);
    ctx.stroke();

    // 四角裁切十字
    const crossColor = secret
        ? "rgba(82, 74, 66, 0.62)"
        : "rgba(43, 36, 30, 0.66)";
    const corners = [
        [fx, fy],
        [fx + fw, fy],
        [fx, fy + fh],
        [fx + fw, fy + fh],
    ];
    ctx.strokeStyle = crossColor;
    ctx.lineWidth = 2;
    for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy);
        ctx.lineTo(cx + 12, cy);
        ctx.moveTo(cx, cy - 12);
        ctx.lineTo(cx, cy + 12);
        ctx.stroke();
    }

    // 顶部限量编号
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 16px monospace";
    const editionWidth = ctx.measureText(edition).width + 44;
    const pillX = cardRect.x + cardRect.w / 2 - editionWidth / 2;
    const pillY = cardRect.y + 38;
    roundedRect(ctx, pillX, pillY, editionWidth, 38, 19);
    ctx.fillStyle = "rgba(250, 248, 242, 0.88)";
    ctx.fill();
    ctx.strokeStyle = secret
        ? "rgba(255, 102, 89, 0.5)"
        : "rgba(43, 36, 30, 0.36)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = secret ? "#FF6659" : "#3d352e";
    ctx.fillText(edition, cardRect.x + cardRect.w / 2, pillY + 20);

    // 卡面文案
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const kicker = duo ? "双宠彩蛋卡 · NEI HAO" : secret ? "彩蛋卡 · NEI HAO" : "普通卡 · NEI HAO";
    ctx.fillStyle = secret ? "#FF6659" : "#9c8f82";
    ctx.font = "700 18px sans-serif";
    ctx.fillText(kicker, cardRect.x + cardRect.w / 2, cardRect.y + 102);

    ctx.fillStyle = "#4a3f38";
    ctx.font = "800 58px sans-serif";
    ctx.fillText(card.name, cardRect.x + cardRect.w / 2, cardRect.y + 144);

    // 分隔短线
    ctx.fillStyle = secret ? "#FF6659" : "#d89b76";
    ctx.fillRect(cardRect.x + cardRect.w / 2 - 34, cardRect.y + 222, 68, 4);

    ctx.fillStyle = "#74675d";
    ctx.font = "400 27px sans-serif";
    const messageMaxWidth = cardRect.w - 140;
    const messageLines = splitText(ctx, card.message, messageMaxWidth);
    let messageY = cardRect.y + 250;
    for (const line of messageLines.slice(0, 3)) {
        ctx.fillText(line, cardRect.x + cardRect.w / 2, messageY);
        messageY += 40;
    }

    // 宠物
    const petAreaTop = messageY + 12;
    const petAreaBottom = cardRect.y + cardRect.h - 106;
    const petAreaH = Math.max(120, petAreaBottom - petAreaTop);
    const drawPet = (visual: PetVisual, size: number, centerX: number) => {
        const petH = Math.round(size * 0.92);
        const x = centerX - size / 2;
        const y = petAreaTop + (petAreaH - petH) / 2;
        ctx.save();
        drawDesktopPetToCanvas(ctx, visual, x, y, size, petH);
        ctx.restore();
    };
    if (duo && card.pet2) {
        const size = 196;
        drawPet(card.pet, size, cardRect.x + cardRect.w / 2 - size / 2 + 4);
        drawPet(card.pet2, size, cardRect.x + cardRect.w / 2 + size / 2 - 4);
    } else {
        const size = secret ? 266 : 312;
        const offset = secret ? -32 : 0;
        drawPet(card.pet, size, cardRect.x + cardRect.w / 2 + offset);
    }

    // 底部编号 + 能量 / 彩蛋章
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#8f8172";
    ctx.font = "600 18px monospace";
    ctx.fillText(card.serial, cardRect.x + 52, cardRect.y + cardRect.h - 42);

    if (!secret) {
        const cellW = 20;
        const cellH = 12;
        const cells = Math.max(1, Math.min(5, Math.ceil(card.energy / 20)));
        const startX = cardRect.x + cardRect.w - 64 - cells * (cellW + 5);
        const energyGradient = ctx.createLinearGradient(
            startX,
            0,
            cardRect.x + cardRect.w - 64,
            0,
        );
        energyGradient.addColorStop(0, "#ffc27e");
        energyGradient.addColorStop(1, "#ff8fae");
        for (let i = 0; i < 5; i += 1) {
            roundedRect(
                ctx,
                cardRect.x + cardRect.w - 64 - (5 - i) * (cellW + 5),
                cardRect.y + cardRect.h - 48,
                cellW,
                cellH,
                4,
            );
            ctx.fillStyle = i < cells ? energyGradient : "rgba(116, 103, 93, 0.16)";
            ctx.fill();
        }
        ctx.textAlign = "left";
        ctx.fillStyle = "#837466";
        ctx.font = "700 20px sans-serif";
        ctx.fillText("能量", startX - 68, cardRect.y + cardRect.h - 42);
        ctx.fillStyle = "#837466";
        ctx.font = "700 21px monospace";
        ctx.textAlign = "right";
        ctx.fillText(String(card.energy), cardRect.x + cardRect.w - 46, cardRect.y + cardRect.h - 42);
    } else {
        // 右下角彩蛋章
        const sealX = cardRect.x + cardRect.w - 112;
        const sealY = cardRect.y + cardRect.h - 112;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.strokeStyle = "rgba(255, 102, 89, 0.62)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sealX, sealY, 60, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sealX, sealY, 51, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#FF6659";
        ctx.font = "800 30px sans-serif";
        ctx.fillText("彩蛋", sealX, sealY - 10);
        ctx.font = "700 11px monospace";
        ctx.fillText(duo ? "DUO" : "SPECIAL", sealX, sealY + 22);
        ctx.restore();
    }

    // 右下角 species 圆形徽章
    const badgeX = cardRect.x + cardRect.w - 54;
    const badgeY = cardRect.y + cardRect.h - 54;
    const badgeR = 31;
    ctx.save();
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(250, 247, 239, 0.95)";
    ctx.fill();
    ctx.strokeStyle = secret
        ? "rgba(150, 164, 186, 0.9)"
        : "rgba(43, 36, 30, 0.68)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeR - 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(43, 36, 30, 0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#3d352e";
    ctx.font = "800 22px sans-serif";
    const speciesCn =
        duo && card.pet2
            ? `${MOOD_CARD_SPECIES_LABEL[card.pet.species]}${MOOD_CARD_SPECIES_LABEL[card.pet2.species]}`
            : MOOD_CARD_SPECIES_LABEL[card.pet.species];
    const speciesEn = duo ? "DUO" : card.pet.species.toUpperCase();
    ctx.fillText(speciesCn, badgeX, badgeY - 7);
    ctx.font = "700 9px monospace";
    ctx.fillStyle = "rgba(61, 53, 46, 0.72)";
    ctx.fillText(speciesEn, badgeX, badgeY + 13);
    ctx.restore();

    // 斜向反光
    ctx.save();
    const sheen = ctx.createLinearGradient(cardRect.x, cardRect.y, cardRect.x + cardRect.w, cardRect.y + cardRect.h);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.42, "rgba(255,255,255,0.14)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0.2)");
    sheen.addColorStop(0.58, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cardRect.x, cardRect.y, cardRect.w, cardRect.h);
    ctx.restore();

    ctx.restore(); // clip restore

    // 卡砖表层高光边框（透明磨砂）
    ctx.save();
    roundedRect(ctx, sleeve.x, sleeve.y, sleeve.w, sleeve.h, sleeve.r);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "rgba(44, 35, 26, 0.16)";
    ctx.lineWidth = 1;
    roundedRect(ctx, sleeve.x - 3, sleeve.y - 3, sleeve.w + 6, sleeve.h + 6, sleeve.r + 3);
    ctx.stroke();
    ctx.restore();

    // ── 票根底部存根 ──
    const stubY = 1086;
    drawDashedLine(ctx, 44, stubY, W - 44, stubY);
    drawNotch(ctx, 0, stubY, 15);
    drawNotch(ctx, W, stubY, 15);

    drawBarcode(ctx, 76, 1108, 330, 42, ink);

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = ink;
    ctx.font = "700 17px monospace";
    ctx.fillText(`NO. ${card.serial}`, 440, 1106);
    ctx.fillStyle = "rgba(44, 35, 26, 0.72)";
    ctx.font = "600 15px sans-serif";
    ctx.fillText("内耗实验室 · 情绪存根", 440, 1134);
    ctx.restore();
}

async function save(): Promise<boolean> {
    const card = props.card;
    if (!card) {
        uni.showToast({ title: "还没有可以保存的卡片", icon: "none" });
        return false;
    }
    if (saving.value) return false;
    saving.value = true;
    const W = 750;
    const H = 1180;
    try {
        const query = uni.createSelectorQuery() as any;
        if (instance) query.in(instance.proxy as any);
        const results: any = await new Promise((resolve, reject) => {
            query
                .select("#moodCardPosterCanvas")
                .fields({ node: true, size: true })
                .exec((res: any) => {
                    if (res && res[0] && res[0].node) resolve(res[0].node);
                    else reject(new Error("poster canvas not ready"));
                });
        });

        const canvas: any = results;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        await drawSharePoster(ctx, canvas, W, H, card);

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

        uni.showToast({ title: "分享图已保存到相册", icon: "none" });
        return true;
    } catch (e: any) {
        const msg = (e && e.errMsg) || (e && e.message) || "";
        if (
            msg.includes("auth") ||
            msg.includes("authorize") ||
            msg.includes("deny")
        ) {
            uni.showModal({
                title: "需要授权",
                content: "请在设置中允许保存到相册",
                confirmText: "去设置",
                success: (r) => {
                    if (r.confirm) uni.openSetting();
                },
            });
        } else {
            uni.showToast({ title: "保存失败，请重试", icon: "none" });
        }
        return false;
    } finally {
        saving.value = false;
    }
}

defineExpose({ save });
</script>

<style scoped>
.mood-card-poster-canvas {
    position: fixed;
    top: 0;
    left: -9999px;
    width: 750px;
    height: 1180px;
    pointer-events: none;
    opacity: 0;
}

/* 保存遮罩：印刷风边框 Loading，防误触返回 / 重复点击 */
.mcp-saving {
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
.mcp-saving-box {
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
.mcp-saving-spin {
    width: 48rpx;
    height: 48rpx;
    border: 4rpx solid #24201F;
    border-top-color: transparent;
    border-radius: 50%;
    animation: mcpSpin 0.8s linear infinite;
}
.mcp-saving-text {
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #24201F;
}
.mcp-saving-sub {
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #8B7F74;
}
@keyframes mcpSpin {
    to { transform: rotate(360deg); }
}
</style>
