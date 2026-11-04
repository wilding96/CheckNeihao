import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { extname, resolve as resolvePath } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolvePath(import.meta.dirname, "..");

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (!specifier.startsWith("@/")) {
            return nextResolve(specifier, context);
        }
        const target = resolvePath(root, "src", specifier.slice(2));
        const url = pathToFileURL(
            extname(target) ? target : `${target}.ts`,
        ).href;
        return nextResolve(url, context);
    },
});

const {
    createDailyPetTeam,
    getDailyPetTeam,
    getPetImageSrc,
} = await import("../src/composables/use-pet-companion.ts");

function read(path) {
    return readFileSync(resolvePath(root, path), "utf8");
}

function visualFor(species) {
    const coat =
        species === "cat" ? "orange" : species === "pig" ? "pink" : "brown";
    return { species, coat, eyes: "normal", mouth: "normal" };
}

test("今日值班小队固定包含猫、猪、熊并按日期轮换主角", () => {
    const first = createDailyPetTeam(
        new Date(2026, 10, 3, 12),
        visualFor,
    );
    const next = createDailyPetTeam(
        new Date(2026, 10, 4, 12),
        visualFor,
    );

    assert.deepEqual(
        first.pets.map((pet) => pet.species),
        ["cat", "pig", "bear"],
    );
    assert.notEqual(first.lead.species, next.lead.species);
    assert.equal(first.lead.key, first.lead.species);
});

test("同一天复用本地小队，跨天生成新的值班小队", () => {
    let stored = null;
    let writes = 0;
    globalThis.uni = {
        getStorageSync() {
            return stored;
        },
        setStorageSync(_key, value) {
            stored = value;
            writes += 1;
        },
    };

    const first = getDailyPetTeam(new Date(2026, 10, 5, 9), visualFor);
    const second = getDailyPetTeam(new Date(2026, 10, 5, 18), visualFor);
    assert.equal(first.dateKey, second.dateKey);
    assert.equal(writes, 1);

    const nextDay = getDailyPetTeam(
        new Date(2026, 10, 6, 9),
        visualFor,
    );
    assert.notEqual(nextDay.dateKey, first.dateKey);
    assert.equal(writes, 2);
});

test("宠物图片按外观和动作缓存，动作会复用同一只角色", () => {
    const visual = visualFor("cat");
    const idle = getPetImageSrc(visual, "idle");
    const idleAgain = getPetImageSrc({ ...visual }, "idle");
    const happy = getPetImageSrc(visual, "happy");

    assert.equal(idle, idleAgain);
    assert.notEqual(idle, happy);
    assert.match(idle, /^data:image\/svg\+xml,/);
});

test("第一批页面统一使用共享宠物组件和今日小队", () => {
    const home = read("src/pages/home/index.vue");
    const answer = read("src/components/answer-card.vue");
    const result = read("src/components/result-section.vue");
    const spend = read("src/pages/spend/index.vue");
    const spendDetail = read("src/pages/spend-detail/index.vue");
    const spendPublic = read("src/pages/spend-public/index.vue");

    for (const source of [
        home,
        answer,
        result,
        spend,
        spendDetail,
        spendPublic,
    ]) {
        assert.match(source, /PetMascot/);
        assert.match(source, /getDailyPetTeam/);
    }
    assert.match(home, /variant="hero"/);
    assert.match(answer, /今日陪答员/);
    assert.match(result, /观察员/);
    assert.match(spend, /empty-pet/);
    assert.match(spendDetail, /verdict-pet/);
    assert.match(spendPublic, /result-pet/);
});
