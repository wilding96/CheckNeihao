# 消费冷静室 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有 NEI HAO 小程序中新增一个由分享链接驱动的熟人消费审批功能，并加入「内耗检测 / 消费冷静室」双 tab 导航。

**Architecture:** 前端使用 uni-app Vue 3 页面调用单一 `spendApi` 云函数；云函数通过 action 路由完成创建、列表、详情、投票、撤回、刷新令牌和删除。申请与投票分别存入 `spend_requests` 和 `spend_votes`，票数只由服务端事务更新。

**Tech Stack:** uni-app、Vue 3、TypeScript、微信云开发、`wx-server-sdk`、Node 内置测试运行器。

---

## File Structure

- `cloudfunctions/spendApi/domain.js`：纯业务规则、参数校验、金额换算、状态结算、稳定 ID。
- `cloudfunctions/spendApi/security.js`：微信文字内容安全检测封装。
- `cloudfunctions/spendApi/handlers.js`：云数据库读写、权限校验和投票事务。
- `cloudfunctions/spendApi/index.js`：云函数入口、OpenID 获取、action 路由和统一错误响应。
- `cloudfunctions/spendApi/package.json`、`config.json`：部署依赖和内容安全权限。
- `tests/spend-domain.test.mjs`：纯规则自动化测试。
- `src/utils/spend-cloud.ts`：前端云函数调用和响应类型。
- `src/utils/spend-format.ts`：前端状态、金额和倒计时格式化。
- `src/pages/spend/index.vue`：消费冷静室 tab 首页。
- `src/pages/spend-create/index.vue`：创建申请页。
- `src/pages/spend-detail/index.vue`：详情、投票、分享和管理页。
- `src/pages.json`：新增页面、双 tab 和页面标题。
- `package.json`：新增纯逻辑测试脚本。

## Task 1: Domain Rules and Tests

**Files:**
- Create: `cloudfunctions/spendApi/domain.js`
- Create: `tests/spend-domain.test.mjs`
- Modify: `package.json`

- [ ] **Step 1: Write the failing domain tests**

Create `tests/spend-domain.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
    ApiError,
    deriveStatus,
    formatPrice,
    normalizeCreateInput,
    normalizeVoteInput,
    priceToCents,
    settleAfterVote,
    voteDocId,
} = require("../cloudfunctions/spendApi/domain.js");

test("三票通过后结算为 approved", () => {
    assert.equal(settleAfterVote(2, 1), "approved");
});

test("三票驳回后结算为 rejected", () => {
    assert.equal(settleAfterVote(1, 2), "rejected");
});

test("不足三票时保持 pending", () => {
    assert.equal(settleAfterVote(1, 1), "pending");
});

test("已过期且不足三票时派生为 undecided", () => {
    assert.equal(
        deriveStatus("pending", 1, 1, Date.now() - 1, Date.now()),
        "undecided",
    );
});

test("已结算状态不会被读取时改写", () => {
    assert.equal(
        deriveStatus("approved", 2, 1, Date.now() - 1, Date.now()),
        "approved",
    );
});

test("价格按整数分换算且不经过浮点乘法", () => {
    assert.equal(priceToCents("15"), 1500);
    assert.equal(priceToCents("15.8"), 1580);
    assert.equal(priceToCents("15.08"), 1508);
    assert.equal(priceToCents("99999.99"), 9999999);
});

test("非法价格被拒绝", () => {
    assert.throws(() => priceToCents("0"), /价格/);
    assert.throws(() => priceToCents("12.345"), /价格/);
    assert.throws(() => priceToCents("100000"), /价格/);
});

test("创建参数会去除首尾空白并校验长度", () => {
    const result = normalizeCreateInput({
        productName: "  杨枝甘露  ",
        price: "15",
        reason: "  今天加班太累，想喝点甜的  ",
        alternative: "  回家泡茶  ",
        clientRequestId: "req_12345678",
    });

    assert.equal(result.productName, "杨枝甘露");
    assert.equal(result.priceCents, 1500);
    assert.equal(result.reason, "今天加班太累，想喝点甜的");
    assert.equal(result.alternative, "回家泡茶");
});

test("缺少购买理由时拒绝创建", () => {
    assert.throws(
        () =>
            normalizeCreateInput({
                productName: "耳机",
                price: "399",
                reason: "",
                alternative: "",
                clientRequestId: "req_12345678",
            }),
        /理由/,
    );
});

test("投票只接受 yes/no 和预设标签", () => {
    assert.deepEqual(normalizeVoteInput({ vote: "yes", reasonTag: "support" }), {
        vote: "yes",
        reasonTag: "support",
    });
    assert.throws(() => normalizeVoteInput({ vote: "maybe" }), ApiError);
    assert.throws(
        () => normalizeVoteInput({ vote: "no", reasonTag: "custom text" }),
        ApiError,
    );
});

test("同一申请与用户生成稳定投票 ID", () => {
    assert.equal(voteDocId("request-a", "user-a"), voteDocId("request-a", "user-a"));
    assert.notEqual(voteDocId("request-a", "user-a"), voteDocId("request-a", "user-b"));
});

test("金额格式化保留两位小数", () => {
    assert.equal(formatPrice(1500), "15.00");
    assert.equal(formatPrice(1508), "15.08");
});
```

- [ ] **Step 2: Add the test script**

In `package.json`, add this entry to `"scripts"` after `"type-check"`:

```json
"test:spend": "node --test tests/spend-domain.test.mjs"
```

The full scripts block should be:

```json
"scripts": {
  "dev:h5": "uni",
  "dev:mp-weixin": "uni -p mp-weixin",
  "build:h5": "uni build",
  "build:mp-weixin": "uni build -p mp-weixin && node scripts/sync-cloudfunctions.mjs",
  "sync:cloud": "node scripts/sync-cloudfunctions.mjs",
  "type-check": "vue-tsc --noEmit",
  "test:spend": "node --test tests/spend-domain.test.mjs"
}
```

- [ ] **Step 3: Run the tests and confirm the expected failure**

Run:

```powershell
npm run test:spend
```

Expected: FAIL because `cloudfunctions/spendApi/domain.js` does not exist.

- [ ] **Step 4: Implement the domain module**

Create `cloudfunctions/spendApi/domain.js`:

```js
const crypto = require("node:crypto");

const MIN_VOTES = 3;
const REQUEST_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PRODUCT_NAME = 40;
const MAX_REASON = 120;
const MAX_ALTERNATIVE = 80;
const ALLOWED_REASON_TAGS = new Set([
    "needless",
    "alternative",
    "expensive",
    "support",
]);

class ApiError extends Error {
    constructor(code, message) {
        super(message);
        this.name = "ApiError";
        this.code = code;
    }
}

function charLength(value) {
    return Array.from(String(value || "")).length;
}

function toMillis(value) {
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
}

function deriveStatus(status, yesCount, noCount, expiresAt, now = Date.now()) {
    if (status !== "pending") return status;
    if (yesCount + noCount >= MIN_VOTES) {
        return settleAfterVote(yesCount, noCount);
    }
    return toMillis(expiresAt) <= now ? "undecided" : "pending";
}

function settleAfterVote(yesCount, noCount) {
    if (yesCount + noCount < MIN_VOTES) return "pending";
    if (yesCount > noCount) return "approved";
    if (noCount > yesCount) return "rejected";
    return "undecided";
}

function priceToCents(input) {
    const raw = String(input ?? "").trim();
    if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(raw)) {
        throw new ApiError("INVALID_PRICE", "价格需为 0.01～99999.99 元，最多两位小数");
    }

    const [yuan, fraction = ""] = raw.split(".");
    const cents = Number(yuan) * 100 + Number(fraction.padEnd(2, "0"));
    if (cents < 1 || cents > 9999999) {
        throw new ApiError("INVALID_PRICE", "价格需为 0.01～99999.99 元");
    }
    return cents;
}

function formatPrice(cents) {
    return (Number(cents || 0) / 100).toFixed(2);
}

function normalizeCreateInput(input = {}) {
    const productName = String(input.productName ?? "").trim();
    const reason = String(input.reason ?? "").trim();
    const alternative = String(input.alternative ?? "").trim();
    const clientRequestId = String(input.clientRequestId ?? "").trim();
    const priceCents = priceToCents(input.price);

    if (charLength(productName) < 2 || charLength(productName) > MAX_PRODUCT_NAME) {
        throw new ApiError("INVALID_PRODUCT", "商品名称需为 2～40 个字符");
    }
    if (charLength(reason) < 5 || charLength(reason) > MAX_REASON) {
        throw new ApiError("INVALID_REASON", "购买理由需为 5～120 个字符");
    }
    if (charLength(alternative) > MAX_ALTERNATIVE) {
        throw new ApiError("INVALID_ALTERNATIVE", "替代方案不能超过 80 个字符");
    }
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(clientRequestId)) {
        throw new ApiError("INVALID_REQUEST_ID", "请求标识无效，请重新提交");
    }

    return {
        productName,
        priceCents,
        reason,
        alternative,
        clientRequestId,
    };
}

function normalizeVoteInput(input = {}) {
    const vote = String(input.vote ?? "");
    const reasonTag = input.reasonTag ? String(input.reasonTag) : "";
    if (vote !== "yes" && vote !== "no") {
        throw new ApiError("INVALID_VOTE", "请选择通过或驳回");
    }
    if (reasonTag && !ALLOWED_REASON_TAGS.has(reasonTag)) {
        throw new ApiError("INVALID_REASON_TAG", "审批标签无效");
    }
    return { vote, reasonTag };
}

function hashValue(value) {
    return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function createShareToken() {
    return crypto.randomBytes(24).toString("hex");
}

function hashShareToken(token) {
    return hashValue(`share:${token}`);
}

function requestDocId(ownerOpenid, clientRequestId) {
    return hashValue(`request:${ownerOpenid}:${clientRequestId}`).slice(0, 32);
}

function voteDocId(requestId, voterOpenid) {
    return hashValue(`vote:${requestId}:${voterOpenid}`).slice(0, 32);
}

function startOfBeijingDay(now = Date.now()) {
    const beijing = new Date(now + 8 * 60 * 60 * 1000);
    const year = beijing.getUTCFullYear();
    const month = beijing.getUTCMonth();
    const day = beijing.getUTCDate();
    return new Date(Date.UTC(year, month, day) - 8 * 60 * 60 * 1000);
}

module.exports = {
    ALLOWED_REASON_TAGS,
    ApiError,
    MAX_ALTERNATIVE,
    MAX_PRODUCT_NAME,
    MAX_REASON,
    MIN_VOTES,
    REQUEST_TTL_MS,
    charLength,
    createShareToken,
    deriveStatus,
    formatPrice,
    hashShareToken,
    normalizeCreateInput,
    normalizeVoteInput,
    priceToCents,
    requestDocId,
    settleAfterVote,
    startOfBeijingDay,
    toMillis,
    voteDocId,
};
```

- [ ] **Step 5: Run the tests and confirm they pass**

Run:

```powershell
npm run test:spend
```

Expected: 12 tests pass with 0 failures.

- [ ] **Step 6: Commit the domain layer**

Run:

```powershell
git add package.json package-lock.json cloudfunctions/spendApi/domain.js tests/spend-domain.test.mjs
git commit -m "feat: 添加消费审批领域规则"
```

If `package-lock.json` did not change, omit it from `git add`.

## Task 2: Single Cloud Function Gateway

**Files:**
- Create: `cloudfunctions/spendApi/index.js`
- Create: `cloudfunctions/spendApi/handlers.js`
- Create: `cloudfunctions/spendApi/security.js`
- Create: `cloudfunctions/spendApi/package.json`
- Create: `cloudfunctions/spendApi/config.json`

- [ ] **Step 1: Add the cloud function package metadata**

Create `cloudfunctions/spendApi/package.json`:

```json
{
  "name": "spendApi",
  "version": "1.0.0",
  "main": "index.js",
  "dependencies": {
    "wx-server-sdk": "~2.6.3"
  }
}
```

Create `cloudfunctions/spendApi/config.json`:

```json
{
  "permissions": {
    "openapi": [
      "security.msgSecCheck"
    ]
  }
}
```

- [ ] **Step 2: Implement the content safety wrapper**

Create `cloudfunctions/spendApi/security.js`:

```js
const { ApiError } = require("./domain");

async function assertSafeText(cloud, openid, content) {
    try {
        const response = await cloud.openapi.security.msgSecCheck({
            openid,
            scene: 2,
            version: 2,
            content,
        });

        if (response && response.errCode) {
            throw new ApiError(
                "CONTENT_CHECK_UNAVAILABLE",
                "内容检测暂不可用，请稍后重试",
            );
        }

        if (response?.result?.suggest !== "pass") {
            throw new ApiError(
                "CONTENT_REJECTED",
                "内容未通过安全检测，请修改后重试",
            );
        }
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(
            "CONTENT_CHECK_UNAVAILABLE",
            "内容检测暂不可用，请稍后重试",
        );
    }
}

module.exports = { assertSafeText };
```

- [ ] **Step 3: Implement the database handlers**

Create `cloudfunctions/spendApi/handlers.js`:

```js
const {
    ApiError,
    MIN_VOTES,
    REQUEST_TTL_MS,
    createShareToken,
    deriveStatus,
    formatPrice,
    hashShareToken,
    normalizeCreateInput,
    normalizeVoteInput,
    requestDocId,
    settleAfterVote,
    startOfBeijingDay,
    toMillis,
    voteDocId,
} = require("./domain");
const { assertSafeText } = require("./security");

const REQUESTS = "spend_requests";
const VOTES = "spend_votes";

function isNotFound(error) {
    const text = `${error?.errCode ?? ""} ${error?.message ?? ""}`;
    return (
        error?.errCode === -1 ||
        text.includes("DOCUMENT_NOT_EXIST") ||
        text.includes("not exist")
    );
}

function isTransactionConflict(error) {
    const text = `${error?.errCode ?? ""} ${error?.message ?? ""}`;
    return (
        text.includes("TRANSACTION_CONFLICT") ||
        text.includes("transaction conflict")
    );
}

async function getOptional(collection, id) {
    try {
        const result = await collection.doc(id).get();
        return result?.data || null;
    } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
    }
}

function assertShareToken(token) {
    const value = String(token || "");
    if (!/^[a-f0-9]{48}$/.test(value)) {
        throw new ApiError("INVALID_LINK", "链接无效或已失效");
    }
    return value;
}

function publicRequest(doc, ctx, options = {}) {
    const myVote = options.myVote || null;
    const status = deriveStatus(
        doc.status,
        Number(doc.yesCount || 0),
        Number(doc.noCount || 0),
        doc.expiresAt,
    );
    const isOwner = doc.ownerOpenid === ctx.openid;
    return {
        id: doc._id,
        productName: doc.productName,
        priceCents: Number(doc.priceCents || 0),
        priceLabel: formatPrice(doc.priceCents),
        reason: doc.reason,
        alternative: doc.alternative || "",
        status,
        yesCount: Number(doc.yesCount || 0),
        noCount: Number(doc.noCount || 0),
        minVotes: Number(doc.minVotes || MIN_VOTES),
        expiresAtMs: toMillis(doc.expiresAt),
        createdAtMs: toMillis(doc.createdAt),
        isOwner,
        myVote: myVote?.vote || null,
        canVote: !isOwner && status === "pending" && !myVote,
        ...(options.shareToken ? { shareToken: options.shareToken } : {}),
    };
}

async function findMyVote(ctx, requestId) {
    const collection = ctx.db.collection(VOTES);
    return getOptional(collection, voteDocId(requestId, ctx.openid));
}

async function create(ctx, data) {
    const input = normalizeCreateInput(data);
    const now = Date.now();
    const requests = ctx.db.collection(REQUESTS);
    const requestId = requestDocId(ctx.openid, input.clientRequestId);
    const existing = await getOptional(requests, requestId);
    if (existing) {
        return {
            request: publicRequest(existing, ctx),
            shareToken: null,
        };
    }

    const [activeResult, todayResult] = await Promise.all([
        requests
            .where({
                ownerOpenid: ctx.openid,
                status: "pending",
                expiresAt: ctx._.gt(new Date(now)),
            })
            .count(),
        requests
            .where({
                ownerOpenid: ctx.openid,
                createdAt: ctx._.gte(startOfBeijingDay(now)),
            })
            .count(),
    ]);

    if (activeResult.total >= 3) {
        throw new ApiError("ACTIVE_LIMIT", "最多同时保留 3 条待审批申请");
    }
    if (todayResult.total >= 10) {
        throw new ApiError("DAILY_LIMIT", "今天创建的申请已达上限");
    }

    await assertSafeText(
        ctx.cloud,
        ctx.openid,
        [input.productName, input.reason, input.alternative]
            .filter(Boolean)
            .join("\n"),
    );

    const shareToken = createShareToken();
    const doc = {
        ownerOpenid: ctx.openid,
        clientRequestId: input.clientRequestId,
        productName: input.productName,
        priceCents: input.priceCents,
        reason: input.reason,
        alternative: input.alternative,
        shareTokenHash: hashShareToken(shareToken),
        status: "pending",
        yesCount: 0,
        noCount: 0,
        minVotes: MIN_VOTES,
        expiresAt: new Date(now + REQUEST_TTL_MS),
        createdAt: new Date(now),
        updatedAt: new Date(now),
    };

    try {
        await requests.doc(requestId).set({ data: doc });
    } catch (error) {
        const raced = await getOptional(requests, requestId);
        if (raced) {
            return {
                request: publicRequest(raced, ctx),
                shareToken: null,
            };
        }
        throw error;
    }

    return {
        request: publicRequest({ _id: requestId, ...doc }, ctx, {
            shareToken,
        }),
        shareToken,
    };
}

async function listMine(ctx) {
    const result = await ctx.db
        .collection(REQUESTS)
        .where({ ownerOpenid: ctx.openid })
        .orderBy("createdAt", "desc")
        .limit(50)
        .get();

    return {
        requests: result.data.map((doc) => publicRequest(doc, ctx)),
    };
}

async function detail(ctx, data) {
    const requests = ctx.db.collection(REQUESTS);
    let doc = null;

    if (data.token) {
        const token = assertShareToken(data.token);
        const result = await requests
            .where({ shareTokenHash: hashShareToken(token) })
            .limit(1)
            .get();
        doc = result.data[0] || null;
        if (!doc || doc.status === "revoked") {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
    } else {
        const requestId = String(data.requestId || "");
        if (!/^[a-f0-9]{32}$/.test(requestId)) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
        doc = await getOptional(requests, requestId);
        if (!doc || doc.ownerOpenid !== ctx.openid) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
    }

    const myVote = await findMyVote(ctx, doc._id);
    return { request: publicRequest(doc, ctx, { myVote }) };
}

async function vote(ctx, data) {
    const token = assertShareToken(data.token);
    const voteInput = normalizeVoteInput(data);
    const tokenHash = hashShareToken(token);
    const lookup = await ctx.db
        .collection(REQUESTS)
        .where({ shareTokenHash: tokenHash })
        .limit(1)
        .get();
    const found = lookup.data[0];
    if (!found) {
        throw new ApiError("INVALID_LINK", "链接无效或已失效");
    }

    const requestId = found._id;
    const stableVoteId = voteDocId(requestId, ctx.openid);
    const transaction = await ctx.db.startTransaction();

    try {
        const requestResult = await transaction
            .collection(REQUESTS)
            .doc(requestId)
            .get();
        const current = requestResult.data;

        if (!current || current.shareTokenHash !== tokenHash) {
            throw new ApiError("INVALID_LINK", "链接无效或已失效");
        }
        if (current.ownerOpenid === ctx.openid) {
            throw new ApiError("OWNER_CANNOT_VOTE", "不能审批自己的申请");
        }

        const currentStatus = deriveStatus(
            current.status,
            Number(current.yesCount || 0),
            Number(current.noCount || 0),
            current.expiresAt,
        );
        if (currentStatus !== "pending") {
            throw new ApiError("VOTE_CLOSED", "这条申请已经结束");
        }

        const existingVote = await getOptional(
            transaction.collection(VOTES),
            stableVoteId,
        );
        if (existingVote) {
            throw new ApiError("ALREADY_VOTED", "你已经投过票了");
        }

        const yesCount =
            Number(current.yesCount || 0) + (voteInput.vote === "yes" ? 1 : 0);
        const noCount =
            Number(current.noCount || 0) + (voteInput.vote === "no" ? 1 : 0);
        const nextStatus = settleAfterVote(yesCount, noCount);
        const now = new Date();

        await transaction.collection(VOTES).doc(stableVoteId).set({
            data: {
                requestId,
                voterOpenid: ctx.openid,
                vote: voteInput.vote,
                reasonTag: voteInput.reasonTag || "",
                createdAt: now,
            },
        });
        await transaction.collection(REQUESTS).doc(requestId).update({
            data: {
                yesCount,
                noCount,
                status: nextStatus,
                updatedAt: now,
            },
        });
        await transaction.commit();

        return {
            request: publicRequest(
                {
                    ...current,
                    yesCount,
                    noCount,
                    status: nextStatus,
                    updatedAt: now,
                },
                ctx,
                {
                    myVote: {
                        vote: voteInput.vote,
                    },
                },
            ),
        };
    } catch (error) {
        await transaction.rollback();
        if (isTransactionConflict(error)) {
            throw new ApiError("RETRYABLE", "审批人数刚好在变化，请再试一次");
        }
        throw error;
    }
}

async function ownedRequest(ctx, requestId) {
    if (!/^[a-f0-9]{32}$/.test(String(requestId || ""))) {
        throw new ApiError("NOT_FOUND", "申请不存在");
    }
    const collection = ctx.db.collection(REQUESTS);
    const doc = await getOptional(collection, requestId);
    if (!doc || doc.ownerOpenid !== ctx.openid) {
        throw new ApiError("NOT_FOUND", "申请不存在");
    }
    return { collection, doc };
}

async function manage(ctx, action, data) {
    const requestId = String(data.requestId || "");
    const { collection, doc } = await ownedRequest(ctx, requestId);

    if (action === "refreshToken") {
        if (doc.status === "revoked") {
            throw new ApiError("REQUEST_CLOSED", "申请已撤回");
        }
        const shareToken = createShareToken();
        await collection.doc(requestId).update({
            data: {
                shareTokenHash: hashShareToken(shareToken),
                updatedAt: new Date(),
            },
        });
        return { shareToken };
    }

    if (action === "revoke") {
        const status = deriveStatus(
            doc.status,
            Number(doc.yesCount || 0),
            Number(doc.noCount || 0),
            doc.expiresAt,
        );
        if (status !== "pending") {
            throw new ApiError("REQUEST_CLOSED", "这条申请已经结束");
        }
        await collection.doc(requestId).update({
            data: { status: "revoked", updatedAt: new Date() },
        });
        return { requestId };
    }

    if (action === "delete") {
        if (doc.status !== "revoked") {
            await collection.doc(requestId).update({
                data: { status: "revoked", updatedAt: new Date() },
            });
        }
        await ctx.db.collection(VOTES).where({ requestId }).remove();
        await collection.doc(requestId).remove();
        return { requestId };
    }

    throw new ApiError("INVALID_ACTION", "不支持的操作");
}

async function dispatch(ctx, action, data) {
    if (action === "create") return create(ctx, data);
    if (action === "listMine") return listMine(ctx);
    if (action === "detail") return detail(ctx, data);
    if (action === "vote") return vote(ctx, data);
    if (action === "revoke" || action === "refreshToken" || action === "delete") {
        return manage(ctx, action, data);
    }
    throw new ApiError("INVALID_ACTION", "不支持的操作");
}

module.exports = { dispatch };
```

- [ ] **Step 4: Implement the cloud function entry**

Create `cloudfunctions/spendApi/index.js`:

```js
const cloud = require("wx-server-sdk");
const { ApiError } = require("./domain");
const { dispatch } = require("./handlers");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

exports.main = async (event = {}) => {
    const { OPENID } = cloud.getWXContext();
    const action = String(event.action || "");
    if (!OPENID) {
        return { ok: false, code: "UNAUTHORIZED", message: "登录状态无效" };
    }

    try {
        const data = await dispatch(
            {
                cloud,
                db,
                _: db.command,
                openid: OPENID,
            },
            action,
            event.data || {},
        );
        return { ok: true, data };
    } catch (error) {
        if (error instanceof ApiError) {
            return { ok: false, code: error.code, message: error.message };
        }
        console.error("[spendApi]", action, error?.code || "INTERNAL");
        return {
            ok: false,
            code: "INTERNAL",
            message: "服务暂时不可用，请稍后重试",
        };
    }
};
```

- [ ] **Step 5: Check JavaScript syntax and rerun domain tests**

Run:

```powershell
node --check cloudfunctions/spendApi/index.js
node --check cloudfunctions/spendApi/handlers.js
node --check cloudfunctions/spendApi/security.js
node --check cloudfunctions/spendApi/domain.js
npm run test:spend
```

Expected: all syntax checks exit 0 and all domain tests pass.

- [ ] **Step 6: Create the cloud development collections**

In the WeChat cloud development console for environment `wx19bb32dd6dd48aba`:

1. Create collection `spend_requests`.
2. Create collection `spend_votes`.
3. Set both collections' client permissions to deny direct reads and writes.
4. Add index `owner_created` on `spend_requests`: `ownerOpenid` ascending, `createdAt` descending.
5. Add index `owner_active` on `spend_requests`: `ownerOpenid` ascending, `status` ascending, `expiresAt` ascending.
6. Add index `share_token` on `spend_requests`: `shareTokenHash` ascending.
7. Add index `votes_by_request` on `spend_votes`: `requestId` ascending.

Expected: both collections exist, direct client access is disabled, and all four indexes finish building.

- [ ] **Step 7: Deploy and smoke-test the cloud function**

Using WeChat Developer Tools, upload and deploy `cloudfunctions/spendApi` with cloud installation of dependencies. Invoke it from the cloud function console with:

```json
{
  "action": "listMine",
  "data": {}
}
```

Expected: `{ "ok": true, "data": { "requests": [] } }`.

- [ ] **Step 8: Commit the cloud API**

Run:

```powershell
git add cloudfunctions/spendApi
git commit -m "feat: 添加消费审批云函数"
```

## Task 3: Frontend API and Formatters

**Files:**
- Create: `src/utils/spend-cloud.ts`
- Create: `src/utils/spend-format.ts`

- [ ] **Step 1: Add typed cloud API access**

Create `src/utils/spend-cloud.ts`:

```ts
export type SpendStatus =
    | "pending"
    | "approved"
    | "rejected"
    | "undecided"
    | "revoked";

export type SpendVote = "yes" | "no";
export type SpendReasonTag = "needless" | "alternative" | "expensive" | "support";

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

async function callSpendApi<T>(action: string, data: Record<string, unknown> = {}): Promise<T> {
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
    return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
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
    const result = await callSpendApi<{ requests: SpendRequestView[] }>("listMine");
    return result.requests;
}

export async function getSpendRequest(params: {
    requestId?: string;
    token?: string;
}): Promise<SpendRequestView> {
    const result = await callSpendApi<{ request: SpendRequestView }>("detail", params);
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
```

- [ ] **Step 2: Add shared display formatters**

Create `src/utils/spend-format.ts`:

```ts
import type { SpendReasonTag, SpendStatus } from "./spend-cloud";

export const STATUS_LABELS: Record<SpendStatus, string> = {
    pending: "正在审批",
    approved: "通过，买吧",
    rejected: "驳回，再想想",
    undecided: "未决，先放购物车",
    revoked: "已撤回",
};

export const REASON_TAG_OPTIONS: Array<{
    value: SpendReasonTag;
    label: string;
}> = [
    { value: "needless", label: "确实没必要" },
    { value: "alternative", label: "有替代品" },
    { value: "expensive", label: "价格偏高" },
    { value: "support", label: "支持你买" },
];

export function remainingLabel(expiresAtMs: number, now = Date.now()): string {
    const remaining = expiresAtMs - now;
    if (remaining <= 0) return "已截止";
    const minutes = Math.ceil(remaining / 60000);
    if (minutes < 60) return `还剩 ${minutes} 分钟`;
    const hours = Math.ceil(minutes / 60);
    return `还剩 ${hours} 小时`;
}

export function voteSummary(yesCount: number, noCount: number): string {
    return `通过 ${yesCount} · 驳回 ${noCount}`;
}
```

- [ ] **Step 3: Run type checking**

Run:

```powershell
npm run type-check
```

Expected: PASS with no TypeScript errors.

- [ ] **Step 4: Commit the API utilities**

Run:

```powershell
git add src/utils/spend-cloud.ts src/utils/spend-format.ts
git commit -m "feat: 添加消费审批接口"
```

## Task 4: Spend Dashboard and Native Tab Bar

**Files:**
- Create: `src/pages/spend/index.vue`
- Modify: `src/pages.json`

- [ ] **Step 1: Create the spend dashboard**

Create `src/pages/spend/index.vue`:

```vue
<template>
    <view class="spend-page">
        <view class="masthead">
            <view class="masthead-top">
                <text class="masthead-kicker">NEI HAO · 消费审慎计划</text>
                <text class="masthead-tag">FRIENDS ONLY</text>
            </view>
            <text class="masthead-title">消费冷静室</text>
            <view class="masthead-rule"></view>
        </view>

        <view class="hero">
            <text class="hero-copy">先别下单。</text>
            <text class="hero-copy hero-copy-muted">让朋友批一下。</text>
            <text class="hero-note">24 小时 · 三票出结果 · 申请人不能投票</text>
        </view>

        <view class="create-button" @click="goCreate">
            <text class="create-button-main">发起一次审批</text>
            <text class="create-button-arrow">→</text>
        </view>

        <view class="section-head">
            <text class="section-title">我的申请</text>
            <text class="section-count">{{ requests.length }}</text>
        </view>

        <view v-if="loading" class="state-card">
            <text>正在翻审批簿……</text>
        </view>

        <view v-else-if="error" class="state-card state-card-error">
            <text>{{ error }}</text>
            <text class="retry-link" @click="load">重新加载</text>
        </view>

        <view v-else-if="requests.length === 0" class="empty-card">
            <text class="empty-mark">?</text>
            <text class="empty-title">还没有购物申请</text>
            <text class="empty-copy">下一次犹豫买不买时，把它交给朋友审判。</text>
        </view>

        <view v-else class="request-list">
            <view
                v-for="item in requests"
                :key="item.id"
                class="request-card"
                @click="openDetail(item)"
            >
                <view class="request-top">
                    <text class="request-name">{{ item.productName }}</text>
                    <text class="request-price">¥{{ item.priceLabel }}</text>
                </view>
                <view class="request-meta">
                    <text class="status-pill" :class="statusClass(item.status)">
                        {{ statusText(item.status) }}
                    </text>
                    <text class="request-votes">
                        {{ item.yesCount }} 通过 / {{ item.noCount }} 驳回
                    </text>
                </view>
                <view class="request-foot">
                    <text>{{ remainingLabel(item.expiresAtMs) }}</text>
                    <text class="request-arrow">→</text>
                </view>
            </view>
        </view>

        <view class="footnote">
            <text>娱乐性决策工具 · 不构成消费或金融建议</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { onPullDownRefresh, onShow } from "@dcloudio/uni-app";
import {
    listMySpendRequests,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import { STATUS_LABELS, remainingLabel } from "@/utils/spend-format";

const requests = ref<SpendRequestView[]>([]);
const loading = ref(false);
const error = ref("");

async function load() {
    loading.value = true;
    error.value = "";
    try {
        requests.value = await listMySpendRequests();
    } catch (err) {
        error.value = err instanceof Error ? err.message : "加载失败，请重试";
    } finally {
        loading.value = false;
        uni.stopPullDownRefresh();
    }
}

function statusText(status: SpendStatus) {
    return STATUS_LABELS[status];
}

function statusClass(status: SpendStatus) {
    return `status-${status}`;
}

function goCreate() {
    uni.navigateTo({ url: "/pages/spend-create/index" });
}

function openDetail(item: SpendRequestView) {
    uni.navigateTo({
        url: `/pages/spend-detail/index?requestId=${encodeURIComponent(item.id)}`,
    });
}

onShow(load);
onPullDownRefresh(load);
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.spend-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 72rpx;
    background: #f9f8f6;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.masthead {
    border-top: 4rpx solid #1a1a1a;
    padding-top: 16rpx;
}

.masthead-top,
.request-top,
.request-meta,
.request-foot,
.section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.masthead-kicker,
.masthead-tag {
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
}

.masthead-kicker {
    color: #777;
}

.masthead-tag {
    color: #cc4b37;
}

.masthead-title {
    display: block;
    margin-top: 10rpx;
    font-size: 60rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    line-height: 1.1;
}

.masthead-rule {
    height: 4rpx;
    margin-top: 18rpx;
    background: #1a1a1a;
}

.hero {
    display: flex;
    flex-direction: column;
    padding: 44rpx 0 34rpx;
}

.hero-copy {
    font-size: 52rpx;
    font-weight: 900;
    line-height: 1.18;
}

.hero-copy-muted {
    color: #b8b5af;
}

.hero-note {
    margin-top: 18rpx;
    color: #777;
    font-size: 22rpx;
    letter-spacing: 1rpx;
}

.create-button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 28rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 5rpx 5rpx 0 #cc4b37;
}

.create-button:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.create-button-main {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.create-button-arrow {
    color: #ff8a70;
    font-size: 36rpx;
}

.section-head {
    margin: 48rpx 0 20rpx;
    padding-bottom: 12rpx;
    border-bottom: 2rpx solid #1a1a1a;
}

.section-title {
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.section-count {
    font-size: 22rpx;
    color: #777;
}

.state-card,
.empty-card {
    padding: 42rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    text-align: center;
    color: #777;
    font-size: 24rpx;
}

.state-card-error {
    color: #a33325;
}

.retry-link {
    display: block;
    margin-top: 16rpx;
    color: #cc4b37;
    font-weight: 800;
}

.empty-mark {
    display: block;
    color: #cc4b37;
    font-size: 72rpx;
    font-weight: 900;
    line-height: 1;
}

.empty-title {
    display: block;
    margin-top: 18rpx;
    color: #1a1a1a;
    font-size: 28rpx;
    font-weight: 900;
}

.empty-copy {
    display: block;
    margin-top: 10rpx;
    line-height: 1.6;
}

.request-list {
    display: flex;
    flex-direction: column;
    gap: 18rpx;
}

.request-card {
    padding: 26rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.request-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}

.request-name {
    flex: 1;
    min-width: 0;
    font-size: 30rpx;
    font-weight: 900;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.request-price {
    margin-left: 20rpx;
    font-size: 28rpx;
    font-weight: 900;
}

.request-meta {
    margin-top: 18rpx;
    justify-content: flex-start;
    gap: 16rpx;
}

.status-pill {
    padding: 6rpx 12rpx;
    border: 1rpx solid currentColor;
    font-size: 19rpx;
    font-weight: 800;
}

.status-pending {
    color: #9a6a00;
}

.status-approved {
    color: #247a56;
}

.status-rejected {
    color: #a33325;
}

.status-undecided,
.status-revoked {
    color: #777;
}

.request-votes {
    color: #777;
    font-size: 20rpx;
}

.request-foot {
    margin-top: 20rpx;
    padding-top: 14rpx;
    border-top: 1rpx dashed #ccc;
    color: #888;
    font-size: 20rpx;
}

.request-arrow {
    color: #1a1a1a;
    font-size: 28rpx;
}

.footnote {
    margin-top: 56rpx;
    color: #999;
    font-size: 19rpx;
    text-align: center;
}
</style>
```

- [ ] **Step 2: Register the dashboard and two native tabs**

In `src/pages.json`, insert this route immediately after the home route:

```json
{
  "path": "pages/spend/index",
  "style": {
    "navigationBarTitleText": "消费冷静室",
    "enablePullDownRefresh": true
  }
},
```

Add this block after `globalStyle`, including the comma after the `globalStyle` closing brace:

```json
"tabBar": {
  "color": "#777777",
  "selectedColor": "#CC4B37",
  "backgroundColor": "#F9F8F6",
  "borderStyle": "black",
  "list": [
    {
      "pagePath": "pages/home/index",
      "text": "内耗检测"
    },
    {
      "pagePath": "pages/spend/index",
      "text": "消费冷静室"
    }
  ]
}
```

- [ ] **Step 3: Validate JSON and TypeScript**

Run:

```powershell
node -e "JSON.parse(require('fs').readFileSync('src/pages.json','utf8')); console.log('pages.json ok')"
npm run type-check
```

Expected: `pages.json ok` and no TypeScript errors.

- [ ] **Step 4: Commit the dashboard and tab bar**

Run:

```powershell
git add src/pages/spend/index.vue src/pages.json
git commit -m "feat: 添加消费冷静室首页与双 tab"
```

## Task 5: Create Request Page

**Files:**
- Create: `src/pages/spend-create/index.vue`
- Modify: `src/pages.json`

- [ ] **Step 1: Create the form page**

Create `src/pages/spend-create/index.vue`:

```vue
<template>
    <view class="form-page">
        <view class="form-head">
            <text class="form-kicker">SPEND APPROVAL / 01</text>
            <text class="form-title">这笔钱，</text>
            <text class="form-title form-title-muted">真的要花吗？</text>
            <text class="form-sub">写清楚一点，朋友才有机会拦住你。</text>
        </view>

        <view class="form-card">
            <view class="field">
                <view class="field-head">
                    <text class="field-label">想买什么</text>
                    <text class="field-count">{{ count(productName) }}/40</text>
                </view>
                <input
                    v-model="productName"
                    class="field-input"
                    maxlength="40"
                    placeholder="例如：杨枝甘露"
                />
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">多少钱</text>
                    <text class="field-unit">人民币</text>
                </view>
                <view class="price-row">
                    <text class="price-symbol">¥</text>
                    <input
                        v-model="price"
                        class="field-input price-input"
                        type="digit"
                        maxlength="9"
                        placeholder="15.00"
                    />
                </view>
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">为什么现在想买</text>
                    <text class="field-count">{{ count(reason) }}/120</text>
                </view>
                <textarea
                    v-model="reason"
                    class="field-textarea"
                    maxlength="120"
                    auto-height
                    placeholder="别只写“想要”，说说真实理由"
                />
            </view>

            <view class="field">
                <view class="field-head">
                    <text class="field-label">有没有替代方案</text>
                    <text class="field-count">{{ count(alternative) }}/80</text>
                </view>
                <textarea
                    v-model="alternative"
                    class="field-textarea"
                    maxlength="80"
                    auto-height
                    placeholder="例如：回家泡茶、用已有的旧款"
                />
            </view>
        </view>

        <view class="privacy-note">
            <text>不要填写手机号、地址、订单号等敏感信息。</text>
            <text>分享标题不会展示你填写的商品和理由。</text>
        </view>

        <view
            class="submit-button"
            :class="{ 'submit-button-disabled': submitting }"
            @click="submit"
        >
            <text>{{ submitting ? "正在递交……" : "交给朋友审批" }}</text>
            <text class="submit-arrow">→</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import {
    createSpendRequest,
    makeClientRequestId,
} from "@/utils/spend-cloud";

const productName = ref("");
const price = ref("");
const reason = ref("");
const alternative = ref("");
const submitting = ref(false);
const clientRequestId = makeClientRequestId();

function count(value: string) {
    return Array.from(value.trim()).length;
}

function toast(message: string) {
    uni.showToast({ title: message, icon: "none" });
}

function validate(): string {
    const productLength = count(productName.value);
    const reasonLength = count(reason.value);
    if (productLength < 2 || productLength > 40) return "商品名称需为 2～40 个字符";
    if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(price.value.trim())) {
        return "价格需为 0.01～99999.99 元";
    }
    if (Number(price.value) <= 0 || Number(price.value) > 99999.99) {
        return "价格需为 0.01～99999.99 元";
    }
    if (reasonLength < 5 || reasonLength > 120) return "购买理由需为 5～120 个字符";
    if (count(alternative.value) > 80) return "替代方案不能超过 80 个字符";
    return "";
}

async function submit() {
    if (submitting.value) return;
    const validationMessage = validate();
    if (validationMessage) {
        toast(validationMessage);
        return;
    }

    submitting.value = true;
    try {
        const result = await createSpendRequest({
            productName: productName.value,
            price: price.value,
            reason: reason.value,
            alternative: alternative.value,
            clientRequestId,
        });
        const tokenPart = result.shareToken
            ? `&token=${encodeURIComponent(result.shareToken)}`
            : "";
        uni.redirectTo({
            url: `/pages/spend-detail/index?requestId=${encodeURIComponent(
                result.request.id,
            )}${tokenPart}`,
        });
    } catch (error) {
        toast(error instanceof Error ? error.message : "提交失败，请重试");
    } finally {
        submitting.value = false;
    }
}
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.form-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 72rpx;
    background: #f9f8f6;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.form-head {
    padding: 18rpx 0 36rpx;
    border-top: 4rpx solid #1a1a1a;
}

.form-kicker {
    display: block;
    color: #777;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 3rpx;
}

.form-title {
    display: block;
    margin-top: 8rpx;
    font-size: 56rpx;
    font-weight: 900;
    line-height: 1.15;
}

.form-title-muted {
    color: #b8b5af;
}

.form-sub {
    display: block;
    margin-top: 18rpx;
    color: #777;
    font-size: 22rpx;
}

.form-card {
    padding: 8rpx 30rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 5rpx 5rpx 0 #1a1a1a;
}

.field {
    padding: 28rpx 0;
    border-bottom: 1rpx dashed #c9c6c0;
}

.field:last-child {
    border-bottom: 0;
}

.field-head,
.price-row {
    display: flex;
    align-items: center;
}

.field-head {
    justify-content: space-between;
    gap: 20rpx;
}

.field-label {
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
}

.field-count,
.field-unit {
    color: #999;
    font-size: 18rpx;
}

.field-input,
.field-textarea {
    width: 100%;
    margin-top: 18rpx;
    color: #1a1a1a;
    font-size: 28rpx;
}

.field-input {
    height: 48rpx;
}

.field-textarea {
    min-height: 96rpx;
    line-height: 1.6;
}

.price-symbol {
    margin-top: 18rpx;
    margin-right: 12rpx;
    color: #cc4b37;
    font-size: 34rpx;
    font-weight: 900;
}

.price-input {
    flex: 1;
    font-size: 36rpx;
    font-weight: 900;
}

.privacy-note {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    margin-top: 24rpx;
    padding: 20rpx 22rpx;
    border-left: 6rpx solid #cc4b37;
    background: #f2eee9;
    color: #777;
    font-size: 19rpx;
    line-height: 1.6;
}

.submit-button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 34rpx;
    padding: 28rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    box-shadow: 5rpx 5rpx 0 #cc4b37;
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
}

.submit-button:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 3rpx 3rpx 0 #cc4b37;
}

.submit-button-disabled {
    opacity: 0.55;
    pointer-events: none;
}

.submit-arrow {
    color: #ff8a70;
    font-size: 34rpx;
}
</style>
```

- [ ] **Step 2: Register the create page**

In `src/pages.json`, insert after the spend dashboard route:

```json
{
  "path": "pages/spend-create/index",
  "style": {
    "navigationBarTitleText": "发起审批"
  }
},
```

- [ ] **Step 3: Validate JSON and TypeScript**

Run:

```powershell
node -e "JSON.parse(require('fs').readFileSync('src/pages.json','utf8')); console.log('pages.json ok')"
npm run type-check
```

Expected: `pages.json ok` and no TypeScript errors.

- [ ] **Step 4: Commit the create form**

Run:

```powershell
git add src/pages/spend-create/index.vue src/pages.json
git commit -m "feat: 添加消费审批申请页"
```

## Task 6: Detail, Voting, Sharing, and Owner Management

**Files:**
- Create: `src/pages/spend-detail/index.vue`
- Modify: `src/pages.json`

- [ ] **Step 1: Create the detail page**

Create `src/pages/spend-detail/index.vue`:

```vue
<template>
    <view class="detail-page">
        <view v-if="loading" class="state-card">
            <text>正在调取审批记录……</text>
        </view>

        <view v-else-if="error" class="state-card state-error">
            <text class="error-code">LINK ERROR</text>
            <text class="error-copy">{{ error }}</text>
            <view class="back-button" @click="backToSpend">回到消费冷静室</view>
        </view>

        <template v-else-if="request">
            <view class="masthead">
                <view class="masthead-top">
                    <text class="masthead-kicker">SPEND APPROVAL</text>
                    <text class="status-pill" :class="statusClass">
                        {{ statusText }}
                    </text>
                </view>
                <text class="masthead-title">{{ request.productName }}</text>
                <view class="masthead-rule"></view>
            </view>

            <view class="price-line">
                <text class="price-symbol">¥</text>
                <text class="price-value">{{ request.priceLabel }}</text>
            </view>

            <view class="verdict-strip" :class="statusClass">
                <text class="verdict-main">{{ verdictTitle }}</text>
                <text class="verdict-sub">{{ verdictSub }}</text>
            </view>

            <view class="vote-board">
                <view class="vote-board-head">
                    <text>审批进度</text>
                    <text>{{ totalVotes }}/{{ request.minVotes }}</text>
                </view>
                <view class="vote-dots">
                    <view
                        v-for="index in request.minVotes"
                        :key="index"
                        class="vote-dot"
                        :class="{ 'vote-dot-filled': index <= totalVotes }"
                    ></view>
                </view>
                <view class="vote-counts">
                    <text>通过 {{ request.yesCount }}</text>
                    <text>驳回 {{ request.noCount }}</text>
                    <text>{{ remainingText }}</text>
                </view>
            </view>

            <view class="statement-card">
                <view class="statement-block">
                    <text class="statement-label">购买理由</text>
                    <text class="statement-copy">{{ request.reason }}</text>
                </view>
                <view class="statement-block">
                    <text class="statement-label">替代方案</text>
                    <text class="statement-copy">
                        {{ request.alternative || "申请人没有提供替代方案" }}
                    </text>
                </view>
                <text class="created-at">发起于 {{ formatDate(request.createdAtMs) }}</text>
            </view>

            <view v-if="request.myVote" class="already-voted">
                <text>你投的是：{{ request.myVote === "yes" ? "通过" : "驳回" }}</text>
            </view>

            <view v-else-if="request.canVote" class="vote-panel">
                <text class="vote-panel-title">轮到你批了</text>
                <text class="vote-panel-sub">只凭对方写下的信息判断，别替 TA 冲动。</text>
                <view class="tag-list">
                    <view
                        v-for="tag in REASON_TAG_OPTIONS"
                        :key="tag.value"
                        class="tag-chip"
                        :class="{ 'tag-chip-active': reasonTag === tag.value }"
                        @click="reasonTag = tag.value"
                    >
                        <text>{{ tag.label }}</text>
                    </view>
                </view>
                <view class="vote-actions">
                    <view class="vote-button vote-reject" @click="submitVote('no')">
                        驳回
                    </view>
                    <view class="vote-button vote-approve" @click="submitVote('yes')">
                        通过
                    </view>
                </view>
            </view>

            <view v-if="request.isOwner" class="owner-panel">
                <view class="owner-head">
                    <text class="owner-title">申请人操作</text>
                    <text class="owner-note">链接只给熟人，转发后无法收回访问范围</text>
                </view>

                <button
                    v-if="shareToken"
                    class="share-button"
                    open-type="share"
                >
                    分享给朋友审批
                </button>
                <view v-else class="share-button" @click="generateShareLink">
                    生成邀请链接
                </view>
                <view class="text-action" @click="generateShareLink">
                    {{ shareToken ? "重新生成分享链接" : "刷新邀请令牌" }}
                </view>

                <view
                    v-if="request.status === 'pending'"
                    class="text-action text-action-muted"
                    @click="revoke"
                >
                    撤回申请
                </view>
                <view class="text-action text-action-danger" @click="remove">
                    删除这条申请
                </view>
            </view>

            <view class="footnote">
                <text>审批结果仅供娱乐，不构成消费或金融建议。</text>
            </view>
        </template>
    </view>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onShareAppMessage, onShow, onUnload } from "@dcloudio/uni-app";
import {
    deleteSpendRequest,
    getSpendRequest,
    refreshSpendToken,
    revokeSpendRequest,
    voteSpendRequest,
    type SpendReasonTag,
    type SpendRequestView,
    type SpendStatus,
} from "@/utils/spend-cloud";
import {
    REASON_TAG_OPTIONS,
    STATUS_LABELS,
    remainingLabel,
} from "@/utils/spend-format";

const requestId = ref("");
const inviteToken = ref("");
const shareToken = ref("");
const request = ref<SpendRequestView | null>(null);
const loading = ref(true);
const error = ref("");
const reasonTag = ref<SpendReasonTag | "">("");
const voting = ref(false);
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;
let firstShow = true;

const statusText = computed(() =>
    request.value ? STATUS_LABELS[request.value.status] : "",
);
const statusClass = computed(() =>
    request.value ? `status-${request.value.status}` : "",
);
const totalVotes = computed(() =>
    request.value ? request.value.yesCount + request.value.noCount : 0,
);
const remainingText = computed(() =>
    request.value ? remainingLabel(request.value.expiresAtMs, now.value) : "",
);
const verdictTitle = computed(() => {
    if (!request.value) return "";
    const map: Record<SpendStatus, string> = {
        pending: "等待朋友落槌",
        approved: "批了，买吧",
        rejected: "驳回，再想想",
        undecided: "没批完，先缓缓",
        revoked: "申请人已撤回",
    };
    return map[request.value.status];
});
const verdictSub = computed(() => {
    if (!request.value) return "";
    if (request.value.status === "pending") return "把链接发给至少三位朋友";
    return `最终票数：通过 ${request.value.yesCount} / 驳回 ${request.value.noCount}`;
});

async function load() {
    loading.value = true;
    error.value = "";
    try {
        try {
            request.value = await getSpendRequest(
                inviteToken.value
                    ? { token: inviteToken.value }
                    : { requestId: requestId.value },
            );
        } catch (err) {
            if (!inviteToken.value || !requestId.value) throw err;
            request.value = await getSpendRequest({ requestId: requestId.value });
        }
        if (request.value.isOwner && inviteToken.value) {
            shareToken.value = inviteToken.value;
        }
    } catch (err) {
        request.value = null;
        error.value = err instanceof Error ? err.message : "加载失败，请重试";
    } finally {
        loading.value = false;
    }
}

async function submitVote(vote: "yes" | "no") {
    if (voting.value || !inviteToken.value) return;
    voting.value = true;
    try {
        request.value = await voteSpendRequest({
            token: inviteToken.value,
            vote,
            reasonTag: reasonTag.value,
        });
        uni.showToast({ title: "审批已记录", icon: "success" });
    } catch (err) {
        uni.showToast({
            title: err instanceof Error ? err.message : "投票失败，请重试",
            icon: "none",
        });
        await load();
    } finally {
        voting.value = false;
    }
}

async function generateShareLink() {
    if (!request.value) return;
    try {
        shareToken.value = await refreshSpendToken(request.value.id);
        uni.showToast({ title: "已生成新链接，旧链接已失效", icon: "none" });
    } catch (err) {
        uni.showToast({
            title: err instanceof Error ? err.message : "生成失败，请重试",
            icon: "none",
        });
    }
}

function revoke() {
    if (!request.value) return;
    uni.showModal({
        title: "撤回申请？",
        content: "撤回后，已经打开的邀请链接也不能继续投票。",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                await revokeSpendRequest(request.value.id);
                shareToken.value = "";
                await load();
            } catch (err) {
                uni.showToast({
                    title: err instanceof Error ? err.message : "撤回失败",
                    icon: "none",
                });
            }
        },
    });
}

function remove() {
    if (!request.value) return;
    uni.showModal({
        title: "永久删除？",
        content: "申请和关联投票都会被删除，无法恢复。",
        confirmColor: "#CC4B37",
        success: async (result) => {
            if (!result.confirm || !request.value) return;
            try {
                await deleteSpendRequest(request.value.id);
                uni.showToast({ title: "已删除", icon: "success" });
                setTimeout(backToSpend, 500);
            } catch (err) {
                uni.showToast({
                    title: err instanceof Error ? err.message : "删除失败",
                    icon: "none",
                });
            }
        },
    });
}

function backToSpend() {
    uni.switchTab({ url: "/pages/spend/index" });
}

function formatDate(ms: number) {
    const date = new Date(ms);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${String(
        date.getHours(),
    ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

onLoad((query) => {
    requestId.value = String(query?.requestId || "");
    inviteToken.value = String(query?.token || "");
    if (!requestId.value && !inviteToken.value) {
        loading.value = false;
        error.value = "链接无效或已失效";
        return;
    }
    load();
    timer = setInterval(() => {
        now.value = Date.now();
    }, 30000);
});

onShow(() => {
    if (firstShow) {
        firstShow = false;
        return;
    }
    if (requestId.value || inviteToken.value) load();
});

onUnload(() => {
    if (timer) clearInterval(timer);
});

onShareAppMessage(() => {
    if (shareToken.value) {
        return {
            title: "帮我批一下这笔冲动消费",
            path: `/pages/spend-detail/index?token=${encodeURIComponent(
                shareToken.value,
            )}`,
        };
    }
    return {
        title: "来消费冷静室，先把冲动放一放",
        path: "/pages/spend/index",
    };
});
</script>

<style>
page {
    background: #f9f8f6;
}
</style>

<style scoped>
.detail-page {
    min-height: 100vh;
    padding: 40rpx 48rpx 72rpx;
    background: #f9f8f6;
    color: #1a1a1a;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

.state-card {
    margin-top: 160rpx;
    padding: 48rpx 32rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    text-align: center;
    color: #777;
    font-size: 24rpx;
}

.state-error {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
}

.error-code {
    color: #cc4b37;
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
}

.error-copy {
    color: #1a1a1a;
    font-size: 28rpx;
    font-weight: 800;
}

.back-button,
.share-button {
    padding: 24rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    text-align: center;
    line-height: 1.4;
}

.back-button:active,
.share-button:active {
    opacity: 0.8;
}

.masthead {
    border-top: 4rpx solid #1a1a1a;
    padding-top: 16rpx;
}

.masthead-top,
.vote-board-head,
.vote-counts,
.owner-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.masthead-kicker {
    color: #777;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 3rpx;
}

.masthead-title {
    display: block;
    margin-top: 12rpx;
    font-size: 56rpx;
    font-weight: 900;
    line-height: 1.15;
}

.masthead-rule {
    height: 4rpx;
    margin-top: 20rpx;
    background: #1a1a1a;
}

.status-pill {
    padding: 6rpx 12rpx;
    border: 1rpx solid currentColor;
    font-size: 18rpx;
    font-weight: 800;
}

.status-pending {
    color: #9a6a00;
}

.status-approved {
    color: #247a56;
}

.status-rejected {
    color: #a33325;
}

.status-undecided,
.status-revoked {
    color: #777;
}

.price-line {
    display: flex;
    align-items: baseline;
    padding: 34rpx 0 26rpx;
}

.price-symbol {
    color: #cc4b37;
    font-size: 40rpx;
    font-weight: 900;
}

.price-value {
    margin-left: 8rpx;
    font-size: 76rpx;
    font-weight: 900;
    line-height: 1;
}

.verdict-strip {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
    padding: 24rpx 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.verdict-main {
    color: #1a1a1a;
    font-size: 32rpx;
    font-weight: 900;
}

.verdict-sub {
    color: #777;
    font-size: 20rpx;
}

.vote-board {
    margin-top: 28rpx;
    padding: 24rpx 26rpx;
    border: 2rpx dashed #aaa;
    background: #f2eee9;
}

.vote-board-head {
    font-size: 22rpx;
    font-weight: 800;
}

.vote-dots {
    display: flex;
    gap: 10rpx;
    margin: 20rpx 0;
}

.vote-dot {
    flex: 1;
    height: 14rpx;
    border: 1rpx solid #1a1a1a;
    background: transparent;
}

.vote-dot-filled {
    background: #cc4b37;
}

.vote-counts {
    color: #666;
    font-size: 19rpx;
}

.statement-card {
    margin-top: 28rpx;
    padding: 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
}

.statement-block {
    padding: 0 0 24rpx;
    margin-bottom: 24rpx;
    border-bottom: 1rpx dashed #ccc;
}

.statement-block:last-of-type {
    padding-bottom: 0;
    margin-bottom: 0;
    border-bottom: 0;
}

.statement-label {
    display: block;
    color: #999;
    font-size: 19rpx;
    font-weight: 800;
    letter-spacing: 2rpx;
}

.statement-copy {
    display: block;
    margin-top: 10rpx;
    font-size: 27rpx;
    font-weight: 600;
    line-height: 1.65;
}

.created-at {
    display: block;
    margin-top: 24rpx;
    color: #aaa;
    font-size: 18rpx;
    text-align: right;
}

.already-voted {
    margin-top: 24rpx;
    padding: 20rpx 24rpx;
    border-left: 6rpx solid #247a56;
    background: #eaf5ef;
    color: #247a56;
    font-size: 22rpx;
    font-weight: 800;
}

.vote-panel,
.owner-panel {
    margin-top: 32rpx;
    padding: 28rpx;
    border: 2rpx solid #1a1a1a;
    background: #fff;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.vote-panel-title,
.owner-title {
    display: block;
    font-size: 30rpx;
    font-weight: 900;
}

.vote-panel-sub,
.owner-note {
    display: block;
    margin-top: 8rpx;
    color: #888;
    font-size: 19rpx;
    line-height: 1.5;
}

.tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-top: 20rpx;
}

.tag-chip {
    padding: 10rpx 16rpx;
    border: 1rpx solid #bbb;
    color: #666;
    font-size: 19rpx;
}

.tag-chip-active {
    border-color: #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
}

.vote-actions {
    display: flex;
    gap: 18rpx;
    margin-top: 26rpx;
}

.vote-button {
    flex: 1;
    padding: 22rpx 0;
    border: 2rpx solid #1a1a1a;
    font-size: 26rpx;
    font-weight: 900;
    text-align: center;
}

.vote-reject {
    background: #fff;
    color: #a33325;
}

.vote-approve {
    background: #cc4b37;
    color: #fff;
}

.owner-head {
    align-items: flex-start;
    gap: 20rpx;
    padding-bottom: 20rpx;
    border-bottom: 1rpx dashed #ccc;
}

.owner-note {
    flex: 1;
    margin-top: 0;
    text-align: right;
}

.share-button {
    width: 100%;
    margin-top: 24rpx;
    box-sizing: border-box;
}

button.share-button::after {
    border: 0;
}

.text-action {
    margin-top: 20rpx;
    color: #cc4b37;
    font-size: 21rpx;
    font-weight: 800;
    text-align: center;
}

.text-action-muted {
    color: #777;
}

.text-action-danger {
    color: #a33325;
}

.footnote {
    margin-top: 48rpx;
    color: #999;
    font-size: 18rpx;
    text-align: center;
}
</style>
```

- [ ] **Step 2: Register the detail page**

In `src/pages.json`, insert after the create route:

```json
{
  "path": "pages/spend-detail/index",
  "style": {
    "navigationBarTitleText": "审批详情"
  }
},
```

- [ ] **Step 3: Validate JSON, TypeScript, and the mini-program build**

Run:

```powershell
node -e "JSON.parse(require('fs').readFileSync('src/pages.json','utf8')); console.log('pages.json ok')"
npm run type-check
npm run build:mp-weixin
```

Expected: JSON and TypeScript checks pass; `build:mp-weixin` exits 0 and reports that cloud functions were synced into the build output.

- [ ] **Step 4: Commit the detail flow**

Run:

```powershell
git add src/pages/spend-detail/index.vue src/pages.json
git commit -m "feat: 添加消费审批详情与投票"
```

## Task 7: Integration Verification and Product Documentation

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document the new tab and feature in README**

In `README.md`, add this bullet under `## 亮点`:

```markdown
- **消费冷静室**：把冲动购物写成申请，通过 24 小时有效链接交给朋友审批。三位朋友投票后出结果，申请人不能给自己投票；第一版不开放公开广场。
```

Add this line under `## 声明`:

```markdown
消费审批结果仅供娱乐，不构成消费、金融或心理建议。
```

- [ ] **Step 2: Run all automated checks**

Run:

```powershell
npm run test:spend
npm run type-check
npm run build:mp-weixin
```

Expected:

- Domain tests: 12 passed, 0 failed.
- Type check: exit code 0.
- WeChat build: exit code 0.
- Cloud sync: the build reports the `cloudfunctions` directory was copied into `dist/build/mp-weixin`.

- [ ] **Step 3: Verify the two-tab navigation manually**

Open `dist/build/mp-weixin` in WeChat Developer Tools and use three test accounts or WeChat test accounts:

1. Confirm the app opens on 「内耗检测」 with both tabs visible.
2. Switch to 「消费冷静室」 and back at least twice.
3. Start a scene quiz from 「内耗检测」 and confirm the normal quiz/result flow still works.
4. Open `pages/daily/index` from the existing home page and confirm the daily flow still works.

Expected: tab switching does not create duplicate pages, and existing quiz/daily routes remain unchanged.

- [ ] **Step 4: Verify the approval flow manually**

Using account A as applicant and accounts B, C, D as voters:

1. Account A creates an application and receives a detail page with a share token.
2. Account A taps share and confirms the title is generic and does not contain the product name or reason.
3. Account B opens the shared page, selects a preset tag, and votes yes.
4. Account C opens the same page and votes no.
5. Account A confirms the status remains pending after two votes.
6. Account D opens the page and votes yes.
7. All accounts refresh and confirm the final status is approved with 2 yes and 1 no.
8. Account B attempts to vote again and receives “你已经投过票了”.
9. Account A confirms no vote buttons are shown on their own application.

Expected: all participants see the same final counts; no voter identity appears anywhere.

- [ ] **Step 5: Verify expiry, token refresh, revoke, and delete**

Use test account A:

1. Create a new request, then tap 「重新生成分享链接」.
2. Open the old link in another test client and confirm it shows an invalid-link message.
3. Open the new link and confirm the detail page loads.
4. Tap 「撤回申请」 and confirm the status becomes revoked.
5. Open the new link again and confirm it no longer displays the request.
6. Create another request and use 「删除这条申请」.
7. Query `spend_requests` and `spend_votes` in the cloud console.

Expected: refresh invalidates the old token, revoked/removed links cannot be approved, and deleting the request removes its associated vote documents.

- [ ] **Step 6: Verify stored data and permissions**

In the cloud console:

1. Inspect a `spend_requests` document and confirm it contains `shareTokenHash`, not the raw share token.
2. Confirm `ownerOpenid` exists only in server-side documents and is absent from every UI/API response.
3. Try reading `spend_requests` and `spend_votes` directly from the mini-program client.
4. Confirm both direct reads are denied.
5. In the WeChat mini-program admin console, update the privacy protection guide to disclose the user-entered product, price, reason, and alternative, plus the server-side OpenID used for authorization.
6. Complete the content-security and user-generated-content declarations required by the current review rules.

Expected: tokens are hashed, identities are not exposed, and all client database access is denied.

- [ ] **Step 7: Commit the integration documentation**

Run:

```powershell
git add README.md
git commit -m "docs: 补充消费冷静室说明"
```

## Acceptance Checklist

- [ ] `npm run test:spend` passes.
- [ ] `npm run type-check` passes.
- [ ] `npm run build:mp-weixin` passes.
- [ ] Native tab bar contains exactly 「内耗检测」 and 「消费冷静室」.
- [ ] Existing quiz, daily, calendar, weekly, result, and release flows still work.
- [ ] Creating, listing, opening, voting, refreshing, revoking, and deleting requests all work.
- [ ] Three votes decide the result; expiry without three votes becomes undecided.
- [ ] Duplicate votes, owner votes, invalid links, and expired links are rejected by the server.
- [ ] Raw invite tokens are never stored in the database.
- [ ] OpenIDs are never returned to the client.
- [ ] No public feed, images, free-form comments, payment, analytics, or third-party network calls are added.
