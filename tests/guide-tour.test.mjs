import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve as resolvePath, relative, sep } from "node:path";

const root = resolvePath(import.meta.dirname, "..");
const read = (rel) => readFileSync(resolvePath(root, rel), "utf8");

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

const {
    GUIDE_IGNORE_ALL_KEY,
    hasIgnoredAllGuides,
    hasSeenGuide,
    markAllGuidesIgnored,
    markGuideSeen,
} = await import("../src/composables/use-guide.ts");

test("use-guide：未写为 false，markGuideSeen 后为 true", () => {
    store = {};
    throwOnStorage = false;
    assert.equal(hasSeenGuide("neihao_guide_demo_v1"), false);
    markGuideSeen("neihao_guide_demo_v1");
    assert.equal(store.neihao_guide_demo_v1, true);
    assert.equal(hasSeenGuide("neihao_guide_demo_v1"), true);
    // 只有严格 true 才算已看过（避免旧数据/异常值误判）
    store.neihao_guide_demo_v1 = "true";
    assert.equal(hasSeenGuide("neihao_guide_demo_v1"), false);
});

test("use-guide：storage 抛错时 hasSeenGuide 返回 false，markGuideSeen 不抛", () => {
    store = {};
    throwOnStorage = true;
    assert.equal(hasSeenGuide("neihao_guide_throw_v1"), false);
    assert.doesNotThrow(() => markGuideSeen("neihao_guide_throw_v1"));
    // 恢复后可正常写入
    throwOnStorage = false;
    markGuideSeen("neihao_guide_throw_v1");
    assert.equal(hasSeenGuide("neihao_guide_throw_v1"), true);
});

test("use-guide：全局忽略（不再提示）后任意引导都视为已看过，且只写全局 key", () => {
    store = {};
    throwOnStorage = false;
    assert.equal(GUIDE_IGNORE_ALL_KEY, "neihao_guide_all_ignored_v1");
    assert.equal(hasIgnoredAllGuides(), false);
    assert.equal(hasSeenGuide("neihao_guide_home_v1"), false);

    markAllGuidesIgnored();
    assert.equal(store[GUIDE_IGNORE_ALL_KEY], true);
    assert.deepEqual(Object.keys(store), [GUIDE_IGNORE_ALL_KEY], "全局忽略不应顺带写其它数据 key");
    assert.equal(hasIgnoredAllGuides(), true);
    // 23 个引导 key 全部视为已看过（宿主守卫 + GuideTour.startTour 自动不再弹）
    for (const key of [
        "neihao_guide_home_v1",
        "neihao_guide_daily_answer_v1",
        "neihao_guide_daily_trick_v1",
        "neihao_guide_result_v1",
        "neihao_guide_release_balloon_v1",
        "neihao_guide_weekly_v1",
        "neihao_guide_popup_v1",
    ]) {
        assert.equal(hasSeenGuide(key), true, `${key} 应在全局忽略后视为已看过`);
    }
    // 其它业务 storage 不受影响（只影响引导判断）
    store.score = 42;
    assert.equal(hasIgnoredAllGuides(), true);
    assert.equal(store.score, 42);

    // 严格 === true（字符串 "true" 不算）
    store = {};
    store[GUIDE_IGNORE_ALL_KEY] = "true";
    assert.equal(hasIgnoredAllGuides(), false);
    assert.equal(hasSeenGuide("neihao_guide_home_v1"), false);

    // storage 抛错仍不抛
    store = {};
    throwOnStorage = true;
    assert.equal(hasIgnoredAllGuides(), false);
    assert.equal(hasSeenGuide("neihao_guide_home_v1"), false);
    assert.doesNotThrow(() => markAllGuidesIgnored());
    throwOnStorage = false;
    store = {};
});

test("item 87：GuideTour 每一步都有「跳过」+「不再提示」（最后一步/单步也一样）", () => {
    const guide = read("src/components/guide-tour.vue");
    // 跳过不再受「不是最后一步」限制
    assert.doesNotMatch(guide, /v-if="!isLastStep"/, ".guide-skip 不应再有 v-if=\"!isLastStep\"");
    const actions = guide.match(/<view class="guide-actions"[\s\S]*?<\/view>\s*<\/view>/);
    assert.ok(actions, "应存在 guide-actions 区块");
    assert.ok(actions[0].includes('class="guide-skip"'), "actions 内应有跳过");
    assert.ok(actions[0].includes('@click.stop="onSkip"'), "跳过应走 onSkip");
    assert.ok(actions[0].includes('class="guide-ignore"'), "actions 内应有不再提示");
    assert.ok(actions[0].includes('@click.stop="onIgnoreAll"'), "不再提示应走 onIgnoreAll");
    assert.ok(actions[0].includes("{{ ignoreLabel }}"), "不再提示文案应可配置 ignoreLabel");
    assert.ok(guide.includes("ignoreLabel?: string"), "应声明 ignoreLabel prop");
    assert.match(guide, /ignoreLabel:\s*"不再提示"/, "ignoreLabel 默认文案应为「不再提示」");
    // 全局忽略 + 当前 key + 收尾关闭
    assert.match(guide, /import\s*\{[\s\S]*?markAllGuidesIgnored[\s\S]*?\}\s*from\s*"@\/composables\/use-guide"/);
    assert.match(guide, /function onIgnoreAll\(\)\s*\{\s*closeByUser\(true\);\s*\}/);
    assert.match(
        guide,
        /function closeByUser\(ignoreAll: boolean\) \{[\s\S]*?if \(ignoreAll\) markAllGuidesIgnored\(\);[\s\S]*?markGuideSeen\(props\.storageKey\);[\s\S]*?emit\("update:visible", false\);[\s\S]*?emit\("skip"\);/,
    );
    // 最后一步动作区与普通步一致：不再 flex-end；两个文字链接热区加大且不换行
    assert.doesNotMatch(guide, /\.guide-actions--last\s*\{[^}]*flex-end/);
    assert.match(guide, /\.guide-actions--last\s*\{[^}]*justify-content:\s*space-between/);
    assert.match(guide, /\.guide-skip,\s*\.guide-ignore\s*\{[^}]*padding:\s*18rpx 18rpx[^}]*white-space:\s*nowrap/);
    assert.match(guide, /\.guide-links\s*\{[^}]*flex-wrap:\s*nowrap/);
    assert.match(guide, /\.guide-next\s*\{[^}]*flex-shrink:\s*0/);
});

test("guide-tour.vue 关键实现齐全", () => {
    const guide = read("src/components/guide-tour.vue");
    for (const token of [
        "createSelectorQuery().in(",
        "z-index: 2000",
        "#FFD34E",
        "#FFFDF8",
        "#24201F",
        "mascot_peek",
        "prefers-reduced-motion",
        'hover-class="guide-next--pressed"',
        ".guide-next--pressed",
        "cubic-bezier(0.22, 1, 0.36, 1)",
        "pageScrollTo",
        "markGuideSeen",
        "hasSeenGuide",
        "guide-bubble-in 240ms",
        "guide-ring-pulse 1.8s ease-out infinite",
        "280ms",
        "180ms ease-out",
        "guide-next--pressed",
        ":hover-stay-time=\"60\"",
        "update:visible",
        "finish",
        "skip",
    ]) {
        assert.ok(guide.includes(token), `guide-tour.vue 缺少 ${token}`);
    }
    // 不用 setInterval，定时器统一清理
    assert.doesNotMatch(guide, /setInterval\(/);
    assert.match(guide, /clearTimeout/);
    assert.match(guide, /onBeforeUnmount/);
    assert.match(guide, /@touchmove\.stop\.prevent/);
    assert.match(guide, /@click\.stop/);
    // 显示时不写 key：markGuideSeen 只在完成/跳过/无可用目标路径出现
    const markCalls = guide.match(/markGuideSeen\(/g) ?? [];
    assert.ok(markCalls.length >= 3, "markGuideSeen 调用次数不足");
});

test("23 个引导 key 均落在对应宿主文件", () => {
    const mapping = {
        "src/pages/home/index.vue": ["neihao_guide_home_v1"],
        "src/pages/daily/index.vue": [
            "neihao_guide_daily_answer_v1",
            "neihao_guide_daily_trick_v1",
        ],
        "src/components/daily-diagnosis-screen.vue": [
            "neihao_guide_daily_diagnosis_v1",
        ],
        "src/components/daily-complete-screen.vue": [
            "neihao_guide_daily_complete_v1",
        ],
        "src/pages/quiz/index.vue": [
            "neihao_guide_quiz_v1",
            "neihao_guide_quiz_next_v1",
        ],
        "src/components/result-section.vue": ["neihao_guide_result_v1"],
        "src/pages/release/index.vue": ["neihao_guide_release_pick_v1"],
        "src/components/release-machine.vue": [
            "neihao_guide_release_campfire_v1",
            "neihao_guide_release_bubbles_v1",
            "neihao_guide_release_tub_v1",
            "neihao_guide_release_puppy_v1",
            "neihao_guide_release_paper_v1",
            "neihao_guide_release_bug_v1",
            "neihao_guide_release_balloon_v1",
        ],
        "src/components/release-poster.vue": [
            "neihao_guide_release_poster_v1",
        ],
        "src/pages/mood-card/gallery.vue": ["neihao_guide_gallery_v1"],
        "src/components/checkin-calendar.vue": ["neihao_guide_calendar_v1"],
        "src/components/weekly-report.vue": ["neihao_guide_weekly_v1"],
        "src/pages/locker/index.vue": ["neihao_guide_locker_v1"],
        "src/pages/weather-jar/index.vue": ["neihao_guide_weather_jar_v1"],
        "src/pages/popup/index.vue": ["neihao_guide_popup_v1"],
    };
    const allKeys = Object.values(mapping).flat();
    assert.equal(allKeys.length, 23);
    assert.equal(new Set(allKeys).size, 23);
    for (const key of allKeys) {
        assert.match(key, /^neihao_guide_[a-z_]+_v1$/, `key 命名不合规：${key}`);
    }
    for (const [file, keys] of Object.entries(mapping)) {
        const src = read(file);
        assert.ok(src.includes("<GuideTour"), `${file} 未挂载 <GuideTour>`);
        assert.ok(src.includes("storage-key="), `${file} 缺少 storage-key`);
        for (const key of keys) {
            assert.ok(src.includes(key), `${file} 缺少 key ${key}`);
        }
    }
});

test("39 步引导文案（定稿）在对应宿主文件中存在", () => {
    const texts = {
        "src/pages/home/index.vue": [
            "点这里回看今天的诊断。",
            "点这里开始今天的「每日一题」，30 秒看出今天的内耗值。",
            "这 5 格是快捷入口；点右上角「换一批」还能轮出日历、心情卡等其它入口。",
            "顺手记一下今天的心情——不用答题，点一下就存。",
            "想测别的场景点这里；「混题模式」累计打卡 14 天解锁。",
        ],
        "src/pages/daily/index.vue": [
            "点一下选中，选错了还能改选；点 A 可能会被整蛊——再点一次才算选上。",
            "选好后点「下一题」提交；不想答点「跳过此题」，也算今天已打卡。",
            "这题在逗你～再点一次 A 才算选上。",
        ],
        "src/components/daily-diagnosis-screen.vue": [
            "不想只看诊断？点这里去「只想释放」捏泡泡、揉狗狗。",
            "点「知道了」看今天的挑战完成奖励。",
            "点「知道了」回首页。",
        ],
        "src/components/daily-complete-screen.vue": [
            "解锁的新奖励会列在这里：7 天专属释放主题、14 天混题模式、30 天大师勋章。",
            "「再来一题」会去生活场景再测一次，不是每日一题；回首页点下面的「返回首页」。",
        ],
        "src/pages/quiz/index.vue": [
            "全部答完自动出结果。",
            "选一个选项就自动锁定；点 A 可能会被整蛊，再点一次才算数。",
            "选好了？点这里继续；最后一题这里会变成「查看诊断报告」。",
        ],
        "src/components/result-section.vue": [
            "读完判词，点一下这里的「释放内耗」，把今天的",
            "% 内耗清零。",
        ],
        "src/pages/release/index.vue": [
            "先假装给今天打个内耗分：拖滑块，或点下面的低 / 中 / 高。",
            "挑一个释放器——都是解压小游戏；选好后下面会出现「开始释放」，点它开玩。",
        ],
        "src/components/release-machine.vue": [
            "点一下篝火，把今天的",
            "% 内耗烧个干净。",
            "手指按住滑过泡泡，连续捏爆，全部捏完就释放啦。",
            "点一下拔掉塞子，把内耗放掉。",
            "手指在狗狗头顶左右滑动，揉一揉，把内耗揉走。",
            "按住纸片左右划，把它撕成一条条，撕碎烦恼。",
            "点一下拍扁一只，把脑子里的内耗虫拍走。",
            "点破每一只气球，把内耗放掉。",
        ],
        "src/components/release-poster.vue": [
            "戳戳它，会有反应。",
            "保存这一页发给朋友，或长按识别一起测测。",
        ],
        "src/pages/mood-card/gallery.vue": [
            "展柜有两种摆法：「图鉴墙」一墙看全，「展台」一张张翻。",
            "点卡片就能放大预览、保存分享图；底部「重新演示」会清空展柜，慎点。",
        ],
        "src/components/checkin-calendar.vue": [
            "左右箭头切换月份，看看之前哪天打了卡。",
            "打过卡的格子有圆点；点一下有记录的日子能看当天详情。",
        ],
        "src/components/weekly-report.vue": [
            "这是本周每天的内耗分：柱子越高，那天越内耗；没打卡的日子显示「待」。",
            "这里汇总本周平均分、最内耗的场景和最松弛的一天。",
            "最后是一句本周总结，看完就去睡个好觉吧。",
        ],
        "src/pages/locker/index.vue": [
            "选一条现成的烦恼，或自己写一句；挑好保管天数，交给今天值班的小家伙。",
            "到期的烦恼会排在最上面；撕掉它，或者再存 3 天。",
        ],
        "src/pages/weather-jar/index.vue": [
            "这只瓶子装着你最近 7 天的情绪天气；点下面「摇一摇」看看小家伙的反应。",
            "这 7 格是每天的天气记录，空着的那天就是还没记。",
        ],
        "src/pages/popup/index.vue": [
            "点「开始拦截」，把今天的 12 个脑内弹窗一个个关掉。",
            "弹窗会按顺序冒出来；点右上角 ✕ 关掉，遇到顽固的多点一下。",
        ],
    };
    for (const [file, list] of Object.entries(texts)) {
        const src = read(file);
        for (const text of list) {
            assert.ok(src.includes(text), `${file} 缺少引导文案：${text}`);
        }
    }

    // 各页面/组件的引导目标 class 选择器存在
    const targets = {
        "src/pages/home/index.vue": [".hero-start", ".today-options", ".mood-zone", ".scene-grid"],
        "src/pages/daily/index.vue": [".ans-options", ".ans-actions"],
        "src/components/daily-diagnosis-screen.vue": [".diag-release", ".diag-know"],
        "src/components/daily-complete-screen.vue": [".done-unlocks", ".done-retry"],
        "src/pages/quiz/index.vue": [".qz-progress-line", ".qz-block", ".qz-next-btn"],
        "src/components/result-section.vue": [".rs-release-trigger"],
        "src/pages/release/index.vue": [".rl-score-box", ".rl-mech-grid"],
        "src/components/release-machine.vue": [".rm-cf-btn", ".rm-bb-grid", ".rm-tb-plug", ".rm-pu-rub-zone", ".rm-paper-sheet", ".rm-bug-field", ".rm-balloon-field"],
        "src/components/release-poster.vue": [".poster-pet", ".poster-save"],
        "src/pages/mood-card/gallery.vue": [".mode-switch", ".wall-slot"],
        "src/components/checkin-calendar.vue": [".cal-nav", ".cal-grid"],
        "src/components/weekly-report.vue": [".wr-chart", ".wr-stats", ".wr-summary"],
        "src/pages/locker/index.vue": [".lk-compose", ".lk-cabinet"],
        "src/pages/weather-jar/index.vue": [".wj-bottle", ".wj-week"],
        "src/pages/popup/index.vue": [".pp-start", ".pp-stage"],
    };
    for (const [file, list] of Object.entries(targets)) {
        const src = read(file);
        for (const target of list) {
            assert.ok(src.includes(`"${target}"`), `${file} 缺少 target ${target}`);
        }
    }
});

test("宿主触发/守卫与结果页开关正确接入", () => {
    const resultPage = read("src/pages/result/index.vue");
    assert.match(resultPage, /guide-enabled/);
    const resultSection = read("src/components/result-section.vue");
    assert.match(resultSection, /guideEnabled\?: boolean/);
    assert.match(resultSection, /props\.guideEnabled/);
    assert.match(resultSection, /props\.isScored/);
    assert.match(resultSection, /clearingPhase\.value !== "idle"/);

    const daily = read("src/pages/daily/index.vue");
    assert.match(daily, /:will-show-complete="showCompleteAfterDiagnosis"/);
    assert.match(daily, /maybeShowDailyTrickGuide/);
    assert.match(daily, /dailyAnswerGuideVisible\.value/);

    const diagnosis = read("src/components/daily-diagnosis-screen.vue");
    assert.match(diagnosis, /willShowComplete\?: boolean/);
    assert.match(diagnosis, /willShowComplete: true/);
    assert.match(diagnosis, /props\.willShowComplete/);

    const gallery = read("src/pages/mood-card/gallery.vue");
    assert.match(gallery, /if \(!cards\.value\.length\) return;/);

    const weekly = read("src/components/weekly-report.vue");
    assert.match(weekly, /if \(!report\.value\) return;/);

    const release = read("src/pages/release/index.vue");
    assert.match(release, /phase\.value !== "pick"/);

    const machine = read("src/components/release-machine.vue");
    assert.match(machine, /RELEASE_GUIDE_KEYS/);
    assert.match(machine, /mechanism\.value/);
});

test("首页旧静态引导弹窗已完全移除", () => {
    const home = read("src/pages/home/index.vue");
    assert.doesNotMatch(home, /showOnboarding/);
    assert.doesNotMatch(home, /onboard-cta/);
    assert.doesNotMatch(home, /onboard-overlay/);
    assert.doesNotMatch(home, /onboard-card/);
    assert.doesNotMatch(home, /checkFirstVisit/);
    assert.doesNotMatch(home, /has_visited/);
    assert.match(home, /neihao_guide_home_v1/);
});

test("src/static 图片资源清单与引导复用素材", () => {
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
        "home-art/mascot_cheer.png",
        "home-art/mascot_peek.png",
        "home-art/pixel_robot.png",
        "home-art/release-trigger.png",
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
    const actual = walk(resolvePath(root, "src/static")).sort();
    assert.deepEqual(actual, expected);
    // 引导仓鼠复用现有 mascot_peek，不新增位图
    const guide = read("src/components/guide-tour.vue");
    assert.match(guide, /\/static\/home-art\/mascot_peek\.png/);
    assert.doesNotMatch(guide, /background-image:\s*url\(/);
});

test("高目标：洞从顶部截短到 ≤50% 可用视口高，气泡与洞保留安全间距不重叠", () => {
    const guide = read("src/components/guide-tour.vue");
    assert.match(guide, /const HOLE_MAX_RATIO = 0\.5/);
    assert.match(guide, /const BUBBLE_GAP_RPX = 56/);
    assert.match(guide, /const trimmedHeight = allowedBottom - hole\.top/);
    assert.match(guide, /const fitsBelow =/);
    assert.match(guide, /const fitsAbove =/);
    // 旧的「贴视口底部」兜底会与高目标洞重叠，必须已移除
    assert.doesNotMatch(guide, /top = bottomSafe - bubbleH;\s*\/\/|side = "top";\s*\n\s*top = bottomSafe/);
});
