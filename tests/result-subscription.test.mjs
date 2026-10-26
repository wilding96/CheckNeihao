import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");

function read(path) {
    return readFileSync(resolve(root, path), "utf8");
}

test("客户端使用申请结果通知模板", () => {
    const source = read("src/utils/subscribe-message.ts");
    assert.match(source, /pXoKRLcVaWHDOE9PJnQ1-K-l6rhw0Dog3oiqVMSu3fU/);
    assert.match(source, /requestSpendResultReminder/);
    assert.match(source, /wx\.requestSubscribeMessage/);
});

test("发布和投票提交时直接触发结果订阅", () => {
    const privateDetail = read("src/pages/spend-detail/index.vue");
    const createPage = read("src/pages/spend-create/index.vue");
    assert.match(privateDetail, /requestSpendResultReminder/);
    assert.match(privateDetail, /registerSpendResultSubscription/);
    assert.doesNotMatch(privateDetail, /<SpendResultReminder/);
    assert.match(createPage, /requestSpendResultReminder/);
    assert.match(createPage, /registerSpendResultSubscription/);
});

test("云端提供订阅登记和定时补发函数", () => {
    const handler = read("cloudfunctions/spendApi/handlers.js");
    const reminder = read("cloudfunctions/sendSpendResultReminders/index.js");
    assert.match(handler, /registerResultSubscription/);
    assert.match(handler, /sendResultNotificationIfReady/);
    assert.match(reminder, /spend_result_subscriptions/);
});
