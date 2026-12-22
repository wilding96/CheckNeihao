import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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
    DAILY_CARD_POOLS,
    MOOD_CARD_ART,
    MOOD_CARD_PRESCRIPTIONS,
    MOOD_CARD_SPECIES_ART,
    MOOD_CARD_SPECIES_DISPLAY,
    MOOD_CARD_SPECIES_SEAL,
    MOOD_CARD_TEMPLATES,
    TUTORIAL_CARD_PRESETS,
    formatMoodCardEdition,
    formatMoodCardSerial,
    getMoodCardPreset,
    isSecretMoodCardKind,
    parseMoodCardSequence,
    resolveMoodCardKind,
    shouldTriggerDuo,
} = await import("../src/data/mood-cards.ts");

const { loadMoodCards, patchStoredMoodCard } = await import(
    "../src/composables/use-mood-cards.ts"
);

function read(path) {
    return readFileSync(resolvePath(root, path), "utf8");
}

test("教程卡固定为准点下班和偷偷开心", () => {
    assert.equal(TUTORIAL_CARD_PRESETS.normal.name, "准点下班");
    assert.equal(TUTORIAL_CARD_PRESETS.egg.name, "偷偷开心");
});

test("普通卡文案池有 10 张且内容完整", () => {
    const pool = DAILY_CARD_POOLS.normal;
    assert.equal(pool.length, 10);
    assert.equal(new Set(pool.map((item) => item.name)).size, pool.length);
    for (const preset of pool) {
        assert.ok(preset.name.length > 0);
        assert.ok(preset.message.length > 0);
        assert.ok(preset.energy > 0);
    }
});

test("每日卡文案按日期稳定轮换", () => {
    const date = new Date(2026, 11, 10);
    const first = getMoodCardPreset("normal", "daily", date);
    const second = getMoodCardPreset("normal", "daily", date);
    assert.equal(first.name, second.name);

    const names = new Set();
    for (let offset = 0; offset < DAILY_CARD_POOLS.normal.length; offset += 1) {
        const next = new Date(2026, 11, 10 + offset);
        names.add(getMoodCardPreset("normal", "daily", next).name);
    }
    assert.equal(names.size, DAILY_CARD_POOLS.normal.length);
});

test("教程抽卡不受日期轮换影响", () => {
    assert.equal(
        getMoodCardPreset("normal", "tutorial", new Date(2026, 0, 1)).name,
        "准点下班",
    );
    assert.equal(
        getMoodCardPreset("normal", "tutorial", new Date(2027, 5, 20)).name,
        "准点下班",
    );
});

test("DUO 双宠彩蛋卡模板与文案池完整", () => {
    assert.equal(MOOD_CARD_TEMPLATES.duo.kind, "duo");
    assert.ok(MOOD_CARD_TEMPLATES.duo.frontImage.includes("front-egg"));
    assert.ok(TUTORIAL_CARD_PRESETS.duo.name.length > 0);
    const pool = DAILY_CARD_POOLS.duo;
    assert.ok(pool.length > 0);
    for (const preset of pool) {
        assert.ok(preset.name.length > 0);
        assert.ok(preset.message.length > 0);
        assert.ok(preset.energy > 0);
    }
    const date = new Date(2026, 11, 15);
    assert.equal(
        getMoodCardPreset("duo", "daily", date).name,
        getMoodCardPreset("duo", "daily", date).name,
    );
});

test("DUO 触发：累计抽卡满 5 次或深夜 23 点后", () => {
    const noon = new Date(2026, 11, 15, 12, 0);
    const late = new Date(2026, 11, 15, 23, 0);
    const almostLate = new Date(2026, 11, 15, 22, 59);

    assert.equal(shouldTriggerDuo(4, noon), false);
    assert.equal(shouldTriggerDuo(5, noon), true);
    assert.equal(shouldTriggerDuo(6, noon), true);
    assert.equal(shouldTriggerDuo(4, almostLate), false);
    assert.equal(shouldTriggerDuo(4, late), true);

    assert.equal(
        resolveMoodCardKind(5, noon, () => 0.99),
        "duo",
    );
    assert.equal(
        resolveMoodCardKind(4, noon, () => 0.01),
        "egg",
    );
    assert.equal(
        resolveMoodCardKind(4, noon, () => 0.99),
        "normal",
    );
});

test("卡面编号与限量编号：DUO 使用独立序列前缀", () => {
    assert.equal(
        formatMoodCardSerial("normal", "2026-12-15", 3),
        "NH-20261215-03",
    );
    assert.equal(
        formatMoodCardSerial("egg", "2026-12-15", 3),
        "NH-20261215-03",
    );
    assert.equal(
        formatMoodCardSerial("duo", "2026-12-15", 3),
        "NH-DUO-20261215-03",
    );
    assert.equal(parseMoodCardSequence("NH-DUO-20261215-03"), 3);
    assert.equal(formatMoodCardEdition("normal", 42), "STANDARD · 042");
    assert.equal(formatMoodCardEdition("egg", 1), "SECRET · SP-01");
    assert.equal(formatMoodCardEdition("duo", 2), "SECRET · DUO-02");
    assert.equal(isSecretMoodCardKind("normal"), false);
    assert.equal(isSecretMoodCardKind("egg"), true);
    assert.equal(isSecretMoodCardKind("duo"), true);
});

test("处方笺为猫、猪、熊都提供物种专属建议", () => {
    for (const species of ["cat", "pig", "bear"]) {
        assert.ok(MOOD_CARD_PRESCRIPTIONS[species].length > 0);
    }
});

test("DUO 卡片校验要求携带第二只宠物，旧数据兼容", () => {
    const pet = { species: "cat", coat: "orange", eyes: "normal", mouth: "normal" };
    const pet2 = { species: "pig", coat: "pink", eyes: "normal", mouth: "normal" };
    const base = {
        id: "duo-ok",
        kind: "duo",
        source: "daily",
        name: "双宠同框",
        message: "两只一起出现。",
        energy: 96,
        serial: "NH-DUO-20261215-01",
        dateKey: "2026-12-15",
        obtainedAt: 1,
        pet,
        pet2,
    };
    const legacy = {
        ...base,
        id: "legacy-normal",
        kind: "normal",
        serial: "NH-20261215-02",
        pet2: undefined,
    };
    const brokenDuo = {
        ...base,
        id: "duo-missing-pet2",
        pet2: undefined,
    };
    let stored = [base, legacy, brokenDuo];
    globalThis.uni = {
        getStorageSync() {
            return stored;
        },
        setStorageSync(_key, value) {
            stored = value;
        },
        removeStorageSync() {
            stored = [];
        },
    };

    assert.deepEqual(
        loadMoodCards().map((card) => card.id),
        ["duo-ok", "legacy-normal"],
    );

    patchStoredMoodCard("duo-ok", { note: "今天早点睡", stampedAt: 123456 });
    const afterSave = loadMoodCards().find((card) => card.id === "duo-ok");
    assert.equal(afterSave.note, "今天早点睡");
    assert.equal(afterSave.stampedAt, 123456);

    patchStoredMoodCard("duo-ok", { note: "", stampedAt: 0 });
    const afterClear = loadMoodCards().find((card) => card.id === "duo-ok");
    assert.equal(afterClear.note, undefined);
    assert.equal(afterClear.stampedAt, undefined);
});

test("卡页接入倾斜反光、处方笺与分享图入口", () => {
    const indexPage = read("src/pages/mood-card/index.vue");
    const cardComponent = read("src/components/mood-card.vue");
    const tiltComposable = read("src/composables/use-card-tilt.ts");
    const posterComponent = read("src/components/mood-card-poster.vue");

    assert.match(indexPage, /useCardTilt/);
    assert.match(indexPage, /onShow\([\s\S]*startTilt\(\)/);
    assert.match(indexPage, /onHide\(stopTilt\)/);
    assert.match(indexPage, /MoodCardPoster/);
    assert.match(indexPage, /resolveMoodCardKind/);

    assert.match(tiltComposable, /onAccelerometerChange/);
    assert.match(tiltComposable, /offAccelerometerChange/);
    assert.match(tiltComposable, /stopAccelerometer/);
    assert.match(tiltComposable, /--glare-x/);
    assert.match(tiltComposable, /--rx/);

    assert.match(cardComponent, /MOOD_CARD_PRESCRIPTIONS/);
    assert.match(cardComponent, /rx-note-zone/);
    assert.match(cardComponent, /mood-card__species-badge/);
    assert.match(cardComponent, /mood-card__holo-edge/);
    assert.match(cardComponent, /mood-card__corner/);
    assert.match(cardComponent, /formatMoodCardEdition/);
    assert.match(cardComponent, /@longpress/);

    assert.match(posterComponent, /今日情绪鉴定/);
    assert.match(posterComponent, /canvasToTempFilePath/);
    assert.match(posterComponent, /saveImageToPhotosAlbum/);
});

test("宠物点击区不撑满整卡，展柜与抽卡页统一浅暖色", () => {
    const cardComponent = read("src/components/mood-card.vue");
    const galleryPage = read("src/pages/mood-card/gallery.vue");
    const drawPage = read("src/pages/mood-card/index.vue");

    const petRule = cardComponent.match(/\.mood-card__pet\s*\{([^}]*)\}/);
    assert.ok(petRule);
    assert.doesNotMatch(petRule[1], /width:\s*100%/);
    assert.match(petRule[1], /flex:\s*1/);
    assert.match(cardComponent, /@click\.stop="pokePet"/);

    assert.doesNotMatch(galleryPage, /#211a2d|#2a2232|#372d34/);
    const galleryPageRule = galleryPage.match(/\.gallery-page\s*\{([^}]*)\}/);
    assert.ok(galleryPageRule);
    assert.match(galleryPageRule[1], /#f9f8f6/);
    assert.ok(drawPage.includes("#fff9f0"));
    assert.doesNotMatch(galleryPage, /\.preview\s*\{[^}]*rgba\(17,\s*12,\s*23/);
});

test("心情卡三屏新皮肤：新 IP 插画、物种展示名与交互入口", () => {
    const drawPage = read("src/pages/mood-card/index.vue");
    const cardComponent = read("src/components/mood-card.vue");

    // 新 IP 透明插画文件存在
    for (const [key, src] of Object.entries(MOOD_CARD_ART)) {
        const file = resolvePath(root, "src", src.replace(/^\//, ""));
        assert.ok(existsSync(file), `缺少插画 ${key}: ${file}`);
    }
    assert.equal(MOOD_CARD_SPECIES_DISPLAY.cat, "橘猫");
    assert.equal(MOOD_CARD_SPECIES_DISPLAY.bear, "棕熊");
    assert.equal(MOOD_CARD_SPECIES_DISPLAY.pig, "粉猪");
    assert.equal(MOOD_CARD_SPECIES_SEAL.cat, "喵");
    assert.equal(MOOD_CARD_SPECIES_ART.cat?.lie, MOOD_CARD_ART.catLie);
    assert.equal(MOOD_CARD_SPECIES_ART.pig, null);

    // 屏 1：卡堆 「今日处方」 + 奶油顶栏 + 新按钮文案
    assert.match(drawPage, /variant="cream"/);
    assert.match(drawPage, /内耗实验室/);
    assert.match(drawPage, /今日处方/);
    assert.match(drawPage, /抽第一张心情卡/);
    assert.match(drawPage, /抽第二张心情卡/);
    assert.match(drawPage, /点击抽卡，收获今日专属心情/);
    assert.match(drawPage, /MOOD_CARD_ART\.catIdle/);
    assert.doesNotMatch(drawPage, /教程 \{\{/);

    // 屏 2：白色胶囊按钮；屏 3：黄色主按钮与去展柜入口
    assert.match(drawPage, /再看卡片背面/);
    assert.match(drawPage, /看看卡片背面/);
    assert.match(drawPage, /保存分享图/);
    assert.match(drawPage, /去展柜看看/);
    assert.match(drawPage, /收下/);

    // 正面：物种展示 + 圆形印章 + 处方笺文案
    assert.match(cardComponent, /MOOD_CARD_SPECIES_DISPLAY/);
    assert.match(cardComponent, /MOOD_CARD_ART/);
    assert.match(cardComponent, /心情变好，不对外/);
    assert.match(cardComponent, /点这里，盖「今日印章」或写一句私密备注/);
});

test("五审修复：图鉴墙等比缩放、正面提示顺序、能量格与 DUO 头部", () => {
    const drawPage = read("src/pages/mood-card/index.vue");
    const cardComponent = read("src/components/mood-card.vue");
    const galleryPage = read("src/pages/mood-card/gallery.vue");

    // 展柜图鉴墙：600×800 整卡按 0.35 等比缩进 210×280 槽位，不再传 210 宽
    assert.match(galleryPage, /wall-card-scale/);
    assert.match(galleryPage, /transform:\s*scale\(0\.35\)/);
    assert.match(galleryPage, /:width="600"/);
    assert.doesNotMatch(galleryPage, /:width="210"/);

    // 正面：提示小字位于两颗白色胶囊之后
    const frontPillIndex = drawPage.indexOf('class="pill pill--white"');
    const hintIndex = drawPage.indexOf('class="hint"');
    assert.ok(frontPillIndex > 0 && hintIndex > frontPillIndex);

    // 能量亮格：energy 30 → 3 格
    assert.match(cardComponent, /Math\.round\(energy \/ 10\)/);

    // DUO 正面 kicker 收短为「双宠 · NEI HAO」
    assert.match(cardComponent, /if \(props\.card\.kind === "duo"\) return "双宠";/);
});

test("彩蛋/DUO 用回旧卡面底图，普通卡保持新皮肤", () => {
    const cardComponent = read("src/components/mood-card.vue");

    // 正面底图只在彩蛋/DUO 分支渲染，路径取自 MOOD_CARD_TEMPLATES
    assert.match(cardComponent, /MOOD_CARD_TEMPLATES/);
    assert.match(cardComponent, /const frontImage = computed/);
    assert.match(cardComponent, /MOOD_CARD_BACK_IMAGE/);
    assert.match(cardComponent, /v-if="isSecret"[\s\S]{0,120}mood-card__art/);
    assert.match(cardComponent, /:src="frontImage"/);

    // 背面：back.jpg 铺满 + 内缩奶油纸面板
    assert.match(cardComponent, /mood-card__art--back/);
    assert.match(cardComponent, /:src="backImage"/);
    assert.match(cardComponent, /'rx-paper--secret': isSecret/);
    assert.match(cardComponent, /\.rx-paper\.rx-paper--secret\s*\{/);

    // 普通卡继续保持 item 36 新皮肤，不引用普通卡旧底图 front-normal
    assert.doesNotMatch(cardComponent, /front-normal/);
    assert.match(cardComponent, /mood-card__paper/);
    assert.match(cardComponent, /class="rx-paper"/);
});
