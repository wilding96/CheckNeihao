import {
    applyPetAction,
    buildDesktopPetSvg,
    randomPetVisual,
    type PetAction,
    type PetSpecies,
    type PetVisual,
} from "@/data/desktop-pets";
import { svgToDataUrl } from "@/composables/use-cat-generator";

const STORAGE_KEY = "neihao_daily_pet_team_v1";
const DAY_MS = 86400000;
const IMAGE_CACHE_LIMIT = 80;

export const PET_COMPANION_SPECIES: PetSpecies[] = ["cat", "pig", "bear"];

export interface PetCompanion {
    key: PetSpecies;
    species: PetSpecies;
    visual: PetVisual;
}

export interface PetCompanionTeam {
    dateKey: string;
    pets: PetCompanion[];
    lead: PetCompanion;
}

interface StoredPetCompanionTeam extends PetCompanionTeam {
    version: 1;
}

type PetVisualFactory = (species: PetSpecies) => PetVisual;

const imageCache = new Map<string, string>();
let activeTeam: PetCompanionTeam | null = null;

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

function teamDateKey(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function teamDayIndex(date: Date): number {
    return Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
    );
}

function isPetVisual(value: unknown): value is PetVisual {
    if (!value || typeof value !== "object") return false;
    const visual = value as Partial<PetVisual>;
    return (
        PET_COMPANION_SPECIES.includes(visual.species as PetSpecies) &&
        typeof visual.coat === "string" &&
        typeof visual.eyes === "string" &&
        typeof visual.mouth === "string"
    );
}

function normalizeStoredTeam(value: unknown): PetCompanionTeam | null {
    if (!value || typeof value !== "object") return null;
    const stored = value as Partial<StoredPetCompanionTeam>;
    if (
        stored.version !== 1 ||
        typeof stored.dateKey !== "string" ||
        !Array.isArray(stored.pets) ||
        stored.pets.length !== PET_COMPANION_SPECIES.length
    ) {
        return null;
    }

    const pets: PetCompanion[] = [];
    for (let index = 0; index < PET_COMPANION_SPECIES.length; index += 1) {
        const expectedSpecies = PET_COMPANION_SPECIES[index];
        const pet = stored.pets[index] as Partial<PetCompanion> | undefined;
        if (
            !pet ||
            pet.species !== expectedSpecies ||
            !isPetVisual(pet.visual)
        ) {
            return null;
        }
        pets.push({
            key: expectedSpecies,
            species: expectedSpecies,
            visual: pet.visual,
        });
    }

    const lead =
        pets.find((pet) => pet.key === stored.lead?.key) ?? pets[0];
    return {
        dateKey: stored.dateKey,
        pets,
        lead,
    };
}

export function createDailyPetTeam(
    date = new Date(),
    createVisual: PetVisualFactory = randomPetVisual,
): PetCompanionTeam {
    const pets = PET_COMPANION_SPECIES.map((species) => ({
        key: species,
        species,
        visual: createVisual(species),
    }));
    const lead = pets[teamDayIndex(date) % pets.length] ?? pets[0];
    return {
        dateKey: teamDateKey(date),
        pets,
        lead,
    };
}

export function getDailyPetTeam(
    date = new Date(),
    createVisual: PetVisualFactory = randomPetVisual,
): PetCompanionTeam {
    const dateKey = teamDateKey(date);
    if (activeTeam?.dateKey === dateKey) return activeTeam;

    try {
        const raw = uni.getStorageSync(STORAGE_KEY);
        const stored =
            typeof raw === "string" && raw
                ? normalizeStoredTeam(JSON.parse(raw))
                : normalizeStoredTeam(raw);
        if (stored?.dateKey === dateKey) {
            activeTeam = stored;
            return stored;
        }
    } catch {
        // 缓存损坏时重新生成当日小队。
    }

    const team = createDailyPetTeam(date, createVisual);
    activeTeam = team;
    try {
        uni.setStorageSync(STORAGE_KEY, {
            version: 1,
            ...team,
        } satisfies StoredPetCompanionTeam);
    } catch {
        // 本地存储不可用时仍保留当前会话内的稳定小队。
    }
    return team;
}

export function getPetImageSrc(
    visual: PetVisual,
    action: PetAction = "idle",
): string {
    const key = [
        visual.species,
        visual.coat,
        visual.eyes,
        visual.mouth,
        action,
    ].join("|");
    const cached = imageCache.get(key);
    if (cached) return cached;

    const svg = buildDesktopPetSvg(applyPetAction(visual, action));
    const src = svgToDataUrl(svg);
    if (imageCache.size >= IMAGE_CACHE_LIMIT) {
        const oldestKey = imageCache.keys().next().value;
        if (oldestKey) imageCache.delete(oldestKey);
    }
    imageCache.set(key, src);
    return src;
}
