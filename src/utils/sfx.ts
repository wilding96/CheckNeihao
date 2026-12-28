/**
 * sfx — 轻量 WebAudio 合成音效（零音频文件、零依赖）
 *
 * 仅在微信小程序且基础库支持 wx.createWebAudioContext（2.19.0+）时出声；
 * H5 / 旧基础库 / 插件环境静默 no-op。所有入口全程 try/catch，不向调用方抛错。
 *
 * 使用约束：
 *  - 单例复用 context（不在每次点击时新建），懒创建；
 *  - master 总音量克制（0.2）；
 *  - 并发 voice 上限 MAX_VOICES，超出直接丢弃；
 *  - 每个节点用完 stop() + disconnect()，不池化；
 *  - AudioParam 能力探测：支持 ramp 用 ramp，否则退化为直接赋值 + 短定时指数衰减。
 *  - 真机注意：iOS 可能初始 suspended，需在用户手势同步栈里 resume()；
 *    静音拨片下无声属预期；wx.setInnerAudioOption 与 WebAudio 不兼容，不调用。
 */

const MAX_VOICES = 8;
const MASTER_VOLUME = 0.2;
const SILENCE = 0.0001;

type AnyNode = any;
type AnyCtx = any;

let sharedCtx: AnyCtx | null = null;
let sharedMaster: AnyNode | null = null;
let unavailable = false;
let activeVoices = 0;
let mutedFlag = false;

function canUseWxWebAudio(): boolean {
    try {
        return (
            typeof wx !== "undefined" &&
            !!wx &&
            typeof wx.createWebAudioContext === "function"
        );
    } catch {
        return false;
    }
}

/** 懒创建并复用 context + master gain；不可用时永久 no-op */
function getContext(): AnyCtx | null {
    if (mutedFlag || unavailable) return null;
    if (sharedCtx && sharedMaster) {
        // iOS 上 context 可能被系统挂起：每次播放都尝试在用户手势栈内恢复
        tryResume(sharedCtx);
        return sharedCtx;
    }
    try {
        if (!canUseWxWebAudio()) {
            unavailable = true;
            return null;
        }
        const ctx = wx.createWebAudioContext();
        if (!ctx) {
            unavailable = true;
            return null;
        }
        tryResume(ctx);
        const master = ctx.createGain ? ctx.createGain() : null;
        if (!master || !master.gain) {
            unavailable = true;
            return null;
        }
        try {
            master.gain.value = MASTER_VOLUME;
        } catch {
            /* 静默 */
        }
        try {
            master.connect(ctx.destination);
        } catch {
            /* 静默 */
        }
        sharedCtx = ctx;
        sharedMaster = master;
        return ctx;
    } catch {
        unavailable = true;
        sharedCtx = null;
        sharedMaster = null;
        return null;
    }
}

function tryResume(ctx: AnyCtx): void {
    try {
        if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") {
            const p = ctx.resume();
            if (p && typeof p.catch === "function") p.catch(() => undefined);
        }
    } catch {
        /* 静默 */
    }
}

function reserveVoice(): boolean {
    if (activeVoices >= MAX_VOICES) return false;
    activeVoices += 1;
    return true;
}

function releaseVoice(): void {
    activeVoices = Math.max(0, activeVoices - 1);
}

function stopNode(node: AnyNode): void {
    try {
        if (node && typeof node.stop === "function") node.stop();
    } catch {
        /* 静默 */
    }
}

function disconnectNode(node: AnyNode): void {
    try {
        if (node && typeof node.disconnect === "function") node.disconnect();
    } catch {
        /* 静默 */
    }
}

function hasGainRamps(p: AnyNode): boolean {
    return (
        !!p &&
        typeof p.setValueAtTime === "function" &&
        typeof p.linearRampToValueAtTime === "function" &&
        typeof p.exponentialRampToValueAtTime === "function"
    );
}

function hasFreqRamps(p: AnyNode): boolean {
    return (
        !!p &&
        typeof p.setValueAtTime === "function" &&
        typeof p.exponentialRampToValueAtTime === "function"
    );
}

/**
 * 给 gain 排包络：attack 线性放大（防爆音）→ decay 指数衰减到静音。
 * 无 ramp API 时退化为直接赋值 + 16ms 定时 ×0.82 指数衰减。
 * 返回清理函数（清掉退化路径的 interval）。
 */
function scheduleGain(
    gain: AnyNode,
    ctx: AnyCtx,
    peak: number,
    attackS: number,
    decayS: number,
): () => void {
    const noop = () => undefined;
    let p: AnyNode = null;
    try {
        p = gain && gain.gain;
    } catch {
        p = null;
    }
    if (!p) return noop;
    const now = typeof ctx.currentTime === "number" ? ctx.currentTime : 0;
    if (hasGainRamps(p)) {
        try {
            p.setValueAtTime(SILENCE, now);
            p.linearRampToValueAtTime(peak, now + attackS);
            p.exponentialRampToValueAtTime(SILENCE, now + attackS + decayS);
            return noop;
        } catch {
            /* 退回手动衰减 */
        }
    }
    try {
        p.value = peak;
    } catch {
        return noop;
    }
    const totalMs = Math.max(16, (attackS + decayS) * 1000);
    const startedAt = Date.now();
    let value = peak;
    let timer: ReturnType<typeof setInterval> | null = setInterval(() => {
        value *= 0.82;
        const elapsed = Date.now() - startedAt;
        try {
            if (value <= SILENCE || elapsed >= totalMs) {
                p.value = SILENCE;
                if (timer !== null) {
                    clearInterval(timer);
                    timer = null;
                }
            } else {
                p.value = value;
            }
        } catch {
            if (timer !== null) {
                clearInterval(timer);
                timer = null;
            }
        }
    }, 16);
    return () => {
        if (timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    };
}

/** 频率滑动：有 ramp 用指数 ramp，否则 16ms 定时手动逼近（返回清理函数） */
function slideFrequency(
    ctx: AnyCtx,
    node: AnyNode,
    from: number,
    to: number,
    durationS: number,
): () => void {
    const noop = () => undefined;
    let f: AnyNode = null;
    try {
        f = node && node.frequency;
    } catch {
        f = null;
    }
    if (!f) return noop;
    const safeFrom = Math.max(from, 1);
    const safeTo = Math.max(to, 1);
    const now = typeof ctx.currentTime === "number" ? ctx.currentTime : 0;
    if (hasFreqRamps(f)) {
        try {
            f.setValueAtTime(safeFrom, now);
            f.exponentialRampToValueAtTime(safeTo, now + Math.max(durationS, 0.01));
            return noop;
        } catch {
            /* 退回手动逼近 */
        }
    }
    try {
        f.value = safeFrom;
    } catch {
        return noop;
    }
    const steps = Math.max(1, Math.round((Math.max(durationS, 0.01) * 1000) / 16));
    const ratio = safeTo / safeFrom;
    let step = 0;
    let timer: ReturnType<typeof setInterval> | null = setInterval(() => {
        step += 1;
        const t = Math.min(step / steps, 1);
        try {
            f.value = safeFrom * Math.pow(ratio, t);
            if (t >= 1 && timer !== null) {
                clearInterval(timer);
                timer = null;
            }
        } catch {
            if (timer !== null) {
                clearInterval(timer);
                timer = null;
            }
        }
    }, 16);
    return () => {
        if (timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    };
}

/** 创建一段白噪声 buffer（失败会抛出，由调用方 catch） */
function createNoiseBuffer(ctx: AnyCtx, durationS: number): AnyNode {
    const sampleRate =
        typeof ctx.sampleRate === "number" && ctx.sampleRate > 0
            ? ctx.sampleRate
            : 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationS));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}

/**
 * 统一 voice 生命周期：预留并发名额 → 构建节点 → cleanupMs 后 stop/disconnect 并归还名额。
 * 构建期异常时立即清理并归还，任何异常都不会外抛。
 */
function withVoice(
    cleanupMs: number,
    build: (ctx: AnyCtx, master: AnyNode, track: (fn: () => void) => void) => void,
): void {
    if (mutedFlag) return;
    const ctx = getContext();
    if (!ctx || !sharedMaster) return;
    if (!reserveVoice()) return;

    const disposers: Array<() => void> = [];
    let released = false;
    let finished = false;
    const track = (fn: () => void) => {
        disposers.push(fn);
    };
    const runDisposers = () => {
        for (let i = 0; i < disposers.length; i += 1) {
            try {
                disposers[i]();
            } catch {
                /* 静默 */
            }
        }
        disposers.length = 0;
    };
    const release = () => {
        if (released) return;
        released = true;
        releaseVoice();
    };
    let cleanupTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        cleanupTimer = null;
        if (finished) return;
        finished = true;
        runDisposers();
        release();
    }, Math.max(40, cleanupMs));
    try {
        build(ctx, sharedMaster, track);
    } catch {
        if (cleanupTimer !== null) {
            clearTimeout(cleanupTimer);
            cleanupTimer = null;
        }
        if (!finished) {
            finished = true;
            runDisposers();
            release();
        }
    }
}

/** 泡泡纸「啵」：sine 420→90Hz 下滑 ~90ms */
function playPop(): void {
    withVoice(160, (ctx, master, track) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        track(() => stopNode(osc));
        track(() => disconnectNode(osc));
        track(() => disconnectNode(gain));
        track(slideFrequency(ctx, osc, 420, 90, 0.09));
        track(scheduleGain(gain, ctx, 0.18, 0.004, 0.09));
        osc.connect(gain);
        gain.connect(master);
        osc.start();
    });
}

/** 拍扁虫 / 戳破气球「啪」：噪声 burst + lowpass；噪声失败退化为方波脉冲 */
function playCrack(): void {
    withVoice(150, (ctx, master, track) => {
        let usedNoise = false;
        try {
            const src = ctx.createBufferSource();
            const buffer = createNoiseBuffer(ctx, 0.09);
            src.buffer = buffer;
            const gain = ctx.createGain();
            track(() => stopNode(src));
            track(() => disconnectNode(src));
            track(() => disconnectNode(gain));
            let tail: AnyNode = gain;
            let filter: AnyNode = null;
            try {
                if (typeof ctx.createBiquadFilter === "function") {
                    filter = ctx.createBiquadFilter();
                    if (filter) {
                        filter.type = "lowpass";
                        if (filter.frequency) filter.frequency.value = 1200;
                        src.connect(filter);
                        filter.connect(gain);
                        tail = gain;
                        track(() => disconnectNode(filter));
                    } else {
                        src.connect(gain);
                    }
                } else {
                    src.connect(gain);
                }
            } catch {
                try {
                    src.connect(gain);
                } catch {
                    /* 静默 */
                }
            }
            track(scheduleGain(gain, ctx, 0.22, 0.002, 0.07));
            tail.connect(master);
            src.start();
            usedNoise = true;
        } catch {
            usedNoise = false;
        }
        if (usedNoise) return;
        // 退化：方波短脉冲 ~70ms
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        track(() => stopNode(osc));
        track(() => disconnectNode(osc));
        track(() => disconnectNode(gain));
        track(slideFrequency(ctx, osc, 180, 120, 0.07));
        track(scheduleGain(gain, ctx, 0.22, 0.002, 0.07));
        osc.connect(gain);
        gain.connect(master);
        osc.start();
    });
}

/** 盖章「叮」：sine 基频 880Hz + 泛音 1760Hz(0.05) + 2640Hz(0.02) */
function playDing(): void {
    withVoice(480, (ctx, master, track) => {
        const partials: Array<{ freq: number; level: number }> = [
            { freq: 880, level: 1 },
            { freq: 1760, level: 0.05 },
            { freq: 2640, level: 0.02 },
        ];
        const envelope = ctx.createGain();
        track(() => disconnectNode(envelope));
        track(scheduleGain(envelope, ctx, 0.9, 0.004, 0.4));
        envelope.connect(master);
        for (const partial of partials) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            try {
                if (osc.frequency) osc.frequency.value = partial.freq;
            } catch {
                /* 静默 */
            }
            try {
                gain.gain.value = partial.level;
            } catch {
                /* 静默 */
            }
            track(() => stopNode(osc));
            track(() => disconnectNode(osc));
            track(() => disconnectNode(gain));
            osc.connect(gain);
            gain.connect(envelope);
            osc.start();
        }
    });
}

/** 刮开揭晓「呼」：噪声 0.25s + bandpass 400→2000Hz */
function playWhoosh(): void {
    withVoice(300, (ctx, master, track) => {
        const src = ctx.createBufferSource();
        const buffer = createNoiseBuffer(ctx, 0.25);
        src.buffer = buffer;
        const gain = ctx.createGain();
        track(() => stopNode(src));
        track(() => disconnectNode(src));
        track(() => disconnectNode(gain));
        track(scheduleGain(gain, ctx, 0.15, 0.02, 0.22));
        let filter: AnyNode = null;
        try {
            if (typeof ctx.createBiquadFilter === "function") {
                filter = ctx.createBiquadFilter();
            }
        } catch {
            filter = null;
        }
        if (filter) {
            try {
                filter.type = "bandpass";
                if (filter.Q) filter.Q.value = 1.2;
                track(() => disconnectNode(filter));
                track(slideFrequency(ctx, filter, 400, 2000, 0.25));
                src.connect(filter);
                filter.connect(gain);
            } catch {
                try {
                    src.connect(gain);
                } catch {
                    /* 静默 */
                }
            }
        } else {
            src.connect(gain);
        }
        gain.connect(master);
        src.start();
    });
}

function playSafely(fn: () => void): void {
    try {
        fn();
    } catch {
        /* 静默：音效失败不影响主流程 */
    }
}

export const sfx = {
    pop(): void {
        playSafely(playPop);
    },
    crack(): void {
        playSafely(playCrack);
    },
    ding(): void {
        playSafely(playDing);
    },
    whoosh(): void {
        playSafely(playWhoosh);
    },
    get muted(): boolean {
        return mutedFlag;
    },
    set muted(value: boolean) {
        mutedFlag = !!value;
    },
};
