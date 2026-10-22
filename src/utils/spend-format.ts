import type { SpendReasonTag, SpendStatus } from "./spend-cloud";

export const STATUS_LABELS: Record<SpendStatus, string> = {
    pending: "等朋友中",
    approved: "可以下单",
    rejected: "先别下单",
    undecided: "已结束",
    revoked: "已收回",
};

export const REASON_TAG_OPTIONS: Array<{
    value: SpendReasonTag;
    label: string;
}> = [
    { value: "needless", label: "确实没必要" },
    { value: "alternative", label: "有替代品" },
    { value: "expensive", label: "价格偏高" },
    { value: "support", label: "这次值得买" },
];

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
    return `可以下单 ${yesCount} · 再想想 ${noCount}`;
}
