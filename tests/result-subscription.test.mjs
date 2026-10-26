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
    assert.match(source, /6kMjhJx_ecHw2IA7KUZ9G9xvIrebUnCzHcSd2f8x0XI/);
    assert.match(source, /requestSpendResultReminder/);
});

test("好友详情和公开详情都提供结果提醒入口", () => {
    const privateDetail = read("src/pages/spend-detail/index.vue");
    const publicDetail = read("src/pages/spend-public/index.vue");
    const reminder = read("src/components/spend-result-reminder.vue");
    for (const source of [privateDetail, publicDetail]) {
        assert.match(source, /SpendResultReminder/);
    }
    assert.match(reminder, /enableResultReminder/);
    assert.match(reminder, /有结果时提醒我/);
    assert.match(reminder, /registerSpendResultSubscription/);
});

test("云端提供订阅登记和定时补发函数", () => {
    const handler = read("cloudfunctions/spendApi/handlers.js");
    const reminder = read("cloudfunctions/sendSpendResultReminders/index.js");
    assert.match(handler, /registerResultSubscription/);
    assert.match(handler, /sendResultNotificationIfReady/);
    assert.match(reminder, /spend_result_subscriptions/);
});
