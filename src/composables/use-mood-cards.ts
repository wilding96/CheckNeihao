import type { PetVisual } from "@/data/desktop-pets";
import {
    getMoodCardPreset,
    type MoodCard,
    type MoodCardKind,
    type MoodCardSource,
} from "@/data/mood-cards";
import { getDailyPetTeam } from "@/composables/use-pet-companion";

const STORAGE_KEY = "neihao_mood_cards_v1";
export const DAILY_EGG_RATE = 0.12;

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

export function moodDateKey(date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function moodDateLabel(date = new Date()): string {
    const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} · 周${weekdays[date.getDay()]}`;
}

function isMoodCard(value: unknown): value is MoodCard {
    if (!value || typeof value !== "object") return false;
    const card = value as Partial<MoodCard>;
    return (
        typeof card.id === "string" &&
        (card.kind === "normal" || card.kind === "egg") &&
        (card.source === "tutorial" || card.source === "daily") &&
        typeof card.name === "string" &&
        typeof card.message === "string" &&
        typeof card.energy === "number" &&
        typeof card.serial === "string" &&
        typeof card.dateKey === "string" &&
        typeof card.obtainedAt === "number" &&
        !!card.pet &&
        typeof card.pet === "object"
    );
}

export function loadMoodCards(): MoodCard[] {
    try {
        const raw = uni.getStorageSync(STORAGE_KEY);
        const parsed =
            typeof raw === "string" && raw ? JSON.parse(raw) : raw;
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(isMoodCard);
    } catch {
        return [];
    }
}

export function saveMoodCards(cards: MoodCard[]): void {
    try {
        uni.setStorageSync(STORAGE_KEY, cards);
    } catch {
        // 本地存储不可用时保留当前会话内的卡片。
    }
}

export function resetMoodCards(): void {
    try {
        uni.removeStorageSync(STORAGE_KEY);
    } catch {
        // 本地存储不可用时无需处理。
    }
}

function pickPet(kind: MoodCardKind, date: Date): PetVisual {
    const team = getDailyPetTeam(date);
    if (kind === "normal") return team.lead.visual;
    const leadIndex = team.pets.findIndex(
        (pet) => pet.key === team.lead.key,
    );
    const eggIndex = leadIndex >= 0 ? (leadIndex + 1) % team.pets.length : 1;
    return team.pets[eggIndex]?.visual ?? team.lead.visual;
}

export function createMoodCard(
    kind: MoodCardKind,
    source: MoodCardSource,
    date = new Date(),
    sequence = 1,
): MoodCard {
    const preset = getMoodCardPreset(kind, source, date);
    const dateKey = moodDateKey(date);
    return {
        id: `${dateKey}-${source}-${kind}-${Date.now()}`,
        kind,
        source,
        name: preset.name,
        message: preset.message,
        energy: preset.energy,
        serial: `NH-${dateKey.replace(/-/g, "")}-${pad(sequence)}`,
        dateKey,
        obtainedAt: Date.now(),
        pet: pickPet(kind, date),
    };
}

export function getTodayDailyCard(
    cards: MoodCard[],
    date = new Date(),
): MoodCard | null {
    const dateKey = moodDateKey(date);
    for (let index = cards.length - 1; index >= 0; index -= 1) {
        const card = cards[index];
        if (card.dateKey === dateKey && card.source === "daily") return card;
    }
    return null;
}

export function getTutorialStage(
    cards: MoodCard[],
): "normal" | "egg" | "done" {
    if (cards.some((card) => card.source === "tutorial" && card.kind === "egg")) {
        return "done";
    }
    if (
        cards.some(
            (card) => card.source === "tutorial" && card.kind === "normal",
        )
    ) {
        return "egg";
    }
    return "normal";
}

export function isTutorialDone(cards: MoodCard[]): boolean {
    return getTutorialStage(cards) === "done";
}
