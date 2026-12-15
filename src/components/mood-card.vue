<template>
    <view
        class="mood-card"
        :class="[
            `mood-card--${width}`,
            {
                'mood-card--empty': !card,
                'mood-card--egg': isSecret,
                'mood-card--duo': isDuo,
            },
        ]"
        :style="cardStyle"
        @longpress.stop="onLongPress"
    >
        <view
            class="mood-card__inner"
            :class="{ 'mood-card__inner--back': side === 'back' }"
        >
            <view class="mood-card__face mood-card__face--front">
                <image
                    v-if="card"
                    class="mood-card__art"
                    :src="frontImage"
                    mode="aspectFill"
                />

                <template v-if="card">
                    <template v-if="!isSecret">
                        <view class="mood-card__paper" />
                        <view class="mood-card__hatch" />
                    </template>

                    <template v-else>
                        <view class="mood-card__egg-glow" />
                        <view class="mood-card__holo" />
                        <view class="mood-card__holo mood-card__holo--alt" />
                        <view class="mood-card__holo-follow" />
                        <view
                            class="mood-card__holo-edge mood-card__holo-edge--top"
                        />
                        <view
                            class="mood-card__holo-edge mood-card__holo-edge--bottom"
                        />
                        <view
                            class="mood-card__holo-edge mood-card__holo-edge--left"
                        />
                        <view
                            class="mood-card__holo-edge mood-card__holo-edge--right"
                        />
                        <view class="mood-card__metal-frame" />
                        <view class="mood-card__sparkles">
                            <view
                                v-for="(spark, index) in eggSparks"
                                :key="index"
                                class="mood-card__spark"
                                :style="sparkStyle(spark)"
                            />
                        </view>
                        <view class="mood-card__seal" :style="sealStyle">
                            <view class="mood-card__seal-glow" />
                            <view class="mood-card__seal-ring" />
                            <text
                                class="mood-card__seal-word"
                                :style="sealWordStyle"
                                >彩蛋</text
                            >
                            <text
                                class="mood-card__seal-label"
                                :style="sealLabelStyle"
                                >{{ isDuo ? "DUO" : "SPECIAL" }}</text
                            >
                            <view
                                class="mood-card__seal-spark mood-card__seal-spark--one"
                            />
                            <view
                                class="mood-card__seal-spark mood-card__seal-spark--two"
                            />
                        </view>
                    </template>

                    <view class="mood-card__frame" />
                    <view class="mood-card__corner mood-card__corner--tl" />
                    <view class="mood-card__corner mood-card__corner--tr" />
                    <view class="mood-card__corner mood-card__corner--bl" />
                    <view class="mood-card__corner mood-card__corner--br" />

                    <view
                        class="mood-card__edition"
                        :class="{
                            'mood-card__edition--secret': isSecret,
                        }"
                        :style="editionStyle"
                    >
                        <view class="mood-card__edition-dot" />
                        <text>{{ editionLabel }}</text>
                        <view class="mood-card__edition-dot" />
                    </view>

                    <view
                        class="mood-card__species-badge"
                        :class="{
                            'mood-card__species-badge--secret': isSecret,
                        }"
                        :style="badgeStyle"
                    >
                        <text
                            class="mood-card__species-cn"
                            :style="badgeCnStyle"
                            >{{ speciesBadgeCn }}</text
                        >
                        <text
                            class="mood-card__species-en"
                            :style="badgeEnStyle"
                            >{{ speciesBadgeEn }}</text
                        >
                    </view>

                    <view class="mood-card__glare" />

                    <view
                        class="mood-card__content"
                        :class="`mood-card__content--${card.kind}`"
                    >
                        <view class="mood-card__kicker" :style="kickerStyle">
                            <view class="mood-card__kicker-dot" />
                            <text>{{ kickerLabel }} · NEI HAO</text>
                        </view>
                        <text class="mood-card__name" :style="nameStyle">{{
                            card.name
                        }}</text>
                        <view class="mood-card__rule" :style="ruleStyle" />
                        <view class="mood-card__message" :style="messageStyle">
                            <text
                                v-for="(line, index) in messageLines"
                                :key="index"
                                class="mood-card__message-line"
                                >{{ line }}</text
                            >
                        </view>
                        <view
                            class="mood-card__pet"
                            :class="{ 'mood-card__pet--duo': isDuo }"
                            @click.stop="pokePet"
                        >
                            <PetMascot
                                :visual="card.pet"
                                :action="petAction"
                                :size="petSize"
                                variant="hero"
                            />
                            <PetMascot
                                v-if="isDuo && card.pet2"
                                :visual="card.pet2"
                                :action="petAction"
                                :size="petSize"
                                variant="hero"
                            />
                        </view>
                        <view class="mood-card__footer" :style="footerStyle">
                            <text class="mood-card__serial">{{
                                card.serial
                            }}</text>
                            <view
                                v-if="!isSecret"
                                class="mood-card__power"
                                :style="powerStyle"
                            >
                                <text
                                    class="mood-card__power-label"
                                    :style="powerLabelStyle"
                                    >能量</text
                                >
                                <view
                                    class="mood-card__power-cells"
                                    :style="powerCellsStyle"
                                >
                                    <view
                                        v-for="cell in 5"
                                        :key="cell"
                                        class="mood-card__power-cell"
                                        :class="{
                                            'mood-card__power-cell--on':
                                                cell <= powerCells,
                                        }"
                                        :style="{
                                            ...powerCellStyle,
                                            animationDelay: `${(cell - 1) * 0.24}s`,
                                        }"
                                    />
                                </view>
                                <text
                                    class="mood-card__power-value"
                                    :style="powerValueStyle"
                                    >{{ card.energy }}</text
                                >
                            </view>
                        </view>
                    </view>
                </template>
            </view>

            <view class="mood-card__face mood-card__face--back">
                <view class="rx-paper">
                    <view class="rx-hatch" />
                    <view class="rx-header">
                        <view class="rx-header-top">
                            <text class="rx-clinic" :style="rxSmallStyle"
                                >NEI HAO CLINIC · 情绪处方笺</text
                            >
                            <text class="rx-serial" :style="rxTinyStyle">{{
                                card?.serial ?? ""
                            }}</text>
                        </view>
                        <view class="rx-header-row">
                            <text class="rx-title" :style="rxTitleStyle"
                                >今日处方</text
                            >
                            <text class="rx-kicker" :style="rxTinyStyle"
                                >仅限本人 · 不对外</text
                            >
                        </view>
                    </view>
                    <view class="rx-rule" />

                    <view v-if="card" class="rx-body">
                        <view
                            class="rx-pet-list"
                            :class="{ 'rx-pet-list--duo': isDuo }"
                        >
                            <view
                                v-for="(entry, index) in prescriptions"
                                :key="index"
                                class="rx-pet-item"
                            >
                                <view
                                    class="rx-pet-avatar"
                                    :style="rxAvatarStyle"
                                >
                                    <PetMascot
                                        :visual="entry.visual"
                                        variant="badge"
                                        :size="rxAvatarSize"
                                        :animated="false"
                                    />
                                </view>
                                <view class="rx-pet-copy">
                                    <text
                                        class="rx-pet-label"
                                        :style="rxLabelStyle"
                                        >{{ entry.label }}医生 · 今日建议</text
                                    >
                                    <text
                                        class="rx-pet-advice"
                                        :style="rxAdviceStyle"
                                        >{{ entry.advice }}</text
                                    >
                                </view>
                            </view>
                        </view>

                        <view
                            class="rx-note-zone"
                            :class="{
                                'rx-note-zone--filled':
                                    !!noteText || !!stampedAt,
                                'rx-note-zone--stamped': !!stampedAt,
                                'rx-note-zone--stamp-only':
                                    !!stampedAt && !noteText,
                            }"
                            @click.stop="openBackActions"
                            @longpress.stop="onLongPress"
                        >
                            <text
                                v-if="noteText"
                                class="rx-note-text"
                                :style="rxNoteStyle"
                                >「{{ noteText }}」</text
                            >
                            <text
                                v-else-if="!stampedAt"
                                class="rx-note-placeholder"
                                :style="rxNoteStyle"
                                >点这里，盖「今日印章」或写一句私密备注</text
                            >
                            <view
                                v-if="stampedAt"
                                class="rx-stamp"
                                :style="rxStampStyle"
                            >
                                <text class="rx-stamp-cn">今日印章</text>
                                <text class="rx-stamp-date">{{
                                    stampDateLabel
                                }}</text>
                            </view>
                        </view>
                    </view>

                    <view class="rx-footer">
                        <text class="rx-footer-copy" :style="rxTinyStyle"
                            >点虚线框盖章 / 备注 · 长按翻面</text
                        >
                        <text class="rx-footer-sign" :style="rxTinyStyle"
                            >NEI HAO · 处方不对外</text
                        >
                    </view>
                </view>
                <view class="mood-card__gloss" />
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import PetMascot from "@/components/pet-mascot.vue";
import type { PetAction, PetVisual } from "@/data/desktop-pets";
import {
    MOOD_CARD_PRESCRIPTIONS,
    MOOD_CARD_SPECIES_LABEL,
    MOOD_CARD_SPECIES_MARK,
    MOOD_CARD_TEMPLATES,
    formatMoodCardEdition,
    isSecretMoodCardKind,
    parseMoodCardSequence,
    type MoodCard,
} from "@/data/mood-cards";

const props = withDefaults(
    defineProps<{
        card?: MoodCard | null;
        side?: "front" | "back";
        width?: number;
    }>(),
    {
        card: null,
        side: "front",
        width: 600,
    },
);

const emit = defineEmits<{
    (e: "flip"): void;
    (
        e: "update-card",
        patch: { note?: string; stampedAt?: number },
    ): void;
}>();

const isSecret = computed(() =>
    props.card ? isSecretMoodCardKind(props.card.kind) : false,
);
const isDuo = computed(() => props.card?.kind === "duo");

const frontImage = computed(() =>
    props.card ? MOOD_CARD_TEMPLATES[props.card.kind].frontImage : "",
);

const kickerLabel = computed(() => {
    if (!props.card) return "普通卡";
    if (props.card.kind === "duo") return "双宠彩蛋卡";
    return props.card.kind === "egg" ? "彩蛋卡" : "普通卡";
});

const editionLabel = computed(() => {
    if (!props.card) return "";
    return formatMoodCardEdition(
        props.card.kind,
        parseMoodCardSequence(props.card.serial),
    );
});

const speciesBadgeCn = computed(() => {
    if (!props.card) return "";
    const first = MOOD_CARD_SPECIES_LABEL[props.card.pet.species];
    if (props.card.kind === "duo" && props.card.pet2) {
        return `${first}${MOOD_CARD_SPECIES_LABEL[props.card.pet2.species]}`;
    }
    return first;
});

const speciesBadgeEn = computed(() => {
    if (!props.card) return "";
    if (props.card.kind === "duo") return "DUO";
    return MOOD_CARD_SPECIES_MARK[props.card.pet.species];
});

const petSize = computed(() => {
    if (!props.card) return Math.round(props.width * 0.52);
    if (props.card.kind === "duo") return Math.round(props.width * 0.32);
    return Math.round(props.width * (props.card.kind === "egg" ? 0.44 : 0.52));
});

const kickerStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.036)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.004)}rpx`,
}));

const editionStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.027)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.005)}rpx`,
}));

const badgeStyle = computed(() => {
    const size = Math.round(props.width * 0.108);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        right: `${Math.round(props.width * 0.038)}rpx`,
        bottom: `${Math.round(props.width * 0.036)}rpx`,
    };
});

const badgeCnStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.036)}rpx`,
}));

const badgeEnStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.0145)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.0015)}rpx`,
}));

const nameStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.108)}rpx`,
}));

const ruleStyle = computed(() => ({
    width: `${Math.round(props.width * 0.1)}rpx`,
}));

const messageStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.052)}rpx`,
}));

const messageLines = computed(() => {
    const message = props.card?.message ?? "";
    const breakIndex = message.indexOf("，");
    if (breakIndex < 0 || breakIndex === message.length - 1) {
        return [message];
    }
    return [
        message.slice(0, breakIndex + 1),
        message.slice(breakIndex + 1),
    ];
});

const footerStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.032)}rpx`,
    gap: `${Math.round(props.width * 0.027)}rpx`,
    paddingRight: `${Math.round(props.width * 0.085)}rpx`,
}));

const powerStyle = computed(() => ({
    gap: `${Math.round(props.width * 0.012)}rpx`,
}));

const powerCellsStyle = computed(() => ({
    gap: `${Math.round(props.width * 0.009)}rpx`,
}));

const powerCellStyle = computed(() => ({
    width: `${Math.round(props.width * 0.034)}rpx`,
    height: `${Math.round(props.width * 0.02)}rpx`,
    borderRadius: `${Math.round(props.width * 0.007)}rpx`,
}));

const powerLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.026)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.003)}rpx`,
}));

const powerValueStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.036)}rpx`,
}));

const sealWordStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.075)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

const sealLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.017)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

// ── 处方笺背面排版 ──
const rxTitleStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.078)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

const rxSmallStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.027)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.0025)}rpx`,
}));

const rxTinyStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.022)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.002)}rpx`,
}));

const rxLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.028)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.002)}rpx`,
}));

const rxAdviceStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.040)}rpx`,
}));

const rxNoteStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.043)}rpx`,
}));

const rxAvatarSize = computed(() =>
    Math.round(props.width * (isDuo.value ? 0.085 : 0.12)),
);

const rxAvatarStyle = computed(() => ({
    width: `${rxAvatarSize.value}rpx`,
    height: `${rxAvatarSize.value}rpx`,
}));

const rxStampStyle = computed(() => {
    const size = Math.round(props.width * 0.215);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        fontSize: `${Math.round(props.width * 0.1)}rpx`,
    };
});

const prescriptions = computed(() => {
    if (!props.card) return [];
    const entries: Array<{ visual: PetVisual; label: string; advice: string }> =
        [];
    const push = (visual: PetVisual) => {
        entries.push({
            visual,
            label: MOOD_CARD_SPECIES_LABEL[visual.species],
            advice: MOOD_CARD_PRESCRIPTIONS[visual.species],
        });
    };
    push(props.card.pet);
    if (props.card.kind === "duo" && props.card.pet2) {
        push(props.card.pet2);
    }
    return entries;
});

interface EggSpark {
    x: number;
    y: number;
    size: number;
    delay: number;
}

const eggSparks: EggSpark[] = [
    { x: 16, y: 16, size: 0.036, delay: 0 },
    { x: 82, y: 22, size: 0.022, delay: 0.7 },
    { x: 9, y: 42, size: 0.02, delay: 1.4 },
    { x: 79, y: 47, size: 0.026, delay: 2.1 },
    { x: 21, y: 68, size: 0.034, delay: 2.8 },
    { x: 68, y: 35, size: 0.018, delay: 3.5 },
    { x: 64, y: 74, size: 0.022, delay: 4.2 },
    { x: 31, y: 28, size: 0.016, delay: 1.1 },
    { x: 52, y: 18, size: 0.018, delay: 2.5 },
    { x: 88, y: 62, size: 0.026, delay: 0.4 },
    { x: 13, y: 57, size: 0.016, delay: 3.1 },
    { x: 42, y: 60, size: 0.02, delay: 4.8 },
    { x: 55, y: 84, size: 0.017, delay: 5.4 },
    { x: 36, y: 45, size: 0.015, delay: 3.9 },
    { x: 74, y: 14, size: 0.019, delay: 5.9 },
];

function sparkStyle(spark: EggSpark) {
    const size = Math.round(props.width * spark.size);
    return {
        top: `${spark.y}%`,
        left: `${spark.x}%`,
        width: `${size}rpx`,
        height: `${size}rpx`,
        animationDelay: `${spark.delay}s`,
    };
}

const powerCells = computed(() => {
    const energy = props.card?.energy ?? 0;
    return Math.max(1, Math.min(5, Math.ceil(energy / 20)));
});

const PET_POKE_ACTIONS: PetAction[] = [
    "wave",
    "happy",
    "heart",
    "spin",
    "shy",
    "sleep",
];
const petAction = ref<PetAction>(initialPetAction());
let pokeIndex = 0;

function initialPetAction(): PetAction {
    return props.card && props.card.kind !== "normal" ? "happy" : "idle";
}

function pokePet() {
    const action = PET_POKE_ACTIONS[pokeIndex % PET_POKE_ACTIONS.length];
    pokeIndex += 1;
    petAction.value = action;
}

// ── 处方笺：今日印章 + 私密备注 ──
const noteText = ref(props.card?.note ?? "");
const stampedAt = ref(props.card?.stampedAt ?? 0);

watch(
    () => [props.card?.id, props.card?.note, props.card?.stampedAt],
    () => {
        noteText.value = props.card?.note ?? "";
        stampedAt.value = props.card?.stampedAt ?? 0;
    },
);

watch(
    () => props.card?.id,
    () => {
        pokeIndex = 0;
        petAction.value = initialPetAction();
    },
);

const stampDateLabel = computed(() => {
    if (!stampedAt.value) return "";
    const date = new Date(stampedAt.value);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}.${day}`;
});

function onLongPress() {
    emit("flip");
}

function stampCard() {
    const now = Date.now();
    stampedAt.value = now;
    emit("update-card", { stampedAt: now });
}

function editNote() {
    (uni as any).showModal({
        title: "私密备注",
        editable: true,
        placeholderText: "只存在你的手机里，不给任何人看",
        content: noteText.value,
        confirmText: "记下",
        cancelText: "算了",
        success: (result: any) => {
            if (!result?.confirm) return;
            if (typeof result.content !== "string") return;
            const text = result.content.trim().slice(0, 60);
            noteText.value = text;
            emit("update-card", { note: text });
        },
    });
}

function clearBackNote() {
    noteText.value = "";
    stampedAt.value = 0;
    emit("update-card", { note: "", stampedAt: 0 });
}

function openBackActions() {
    if (!props.card) return;
    const items: string[] = [];
    const actions: Array<() => void> = [];
    items.push(stampedAt.value ? "重新盖今日印章" : "盖今日印章");
    actions.push(stampCard);
    items.push(noteText.value ? "修改私密备注" : "写一句私密备注");
    actions.push(editNote);
    if (noteText.value || stampedAt.value) {
        items.push("清空处方笺");
        actions.push(clearBackNote);
    }
    uni.showActionSheet({
        itemList: items,
        success: (result) => {
            const action = actions[result.tapIndex];
            if (action) action();
        },
    });
}

const sealStyle = computed(() => {
    const size = Math.round(props.width * 0.227);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        right: `${Math.round(props.width * 0.0655)}rpx`,
        bottom: `${Math.round(props.width * 0.066)}rpx`,
    };
});

const cardStyle = computed(() => ({
    width: `${props.width}rpx`,
    height: `${Math.round(props.width * (4 / 3))}rpx`,
}));
</script>

<style scoped>
.mood-card {
    position: relative;
    flex-shrink: 0;
    perspective: 1800rpx;
    border-radius: 30rpx;
    box-shadow:
        0 30rpx 70rpx rgba(88, 64, 54, 0.2),
        0 10rpx 24rpx rgba(88, 64, 54, 0.1);
}

.mood-card--egg {
    box-shadow:
        0 30rpx 70rpx rgba(88, 64, 54, 0.2),
        0 10rpx 24rpx rgba(88, 64, 54, 0.1),
        0 0 42rpx rgba(168, 120, 255, 0.34),
        0 0 82rpx rgba(90, 210, 255, 0.18);
}

.mood-card--egg::before {
    content: "";
    position: absolute;
    top: -26rpx;
    right: -26rpx;
    bottom: -26rpx;
    left: -26rpx;
    z-index: 0;
    border-radius: 44rpx;
    background: radial-gradient(
        ellipse at 50% 50%,
        rgba(178, 130, 255, 0.26) 0%,
        rgba(120, 220, 255, 0.16) 42%,
        rgba(255, 255, 255, 0) 72%
    );
    animation: eggAura 4.2s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__inner {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 0.68s cubic-bezier(0.22, 0.8, 0.24, 1);
}

.mood-card__inner--back {
    transform: rotateY(180deg);
}

.mood-card__face {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    overflow: hidden;
    border-radius: 30rpx;
    backface-visibility: hidden;
    background: #f5f4f0;
}

.mood-card__face--front {
    transform: rotateY(0deg);
}

.mood-card--egg .mood-card__face--front {
    box-shadow: inset 0 0 0 2rpx rgba(255, 255, 255, 0.3);
}

.mood-card__face--back {
    transform: rotateY(180deg);
    background: #f5f1e6;
}

.mood-card__art {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 100%;
}

/* ── 普通卡：暖米白 + 版画斜线网点 ── */
.mood-card__paper {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background: rgba(245, 244, 240, 0.58);
    pointer-events: none;
}

.mood-card__hatch {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background-image:
        repeating-linear-gradient(
            132deg,
            rgba(70, 58, 46, 0.075) 0,
            rgba(70, 58, 46, 0.075) 1.5rpx,
            rgba(70, 58, 46, 0) 1.5rpx,
            rgba(70, 58, 46, 0) 7rpx
        ),
        radial-gradient(
            rgba(70, 58, 46, 0.09) 1rpx,
            rgba(70, 58, 46, 0) 1.3rpx
        );
    background-size:
        auto,
        9rpx 9rpx;
    opacity: 0.7;
    pointer-events: none;
}

/* ── 彩蛋卡：金属描边 + 全息边缘 ── */
.mood-card__egg-glow {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background: radial-gradient(
        circle at 50% 42%,
        rgba(255, 228, 178, 0.2) 0%,
        rgba(255, 228, 178, 0) 58%
    );
    animation: eggGlow 4.8s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__holo {
    position: absolute;
    top: -30%;
    bottom: -30%;
    left: -70%;
    z-index: 1;
    width: 54%;
    background: linear-gradient(
        105deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0.3) 32%,
        rgba(161, 231, 255, 0.22) 48%,
        rgba(255, 190, 241, 0.22) 62%,
        rgba(255, 255, 255, 0) 100%
    );
    transform: skewX(-14deg) translateX(-30%);
    opacity: 0;
    animation: holoSweep 5.4s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__holo--alt {
    top: -20%;
    bottom: -20%;
    left: -55%;
    width: 38%;
    background: linear-gradient(
        78deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 155, 220, 0.22) 38%,
        rgba(140, 255, 224, 0.2) 54%,
        rgba(255, 235, 160, 0.18) 68%,
        rgba(255, 255, 255, 0) 100%
    );
    animation-duration: 7.2s;
    animation-delay: 2.3s;
}

.mood-card__holo-follow {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    background: radial-gradient(
        circle at var(--glare-x, 50%) var(--glare-y, 34%),
        rgba(150, 232, 255, 0.26) 0%,
        rgba(196, 162, 255, 0.18) 26%,
        rgba(255, 172, 226, 0.12) 44%,
        rgba(255, 255, 255, 0) 62%
    );
    pointer-events: none;
}

.mood-card__holo-edge {
    position: absolute;
    z-index: 3;
    background-image: linear-gradient(
        115deg,
        rgba(104, 232, 255, 0.88) 0%,
        rgba(170, 142, 255, 0.88) 32%,
        rgba(255, 146, 214, 0.88) 62%,
        rgba(112, 236, 214, 0.88) 100%
    );
    background-size: 240% 240%;
    background-position: var(--glare-x, 50%) var(--glare-y, 50%);
    pointer-events: none;
    transition: background-position 0.12s linear;
}

.mood-card__holo-edge--top {
    top: 0;
    right: 0;
    left: 0;
    height: 2.1%;
    border-radius: 30rpx 30rpx 0 0;
}

.mood-card__holo-edge--bottom {
    right: 0;
    bottom: 0;
    left: 0;
    height: 2.1%;
    border-radius: 0 0 30rpx 30rpx;
}

.mood-card__holo-edge--left {
    top: 0;
    bottom: 0;
    left: 0;
    width: 2%;
    border-radius: 30rpx 0 0 30rpx;
}

.mood-card__holo-edge--right {
    top: 0;
    right: 0;
    bottom: 0;
    width: 2%;
    border-radius: 0 30rpx 30rpx 0;
}

.mood-card__metal-frame {
    position: absolute;
    top: 2.6%;
    right: 2.6%;
    bottom: 2.6%;
    left: 2.6%;
    z-index: 4;
    border: 2rpx solid rgba(214, 219, 229, 0.92);
    border-radius: 15rpx;
    box-shadow:
        inset 0 0 0 1rpx rgba(255, 255, 255, 0.7),
        inset 0 0 16rpx rgba(170, 190, 220, 0.22),
        0 0 12rpx rgba(196, 210, 232, 0.35);
    pointer-events: none;
}

/* ── 瑞士网格双线框 + 四角裁切十字 ── */
.mood-card__frame {
    position: absolute;
    top: 3.2%;
    right: 5.4%;
    bottom: 3.2%;
    left: 5.4%;
    z-index: 5;
    border: 3rpx solid rgba(43, 36, 30, 0.6);
    border-radius: 12rpx;
    pointer-events: none;
}

.mood-card__frame::after {
    content: "";
    position: absolute;
    top: 6rpx;
    right: 6rpx;
    bottom: 6rpx;
    left: 6rpx;
    border: 1rpx solid rgba(43, 36, 30, 0.34);
    border-radius: 8rpx;
    pointer-events: none;
}

.mood-card--egg .mood-card__frame {
    border-color: rgba(70, 62, 54, 0.55);
}

.mood-card--egg .mood-card__frame::after {
    border-color: rgba(214, 219, 229, 0.68);
}

.mood-card__corner {
    position: absolute;
    z-index: 6;
    width: 24rpx;
    height: 24rpx;
    pointer-events: none;
}

.mood-card__corner::before,
.mood-card__corner::after {
    content: "";
    position: absolute;
    background: rgba(43, 36, 30, 0.66);
}

.mood-card__corner::before {
    top: 50%;
    right: 0;
    left: 0;
    height: 2rpx;
    transform: translateY(-50%);
}

.mood-card__corner::after {
    top: 0;
    bottom: 0;
    left: 50%;
    width: 2rpx;
    transform: translateX(-50%);
}

.mood-card--egg .mood-card__corner::before,
.mood-card--egg .mood-card__corner::after {
    background: rgba(82, 74, 66, 0.62);
}

.mood-card__corner--tl {
    top: 3.2%;
    left: 5.4%;
    transform: translate(-50%, -50%);
}

.mood-card__corner--tr {
    top: 3.2%;
    right: 5.4%;
    transform: translate(50%, -50%);
}

.mood-card__corner--bl {
    bottom: 3.2%;
    left: 5.4%;
    transform: translate(-50%, 50%);
}

.mood-card__corner--br {
    right: 5.4%;
    bottom: 3.2%;
    transform: translate(50%, 50%);
}

/* ── 顶部限量编号 ── */
.mood-card__edition {
    position: absolute;
    top: 4.7%;
    left: 50%;
    z-index: 7;
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 5rpx 16rpx;
    border: 1rpx solid rgba(43, 36, 30, 0.36);
    border-radius: 999rpx;
    background: rgba(250, 248, 242, 0.86);
    font-weight: 700;
    line-height: 1.2;
    color: #3d352e;
    white-space: nowrap;
    transform: translateX(-50%);
    pointer-events: none;
}

.mood-card__edition--secret {
    border-color: rgba(217, 56, 41, 0.5);
    background: rgba(255, 250, 243, 0.88);
    color: #d93829;
}

.mood-card__edition-dot {
    width: 6rpx;
    height: 6rpx;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.7;
}

/* ── 右下角 species 圆形徽章 ── */
.mood-card__species-badge {
    position: absolute;
    z-index: 8;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 2rpx solid rgba(43, 36, 30, 0.68);
    border-radius: 50%;
    background: rgba(250, 247, 239, 0.94);
    box-shadow:
        inset 0 0 0 4rpx rgba(245, 244, 240, 0.9),
        inset 0 0 0 5rpx rgba(43, 36, 30, 0.24),
        0 4rpx 10rpx rgba(64, 48, 36, 0.16);
    color: #3d352e;
    line-height: 1;
    pointer-events: none;
}

.mood-card__species-badge--secret {
    border-color: rgba(190, 200, 216, 0.95);
    background: rgba(252, 250, 246, 0.95);
    box-shadow:
        inset 0 0 0 4rpx rgba(255, 255, 255, 0.9),
        inset 0 0 0 5rpx rgba(150, 164, 186, 0.55),
        0 0 12rpx rgba(186, 206, 236, 0.55);
}

.mood-card__species-cn {
    font-weight: 800;
    line-height: 1;
}

.mood-card__species-en {
    margin-top: 3rpx;
    font-weight: 700;
    line-height: 1;
    opacity: 0.72;
}

.mood-card__glare {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 6;
    background: radial-gradient(
        circle at var(--glare-x, 50%) var(--glare-y, 34%),
        rgba(255, 255, 255, 0.34) 0%,
        rgba(255, 255, 255, 0.14) 24%,
        rgba(255, 255, 255, 0) 48%
    );
    opacity: 0.85;
    pointer-events: none;
}

.mood-card--egg .mood-card__glare {
    opacity: 0.55;
}

.mood-card__sparkles {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 3;
    pointer-events: none;
}

.mood-card__spark {
    position: absolute;
    width: 15rpx;
    height: 15rpx;
    background: rgba(255, 250, 224, 0.96);
    box-shadow: 0 0 12rpx rgba(255, 240, 170, 0.95);
    border-radius: 4rpx;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
    opacity: 0;
    animation: sparkFloat 4.6s ease-in-out infinite;
}

.mood-card__seal {
    position: absolute;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #cc4b37;
    pointer-events: none;
}

.mood-card__seal-ring {
    position: absolute;
    top: 6%;
    right: 6%;
    bottom: 6%;
    left: 6%;
    border: 1rpx dashed rgba(204, 75, 55, 0.42);
    border-radius: 50%;
    animation: sealSpin 14s linear infinite;
}

.mood-card__seal::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    border: 2rpx solid rgba(204, 75, 55, 0.45);
    border-radius: 50%;
    animation: sealPulse 2.8s ease-out infinite;
    pointer-events: none;
}

.mood-card__seal-glow {
    position: absolute;
    top: -14%;
    right: -14%;
    bottom: -14%;
    left: -14%;
    border-radius: 50%;
    background: radial-gradient(
        circle,
        rgba(255, 226, 150, 0.55) 0%,
        rgba(255, 158, 116, 0.26) 46%,
        rgba(255, 158, 116, 0) 72%
    );
    animation: sealGlow 3s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__seal-word {
    position: relative;
    z-index: 1;
    font-weight: 800;
    line-height: 1;
    color: #cf4027;
    text-shadow:
        0 0 6rpx rgba(255, 244, 200, 0.95),
        0 0 16rpx rgba(255, 184, 96, 0.85),
        0 0 32rpx rgba(255, 126, 150, 0.55);
    animation: sealWordGlow 3.2s ease-in-out infinite;
}

.mood-card__seal-label {
    position: relative;
    z-index: 1;
    margin-top: 7rpx;
    font-weight: 600;
    color: #cc4b37;
    opacity: 0.7;
}

.mood-card__seal-spark {
    position: absolute;
    z-index: 2;
    width: 10rpx;
    height: 10rpx;
    background: rgba(255, 247, 217, 0.96);
    box-shadow: 0 0 10rpx rgba(255, 226, 140, 0.95);
    border-radius: 3rpx;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        100% 50%,
        61% 65%,
        50% 100%,
        39% 65%,
        0% 50%,
        39% 35%
    );
    opacity: 0;
    animation: sparkFloat 4.6s ease-in-out infinite;
    pointer-events: none;
}

.mood-card__seal-spark--one {
    top: 12%;
    right: 12%;
    animation-delay: 0.9s;
}

.mood-card__seal-spark--two {
    bottom: 14%;
    left: 10%;
    width: 8rpx;
    height: 8rpx;
    animation-delay: 2.6s;
}

.mood-card__content {
    position: absolute;
    top: 11.4%;
    right: 10.5%;
    bottom: 12.5%;
    left: 10.5%;
    z-index: 7;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    color: #4a3f38;
}

.mood-card__kicker {
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 7rpx 20rpx;
    border: 1rpx solid rgba(167, 154, 141, 0.28);
    border-radius: 999rpx;
    background: rgba(255, 253, 247, 0.72);
    line-height: 1.2;
    color: #9c8f82;
}

.mood-card__kicker-dot {
    flex-shrink: 0;
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: #d98a6a;
    box-shadow: 0 0 8rpx rgba(217, 138, 106, 0.5);
}

.mood-card__content--egg .mood-card__kicker,
.mood-card__content--duo .mood-card__kicker {
    border-color: rgba(204, 75, 55, 0.32);
    background: rgba(255, 248, 240, 0.78);
    color: #b8462f;
}

.mood-card__content--egg .mood-card__kicker-dot,
.mood-card__content--duo .mood-card__kicker-dot {
    background: #cc4b37;
    box-shadow: 0 0 8rpx rgba(204, 75, 55, 0.6);
}

.mood-card__name {
    margin-top: 16rpx;
    font-weight: 700;
    letter-spacing: 3rpx;
    line-height: 1.1;
}

.mood-card__rule {
    height: 4rpx;
    margin-top: 12rpx;
    border-radius: 999rpx;
    background: linear-gradient(
        90deg,
        rgba(216, 155, 118, 0),
        #d89b76 22%,
        #e6b494 50%,
        #d89b76 78%,
        rgba(216, 155, 118, 0)
    );
    box-shadow: 0 2rpx 6rpx rgba(216, 155, 118, 0.28);
}

.mood-card__content--egg .mood-card__rule,
.mood-card__content--duo .mood-card__rule {
    background: linear-gradient(
        90deg,
        rgba(204, 75, 55, 0),
        #cc4b37 22%,
        #e26a4f 50%,
        #cc4b37 78%,
        rgba(204, 75, 55, 0)
    );
    box-shadow: 0 2rpx 6rpx rgba(204, 75, 55, 0.3);
}

.mood-card__message {
    margin-top: 14rpx;
    max-width: 94%;
    line-height: 1.55;
    color: #74675d;
}

.mood-card__message-line {
    display: block;
}

.mood-card__pet {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    width: 100%;
    filter: drop-shadow(0 12rpx 18rpx rgba(120, 90, 72, 0.18));
    cursor: pointer;
}

.mood-card--egg .mood-card__pet {
    padding-right: 10%;
}

.mood-card--egg .mood-card__pet--duo {
    padding-right: 0;
    gap: 4rpx;
}

.mood-card__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    box-sizing: border-box;
    letter-spacing: 1rpx;
    color: #a19385;
}

.mood-card__power {
    display: flex;
    align-items: center;
    flex-shrink: 0;
}

.mood-card__power-cells {
    display: flex;
    align-items: center;
}

.mood-card__power-cell {
    flex-shrink: 0;
    background: rgba(116, 103, 93, 0.14);
    box-shadow: inset 0 0 0 1rpx rgba(116, 103, 93, 0.1);
}

.mood-card__power-cell--on {
    background: linear-gradient(135deg, #ffc27e 0%, #ff8fae 100%);
    box-shadow: 0 0 10rpx rgba(255, 143, 174, 0.45);
    opacity: 0.85;
    animation: powerPulse 3.6s ease-in-out infinite;
}

.mood-card__power-label {
    color: #a19385;
}

.mood-card__power-value {
    font-weight: 700;
    letter-spacing: 0;
    color: #837466;
}

.mood-card__gloss {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: linear-gradient(
        118deg,
        rgba(255, 255, 255, 0) 28%,
        rgba(255, 255, 255, 0.22) 46%,
        rgba(255, 255, 255, 0) 62%
    );
    pointer-events: none;
}

/* ── 背面：处方笺 ── */
.rx-paper {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    padding: 7.4% 8.5% 6.4%;
    color: #3b342c;
    background:
        radial-gradient(circle at 82% 12%, rgba(255, 236, 208, 0.6) 0%, rgba(255, 236, 208, 0) 44%),
        linear-gradient(160deg, #fbf8ee 0%, #f4efe0 56%, #eee6d4 100%);
}

.rx-hatch {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background-image: repeating-linear-gradient(
        0deg,
        rgba(83, 70, 57, 0.055) 0,
        rgba(83, 70, 57, 0.055) 1rpx,
        rgba(83, 70, 57, 0) 1rpx,
        rgba(83, 70, 57, 0) 46rpx
    );
    pointer-events: none;
}

.rx-header {
    position: relative;
    z-index: 1;
}

.rx-header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
}

.rx-clinic {
    font-weight: 700;
    letter-spacing: 2rpx;
    color: #8a7a68;
}

.rx-serial {
    color: #a09280;
    white-space: nowrap;
}

.rx-header-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-top: 14rpx;
}

.rx-title {
    font-weight: 800;
    line-height: 1.1;
    color: #2f2923;
}

.rx-kicker {
    padding: 4rpx 12rpx;
    border: 1rpx solid rgba(204, 75, 55, 0.42);
    border-radius: 999rpx;
    color: #c24a35;
}

.rx-rule {
    position: relative;
    z-index: 1;
    height: 2rpx;
    margin-top: 14rpx;
    background: repeating-linear-gradient(
        90deg,
        rgba(59, 52, 44, 0.44) 0,
        rgba(59, 52, 44, 0.44) 12rpx,
        rgba(59, 52, 44, 0) 12rpx,
        rgba(59, 52, 44, 0) 20rpx
    );
}

.rx-body {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding-top: 18rpx;
}

.rx-pet-list {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
}

.rx-pet-item {
    display: flex;
    align-items: flex-start;
    gap: 16rpx;
}

.rx-pet-avatar {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}

.rx-pet-copy {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.rx-pet-label {
    font-weight: 700;
    color: #a0523d;
}

.rx-pet-advice {
    margin-top: 4rpx;
    line-height: 1.5;
    color: #4a4036;
}

.rx-note-zone {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 170rpx;
    margin-top: 18rpx;
    padding: 18rpx 20rpx;
    box-sizing: border-box;
    border: 2rpx dashed rgba(96, 80, 64, 0.42);
    border-radius: 16rpx;
    background: rgba(255, 253, 247, 0.52);
    cursor: pointer;
}

.rx-note-zone--filled {
    border-color: rgba(204, 75, 55, 0.38);
}

.rx-note-zone--stamped {
    background-image: radial-gradient(
        rgba(204, 75, 55, 0.05) 1rpx,
        rgba(204, 75, 55, 0) 1.3rpx
    );
    background-size: 10rpx 10rpx;
}

.rx-note-zone--stamped:not(.rx-note-zone--stamp-only) {
    padding-right: 32%;
}

.rx-note-placeholder {
    max-width: 80%;
    line-height: 1.5;
    color: #9d8f7e;
    text-align: center;
}

.rx-note-text {
    max-width: 100%;
    line-height: 1.55;
    color: #40362d;
    text-align: center;
    word-break: break-all;
}

.rx-stamp {
    position: absolute;
    top: 50%;
    right: 6%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 3rpx solid rgba(204, 75, 55, 0.82);
    border-radius: 50%;
    color: #c9422c;
    transform: translateY(-50%) rotate(-10deg);
    box-shadow:
        inset 0 0 0 2rpx rgba(204, 75, 55, 0.26),
        0 0 12rpx rgba(204, 75, 55, 0.16);
    opacity: 0.88;
    pointer-events: none;
}

.rx-note-zone--stamp-only .rx-stamp {
    right: 50%;
    transform: translate(50%, -50%) rotate(-10deg);
}

.rx-stamp-cn {
    font-size: 0.5em;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1.1;
}

.rx-stamp-date {
    margin-top: 6rpx;
    font-size: 0.28em;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1.1;
}

.rx-footer {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
    padding-top: 12rpx;
    color: #9b8d7b;
}

.rx-footer-copy,
.rx-footer-sign {
    white-space: nowrap;
}

.rx-footer-sign {
    font-weight: 700;
}

@keyframes eggGlow {
    0%,
    100% {
        opacity: 0.55;
        transform: scale(0.96);
    }
    50% {
        opacity: 1;
        transform: scale(1.03);
    }
}

@keyframes eggAura {
    0%,
    100% {
        opacity: 0.5;
        transform: scale(0.98);
    }
    50% {
        opacity: 0.9;
        transform: scale(1.02);
    }
}

@keyframes sealGlow {
    0%,
    100% {
        opacity: 0.45;
        transform: scale(0.92);
    }
    50% {
        opacity: 0.95;
        transform: scale(1.08);
    }
}

@keyframes sealWordGlow {
    0%,
    100% {
        opacity: 0.9;
        transform: scale(1);
    }
    50% {
        opacity: 1;
        transform: scale(1.045);
    }
}

@keyframes holoSweep {
    0%,
    58% {
        transform: translateX(-30%) skewX(-14deg);
        opacity: 0;
    }
    68% {
        opacity: 0.4;
    }
    92%,
    100% {
        transform: translateX(310%) skewX(-14deg);
        opacity: 0;
    }
}

@keyframes sparkFloat {
    0%,
    100% {
        opacity: 0;
        transform: translateY(14rpx) scale(0.5);
    }
    28%,
    58% {
        opacity: 0.95;
        transform: translateY(0) scale(1);
    }
    78% {
        opacity: 0;
        transform: translateY(-14rpx) scale(0.7);
    }
}

@keyframes sealSpin {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
}

@keyframes sealPulse {
    0% {
        opacity: 0.72;
        transform: scale(0.92);
    }
    70%,
    100% {
        opacity: 0;
        transform: scale(1.18);
    }
}

@keyframes powerPulse {
    0%,
    100% {
        opacity: 0.82;
        transform: scale(1);
    }
    50% {
        opacity: 1;
        transform: scale(1.14);
    }
}
</style>
