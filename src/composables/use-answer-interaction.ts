/**
 * use-answer-interaction — 答题交互状态机（quiz / daily 共用）
 *
 * 封装：
 *  - 选项 A 首次点击的 8 种整蛊拦截（近期不重复抽取）
 *  - 第二次点击 A 归位、正常选中
 *  - 选中态 / 反馈文案（含 D 逃逸口文案轮换）
 *  - B/C 选中粒子效果
 *  - 下一题重置
 *
 * 页面只负责页面级逻辑：分数累计、答题历史、进入结果页等。
 */
import { ref, computed } from "vue";

export interface Particle {
    left: number;
    delay: number;
    drift: number;
    size: number;
    color: string;
    char: string;
    rotate: number;
}

/** 整蛊拦截文案（与 8 种动效一一对应） */
const TRICK_MESSAGES: Record<number, string> = {
    1: "歪了歪了！这个选项好像不太稳，要不看看其他选项？当然你要是认准了，再点。",
    2: "魂都飘了，就剩个影子。其他选项看起来挺踏实的——想换就换，不换接着选。",
    3: "选项偷偷换了位，要是没看清可就不一定点到哪个了。想好了再下手。",
    4: "加载条卡在99%不动了……其他选项已经在旁边等半天了。非它不可？再碰一下。",
    5: "弹飞了！这个念头太重扛不住。其他选项轻巧多了——非要它的话再按。",
    6: "它自己缩到角落去了……其他选项敞亮大方。还选它？那继续吧。",
    7: "别摇了！它在替你急。其他选项都很淡定。你要坚持的话，再点它一次。",
    8: "卡片抖成这样——其他选项可没动静。不过你说了算，要它就点下去。",
};

/** 场景答题页的 D 逃逸口文案（6 条轮换） */
const DEFAULT_D_FEEDBACK = [
    "不是每道题都能刚好装下一个人，跳过没关系。",
    "没有满意的？正常，答案本来就不止这三个。",
    "跳过就跳过了，下一道。",
    "有些问题确实没有标准答案，你只是发现了这一点。",
    "不做选择本身也是一种态度。",
    "所谓的内耗检测，本来就不用每题都对号入座。",
];

export function useAnswerInteraction(dFeedbackPool: string[] = DEFAULT_D_FEEDBACK) {
    const dPool = dFeedbackPool.length > 0 ? dFeedbackPool : DEFAULT_D_FEEDBACK;
    let dFeedbackIndex = 0;

    const selectedOptionIndex = ref<number | null>(null);
    const systemFeedback = ref("");
    const clickAttempt = ref(0);
    const currentTrick = ref(0);
    const trickHistory = ref<number[]>([]);
    const isLocked = ref(false);
    const particles = ref<Particle[]>([]);

    /**
     * 选项 A 首次点击：随机整蛊拦截。
     * 返回 true = 已拦截（本次点击不进入正常选中流程，直接 return）。
     */
    function tryTrick(): boolean {
        if (clickAttempt.value !== 0) return false;
        clickAttempt.value = 1;
        const pool: number[] = [];
        for (let i = 1; i <= 8; i++) {
            if (!trickHistory.value.includes(i)) pool.push(i);
        }
        if (pool.length === 0) {
            trickHistory.value = [];
            for (let i = 1; i <= 8; i++) pool.push(i);
        }
        const pick = pool[Math.floor(Math.random() * pool.length)];
        currentTrick.value = pick;
        trickHistory.value.push(pick);
        while (trickHistory.value.length > 3) trickHistory.value.shift();
        systemFeedback.value = TRICK_MESSAGES[pick];
        return true;
    }

    /** 第二次点击 A：整蛊归位，允许正常选中 */
    function settleTrick() {
        if (clickAttempt.value === 1) {
            clickAttempt.value = 2;
            currentTrick.value = 0;
        }
    }

    /**
     * 正常选中：写入选中态 + 反馈文案（D 逃逸口用轮换文案覆盖）
     * lock 默认 true（quiz 一选即锁）；daily 传 false 允许提交前改选
     */
    function select(
        idx: number,
        feedback: string,
        isEscapeOption: boolean,
        lock = true,
    ) {
        selectedOptionIndex.value = idx;
        if (isEscapeOption) {
            systemFeedback.value = dPool[dFeedbackIndex % dPool.length];
            dFeedbackIndex++;
        } else {
            systemFeedback.value = feedback;
        }
        if (lock) isLocked.value = true;
    }

    /** B/C 选中释放粒子（D 不放） */
    function spawnParticles(idx: number) {
        if (idx < 1 || idx > 2) return;
        const count = 10 + Math.floor(Math.random() * 6);
        const geoshapes: string[] =
            idx === 1
                ? ["✦", "◆", "●", "◈", "▪"]
                : ["✦", "◇", "○", "◈", "▫"];
        const emojis = ["😌", "🫧", "🌱", "💚", "✨"];
        // 所有粒子混入 1~2 个 emoji，其余为几何符号
        const pool = [...geoshapes];
        const emojiCount = 1 + Math.floor(Math.random() * 2);
        const emojiPicks = emojis.sort(() => Math.random() - 0.5).slice(0, emojiCount);
        for (let e = 0; e < emojiCount; e++) pool.push(emojiPicks[e]);
        // 新 tokens：B 选黄 / 粉，C 选粉 / 珊瑚红
        const palette =
            idx === 1
                ? ["rgba(255,211,78,0.95)", "rgba(255,184,200,0.92)", "rgba(255,228,140,0.9)", "rgba(255,166,120,0.9)", "rgba(255,211,78,0.85)"]
                : ["rgba(255,184,200,0.95)", "rgba(255,102,89,0.9)", "rgba(255,205,214,0.92)", "rgba(255,211,78,0.88)", "rgba(255,140,130,0.9)"];
        const ps: Particle[] = [];
        for (let i = 0; i < count; i++) {
            ps.push({
                char: pool[Math.floor(Math.random() * pool.length)],
                left: 10 + Math.floor(Math.random() * 80),
                delay: Math.random() * 0.25,
                drift: -90 + Math.floor(Math.random() * 180),
                size: 20 + Math.floor(Math.random() * 22),
                color: palette[Math.floor(Math.random() * palette.length)],
                rotate: -180 + Math.floor(Math.random() * 360),
            });
        }
        particles.value = ps;
    }

    /** 下一题前重置交互状态 */
    function reset() {
        systemFeedback.value = "";
        selectedOptionIndex.value = null;
        clickAttempt.value = 0;
        currentTrick.value = 0;
        particles.value = [];
        isLocked.value = false;
    }

    /** 反馈条情绪色 class */
    const feedbackEmotionClass = computed(() => {
        if (clickAttempt.value === 1) return "fb-fled";
        if (selectedOptionIndex.value === null) return "";
        if (selectedOptionIndex.value === 0) return "fb-high";
        if (selectedOptionIndex.value === 1) return "fb-cool";
        return "fb-clear";
    });

    return {
        selectedOptionIndex,
        systemFeedback,
        clickAttempt,
        currentTrick,
        isLocked,
        particles,
        feedbackEmotionClass,
        tryTrick,
        settleTrick,
        select,
        spawnParticles,
        reset,
    };
}
