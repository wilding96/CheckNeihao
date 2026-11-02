import test from "node:test";
import assert from "node:assert/strict";

import {
    applyPetAction,
    buildDesktopPetSvg,
    drawDesktopPetToCanvas,
    getPetActions,
    getPetShapes,
    petVisualFromGenome,
    randomPetVisual,
} from "../src/data/desktop-pets.ts";

const BASE_GENOME = {
    srcIdx: 10,
    morphIdx: 2,
    strength: 3.4,
    sx: 1,
    sy: 1,
    rot: 0,
    mirror: false,
    schemeIdx: 0,
};

test("同一基因组始终生成同一只宠物", () => {
    const first = petVisualFromGenome(BASE_GENOME);
    const second = petVisualFromGenome({ ...BASE_GENOME });
    assert.deepEqual(first, second);
    assert.equal(buildDesktopPetSvg(first), buildDesktopPetSvg(second));
});

test("普通基因组覆盖猫、猪、熊，稀有基因组固定为猫", () => {
    const species = new Set();
    const coats = new Set();

    for (let srcIdx = 0; srcIdx < 23; srcIdx += 1) {
        for (let schemeIdx = 0; schemeIdx < 6; schemeIdx += 1) {
            const visual = petVisualFromGenome({
                ...BASE_GENOME,
                srcIdx,
                morphIdx: srcIdx % 6,
                schemeIdx,
            });
            species.add(visual.species);
            coats.add(visual.coat);
        }
    }

    assert.deepEqual([...species].sort(), ["bear", "cat", "pig"]);
    assert.equal(coats.size, 10);

    const rare = petVisualFromGenome({ ...BASE_GENOME, schemeIdx: 8 });
    assert.equal(rare.species, "cat");
    assert.match(rare.coat, /^rare-cat-/);
});

test("动作会覆盖表情，且专属动作只属于对应物种", () => {
    const visual = petVisualFromGenome(BASE_GENOME);
    const heart = applyPetAction(visual, "heart");
    assert.equal(heart.eyes, "hearts");
    assert.equal(heart.mouth, "smile");

    const pigActions = getPetActions("pig").map((item) => item.id);
    const bearActions = getPetActions("bear").map((item) => item.id);
    const catActions = getPetActions("cat").map((item) => item.id);
    assert.ok(pigActions.includes("mud_roll"));
    assert.ok(!pigActions.includes("back_scratch"));
    assert.ok(bearActions.includes("back_scratch"));
    assert.ok(!bearActions.includes("mud_roll"));
    assert.ok(!catActions.includes("mud_roll"));
    assert.ok(!catActions.includes("back_scratch"));
});

test("首页随机宠物会固定物种并生成合法外观", () => {
    for (const species of ["cat", "pig", "bear"]) {
        const visual = randomPetVisual(species);
        assert.equal(visual.species, species);
        assert.ok(visual.coat);
        assert.ok(visual.eyes);
        assert.ok(visual.mouth);
        assert.match(buildDesktopPetSvg(visual), /^<svg /);
    }
});

test("宠物 SVG 不再使用 distort 滤镜", () => {
    const svg = buildDesktopPetSvg(petVisualFromGenome(BASE_GENOME));
    assert.match(svg, /^<svg /);
    assert.match(svg, /<title>猫 · /);
    assert.match(svg, /<path /);
    assert.doesNotMatch(svg, /feDisplacementMap|feTurbulence|filter=/);
});

test("所有物种都会解析缺失颜色槽，不输出无效颜色名", () => {
    const visuals = [
        { species: "cat", coat: "orange", eyes: "happy", mouth: "shy" },
        { species: "pig", coat: "cream", eyes: "angry", mouth: "smile" },
        { species: "bear", coat: "brown", eyes: "happy", mouth: "shy" },
    ];
    for (const visual of visuals) {
        const svg = buildDesktopPetSvg(visual);
        assert.doesNotMatch(svg, /(?:fill|stroke)="(?:eyeLine|eyeRim|accent|snout)"/);
    }
});

test("三种宠物都能绘制到 canvas", () => {
    const calls = { fill: 0, stroke: 0, ellipse: 0, arc: 0 };
    const ctx = {
        save() {},
        restore() {},
        beginPath() {},
        rect() {},
        clip() {},
        translate() {},
        scale() {},
        ellipse() { calls.ellipse += 1; },
        arc() { calls.arc += 1; },
        moveTo() {},
        lineTo() {},
        bezierCurveTo() {},
        quadraticCurveTo() {},
        closePath() {},
        fill() { calls.fill += 1; },
        stroke() { calls.stroke += 1; },
    };

    for (const species of ["cat", "pig", "bear"]) {
        const visual = { species, coat: species === "cat" ? "orange" : species === "pig" ? "pink" : "brown", eyes: "normal", mouth: "normal" };
        assert.ok(getPetShapes(visual).length > 20);
        drawDesktopPetToCanvas(ctx, visual, 0, 0, 300, 275);
    }

    assert.ok(calls.fill > 0);
    assert.ok(calls.stroke > 0);
    assert.ok(calls.ellipse + calls.arc > 0);
});
