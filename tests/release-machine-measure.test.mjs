import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve as resolvePath } from "node:path";

const root = resolvePath(import.meta.dirname, "..");
const source = readFileSync(
    resolvePath(root, "src/components/release-machine.vue"),
    "utf8",
);
// 去掉注释后再做静态断言，避免注释里的说明文字被误判成调用
const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/<!--[\s\S]*?-->/g, "");

/** 取出某个函数声明的函数体（按花括号配对，够用于本文件的静态防回归） */
function fnBody(name) {
    const start = code.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `缺少 function ${name}`);
    const brace = code.indexOf("{", start);
    assert.ok(brace >= 0, `${name} 缺少函数体`);
    let depth = 0;
    for (let i = brace; i < code.length; i += 1) {
        if (code[i] === "{") depth += 1;
        else if (code[i] === "}") {
            depth -= 1;
            if (depth === 0) return code.slice(brace + 1, i);
        }
    }
    throw new Error(`未找到 ${name} 的结束括号`);
}

test("getCurrentInstance() 只在 setup 顶层取一次，测量/触摸函数不得再调用", () => {
    const callCount = code.match(/getCurrentInstance\s*\(/g)?.length ?? 0;
    assert.equal(callCount, 1, "release-machine 只允许 setup 顶层调用一次 getCurrentInstance()");
    assert.match(code, /const guideInstance = getCurrentInstance\(\);/);
    assert.match(code, /const guideScope = guideInstance \? guideInstance\.proxy : undefined;/);

    for (const name of [
        "measureBubbleRects",
        "onBubbleTouchStart",
        "onBubbleTouchMove",
        "measurePaperRects",
        "onPaperTouchStart",
        "onPaperTouchMove",
        "initPuppyCanvas",
    ]) {
        assert.doesNotMatch(
            fnBody(name),
            /getCurrentInstance/,
            `${name} 在事件/测量回调里不能再取 currentInstance`,
        );
    }
    assert.doesNotMatch(source, /inst\.proxy/, "不允许残留未生效的 inst.proxy 作用域写法");
});

test("泡泡/纸片/小狗作用域复用缓存 scope，触摸等测量回调返回后再命中", () => {
    for (const name of ["measureBubbleRects", "measurePaperRects"]) {
        const body = fnBody(name);
        assert.match(body, /guideScope/, `${name} 应复用 setup 缓存的 guideScope`);
        assert.match(body, /q\.in\(guideScope as any\)/);
        assert.match(body, /cb/, `${name} 应支持回调把最新 rects 交给命中逻辑`);
        assert.match(body, /boundingClientRect/, `${name} 应在测量回调里回填 rects`);
        assert.match(body, /exec\(/, `${name} 应有 exec 兜底完成回调`);
    }
    assert.match(fnBody("initPuppyCanvas"), /guideScope/);

    // 旧的「只有 rects 为空才测」写法已移除
    assert.doesNotMatch(source, /if \(!bubbleRects\.length\) measureBubbleRects\(\)/);
    assert.doesNotMatch(source, /if \(!paperRects\.length\) measurePaperRects\(\)/);

    // touchstart 重新测量并等回调返回后再命中
    assert.match(fnBody("onPaperTouchStart"), /measurePaperRects\(\(rects\)/);
    assert.match(fnBody("onPaperTouchStart"), /tearPaperAt\(clientX, clientY, rects\)/);
    assert.match(fnBody("onBubbleTouchStart"), /measureBubbleRects\(\(rects\)/);
    assert.match(fnBody("onBubbleTouchStart"), /popBubbleAt\(clientX, clientY, rects\)/);

    // touchmove 先用现有 rects 命中，过期/未命中时重测并在回调返回后再命中
    for (const name of ["onPaperTouchMove", "onBubbleTouchMove"]) {
        const body = fnBody(name);
        assert.match(body, /RectsStale\(\)/, `${name} 不能只在 rects 为空时测量`);
        assert.match(body, /measure(Bubble|Paper)Rects\(\(rects\)/, `${name} 重测后应再命中`);
    }
});
