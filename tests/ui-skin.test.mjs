import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve as resolvePath, sep } from "node:path";

const root = resolvePath(import.meta.dirname, "..");
const read = (rel) => readFileSync(resolvePath(root, rel), "utf8");

const pagesConfig = JSON.parse(read("src/pages.json"));

const SKIN_FILES = [
    "src/pages/result/index.vue",
    "src/components/result-section.vue",
    "src/components/pk-compare-card.vue",
    "src/pages/release/index.vue",
    "src/components/release-machine.vue",
    "src/components/release-poster.vue",
    "src/pages/calendar/index.vue",
    "src/components/checkin-calendar.vue",
    "src/components/streak-milestone.vue",
    "src/pages/weekly/index.vue",
    "src/components/weekly-report.vue",
    "src/pages/mood-card/gallery.vue",
    "src/components/mood-card-poster.vue",
    "src/components/top-nav-bar.vue",
    "src/pages/home/index.vue",
    "src/pages/locker/index.vue",
    "src/pages/weather-jar/index.vue",
    "src/pages/popup/index.vue",
];

test("pages.json：结果页走自定义导航，全局与底栏换奶油色板", () => {
    const resultPage = pagesConfig.pages.find(
        (p) => p.path === "pages/result/index",
    );
    assert.ok(resultPage, "缺少 pages/result/index");
    assert.equal(resultPage.style.navigationStyle, "custom");
    assert.equal(resultPage.style.navigationBarTitleText, "检测结果");

    const globalStyleText = JSON.stringify(pagesConfig.globalStyle).toUpperCase();
    assert.doesNotMatch(globalStyleText, /#F8F8F8/);
    assert.equal(pagesConfig.globalStyle.navigationBarBackgroundColor.toUpperCase(), "#FFF9F0");
    assert.equal(pagesConfig.globalStyle.backgroundColor.toUpperCase(), "#FFF6EA");

    const moodCard = pagesConfig.pages.find(
        (p) => p.path === "pages/mood-card/index",
    );
    assert.equal(moodCard.style.navigationBarBackgroundColor.toUpperCase(), "#FFF9F0");

    assert.equal(pagesConfig.tabBar.color.toUpperCase(), "#746E68");
    assert.equal(pagesConfig.tabBar.selectedColor.toUpperCase(), "#24201F");
    assert.equal(pagesConfig.tabBar.backgroundColor.toUpperCase(), "#FFF6EA");
    assert.equal(pagesConfig.tabBar.borderStyle, "black");
});

test("旧报纸印刷色在 18 个皮肤文件里清零", () => {
    const oldPalette = /#f9f8f6|#1a1a1a|#cc4b37|#b8462f|#d93829/i;
    for (const file of SKIN_FILES) {
        const source = read(file);
        assert.doesNotMatch(source, oldPalette, `${file} 仍残留旧色板`);
    }
    const pkCard = read("src/components/pk-compare-card.vue");
    assert.doesNotMatch(pkCard, /#ff8a70/i);
});

test("八个页面统一接 cream 顶栏；结果页补齐 TopNavBar 与返回兜底", () => {
    const topBarPages = [
        "src/pages/mood-card/gallery.vue",
        "src/pages/calendar/index.vue",
        "src/pages/weekly/index.vue",
        "src/pages/release/index.vue",
        "src/pages/result/index.vue",
        "src/pages/locker/index.vue",
        "src/pages/weather-jar/index.vue",
        "src/pages/popup/index.vue",
    ];
    for (const file of topBarPages) {
        assert.match(read(file), /<TopNavBar[\s\S]*?variant="cream"/, `${file} 未使用 cream 顶栏`);
    }

    const result = read("src/pages/result/index.vue");
    assert.match(result, /import TopNavBar from "@\/components\/top-nav-bar\.vue"/);
    assert.match(result, /<TopNavBar title="检测结果" variant="cream" @back="goBack" \/>/);

    // 冷启（页面栈只有 1 层）时 navigateBack 不会回调 fail，需先用 getCurrentPages 判断再 reLaunch
    const guardedGoBack = new RegExp(
        String.raw`const goBack = \(\) => \{\s*` +
            String.raw`if \(getCurrentPages\(\)\.length <= 1\) \{\s*` +
            String.raw`uni\.reLaunch\(\{ url: "\/pages\/home\/index" \}\);\s*` +
            String.raw`return;\s*\}\s*` +
            String.raw`uni\.navigateBack\(\{\s*` +
            String.raw`fail: \(\) => uni\.reLaunch\(\{ url: "\/pages\/home\/index" \}\),\s*` +
            String.raw`\}\);\s*\};`,
    );
    for (const file of [
        "src/pages/result/index.vue",
        "src/pages/release/index.vue",
        "src/pages/calendar/index.vue",
        "src/pages/weekly/index.vue",
        "src/pages/locker/index.vue",
        "src/pages/weather-jar/index.vue",
        "src/pages/popup/index.vue",
    ]) {
        assert.match(read(file), guardedGoBack, `${file} 的 goBack 缺少冷启兜底`);
    }
});

test("emoji 占位替换为已有素材，未替换的 emoji 保持原样", () => {
    const home = read("src/pages/home/index.vue");
    assert.match(home, /\/static\/home-art\/icon_calendar\.png/);
    assert.match(home, /\/static\/home-art\/icon_chart\.png/);
    assert.doesNotMatch(home, /📅/);
    assert.doesNotMatch(home, /📊/);
    // 情绪天气 5 个切图 + 锁图标切图（1223 P0/P1），旧 emoji 清零
    for (const weather of ["sunny", "breeze", "cloudy", "rain", "storm"]) {
        assert.match(
            read("src/data/home-art.ts"),
            new RegExp(`weather-${weather}\\.png`),
            `home-art.ts 缺少 weather-${weather}.png`,
        );
    }
    assert.match(home, /WEATHER_ICON/);
    assert.match(home, /\/static\/home-art\/icon_lock\.png/);
    // 3 个新首页入口图标走 HOME_ICON 的 png（不用 emoji）
    for (const kind of ["locker", "weatherjar", "popup"]) {
        assert.match(home, new RegExp(`HOME_ICON\\.${kind}`), `首页未引用 HOME_ICON.${kind}`);
    }
    for (const emoji of ["☀️", "⛅", "☁️", "🌧️", "⛈️", "🔒"]) {
        assert.ok(!home.includes(emoji), `首页不应再保留占位 emoji ${emoji}`);
    }

    const release = read("src/pages/release/index.vue");
    for (const mech of ["campfire", "bubbles", "tub", "puppy", "random", "paper", "bug", "balloon"]) {
        assert.match(
            release,
            new RegExp(`/static/release/mech-${mech}\\.png`),
            `释放页缺少 mech-${mech}.png`,
        );
    }
    for (const emoji of ["🔥", "🫧", "🛁", "🐶", "🎲"]) {
        assert.ok(!release.includes(emoji), `释放页不应再保留机制 emoji ${emoji}`);
    }

    const weekly = read("src/pages/weekly/index.vue");
    assert.match(weekly, /\/static\/home-art\/icon_calendar\.png/);
    assert.doesNotMatch(weekly, /🗓/);
    assert.match(weekly, /\/static\/home-art\/icon_lock\.png/);
    assert.ok(!weekly.includes("🔒"), "周报页不应再保留锁 emoji");
});

test("GuideTour 目标类名未改", () => {
    const targets = {
        "rs-release-trigger": "src/components/result-section.vue",
        "rl-score-box": "src/pages/release/index.vue",
        "rl-mech-grid": "src/pages/release/index.vue",
        "rm-cf-btn": "src/components/release-machine.vue",
        "rm-bb-grid": "src/components/release-machine.vue",
        "rm-tb-plug": "src/components/release-machine.vue",
        "rm-pu-rub-zone": "src/components/release-machine.vue",
        "poster-pet": "src/components/release-poster.vue",
        "poster-save": "src/components/release-poster.vue",
        "mode-switch": "src/pages/mood-card/gallery.vue",
        "wall-slot": "src/pages/mood-card/gallery.vue",
        "cal-nav": "src/components/checkin-calendar.vue",
        "cal-grid": "src/components/checkin-calendar.vue",
        "wr-chart": "src/components/weekly-report.vue",
        "wr-stats": "src/components/weekly-report.vue",
        "wr-summary": "src/components/weekly-report.vue",
    };
    for (const [className, file] of Object.entries(targets)) {
        assert.ok(
            read(file).includes(className),
            `${file} 缺少引导目标类名 ${className}`,
        );
    }
});

test("src/static 图片资源清单保持不变", () => {
    const expected = [
        "daily/stamp-high.png",
        "daily/stamp-low.png",
        "daily/stamp-mid.png",
        "erweima.jpg",
        "home-3d/bottle.png",
        "home-3d/cloud.png",
        "home-3d/console.png",
        "home-3d/hamster.png",
        "home-3d/robot.png",
        "home-3d/start-button.png",
        "home-3d/tray.png",
        "home-3d/wordmark.png",
        "home-art/bg-paper-cream.jpg",
        "home-art/brand_wordmark.png",
        "home-art/hero_marks.png",
        "home-art/icon_bed.png",
        "home-art/icon_calendar.png",
        "home-art/icon_chart.png",
        "home-art/icon_flame.png",
        "home-art/icon_lock.png",
        "home-art/icon_locker.png",
        "home-art/icon_planet.png",
        "home-art/icon_popup.png",
        "home-art/icon_rainbow.png",
        "home-art/icon_rainbow_square.png",
        "home-art/icon_sun.png",
        "home-art/icon_trophy.png",
        "home-art/icon_weather_bottle.png",
        "home-art/mascot_back.png",
        "home-art/mascot_cheer.png",
        "home-art/mascot_main.png",
        "home-art/mascot_peek.png",
        "home-art/mascot_star.png",
        "home-art/pixel_robot.png",
        "home-art/release-trigger.png",
        "home-art/start_button.png",
        "home-art/start_button_done.png",
        "home-art/unlock-master.png",
        "home-art/unlock-mix.png",
        "home-art/unlock-theme.png",
        "home-art/weather-breeze.png",
        "home-art/weather-cloudy.png",
        "home-art/weather-rain.png",
        "home-art/weather-storm.png",
        "home-art/weather-sunny.png",
        "mood-cards/art/bear-front.png",
        "mood-cards/art/cat-avatar.png",
        "mood-cards/art/cat-idle.png",
        "mood-cards/art/cat-lie.png",
        "mood-cards/art/pig-avatar.png",
        "mood-cards/art/pig-lie.png",
        "mood-cards/back.jpg",
        "mood-cards/front-egg.jpg",
        "mood-cards/front-normal.jpg",
        "mood-cards/gallery-stage.jpg",
        "mood-cards/gallery-wall.jpg",
        "release/mech-balloon.png",
        "release/mech-bubbles.png",
        "release/mech-bug.png",
        "release/mech-campfire.png",
        "release/mech-paper.png",
        "release/mech-puppy.png",
        "release/mech-random.png",
        "release/mech-tub.png",
        "tabbar/lab-active.png",
        "tabbar/lab.png",
        "tabbar/mood-active.png",
        "tabbar/mood.png",
    ];
    const walk = (dir) => {
        const out = [];
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = resolvePath(dir, entry.name);
            if (entry.isDirectory()) out.push(...walk(full));
            else out.push(relative(resolvePath(root, "src/static"), full).split(sep).join("/"));
        }
        return out;
    };
    assert.deepEqual(walk(resolvePath(root, "src/static")).sort(), expected);
});
