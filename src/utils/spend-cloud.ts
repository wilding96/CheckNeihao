export type SpendStatus =
    | "pending"
    | "approved"
    | "rejected"
    | "undecided"
    | "revoked";

export type SpendVote = "yes" | "no";
export type SpendReasonTag = "needless" | "alternative" | "expensive" | "support";

export interface SpendTagSummary {
    tag: SpendReasonTag;
    count: number;
}

export interface SpendRequestView {
    id: string;
    productName: string;
    priceCents: number;
    priceLabel: string;
    reason: string;
    alternative: string;
    status: SpendStatus;
    yesCount: number;
    noCount: number;
    minVotes: number;
    expiresAtMs: number;
    createdAtMs: number;
    isOwner: boolean;
    myVote: SpendVote | null;
    tagSummary: SpendTagSummary[];
    canVote: boolean;
    shareToken?: string;
}

interface ApiSuccess<T> {
    ok: true;
    data: T;
}

interface ApiFailure {
    ok: false;
    code: string;
    message: string;
}

export class SpendApiError extends Error {
    code: string;

    constructor(code: string, message: string) {
        super(message);
        this.name = "SpendApiError";
        this.code = code;
    }
}

async function callSpendApi<T>(
    action: string,
    data: object = {},
): Promise<T> {
    if (typeof wx === "undefined" || !wx.cloud) {
        throw new SpendApiError("NO_CLOUD", "请在微信小程序中使用此功能");
    }

    try {
        const response = await wx.cloud.callFunction({
            name: "spendApi",
            data: { action, data },
        });
        const payload = response.result as ApiSuccess<T> | ApiFailure | undefined;
        if (!payload) {
            throw new SpendApiError("EMPTY_RESPONSE", "服务没有返回结果，请重试");
        }
        if (!payload.ok) {
            throw new SpendApiError(payload.code, payload.message);
        }
        return payload.data;
    } catch (error) {
        if (error instanceof SpendApiError) throw error;
        throw new SpendApiError("NETWORK", "网络开小差了，请稍后重试");
    }
}

export function makeClientRequestId(): string {
    return `req_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 14)}`;
}

export interface CreateSpendInput {
    productName: string;
    price: string;
    reason: string;
    alternative: string;
    clientRequestId: string;
}

export function createSpendRequest(input: CreateSpendInput) {
    return callSpendApi<{
        request: SpendRequestView;
        shareToken: string | null;
    }>("create", input);
}

export async function listMySpendRequests(): Promise<SpendRequestView[]> {
    const result = await callSpendApi<{ requests: SpendRequestView[] }>(
        "listMine",
    );
    return result.requests;
}

export async function getSpendRequest(params: {
    requestId?: string;
    token?: string;
}): Promise<SpendRequestView> {
    const result = await callSpendApi<{ request: SpendRequestView }>(
        "detail",
        params,
    );
    return result.request;
}

export async function voteSpendRequest(params: {
    token: string;
    vote: SpendVote;
    reasonTag?: SpendReasonTag | "";
}): Promise<SpendRequestView> {
    try {
        const result = await callSpendApi<{ request: SpendRequestView }>(
            "vote",
            params,
        );
        return result.request;
    } catch (error) {
        if (!(error instanceof SpendApiError) || error.code !== "RETRYABLE") {
            throw error;
        }
        const result = await callSpendApi<{ request: SpendRequestView }>(
            "vote",
            params,
        );
        return result.request;
    }
}

export async function refreshSpendToken(requestId: string): Promise<string> {
    const result = await callSpendApi<{ shareToken: string }>("refreshToken", {
        requestId,
    });
    return result.shareToken;
}

export async function revokeSpendRequest(requestId: string): Promise<void> {
    await callSpendApi<{ requestId: string }>("revoke", { requestId });
}

export async function deleteSpendRequest(requestId: string): Promise<void> {
    await callSpendApi<{ requestId: string }>("delete", { requestId });
}
