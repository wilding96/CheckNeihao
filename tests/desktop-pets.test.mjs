import test from "node:test";
import assert from "node:assert/strict";

import {
    applyPetAction,
    buildDesktopPetSvg,
    drawDesktopPetToCanvas,
    getPetActions,
    getPetCoatName,
    getPetPalette,
    getPetShapes,
    randomPetVisual,
} from "../src/data/desktop-pets.ts";

test("同一外观始终生成同一张宠物 SVG", () => {
    const visual = { species: "cat", coat: "orange", eyes: "happy", mouth: "shy" };
    assert.equal(
        buildDesktopPetSvg(visual),
        buildDesktopPetSvg({ ...visual }),
    );
});

test("三种物种随机外观合法，且不再产生稀有花色", () => {
    const speciesSet = new Set();
    const coats = new Set();

    for (const species of ["cat", "pig", "bear"]) {
        for (let i = 0; i < 40; i += 1) {
            const visual = randomPetVisual(species);
            assert.equal(visual.species, species);
            assert.ok(visual.coat);
            assert.ok(visual.eyes);
            assert.ok(visual.mouth);
            assert.doesNotMatch(visual.coat, /^rare-cat-/);
            assert.ok(getPetPalette(visual).body, `${species}/${visual.coat} 缺少主色`);
            assert.match(getPetCoatName(visual.coat), /\S/);
            speciesSet.add(visual.species);
            coats.add(visual.coat);
        }
    }

    assert.deepEqual([...speciesSet].sort(), ["bear", "cat", "pig"]);
    assert.ok(coats.size >= 3);
});

test("动作会覆盖表情，且专属动作只属于对应物种", () => {
    const visual = { species: "cat", coat: "orange", eyes: "normal", mouth: "normal" };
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
    const svg = buildDesktopPetSvg({
        species: "cat",
        coat: "orange",
        eyes: "normal",
        mouth: "normal",
    });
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
