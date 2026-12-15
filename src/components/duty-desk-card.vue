<template>
    <view class="duty-desk">
        <!-- 上下撕票齿（复古票券） -->
        <view class="duty-desk-teeth duty-desk-teeth--top" aria-hidden="true"></view>
        <view class="duty-desk-teeth duty-desk-teeth--bottom" aria-hidden="true"></view>

        <!-- 左侧存根 + 朱砂值班章 -->
        <view class="duty-desk-stub" aria-hidden="true">
            <text class="duty-desk-stub-char">值</text>
            <text class="duty-desk-stub-char">班</text>
        </view>

        <!-- 票头 -->
        <view class="duty-desk-head">
            <text class="duty-desk-issue">ISSUE NO.{{ issueNo }}</text>
            <text class="duty-desk-title">今日值班台</text>
            <text class="duty-desk-date">{{ dateLabel }}</text>
        </view>

        <view class="duty-desk-rule"></view>

        <!-- 值班主角 + 戳一戳 -->
        <view class="duty-desk-main" @click="poke">
            <view class="duty-desk-pet">
                <PetMascot
                    :visual="lead.visual"
                    variant="hero"
                    :action="activeAction"
                    :size="180"
                />
            </view>
            <view class="duty-desk-body">
                <text class="duty-desk-lead-label">今日值班 · {{ leadName }}</text>
                <text class="duty-desk-line" :key="line">{{ line }}</text>
                <view class="duty-desk-poke" :class="{ 'duty-desk-poke--combo': isCombo }">
                    <text>{{ pokeHint }}</text>
                </view>
            </view>
        </view>

        <!-- 明日值班预告 -->
        <view class="duty-desk-next">
            <text class="duty-desk-next-label">明日值班</text>
            <view class="duty-desk-next-pet">
                <PetMascot
                    :visual="nextPet.visual"
                    variant="badge"
                    :size="60"
                    :animated="false"
                />
            </view>
            <text class="duty-desk-next-name">{{ nextName }}</text>
            <text class="duty-desk-next-arrow">→</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import PetMascot from "@/components/pet-mascot.vue";
import {
    getPetAction,
    getPetActions,
    getPetCoatName,
    type PetAction,
} from "@/data/desktop-pets";
import { getDailyPetTeam } from "@/composables/use-pet-companion";

const DAY_MS = 86400000;

// 与 use-pet-companion 相同的队伍日索引（内联，避免改动共享模块）
function teamDayIndex(date: Date): number {
    return Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
    );
}

function pad2(value: number): string {
    return String(value).padStart(2, "0");
}

const team = getDailyPetTeam();
const lead = team.lead;
// 「明日值班」自己算：同一支小队按明天的日索引轮换主角，不重新抽小队
const tomorrow = new Date(Date.now() + DAY_MS);
const nextPet = team.pets[teamDayIndex(tomorrow) % team.pets.length] ?? team.pets[0];

const leadName = getPetCoatName(lead.visual.coat);
const nextName = getPetCoatName(nextPet.visual.coat);

const issueNo = (() => {
    const d = new Date();
    return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
})();

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const dateLabel = (() => {
    const d = new Date();
    return `${d.getMonth() + 1}月${d.getDate()}日 · 星期${WEEKDAYS[d.getDay()]}`;
})();

// 该物种专属动作池（剔除 idle，按顺序轮流触发）
const availableActions = getPetActions(lead.species).filter(
    (action) => action.id !== "idle",
);

const ACTION_LINES: Record<string, string> = {
    heart: "给你比个心，今天也要对自己好点。",
    happy: "状态不错，蹦两下给你助兴。",
    spin: "转晕了，扶我一下。",
    wave: "嗨，今天归我值班，有事说事。",
    shy: "别一直盯着看，怪不好意思的。",
    grumpy: "起床气还没散，先别戳。",
    sleep: "值班中，打盹不算摸鱼。",
    mud_roll: "泥坑是猪生的意义，不服来滚。",
    back_scratch: "后背痒，蹭个树再上班。",
};

const COMBO_LINES = [
    "连击 ×5，戳急眼了！",
    "连击 ×7，我要去投诉你了。",
    "连击 ×9，值班台要被你戳塌了。",
];

const activeAction = ref<PetAction>("idle");
const line = ref("戳一下，看看今天谁理你。");
const actionIndex = ref(0);
const tapCount = ref(0);

let lastTapAt = 0;
let resetTimer: ReturnType<typeof setTimeout> | null = null;
let actionTimer: ReturnType<typeof setTimeout> | null = null;

const isCombo = computed(() => tapCount.value >= 5);
const pokeHint = computed(() =>
    isCombo.value ? `连击 ×${tapCount.value}` : "戳一戳",
);

function clearTimers() {
    if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
    }
    if (actionTimer) {
        clearTimeout(actionTimer);
        actionTimer = null;
    }
}

function poke() {
    try {
        uni.vibrateShort();
    } catch {
        // 非小程序端无震动，静默
    }

    const now = Date.now();
    tapCount.value = now - lastTapAt < 1200 ? tapCount.value + 1 : 1;
    lastTapAt = now;

    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
        tapCount.value = 0;
        resetTimer = null;
    }, 1200);

    if (tapCount.value >= 5) {
        const level = Math.min(
            Math.floor((tapCount.value - 5) / 2),
            COMBO_LINES.length - 1,
        );
        line.value = COMBO_LINES[level];
        activeAction.value = "spin";
    } else if (availableActions.length) {
        const definition = availableActions[actionIndex.value % availableActions.length];
        actionIndex.value += 1;
        activeAction.value = definition.id;
        line.value = ACTION_LINES[definition.id] ?? definition.label;
    }

    if (actionTimer) clearTimeout(actionTimer);
    const duration = getPetAction(activeAction.value).duration;
    if (duration > 0) {
        actionTimer = setTimeout(() => {
            activeAction.value = "idle";
            actionTimer = null;
        }, duration);
    }
}

onBeforeUnmount(clearTimers);
</script>

<style scoped>
.duty-desk {
    position: relative;
    display: flex;
    flex-direction: column;
    margin-bottom: 20rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 6rpx;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    background: #fffdf6;
    padding: 40rpx 32rpx 20rpx;
    box-sizing: border-box;
    overflow: hidden;
}

/* ── 撕票齿（纯 radial-gradient，零图片） ── */
.duty-desk-teeth {
    position: absolute;
    left: 0;
    right: 0;
    height: 16rpx;
    pointer-events: none;
    z-index: 6;
    background-image: radial-gradient(
        circle at 16rpx 0,
        #1a1a1a 16rpx,
        transparent 16.5rpx
    );
    background-size: 32rpx 16rpx;
    background-repeat: repeat-x;
}
.duty-desk-teeth--top {
    top: 0;
}
.duty-desk-teeth--bottom {
    bottom: 0;
    background-image: radial-gradient(
        circle at 16rpx 16rpx,
        #1a1a1a 16rpx,
        transparent 16.5rpx
    );
}

/* ── 左侧存根：朱砂竖排章 ── */
.duty-desk-stub {
    position: absolute;
    left: 20rpx;
    top: 44rpx;
    bottom: 44rpx;
    width: 40rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6rpx;
    border: 3rpx solid #d93829;
    border-radius: 4rpx;
    color: #d93829;
    box-shadow: inset 0 0 0 2rpx rgba(217, 56, 41, 0.25);
    transform: rotate(-4deg);
}
.duty-desk-stub-char {
    font-size: 26rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: 4rpx;
}

/* ── 票头 ── */
.duty-desk-head {
    display: flex;
    align-items: baseline;
    gap: 16rpx;
    padding-left: 76rpx;
    padding-right: 16rpx;
}
.duty-desk-issue {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #999;
}
.duty-desk-title {
    font-size: 40rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    line-height: 1;
    color: #1a1a1a;
}
.duty-desk-date {
    margin-left: auto;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #666;
    text-align: right;
}

.duty-desk-rule {
    height: 2rpx;
    margin: 18rpx 0 16rpx;
    padding-left: 76rpx;
    background-image: repeating-linear-gradient(
        90deg,
        #1a1a1a 0,
        #1a1a1a 10rpx,
        transparent 10rpx,
        transparent 20rpx
    );
    background-size: 100% 2rpx;
    background-repeat: no-repeat;
    background-position: 0 0;
}

/* ── 值班主角 + 戳一戳 ── */
.duty-desk-main {
    display: flex;
    align-items: center;
    gap: 20rpx;
    padding-left: 64rpx;
    cursor: pointer;
}
.duty-desk-main:active {
    transform: translate(2rpx, 2rpx);
}
.duty-desk-pet {
    flex-shrink: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    width: 200rpx;
}
.duty-desk-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10rpx;
}
.duty-desk-lead-label {
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    color: #1a1a1a;
    line-height: 1.2;
}
.duty-desk-line {
    font-size: 22rpx;
    line-height: 1.6;
    color: #4a4a4a;
    min-height: 64rpx;
    word-break: break-all;
}
.duty-desk-poke {
    align-self: flex-start;
    padding: 6rpx 16rpx;
    border: 2rpx solid #1a1a1a;
    border-radius: 999rpx;
    background: #fff;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #1a1a1a;
}
.duty-desk-poke--combo {
    border-color: #d93829;
    background: #d93829;
    color: #fff;
    animation: dutyPokeCombo 0.3s ease;
}
@keyframes dutyPokeCombo {
    0% {
        transform: scale(0.9);
    }
    50% {
        transform: scale(1.08);
    }
    100% {
        transform: scale(1);
    }
}

/* ── 明日值班预告 ── */
.duty-desk-next {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-top: 8rpx;
    padding: 10rpx 16rpx 10rpx 76rpx;
    border-top: 2rpx dashed rgba(26, 26, 26, 0.25);
}
.duty-desk-next-label {
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #999;
    flex-shrink: 0;
}
.duty-desk-next-pet {
    width: 60rpx;
    height: 60rpx;
    flex-shrink: 0;
}
.duty-desk-next-name {
    font-size: 22rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 1rpx;
}
.duty-desk-next-arrow {
    margin-left: auto;
    font-size: 26rpx;
    color: #d93829;
    font-weight: 900;
}

@media (prefers-reduced-motion: reduce) {
    .duty-desk-poke--combo {
        animation: none !important;
    }
}
</style>
