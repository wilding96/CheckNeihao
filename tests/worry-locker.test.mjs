import test from "node:test";
import assert from "node:assert/strict";

import {
    WORRY_LOCKER_STORAGE_KEY,
    addWorry,
    addLockerDays,
    applyDueStatus,
    countDue,
    defaultWorryLockerState,
    getDueWorryCount,
    getRemainingLabel,
    loadWorryLockers,
    lockerDateKey,
    normalizeWorryLockerState,
    resealWorry,
    sortWorryItems,
    tearWorry,
} from "../src/composables/use-worry-locker.ts";
import {
    LOCKER_DAY_OPTIONS,
    LOCKER_PET_KEYS,
    LOCKER_STATUS_LINES,
    MAX_LOCKER_ITEMS,
    RESEAL_DAYS,
    RESEAL_PET_LINES,
    SEAL_LINES,
    DUE_LINES,
    TEAR_PET_LINES,
    WORRY_GROUPS,
    WORRY_PRESETS,
    WORRY_TEXT_MAX,
} from "../src/data/worry-locker.ts";

let store = {};
let throwOnStorage = false;
globalThis.uni = {
    getStorageSync(key) {
        if (throwOnStorage) throw new Error("storage unavailable");
        return store[key];
    },
    setStorageSync(key, value) {
        if (throwOnStorage) throw new Error("storage unavailable");
        store[key] = value;
    },
    removeStorageSync(key) {
        delete store[key];
    },
};

const DAY0 = new Date(2026, 11, 24, 10, 0, 0); // 2026-12-24 本地

test("新增烦恼：写入独立 key、日期按本地自然日、dueDate = createdDate + days", () => {
    store = {};
    throwOnStorage = false;
    assert.equal(lockerDateKey(DAY0), "2026-12-24");
    assert.equal(addLockerDays("2026-12-24", 1), "2026-12-25");
    assert.equal(addLockerDays("2026-12-24", 3), "2026-12-27");
    assert.equal(addLockerDays("2026-12-24", 7), "2026-12-31");
    // 跨月/跨年
    assert.equal(addLockerDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addLockerDays("2026-02-28", 1), "2026-03-01");

    const res = addWorry({ text: "  明天汇报怕讲砸了  ", days: 3, petKey: "cat" }, DAY0);
    assert.equal(res.ok, true);
    assert.equal(res.item.text, "明天汇报怕讲砸了");
    assert.equal(res.item.days, 3);
    assert.equal(res.item.createdDate, "2026-12-24");
    assert.equal(res.item.dueDate, "2026-12-27");
    assert.equal(res.item.status, "active");
    assert.equal(res.item.petKey, "cat");
    assert.ok(res.item.id);

    const stored = store[WORRY_LOCKER_STORAGE_KEY];
    assert.equal(stored.version, 1);
    assert.equal(stored.items.length, 1);
    assert.equal(stored.releasedCount, 0);
    assert.deepEqual(Object.keys(store), [WORRY_LOCKER_STORAGE_KEY]);
});

test("新增烦恼校验：空文本/超 30 字/非法天数/非法宠物都不写入", () => {
    store = {};
    assert.equal(addWorry({ text: "   ", days: 1, petKey: "cat" }, DAY0).reason, "empty");
    assert.equal(
        addWorry({ text: "字".repeat(WORRY_TEXT_MAX + 1), days: 1, petKey: "cat" }, DAY0).reason,
        "too-long",
    );
    assert.equal(addWorry({ text: "一件小事", days: 2, petKey: "cat" }, DAY0).reason, "bad-days");
    assert.equal(addWorry({ text: "一件小事", days: 1, petKey: "dog" }, DAY0).reason, "bad-pet");
    assert.deepEqual(store, {});
    // 刚好 30 字可以
    const full = addWorry({ text: "字".repeat(WORRY_TEXT_MAX), days: 1, petKey: "pig" }, DAY0);
    assert.equal(full.ok, true);
});

test("最多同时保管 3 件（active + due 合计），超出提示柜子满了", () => {
    store = {};
    assert.equal(MAX_LOCKER_ITEMS, 3);
    const a = addWorry({ text: "第一件", days: 1, petKey: "cat" }, DAY0);
    const b = addWorry({ text: "第二件", days: 3, petKey: "pig" }, DAY0);
    const c = addWorry({ text: "第三件", days: 7, petKey: "bear" }, DAY0);
    assert.ok(a.ok && b.ok && c.ok);
    const d = addWorry({ text: "第四件", days: 1, petKey: "cat" }, DAY0);
    assert.equal(d.ok, false);
    assert.equal(d.reason, "full");
    assert.equal(d.state.items.length, 3);
    assert.equal(loadWorryLockers(DAY0).items.length, 3);
    // 到期后仍占位，撕掉一件后可以再存
    const later = new Date(2026, 11, 27, 9);
    assert.equal(countDue(loadWorryLockers(later), later), 2);
    const fullThen = addWorry({ text: "第四件", days: 1, petKey: "cat" }, later);
    assert.equal(fullThen.reason, "full");
    const torn = tearWorry(a.item.id, later);
    assert.equal(torn.ok, true);
    const after = addWorry({ text: "第四件", days: 1, petKey: "cat" }, later);
    assert.equal(after.ok, true);
    assert.equal(after.state.items.length, 3);
});

test("到期判定：dueDate <= 今天 自动视为 due，读取派生不依赖定时任务", () => {
    store = {};
    const added = addWorry({ text: "明天汇报怕讲砸了", days: 1, petKey: "bear" }, DAY0);
    const id = added.item.id;

    assert.equal(loadWorryLockers(new Date(2026, 11, 24, 23, 59)).items[0].status, "active");
    assert.equal(getDueWorryCount(new Date(2026, 11, 24, 23, 59)), 0);

    const dueDay = new Date(2026, 11, 25, 0, 1);
    const dueState = loadWorryLockers(dueDay);
    assert.equal(dueState.items[0].status, "due");
    assert.equal(getDueWorryCount(dueDay), 1);
    // 过了到期日仍保持 due
    assert.equal(loadWorryLockers(new Date(2026, 11, 28)).items[0].status, "due");
    // 存储里仍保留原 status（读取派生，不依赖后台写回）
    assert.equal(store[WORRY_LOCKER_STORAGE_KEY].items[0].status, "active");

    // 旧数据里 status=active 但 dueDate 已过，也派生为 due
    const legacy = applyDueStatus(
        {
            version: 1,
            releasedCount: 0,
            items: [
                {
                    id,
                    text: "旧数据",
                    days: 3,
                    createdDate: "2026-12-01",
                    dueDate: "2026-12-04",
                    status: "active",
                    petKey: "cat",
                },
            ],
        },
        DAY0,
    );
    assert.equal(legacy.items[0].status, "due");
});

test("再存 3 天：dueDate = max(今天, dueDate) + 3，回到 active", () => {
    store = {};
    // 到期日未过：按原到期日 +3
    const future = addWorry({ text: "方案改了第五版", days: 3, petKey: "cat" }, DAY0);
    const futureRes = resealWorry(future.item.id, new Date(2026, 11, 25));
    assert.equal(futureRes.ok, true);
    assert.equal(futureRes.item.dueDate, "2026-12-30"); // max(12-25, 12-27) + 3
    assert.equal(futureRes.item.status, "active");

    // 到期日已过：按今天 +3
    const past = addWorry({ text: "群里发完消息没人接话", days: 1, petKey: "pig" }, DAY0);
    const now = new Date(2026, 11, 28, 8);
    assert.equal(loadWorryLockers(now).items.find((i) => i.id === past.item.id).status, "due");
    const pastRes = resealWorry(past.item.id, now);
    assert.equal(pastRes.ok, true);
    assert.equal(pastRes.item.dueDate, "2026-12-31"); // 12-28 + 3
    assert.equal(pastRes.item.status, "active");
    assert.equal(RESEAL_DAYS, 3);

    // 不存在的 id
    assert.equal(resealWorry("missing", now).ok, false);
});

test("撕掉：移除并累加已送走计数，重复撕同一件无效", () => {
    store = {};
    const a = addWorry({ text: "第一件", days: 1, petKey: "cat" }, DAY0);
    const b = addWorry({ text: "第二件", days: 1, petKey: "pig" }, DAY0);
    const res = tearWorry(a.item.id, new Date(2026, 11, 25));
    assert.equal(res.ok, true);
    assert.equal(res.state.items.length, 1);
    assert.equal(res.state.items[0].id, b.item.id);
    assert.equal(res.state.releasedCount, 1);
    assert.equal(loadWorryLockers(new Date(2026, 11, 25)).releasedCount, 1);
    const again = tearWorry(a.item.id, new Date(2026, 11, 25));
    assert.equal(again.ok, false);
    assert.equal(loadWorryLockers(new Date(2026, 11, 25)).releasedCount, 1);
    const second = tearWorry(b.item.id, new Date(2026, 11, 25));
    assert.equal(second.state.releasedCount, 2);
    assert.equal(second.state.items.length, 0);
});

test("撕掉只允许到期件：active 条目拒绝删除，storage 与 releasedCount 不变", () => {
    store = {};
    const added = addWorry({ text: "还没到期", days: 3, petKey: "cat" }, DAY0);
    const before = JSON.stringify(store[WORRY_LOCKER_STORAGE_KEY]);
    const res = tearWorry(added.item.id, DAY0);
    assert.equal(res.ok, false);
    assert.equal(JSON.stringify(store[WORRY_LOCKER_STORAGE_KEY]), before);
    assert.equal(loadWorryLockers(DAY0).releasedCount, 0);
    assert.equal(loadWorryLockers(DAY0).items.length, 1);

    // 到期后同一件可以正常撕掉
    const dueDay = new Date(2026, 11, 27, 9);
    const torn = tearWorry(added.item.id, dueDay);
    assert.equal(torn.ok, true);
    assert.equal(torn.state.items.length, 0);
    assert.equal(torn.state.releasedCount, 1);
});

test("撕掉/再存竞态：续存后再用旧 id 调 tearWorry 不删件、不计数", () => {
    store = {};
    const added = addWorry({ text: "明天汇报怕讲砸了", days: 1, petKey: "bear" }, DAY0);
    const dueDay = new Date(2026, 11, 25, 9);
    assert.equal(loadWorryLockers(dueDay).items[0].status, "due");

    const resealed = resealWorry(added.item.id, dueDay);
    assert.equal(resealed.ok, true);
    assert.equal(resealed.item.status, "active");
    assert.equal(resealed.item.dueDate, "2026-12-28");
    const afterReseal = JSON.stringify(store[WORRY_LOCKER_STORAGE_KEY]);

    // 旧 tearTimer 晚到：同 id 已变为 active，不能再删
    const staleTear = tearWorry(added.item.id, dueDay);
    assert.equal(staleTear.ok, false);
    assert.equal(JSON.stringify(store[WORRY_LOCKER_STORAGE_KEY]), afterReseal);
    const state = loadWorryLockers(dueDay);
    assert.equal(state.items.length, 1);
    assert.equal(state.items[0].status, "active");
    assert.equal(state.releasedCount, 0);
});

test("剩余天数文案与列表排序：到期置顶，其余按到期日升序", () => {
    assert.equal(getRemainingLabel("2026-12-24", DAY0), "今天到期");
    assert.equal(getRemainingLabel("2026-12-23", DAY0), "今天到期");
    assert.equal(getRemainingLabel("2026-12-25", DAY0), "明天到期");
    assert.equal(getRemainingLabel("2026-12-26", DAY0), "还有 2 天到期");
    assert.equal(getRemainingLabel("2026-12-31", DAY0), "还有 7 天到期");

    const items = [
        { id: "b", dueDate: "2026-12-26", status: "active" },
        { id: "c", dueDate: "2026-12-24", status: "due" },
        { id: "a", dueDate: "2026-12-25", status: "active" },
        { id: "d", dueDate: "2026-12-23", status: "due" },
    ];
    assert.deepEqual(
        sortWorryItems(items).map((i) => i.id),
        ["d", "c", "a", "b"],
    );
});

test("坏数据/缺字段回退默认值，不抛错", () => {
    assert.deepEqual(normalizeWorryLockerState(undefined), defaultWorryLockerState());
    assert.deepEqual(normalizeWorryLockerState("not-json-{"), defaultWorryLockerState());
    assert.deepEqual(normalizeWorryLockerState("[1,2]"), defaultWorryLockerState());
    assert.deepEqual(normalizeWorryLockerState({ version: 2, items: [] }), defaultWorryLockerState());
    assert.deepEqual(normalizeWorryLockerState({ version: 1, items: "nope" }), defaultWorryLockerState());

    store = { [WORRY_LOCKER_STORAGE_KEY]: "not-json-{" };
    assert.deepEqual(loadWorryLockers(DAY0), defaultWorryLockerState());
    store = { [WORRY_LOCKER_STORAGE_KEY]: { version: 1, items: [{ id: 1 }, null, "x"] } };
    assert.deepEqual(loadWorryLockers(DAY0).items, []);
    store = {
        [WORRY_LOCKER_STORAGE_KEY]: {
            version: 1,
            items: [
                { id: "ok", text: "保留", days: 3, createdDate: "2026-12-24", dueDate: "2026-12-27", status: "active", petKey: "cat" },
                { id: "bad", text: "", days: 3, createdDate: "2026-12-24", dueDate: "2026-12-27", status: "active", petKey: "cat" },
            ],
            releasedCount: -5,
        },
    };
    const loaded = loadWorryLockers(DAY0);
    assert.equal(loaded.items.length, 1);
    assert.equal(loaded.items[0].id, "ok");
    assert.equal(loaded.releasedCount, 0);
});

test("uni storage 抛错时不崩：读取回退默认值，写入静默失败", () => {
    store = {};
    throwOnStorage = true;
    try {
        assert.deepEqual(loadWorryLockers(DAY0), defaultWorryLockerState());
        assert.equal(getDueWorryCount(DAY0), 0);
        const added = addWorry({ text: "存储坏了也要能存", days: 1, petKey: "cat" }, DAY0);
        assert.equal(added.ok, true);
        assert.equal(added.state.items.length, 1);
        assert.doesNotThrow(() => tearWorry(added.item.id, DAY0));
        assert.doesNotThrow(() => resealWorry(added.item.id, DAY0));
    } finally {
        throwOnStorage = false;
    }
    assert.deepEqual(store, {});
});

test("不写其它既有存储键", () => {
    const untouched = {
        daily_records: "keep",
        unlocked_features: "keep",
        neihao_mood_cards_v1: "keep",
        neihao_daily_pet_team_v1: "keep",
        neihao_mood_weather_v1: "keep",
    };
    store = { ...untouched };
    const res = addWorry({ text: "别碰别的键", days: 3, petKey: "bear" }, DAY0);
    tearWorry(res.item.id, new Date(2026, 11, 27));
    for (const [key, value] of Object.entries(untouched)) {
        assert.equal(store[key], value, `不应修改 ${key}`);
    }
    assert.deepEqual(Object.keys(store).sort(), [...Object.keys(untouched), WORRY_LOCKER_STORAGE_KEY].sort());
});

test("文案配置：40 条预设 5×8、单条 ≤18 字、每种宠物每种操作 ≥2 条、话术 ≥15", () => {
    assert.equal(WORRY_PRESETS.length, 40);
    assert.equal(WORRY_GROUPS.length, 5);
    for (const group of WORRY_GROUPS) assert.equal(group.items.length, 8);
    for (const text of WORRY_PRESETS) {
        assert.ok(text.length > 0 && text.length <= 18, `预设超长：${text}`);
    }
    assert.equal(new Set(WORRY_PRESETS).size, 40);
    assert.deepEqual([...LOCKER_DAY_OPTIONS], [1, 3, 7]);
    assert.deepEqual(LOCKER_PET_KEYS, ["cat", "pig", "bear"]);
    assert.equal(LOCKER_STATUS_LINES.length, 5);
    for (const pet of LOCKER_PET_KEYS) {
        assert.ok(TEAR_PET_LINES[pet].length >= 2, `${pet} 撕掉话术不足 2 条`);
        assert.ok(RESEAL_PET_LINES[pet].length >= 2, `${pet} 再存话术不足 2 条`);
    }
    const totalLines =
        SEAL_LINES.length +
        DUE_LINES.length +
        LOCKER_STATUS_LINES.length +
        LOCKER_PET_KEYS.reduce(
            (sum, pet) => sum + TEAR_PET_LINES[pet].length + RESEAL_PET_LINES[pet].length,
            0,
        );
    assert.ok(totalLines >= 15, "整体话术不足 15 条");
    // 禁词：不出现金额/保管费/押金/利息/存钱/游戏/玩法
    const allCopy = [
        ...WORRY_PRESETS,
        ...SEAL_LINES,
        ...DUE_LINES,
        ...LOCKER_STATUS_LINES,
        ...LOCKER_PET_KEYS.flatMap((pet) => [...TEAR_PET_LINES[pet], ...RESEAL_PET_LINES[pet]]),
    ].join("\n");
    assert.doesNotMatch(allCopy, /保管费|押金|利息|存钱|金额|游戏|玩法|闯关|奖励|领取|任务/);
});
