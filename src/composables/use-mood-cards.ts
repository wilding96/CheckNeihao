import type { PetVisual } from "@/data/desktop-pets";
import {
    MOOD_CARD_DAILY_EGG_RATE,
    formatMoodCardSerial,
    getMoodCardPreset,
    type MoodCard,
    type MoodCardKind,
    type MoodCardSource,
} from "@/data/mood-cards";
import { getDailyPetTeam } from "@/composables/use-pet-companion";

const STORAGE_KEY = "neihao_mood_cards_v1";
export const DAILY_EGG_RATE = MOOD_CARD_DAILY_EGG_RATE;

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

function isPetVisualLike(value: unknown): value is PetVisual {
    if (!value || typeof value !== "object") return false;
    const pet = value as Partial<PetVisual>;
    return (
        (pet.species === "cat" ||
            pet.species === "pig" ||
            pet.species === "bear") &&
        typeof pet.coat === "string" &&
        typeof pet.eyes === "string" &&
        typeof pet.mouth === "string"
    );
}

function isMoodCardKind(value: unknown): value is MoodCardKind {
    return value === "normal" || value === "egg" || value === "duo";
}

function isMoodCard(value: unknown): value is MoodCard {
    if (!value || typeof value !== "object") return false;
    const card = value as Partial<MoodCard>;
    if (
        typeof card.id !== "string" ||
        !isMoodCardKind(card.kind) ||
        (card.source !== "tutorial" && card.source !== "daily") ||
        typeof card.name !== "string" ||
        typeof card.message !== "string" ||
        typeof card.energy !== "number" ||
        typeof card.serial !== "string" ||
        typeof card.dateKey !== "string" ||
        typeof card.obtainedAt !== "number" ||
        !isPetVisualLike(card.pet)
    ) {
        return false;
    }
    if (card.kind === "duo" && !isPetVisualLike(card.pet2)) return false;
    if (card.pet2 !== undefined && !isPetVisualLike(card.pet2)) return false;
    if (card.note !== undefined && typeof card.note !== "string") return false;
    if (
        card.stampedAt !== undefined &&
        typeof card.stampedAt !== "number"
    ) {
        return false;
    }
    return true;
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

export type MoodCardBackPatch = Partial<Pick<MoodCard, "note" | "stampedAt">>;

export function patchStoredMoodCard(
    cardId: string,
    patch: MoodCardBackPatch,
): MoodCard[] {
    const cards = loadMoodCards();
    const next = cards.map((card) => {
        if (card.id !== cardId) return card;
        const updated: MoodCard = { ...card };
        if ("note" in patch) {
            if (patch.note) updated.note = patch.note;
            else delete updated.note;
        }
        if ("stampedAt" in patch) {
            if (patch.stampedAt) updated.stampedAt = patch.stampedAt;
            else delete updated.stampedAt;
        }
        return updated;
    });
    saveMoodCards(next);
    return next;
}

function pickPets(
    kind: MoodCardKind,
    date: Date,
): { pet: PetVisual; pet2?: PetVisual } {
    const team = getDailyPetTeam(date);
    const leadIndex = team.pets.findIndex(
        (pet) => pet.key === team.lead.key,
    );
    const nextIndex = leadIndex >= 0 ? (leadIndex + 1) % team.pets.length : 1;
    const nextPet = team.pets[nextIndex]?.visual ?? team.lead.visual;
    if (kind === "normal") return { pet: team.lead.visual };
    if (kind === "egg") return { pet: nextPet };
    return { pet: team.lead.visual, pet2: nextPet };
}

export function createMoodCard(
    kind: MoodCardKind,
    source: MoodCardSource,
    date = new Date(),
    sequence = 1,
): MoodCard {
    const preset = getMoodCardPreset(kind, source, date);
    const dateKey = moodDateKey(date);
    const { pet, pet2 } = pickPets(kind, date);
    return {
        id: `${dateKey}-${source}-${kind}-${Date.now()}`,
        kind,
        source,
        name: preset.name,
        message: preset.message,
        energy: preset.energy,
        serial: formatMoodCardSerial(kind, dateKey, sequence),
        dateKey,
        obtainedAt: Date.now(),
        pet,
        ...(pet2 ? { pet2 } : {}),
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
