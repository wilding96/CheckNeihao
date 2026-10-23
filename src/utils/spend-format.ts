import type {
    SpendPublicCategory,
    SpendReasonTag,
    SpendStatus,
} from "./spend-cloud";

export const STATUS_LABELS: Record<SpendStatus, string> = {
    pending: "等朋友中",
    approved: "可以",
    rejected: "再想想",
    undecided: "没结论",
    revoked: "已收回",
};

export const PUBLIC_STATUS_LABELS: Record<SpendStatus, string> = {
    ...STATUS_LABELS,
    pending: "等大家中",
};

export const REASON_TAG_OPTIONS: Array<{
    value: SpendReasonTag;
    label: string;
}> = [
    { value: "needless", label: "确实没必要" },
    { value: "alternative", label: "有替代品" },
    { value: "expensive", label: "成本偏高" },
    { value: "support", label: "值得一试" },
];

export const PUBLIC_CATEGORY_OPTIONS: Array<{
    value: SpendPublicCategory;
    label: string;
}> = [
    { value: "life", label: "生活" },
    { value: "relationship", label: "关系" },
    { value: "work", label: "工作" },
    { value: "study", label: "学习" },
    { value: "consumption", label: "消费" },
    { value: "other", label: "其他" },
];

export function publicCategoryLabel(category: SpendPublicCategory | null) {
    return (
        PUBLIC_CATEGORY_OPTIONS.find((option) => option.value === category)
            ?.label ?? "其他"
    );
}

export function anonymousAliasTone(alias: string) {
    return (alias.charCodeAt(0) || 0) % 5;
}

export function reasonTagLabel(tag: SpendReasonTag): string {
    return REASON_TAG_OPTIONS.find((option) => option.value === tag)?.label ?? "其他";
}

export function remainingLabel(expiresAtMs: number, now = Date.now()): string {
    const remaining = expiresAtMs - now;
    if (remaining <= 0) return "已截止";
    const minutes = Math.ceil(remaining / 60000);
    if (minutes < 60) return `还剩 ${minutes} 分钟`;
    const hours = Math.ceil(minutes / 60);
    return `还剩 ${hours} 小时`;
}

export function voteSummary(yesCount: number, noCount: number): string {
    return `可以 ${yesCount} · 再想想 ${noCount}`;
}
