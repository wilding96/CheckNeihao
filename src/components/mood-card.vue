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
            <!-- ================= 正面 ================= -->
            <view class="mood-card__face mood-card__face--front">
                <view v-if="card" class="mood-card__clip">
                    <image
                        v-if="isSecret"
                        class="mood-card__art"
                        :src="frontImage"
                        mode="aspectFill"
                    />
                    <template v-if="!isSecret">
                        <view class="mood-card__paper" />
                        <view class="mood-card__hatch" />
                    </template>

                    <template v-if="isSecret">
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
                        <view class="mood-card__sparkles">
                            <view
                                v-for="(spark, index) in eggSparks"
                                :key="index"
                                class="mood-card__spark"
                                :style="sparkStyle(spark)"
                            />
                        </view>
                    </template>

                    <template v-if="!isSecret">
                        <view class="mood-card__frame" />
                        <view
                            class="mood-card__corner mood-card__corner--tl"
                        />
                        <view
                            class="mood-card__corner mood-card__corner--tr"
                        />
                        <view
                            class="mood-card__corner mood-card__corner--bl"
                        />
                        <view
                            class="mood-card__corner mood-card__corner--br"
                        />
                    </template>

                    <view class="mood-card__edition-row">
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
                    </view>

                    <view class="mood-card__content">
                        <view class="mood-card__kicker" :style="kickerStyle">
                            <text class="mood-card__kicker-icon">✦</text>
                            <text>{{ kickerLabel }} · NEI HAO</text>
                        </view>
                        <text class="mood-card__name" :style="nameStyle">{{
                            card.name
                        }}</text>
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
                            <view
                                v-for="entry in petEntries"
                                :key="entry.key"
                                class="mood-card__pet-unit"
                                :class="{
                                    'mood-card__pet-unit--duo': isDuo,
                                }"
                            >
                                <view
                                    v-if="entry.art"
                                    :key="`${entry.key}-${pokeTick}`"
                                    class="mood-card__pet-art"
                                    :class="[
                                        `mood-card__pet-art--${entry.species}`,
                                        {
                                            'mood-card__pet-art--poke':
                                                pokeTick > 0,
                                        },
                                    ]"
                                    :style="petArtStyle(entry)"
                                >
                                    <image
                                        class="mood-card__pet-img"
                                        :src="entry.art"
                                        mode="aspectFit"
                                    />
                                </view>
                                <PetMascot
                                    v-else
                                    :visual="entry.visual"
                                    :action="petAction"
                                    :size="petSize"
                                    variant="hero"
                                />
                            </view>
                            <text
                                v-if="showPetDeco"
                                class="mood-card__pet-heart-deco"
                                >♥</text
                            >
                            <view
                                v-if="showPetDeco"
                                class="mood-card__pet-spark-deco"
                            />
                            <text
                                v-if="pokeTick > 0"
                                :key="`heart-${pokeTick}`"
                                class="mood-card__pet-heart"
                                >♥</text
                            >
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

                    <view v-if="isSecret" class="mood-card__seal" :style="sealStyle">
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

                    <view class="mood-card__glare" />
                </view>

                <view
                    v-if="card"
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
            </view>

            <!-- ================= 背面 ================= -->
            <view class="mood-card__face mood-card__face--back">
                <image
                    v-if="card && isSecret"
                    class="mood-card__art mood-card__art--back"
                    :src="backImage"
                    mode="aspectFill"
                />
                <view
                    class="rx-paper"
                    :class="{ 'rx-paper--secret': isSecret }"
                >
                    <view class="rx-hatch" />
                    <view class="rx-frame" />
                    <view class="rx-star">
                        <view class="rx-star__inner" />
                    </view>
                    <view class="rx-corner rx-corner--tl" />
                    <view class="rx-corner rx-corner--bl" />
                    <view class="rx-corner rx-corner--br" />

                    <view v-if="card" class="rx-header">
                        <view
                            class="rx-avatar-group"
                            :class="{ 'rx-avatar-group--duo': isDuo }"
                        >
                            <view
                                v-for="(entry, index) in prescriptions"
                                :key="index"
                                class="rx-pet-avatar"
                                :class="{
                                    'rx-pet-avatar--sticker': entry.sticker,
                                    'rx-pet-avatar--framed': !entry.sticker,
                                }"
                                :style="rxAvatarStyle"
                            >
                                <image
                                    v-if="entry.art"
                                    class="rx-pet-avatar__img"
                                    :src="entry.art"
                                    mode="aspectFit"
                                />
                                <PetMascot
                                    v-else
                                    :visual="entry.visual"
                                    variant="badge"
                                    :size="rxMascotSize"
                                    :animated="false"
                                />
                            </view>
                        </view>
                        <view class="rx-header-meta">
                            <text
                                class="rx-pet-label"
                                :style="rxLabelStyle"
                                >{{ headerLabel }}</text
                            >
                            <text class="rx-kicker" :style="rxKickerStyle"
                                >心情变好，不对外</text
                            >
                        </view>
                    </view>

                    <view class="rx-title-row">
                        <view class="rx-title-line" />
                        <text class="rx-title" :style="rxTitleStyle"
                            >今日处方</text
                        >
                        <view class="rx-title-line" />
                    </view>

                    <view v-if="card" class="rx-body">
                        <view
                            class="rx-advice-list"
                            :class="{ 'rx-advice-list--duo': isDuo }"
                        >
                            <view
                                v-for="(entry, index) in prescriptions"
                                :key="index"
                                class="rx-advice-item"
                            >
                                <text
                                    v-if="isDuo"
                                    class="rx-advice-tag"
                                    :style="rxTagStyle"
                                    >{{ entry.label }}</text
                                >
                                <text
                                    class="rx-pet-advice"
                                    :style="rxAdviceStyle"
                                    >{{ entry.advice }}</text
                                >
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
                            >点击领取徽章 / 盖章 · 长按保存</text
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
import type {
    PetAction,
    PetSpecies,
    PetVisual,
} from "@/data/desktop-pets";
import {
    MOOD_CARD_ART,
    MOOD_CARD_BACK_IMAGE,
    MOOD_CARD_PRESCRIPTIONS,
    MOOD_CARD_SPECIES_ART,
    MOOD_CARD_SPECIES_DISPLAY,
    MOOD_CARD_SPECIES_MARK,
    MOOD_CARD_SPECIES_SEAL,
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

// 彩蛋 / DUO 用回旧卡面底图（普通卡保持新皮肤，不引用普通卡旧底图）
const frontImage = computed(() =>
    props.card ? MOOD_CARD_TEMPLATES[props.card.kind].frontImage : "",
);
const backImage = MOOD_CARD_BACK_IMAGE;

const kickerLabel = computed(() => {
    if (!props.card) return "";
    if (props.card.kind === "duo") return "双宠";
    return MOOD_CARD_SPECIES_DISPLAY[props.card.pet.species];
});

const headerLabel = computed(() => {
    if (!props.card) return "";
    if (props.card.kind === "duo" && props.card.pet2) {
        return "双宠 · 今日建议";
    }
    return `${MOOD_CARD_SPECIES_DISPLAY[props.card.pet.species]} · 今日建议`;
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
    const first = MOOD_CARD_SPECIES_SEAL[props.card.pet.species];
    if (props.card.kind === "duo" && props.card.pet2) {
        return `${first}${MOOD_CARD_SPECIES_SEAL[props.card.pet2.species]}`;
    }
    return first;
});

const speciesBadgeEn = computed(() => {
    if (!props.card) return "";
    if (props.card.kind === "duo") return "DUO";
    return MOOD_CARD_SPECIES_MARK[props.card.pet.species];
});

interface PetEntry {
    key: string;
    species: PetSpecies;
    visual: PetVisual;
    art: string | null;
    ratio: number;
}

const ART_RATIOS: Record<string, number> = {
    [MOOD_CARD_ART.catLie]: 492 / 294,
    [MOOD_CARD_ART.pigLie]: 490 / 295,
    [MOOD_CARD_ART.bearFront]: 216 / 212,
};

const petEntries = computed<PetEntry[]>(() => {
    if (!props.card) return [];
    const entries: PetEntry[] = [];
    const push = (visual: PetVisual) => {
        const art = MOOD_CARD_SPECIES_ART[visual.species];
        entries.push({
            key: `${visual.species}-${entries.length}`,
            species: visual.species,
            visual,
            art: art ? art.lie : null,
            ratio: art ? (ART_RATIOS[art.lie] ?? 1) : 1,
        });
    };
    push(props.card.pet);
    if (props.card.kind === "duo" && props.card.pet2) {
        push(props.card.pet2);
    }
    return entries;
});

const showPetDeco = computed(
    () => !!props.card && !petEntries.value.some((e) => e.species === "cat"),
);

const petSize = computed(() => {
    if (!props.card) return 0;
    if (isSecret.value) {
        return Math.round(props.width * (isDuo.value ? 0.34 : 0.48));
    }
    if (props.card.kind === "duo") return Math.round(props.width * 0.36);
    return Math.round(props.width * 0.56);
});

function petArtStyle(entry: PetEntry) {
    let width: number;
    if (isDuo.value) {
        width = Math.round(
            props.width * (entry.species === "bear" ? 0.34 : 0.4),
        );
    } else if (entry.species === "bear") {
        width = Math.round(props.width * 0.44);
    } else {
        // 彩蛋卡左侧要让出底图右下角圆章，单宠略收一点
        width = Math.round(props.width * (isSecret.value ? 0.72 : 0.77));
    }
    const height = Math.round(width / (entry.ratio || 1));
    return {
        width: `${width}rpx`,
        height: `${height}rpx`,
    };
}

const kickerStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.05)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.002)}rpx`,
}));

const editionStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.044)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.004)}rpx`,
}));

const badgeStyle = computed(() => {
    if (isSecret.value) {
        // front-egg.jpg 右下角自带空心圆：圆心 (82.06%, 86.54%)，直径约 20.8% 卡宽
        const size = Math.round(props.width * 0.21);
        const offset = Math.round(props.width * 0.0745);
        return {
            width: `${size}rpx`,
            height: `${size}rpx`,
            right: `${offset}rpx`,
            bottom: `${offset}rpx`,
        };
    }
    const size = Math.round(props.width * 0.2);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        right: `${-Math.round(props.width * 0.018)}rpx`,
        bottom: `${-Math.round(props.width * 0.03)}rpx`,
    };
});

const badgeCnStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.064)}rpx`,
}));

const badgeEnStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.027)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.003)}rpx`,
}));

const nameStyle = computed(() => {
    const length = props.card?.name?.length ?? 4;
    const factor = length <= 4 ? 0.15 : length === 5 ? 0.124 : 0.104;
    return {
        fontSize: `${Math.round(props.width * factor)}rpx`,
        letterSpacing: `${Math.round(props.width * 0.005)}rpx`,
    };
});

const messageStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.054)}rpx`,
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
    fontSize: `${Math.round(props.width * 0.038)}rpx`,
    gap: `${Math.round(props.width * 0.027)}rpx`,
    paddingRight: `${Math.round(props.width * 0.17)}rpx`,
}));

const powerStyle = computed(() => ({
    gap: `${Math.round(props.width * 0.012)}rpx`,
}));

const powerCellsStyle = computed(() => ({
    gap: `${Math.round(props.width * 0.009)}rpx`,
}));

const powerCellStyle = computed(() => ({
    width: `${Math.round(props.width * 0.038)}rpx`,
    height: `${Math.round(props.width * 0.018)}rpx`,
    borderRadius: `${Math.round(props.width * 0.009)}rpx`,
}));

const powerLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.032)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.002)}rpx`,
}));

const powerValueStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.042)}rpx`,
}));

const sealWordStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.072)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

const sealLabelStyle = computed(() => ({
    fontSize: `${Math.round(props.width * 0.017)}rpx`,
    letterSpacing: `${Math.round(props.width * 0.006)}rpx`,
}));

const sealStyle = computed(() => {
    const size = Math.round(props.width * 0.17);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        top: `${Math.round(props.width * 0.08)}rpx`,
        right: `${Math.round(props.width * 0.05)}rpx`,
    };
});

// ── 处方笺背面排版 ──
// 彩蛋 / DUO 背面是「back.jpg 画面 + 下方奶油纸面板」，字号按纸面板高度收紧
const rxTitleStyle = computed(() => ({
    fontSize: `${Math.round(props.width * (isSecret.value ? 0.056 : 0.118))}rpx`,
    letterSpacing: `${Math.round(props.width * (isSecret.value ? 0.004 : 0.008))}rpx`,
}));

const rxLabelStyle = computed(() => {
    if (isSecret.value) {
        return {
            fontSize: `${Math.round(props.width * (isDuo.value ? 0.034 : 0.038))}rpx`,
        };
    }
    return {
        fontSize: `${Math.round(props.width * (isDuo.value ? 0.04 : 0.044))}rpx`,
    };
});

const rxKickerStyle = computed(() => {
    if (isSecret.value) {
        return { fontSize: `${Math.round(props.width * 0.027)}rpx` };
    }
    return {
        fontSize: `${Math.round(props.width * (isDuo.value ? 0.028 : 0.03))}rpx`,
    };
});

const rxTinyStyle = computed(() => ({
    fontSize: `${Math.round(props.width * (isSecret.value ? 0.028 : 0.032))}rpx`,
}));

const rxTagStyle = computed(() => ({
    fontSize: `${Math.round(props.width * (isSecret.value ? 0.032 : 0.038))}rpx`,
}));

const rxAdviceStyle = computed(() => {
    if (isSecret.value) {
        return {
            fontSize: `${Math.round(props.width * (isDuo.value ? 0.0385 : 0.044))}rpx`,
        };
    }
    return { fontSize: `${Math.round(props.width * 0.053)}rpx` };
});

const rxNoteStyle = computed(() => ({
    fontSize: `${Math.round(props.width * (isSecret.value ? 0.04 : 0.05))}rpx`,
}));

const rxAvatarSize = computed(() => {
    if (isSecret.value) {
        return Math.round(props.width * (isDuo.value ? 0.072 : 0.1));
    }
    return Math.round(props.width * (isDuo.value ? 0.09 : 0.185));
});

const rxAvatarStyle = computed(() => ({
    width: `${rxAvatarSize.value}rpx`,
    height: `${rxAvatarSize.value}rpx`,
}));

const rxMascotSize = computed(() => Math.round(rxAvatarSize.value * 0.82));

const rxStampStyle = computed(() => {
    if (isSecret.value) {
        const size = Math.round(props.width * 0.15);
        return {
            width: `${size}rpx`,
            height: `${size}rpx`,
            fontSize: `${Math.round(props.width * 0.062)}rpx`,
        };
    }
    const size = Math.round(props.width * 0.2);
    return {
        width: `${size}rpx`,
        height: `${size}rpx`,
        fontSize: `${Math.round(props.width * 0.09)}rpx`,
    };
});

const prescriptions = computed(() => {
    if (!props.card) return [];
    const entries: Array<{
        visual: PetVisual;
        label: string;
        advice: string;
        art: string | null;
        sticker: boolean;
    }> = [];
    const push = (visual: PetVisual) => {
        const art = MOOD_CARD_SPECIES_ART[visual.species];
        entries.push({
            visual,
            label: MOOD_CARD_SPECIES_DISPLAY[visual.species],
            advice: MOOD_CARD_PRESCRIPTIONS[visual.species],
            art: art ? art.avatar : null,
            sticker: art ? art.sticker : false,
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
    return Math.max(1, Math.min(5, Math.round(energy / 10)));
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
const pokeTick = ref(0);
let pokeIndex = 0;

function initialPetAction(): PetAction {
    return props.card && props.card.kind !== "normal" ? "happy" : "idle";
}

function pokePet() {
    const action = PET_POKE_ACTIONS[pokeIndex % PET_POKE_ACTIONS.length];
    pokeIndex += 1;
    petAction.value = action;
    pokeTick.value += 1;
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
        pokeTick.value = 0;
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
    border-radius: 36rpx;
    box-shadow:
        8rpx 10rpx 0 rgba(58, 44, 34, 0.14),
        0 20rpx 44rpx rgba(110, 78, 48, 0.16);
}

.mood-card--egg {
    box-shadow:
        8rpx 10rpx 0 rgba(58, 44, 34, 0.14),
        0 20rpx 44rpx rgba(110, 78, 48, 0.16),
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
    border-radius: 52rpx;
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
    border-radius: 36rpx;
    backface-visibility: hidden;
    background: transparent;
}

.mood-card__face--front {
    transform: rotateY(0deg);
    overflow: visible;
}

.mood-card__face--back {
    transform: rotateY(180deg);
    overflow: hidden;
    background: #fcf4e4;
}

/* 正面裁剪容器：所有卡面视觉都在这里裁圆角，物种印章放在外层压卡角 */
.mood-card__clip {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    overflow: hidden;
    box-sizing: border-box;
    border: 3rpx solid #45362b;
    border-radius: 36rpx;
    background:
        radial-gradient(
            circle at 18% 10%,
            rgba(255, 247, 228, 0.9) 0%,
            rgba(255, 247, 228, 0) 42%
        ),
        linear-gradient(165deg, #fffdf7 0%, #fef8ee 48%, #fbf1e0 100%);
}

/* 彩蛋 / DUO：旧卡面底图铺满，去掉与底图打架的奶油纸底和描边 */
.mood-card--egg .mood-card__clip {
    border: 0;
    background: transparent;
}

.mood-card__art {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 0;
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

.mood-card__art--back {
    z-index: 0;
}

.mood-card__paper {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background: radial-gradient(
        circle at 50% 36%,
        rgba(255, 255, 255, 0.55) 0%,
        rgba(255, 255, 255, 0) 62%
    );
    pointer-events: none;
}

/* 奶油纸纹：斜向细排线 */
.mood-card__hatch {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background-image: repeating-linear-gradient(
        45deg,
        rgba(120, 96, 72, 0.055) 0,
        rgba(120, 96, 72, 0.055) 1.5rpx,
        rgba(120, 96, 72, 0) 1.5rpx,
        rgba(120, 96, 72, 0) 9rpx
    );
    opacity: 0.85;
    pointer-events: none;
}

/* ── 彩蛋卡：金属描边 + 全息边缘（适配新卡框） ── */
.mood-card__egg-glow {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    background: radial-gradient(
        circle at 50% 42%,
        rgba(255, 228, 178, 0.24) 0%,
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
        rgba(255, 255, 255, 0.34) 32%,
        rgba(161, 231, 255, 0.26) 48%,
        rgba(255, 190, 241, 0.26) 62%,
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
        rgba(255, 155, 220, 0.24) 38%,
        rgba(140, 255, 224, 0.22) 54%,
        rgba(255, 235, 160, 0.2) 68%,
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
    height: 1.6%;
    border-radius: 36rpx 36rpx 0 0;
}

.mood-card__holo-edge--bottom {
    right: 0;
    bottom: 0;
    left: 0;
    height: 1.6%;
    border-radius: 0 0 36rpx 36rpx;
}

.mood-card__holo-edge--left {
    top: 0;
    bottom: 0;
    left: 0;
    width: 1.5%;
    border-radius: 36rpx 0 0 36rpx;
}

.mood-card__holo-edge--right {
    top: 0;
    right: 0;
    bottom: 0;
    width: 1.5%;
    border-radius: 0 36rpx 36rpx 0;
}

.mood-card__metal-frame {
    display: none;
}

/* ── 内金线框 + 四角金线角花 ── */
.mood-card__frame {
    position: absolute;
    top: 2.2%;
    right: 4.6%;
    bottom: 2.2%;
    left: 4.6%;
    z-index: 5;
    border: 2rpx solid rgba(178, 138, 88, 0.75);
    border-radius: 24rpx;
    pointer-events: none;
}

.mood-card__frame::after {
    content: "";
    position: absolute;
    top: 6rpx;
    right: 6rpx;
    bottom: 6rpx;
    left: 6rpx;
    border: 1rpx solid rgba(178, 138, 88, 0.36);
    border-radius: 18rpx;
    pointer-events: none;
}

.mood-card--egg .mood-card__frame {
    border-color: rgba(176, 150, 200, 0.72);
}

.mood-card--egg .mood-card__frame::after {
    border-color: rgba(214, 219, 229, 0.68);
}

.mood-card__corner {
    position: absolute;
    z-index: 6;
    width: 28rpx;
    height: 28rpx;
    pointer-events: none;
}

.mood-card__corner::before,
.mood-card__corner::after {
    content: "";
    position: absolute;
    box-sizing: border-box;
    border-color: rgba(178, 138, 88, 0.92);
    border-style: solid;
    border-width: 0;
}

.mood-card__corner::before {
    top: 0;
    left: 0;
    width: 22rpx;
    height: 22rpx;
    border-top-width: 2rpx;
    border-left-width: 2rpx;
    border-top-left-radius: 12rpx;
}

.mood-card__corner::after {
    top: 8rpx;
    left: 8rpx;
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: rgba(178, 138, 88, 0.7);
}

.mood-card--egg .mood-card__corner::before {
    border-color: rgba(176, 150, 200, 0.85);
}

.mood-card__corner--tl {
    top: 3.4%;
    left: 5.9%;
}

.mood-card__corner--tr {
    top: 3.4%;
    right: 5.9%;
    transform: scaleX(-1);
}

.mood-card__corner--bl {
    bottom: 3.4%;
    left: 5.9%;
    transform: scaleY(-1);
}

.mood-card__corner--br {
    right: 5.9%;
    bottom: 3.4%;
    transform: scale(-1, -1);
}

/* ── 彩蛋 / DUO 正面：内容收进旧底图的浅色中区，避开四角电路装饰 ── */
.mood-card--egg .mood-card__content {
    top: 12.5%;
    right: 11.5%;
    bottom: 12.5%;
    left: 11.5%;
}

.mood-card--egg .mood-card__edition-row {
    top: 3%;
}

.mood-card--egg .mood-card__holo-edge {
    opacity: 0.45;
}

/* ── 顶部限量编号 pill ── */
.mood-card__edition-row {
    position: absolute;
    top: 2.8%;
    right: 0;
    left: 0;
    z-index: 7;
    display: flex;
    justify-content: center;
    pointer-events: none;
}

.mood-card__edition {
    display: inline-flex;
    align-items: center;
    gap: 10rpx;
    padding: 9rpx 24rpx;
    box-sizing: border-box;
    border: 2rpx solid rgba(74, 56, 44, 0.62);
    border-radius: 999rpx;
    background: rgba(255, 253, 246, 0.94);
    font-weight: 700;
    line-height: 1.1;
    color: #3d2e22;
    white-space: nowrap;
    box-shadow: 3rpx 3rpx 0 rgba(58, 44, 34, 0.16);
    pointer-events: none;
}

.mood-card__edition--secret {
    border-color: rgba(242, 90, 78, 0.7);
    background: rgba(255, 251, 246, 0.94);
    color: #e24b3e;
}

.mood-card__edition-dot {
    width: 7rpx;
    height: 7rpx;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.8;
}

/* ── 右下角物种圆形印章（压卡角、略旋转、虚线圆框） ── */
.mood-card__species-badge {
    position: absolute;
    z-index: 9;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border: 3rpx solid #3b2c22;
    border-radius: 50%;
    background: #fff9ee;
    box-shadow: 5rpx 6rpx 0 rgba(59, 44, 34, 0.88);
    color: #33251b;
    line-height: 1;
    transform: rotate(-7deg);
    pointer-events: none;
}

.mood-card__species-badge::before {
    content: "";
    position: absolute;
    top: 9%;
    right: 9%;
    bottom: 9%;
    left: 9%;
    border: 2rpx dashed rgba(59, 44, 34, 0.5);
    border-radius: 50%;
}

.mood-card__species-badge--secret {
    border-color: #e2513f;
    background: #fffaf2;
    color: #d9443a;
    box-shadow:
        5rpx 6rpx 0 rgba(59, 44, 34, 0.85),
        0 0 14rpx rgba(255, 150, 120, 0.45);
}

.mood-card__species-badge--secret::before {
    border-color: rgba(226, 81, 63, 0.45);
}

.mood-card__species-cn {
    font-weight: 900;
    line-height: 1;
}

.mood-card__species-en {
    margin-top: 5rpx;
    font-weight: 800;
    line-height: 1;
    opacity: 0.86;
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
        rgba(255, 255, 255, 0.3) 0%,
        rgba(255, 255, 255, 0.1) 24%,
        rgba(255, 255, 255, 0) 48%
    );
    opacity: 0.7;
    pointer-events: none;
}

.mood-card--egg .mood-card__glare {
    opacity: 0.5;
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

/* ── 彩蛋印章 ── */
.mood-card__seal {
    position: absolute;
    z-index: 8;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #ff6659;
    pointer-events: none;
}

.mood-card__seal-ring {
    position: absolute;
    top: 6%;
    right: 6%;
    bottom: 6%;
    left: 6%;
    border: 1rpx dashed rgba(255, 102, 89, 0.5);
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
    border: 2rpx solid rgba(255, 102, 89, 0.45);
    border-radius: 50%;
    animation: sealPulse 2.8s ease-out infinite;
    pointer-events: none;
}

.mood-card__seal-glow {
    position: absolute;
    top: -8%;
    right: -8%;
    bottom: -8%;
    left: -8%;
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
    font-weight: 900;
    line-height: 1;
    color: #f7523f;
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
    font-weight: 700;
    color: #e2513f;
    opacity: 0.78;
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

/* ── 正面内容 ── */
.mood-card__content {
    position: absolute;
    top: 10.4%;
    right: 7.6%;
    bottom: 6.2%;
    left: 7.6%;
    z-index: 7;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    color: #33251b;
}

.mood-card__kicker {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    padding: 9rpx 24rpx;
    box-sizing: border-box;
    border: 2rpx solid rgba(176, 136, 86, 0.55);
    border-radius: 999rpx;
    background: rgba(255, 253, 247, 0.86);
    font-weight: 700;
    line-height: 1.1;
    color: #5b4635;
    white-space: nowrap;
}

.mood-card__kicker-icon {
    font-size: 0.92em;
    line-height: 1;
    color: #ff9a3d;
}

.mood-card__name {
    margin-top: 20rpx;
    font-weight: 900;
    line-height: 1.12;
    color: #2b1e15;
    white-space: nowrap;
}

.mood-card__message {
    margin-top: 20rpx;
    max-width: 96%;
    line-height: 1.62;
    font-weight: 600;
    color: #4b3a2d;
}

.mood-card__message-line {
    display: block;
}

.mood-card__pet {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    cursor: pointer;
}

.mood-card__pet-unit {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    flex-shrink: 0;
}

.mood-card__pet-unit--duo {
    margin: 0 4rpx;
}

.mood-card__pet-art {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    transform-origin: center bottom;
}

.mood-card__pet-art--bear {
    filter: drop-shadow(0 8rpx 10rpx rgba(120, 90, 72, 0.16));
}

.mood-card__pet-img {
    display: block;
    width: 100%;
    height: 100%;
}

.mood-card__pet-art--poke {
    animation: petPoke 0.72s cubic-bezier(0.3, 0.8, 0.3, 1);
}

.mood-card__pet-heart-deco {
    position: absolute;
    top: 16%;
    left: 12%;
    z-index: 1;
    font-size: 52rpx;
    line-height: 1;
    color: #ff8f84;
    opacity: 0.9;
    transform: rotate(-12deg);
    pointer-events: none;
}

.mood-card__pet-spark-deco {
    position: absolute;
    top: 10%;
    right: 12%;
    z-index: 1;
    width: 44rpx;
    height: 44rpx;
    background: linear-gradient(160deg, #ffe06a 0%, #ffc531 100%);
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
    pointer-events: none;
}

.mood-card__pet-heart {
    position: absolute;
    top: 16%;
    left: 50%;
    font-size: 44rpx;
    line-height: 1;
    color: #ff6659;
    text-shadow: 0 2rpx 0 rgba(255, 255, 255, 0.7);
    transform: translate(-50%, 0);
    animation: heartFloat 0.9s ease-out forwards;
    pointer-events: none;
}

.mood-card--egg .mood-card__pet {
    padding-right: 0;
}

.mood-card__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    box-sizing: border-box;
    font-weight: 600;
    letter-spacing: 1rpx;
    color: #6e5a49;
}

.mood-card__serial {
    white-space: nowrap;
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
    background: #eadfce;
    box-shadow: inset 0 0 0 1rpx rgba(110, 90, 73, 0.08);
}

.mood-card__power-cell--on {
    background: linear-gradient(135deg, #ffb347 0%, #ff6659 100%);
    box-shadow: 0 0 8rpx rgba(255, 102, 89, 0.35);
    animation: powerPulse 3.6s ease-in-out infinite;
}

.mood-card__power-label {
    color: #6e5a49;
}

.mood-card__power-value {
    font-weight: 800;
    letter-spacing: 0;
    color: #3a2c22;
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
        rgba(255, 255, 255, 0.2) 46%,
        rgba(255, 255, 255, 0) 62%
    );
    pointer-events: none;
}

/* ── 背面：奶油纸纹处方笺 ── */
.rx-paper {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    padding: 4.8% 6.4% 3.8%;
    overflow: hidden;
    border: 3rpx solid #45362b;
    border-radius: 36rpx;
    color: #3b2b1f;
    background:
        radial-gradient(
            circle at 84% 8%,
            rgba(255, 235, 190, 0.55) 0%,
            rgba(255, 235, 190, 0) 44%
        ),
        linear-gradient(160deg, #fffcf4 0%, #fdf6e8 55%, #f9eeda 100%);
}

.rx-hatch {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background-image:
        repeating-linear-gradient(
            0deg,
            rgba(120, 96, 72, 0.045) 0,
            rgba(120, 96, 72, 0.045) 1rpx,
            rgba(120, 96, 72, 0) 1rpx,
            rgba(120, 96, 72, 0) 46rpx
        ),
        repeating-linear-gradient(
            45deg,
            rgba(120, 96, 72, 0.035) 0,
            rgba(120, 96, 72, 0.035) 1.5rpx,
            rgba(120, 96, 72, 0) 1.5rpx,
            rgba(120, 96, 72, 0) 10rpx
        );
    pointer-events: none;
}

.rx-frame {
    position: absolute;
    top: 1.8%;
    right: 3.6%;
    bottom: 1.8%;
    left: 3.6%;
    border: 2rpx solid rgba(178, 138, 88, 0.5);
    border-radius: 24rpx;
    pointer-events: none;
}

.rx-star {
    position: absolute;
    top: 0.6%;
    right: 1.8%;
    z-index: 5;
    width: 54rpx;
    height: 54rpx;
    background: #3b2c22;
    clip-path: polygon(
        50% 0%,
        61% 35%,
        98% 35%,
        68% 57%,
        79% 91%,
        50% 70%,
        21% 91%,
        32% 57%,
        2% 35%,
        39% 35%
    );
    transform: rotate(8deg);
    pointer-events: none;
}

.rx-star__inner {
    position: absolute;
    top: 9%;
    right: 9%;
    bottom: 9%;
    left: 9%;
    background: linear-gradient(160deg, #ffe06a 0%, #ffc531 100%);
    clip-path: polygon(
        50% 0%,
        61% 35%,
        98% 35%,
        68% 57%,
        79% 91%,
        50% 70%,
        21% 91%,
        32% 57%,
        2% 35%,
        39% 35%
    );
}

.rx-corner {
    position: absolute;
    z-index: 1;
    width: 34rpx;
    height: 34rpx;
    border: 0 solid rgba(190, 150, 100, 0.62);
    pointer-events: none;
}

.rx-corner--tl {
    top: 3.4%;
    left: 5.2%;
    border-top-width: 2rpx;
    border-left-width: 2rpx;
    border-top-left-radius: 18rpx;
}

.rx-corner--bl {
    bottom: 3.2%;
    left: 5.2%;
    border-bottom-width: 2rpx;
    border-left-width: 2rpx;
    border-bottom-left-radius: 18rpx;
}

.rx-corner--br {
    right: 5.2%;
    bottom: 3.2%;
    border-right-width: 2rpx;
    border-bottom-width: 2rpx;
    border-bottom-right-radius: 18rpx;
}

.rx-header {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 1.8%;
    margin-top: 8rpx;
    padding-right: 0;
}

.rx-avatar-group {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 8rpx;
}

.rx-pet-avatar {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    overflow: hidden;
    border-radius: 22rpx;
}

.rx-pet-avatar--sticker {
    background: transparent;
}

.rx-pet-avatar--framed {
    padding: 4rpx;
    border: 2rpx solid #d3b089;
    background: #fff9ee;
}

.rx-pet-avatar__img {
    display: block;
    width: 100%;
    height: 100%;
}

.rx-header-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8rpx;
}

.rx-pet-label {
    font-weight: 800;
    color: #3a2a1e;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.rx-kicker {
    flex-shrink: 0;
    padding: 7rpx 12rpx;
    box-sizing: border-box;
    border: 2rpx solid #ff7a6c;
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.6);
    font-weight: 700;
    line-height: 1.1;
    color: #f25a4e;
    white-space: nowrap;
}

.rx-title-row {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 4%;
    margin-top: 2.4%;
}

.rx-title-line {
    flex: 1;
    height: 2rpx;
    background-image: repeating-linear-gradient(
        90deg,
        rgba(74, 55, 40, 0.42) 0,
        rgba(74, 55, 40, 0.42) 12rpx,
        rgba(74, 55, 40, 0) 12rpx,
        rgba(74, 55, 40, 0) 22rpx
    );
}

.rx-title {
    font-weight: 900;
    line-height: 1.1;
    color: #2e2118;
    white-space: nowrap;
}

.rx-body {
    position: relative;
    z-index: 2;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding-top: 2.6%;
}

.rx-advice-list {
    display: flex;
    flex-direction: column;
    gap: 2.4%;
}

.rx-advice-item {
    display: flex;
    flex-direction: column;
}

.rx-advice-tag {
    margin-bottom: 2rpx;
    font-weight: 800;
    color: #f25a4e;
}

.rx-pet-advice {
    line-height: 1.62;
    font-weight: 500;
    color: #3a2c22;
}

.rx-note-zone {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 0;
    margin-top: 4%;
    padding: 4% 5%;
    box-sizing: border-box;
    border: 2rpx dashed rgba(96, 80, 64, 0.45);
    border-radius: 24rpx;
    background: rgba(255, 253, 247, 0.5);
    cursor: pointer;
}

.rx-note-zone--filled {
    border-color: rgba(242, 90, 78, 0.45);
}

.rx-note-zone--stamped {
    background-image: radial-gradient(
        rgba(242, 90, 78, 0.05) 1rpx,
        rgba(242, 90, 78, 0) 1.3rpx
    );
    background-size: 10rpx 10rpx;
}

.rx-note-zone--stamped:not(.rx-note-zone--stamp-only) {
    padding-right: 32%;
}

.rx-note-placeholder {
    max-width: 86%;
    line-height: 1.7;
    color: #9c8b7a;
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
    border: 3rpx solid rgba(242, 90, 78, 0.82);
    border-radius: 50%;
    color: #e2513f;
    transform: translateY(-50%) rotate(-10deg);
    box-shadow:
        inset 0 0 0 2rpx rgba(242, 90, 78, 0.26),
        0 0 12rpx rgba(242, 90, 78, 0.16);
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
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
    padding-top: 2.2%;
    color: #8e7a66;
}

.rx-footer-copy,
.rx-footer-sign {
    white-space: nowrap;
}

.rx-footer-sign {
    font-weight: 700;
}

/* ── 彩蛋 / DUO 背面：back.jpg 画面铺满 + 下方内缩奶油纸面板 ── */
.rx-paper.rx-paper--secret {
    top: 51.5%;
    right: 4.2%;
    bottom: 1.2%;
    left: 4.2%;
    padding: 9rpx 16rpx 8rpx;
    border: 3rpx solid #24201f;
    border-radius: 26rpx 26rpx 34rpx 34rpx;
    background:
        radial-gradient(
            circle at 86% 10%,
            rgba(255, 235, 190, 0.5) 0%,
            rgba(255, 235, 190, 0) 46%
        ),
        linear-gradient(165deg, #fffaf0 0%, #fff6ea 55%, #fcebd4 100%);
    box-shadow: 4rpx 5rpx 0 rgba(36, 32, 31, 0.88);
}

.rx-paper--secret .rx-hatch {
    opacity: 0.7;
}

.rx-paper--secret .rx-frame,
.rx-paper--secret .rx-corner {
    display: none;
}

.rx-paper--secret .rx-star {
    top: 4rpx;
    right: 8rpx;
    width: 32rpx;
    height: 32rpx;
}

.rx-paper--secret .rx-header {
    margin-top: 0;
    gap: 1.4%;
}

.rx-paper--secret .rx-avatar-group {
    gap: 6rpx;
}

.rx-paper--secret .rx-pet-label {
    line-height: 1.1;
}

.rx-paper--secret .rx-kicker {
    padding: 4rpx 10rpx;
    border-width: 2rpx;
    line-height: 1.1;
}

.rx-paper--secret .rx-title-row {
    margin-top: 5rpx;
    gap: 3%;
}

.rx-paper--secret .rx-title-line {
    height: 2rpx;
    background-image: repeating-linear-gradient(
        90deg,
        rgba(74, 55, 40, 0.42) 0,
        rgba(74, 55, 40, 0.42) 8rpx,
        rgba(74, 55, 40, 0) 8rpx,
        rgba(74, 55, 40, 0) 15rpx
    );
}

.rx-paper--secret .rx-body {
    padding-top: 4rpx;
}

.rx-paper--secret .rx-advice-list {
    gap: 3rpx;
}

.rx-paper--secret .rx-advice-tag {
    margin-bottom: 0;
    line-height: 1.15;
}

.rx-paper--secret .rx-pet-advice {
    line-height: 1.38;
}

.rx-paper--secret .rx-note-zone {
    margin-top: 4rpx;
    padding: 4rpx 14rpx;
    border-radius: 16rpx;
    background: rgba(255, 253, 247, 0.72);
}

.rx-paper--secret .rx-note-zone--stamped:not(.rx-note-zone--stamp-only) {
    padding-right: 28%;
}

.rx-paper--secret .rx-note-placeholder {
    max-width: 96%;
    line-height: 1.5;
}

.rx-paper--secret .rx-note-text {
    line-height: 1.4;
}

.rx-paper--secret .rx-stamp {
    border-width: 2rpx;
    box-shadow:
        inset 0 0 0 1rpx rgba(242, 90, 78, 0.26),
        0 0 8rpx rgba(242, 90, 78, 0.16);
}

.rx-paper--secret .rx-note-zone:not(.rx-note-zone--stamp-only) .rx-stamp {
    right: 3%;
}

.rx-paper--secret .rx-stamp-cn {
    font-size: 0.56em;
    letter-spacing: 0;
}

.rx-paper--secret .rx-stamp-date {
    margin-top: 1rpx;
    font-size: 0.34em;
    letter-spacing: 0;
}

.rx-paper--secret .rx-footer {
    gap: 8rpx;
    padding-top: 4rpx;
}

.rx-paper--secret .rx-footer-copy,
.rx-paper--secret .rx-footer-sign {
    letter-spacing: 0;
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

@keyframes petPoke {
    0% {
        transform: translateY(0) rotate(0deg) scale(1);
    }
    25% {
        transform: translateY(-16rpx) rotate(-4deg) scale(1.04);
    }
    50% {
        transform: translateY(2rpx) rotate(3deg) scale(0.98);
    }
    75% {
        transform: translateY(-8rpx) rotate(-2deg) scale(1.01);
    }
    100% {
        transform: translateY(0) rotate(0deg) scale(1);
    }
}

@keyframes heartFloat {
    0% {
        opacity: 0;
        transform: translate(-50%, 10rpx) scale(0.6);
    }
    30% {
        opacity: 1;
        transform: translate(-50%, -16rpx) scale(1.1);
    }
    100% {
        opacity: 0;
        transform: translate(-50%, -70rpx) scale(1);
    }
}
</style>
