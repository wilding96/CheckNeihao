import { computed, reactive } from "vue";

export interface CardTiltState {
    rx: number;
    ry: number;
    glareX: number;
    glareY: number;
}

const LIMIT_DEG = 4.6;
const NEUTRAL: CardTiltState = { rx: 0, ry: 0, glareX: 50, glareY: 34 };

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

/**
 * 实体卡倾斜反光：重力感应 + 手指视差，驱动 --rx/--ry/--glare-x/--glare-y。
 * 加速度计只在调用 start() 后开启，离开卡页必须调用 stop()。
 */
export function useCardTilt() {
    const state = reactive<CardTiltState>({ ...NEUTRAL });
    let accelerometerHandler: ((result: any) => void) | null = null;
    let started = false;
    let touching = false;
    let touchStartX = 0;
    let touchStartY = 0;

    function applyTilt(
        rx: number,
        ry: number,
        glareX: number,
        glareY: number,
    ) {
        state.rx = Number(clamp(rx, -LIMIT_DEG, LIMIT_DEG).toFixed(2));
        state.ry = Number(clamp(ry, -LIMIT_DEG, LIMIT_DEG).toFixed(2));
        state.glareX = Number(clamp(glareX, 6, 94).toFixed(1));
        state.glareY = Number(clamp(glareY, 6, 94).toFixed(1));
    }

    function resetTilt() {
        applyTilt(NEUTRAL.rx, NEUTRAL.ry, NEUTRAL.glareX, NEUTRAL.glareY);
    }

    function start() {
        if (started) return;
        if (
            typeof uni === "undefined" ||
            typeof uni.onAccelerometerChange !== "function"
        ) {
            return;
        }
        accelerometerHandler = (result: any) => {
            if (touching) return;
            const x = clamp(Number(result?.x ?? 0), -0.8, 0.8);
            const y = clamp(Number(result?.y ?? 0), -0.8, 0.8);
            applyTilt(-y * 7, x * 7, 50 + x * 46, 34 + y * 38);
        };
        try {
            uni.startAccelerometer({ interval: "normal" });
            uni.onAccelerometerChange(accelerometerHandler);
            started = true;
        } catch {
            accelerometerHandler = null;
            started = false;
        }
    }

    function stop() {
        if (accelerometerHandler) {
            try {
                uni.offAccelerometerChange(accelerometerHandler);
            } catch {
                // 忽略平台不支持 off 的情况
            }
            accelerometerHandler = null;
        }
        try {
            uni.stopAccelerometer();
        } catch {
            // 忽略平台不支持加速度计的情况
        }
        started = false;
        touching = false;
        resetTilt();
    }

    function onTouchStart(event: any) {
        const touch = event?.touches?.[0];
        if (!touch) return;
        touching = true;
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
    }

    function onTouchMove(event: any) {
        const touch = event?.touches?.[0];
        if (!touch) return;
        const dx = clamp((touch.clientX - touchStartX) / 130, -1, 1);
        const dy = clamp((touch.clientY - touchStartY) / 150, -1, 1);
        applyTilt(-dy * 3.8, dx * 3.8, 50 + dx * 36, 34 + dy * 34);
    }

    function onTouchEnd() {
        touching = false;
        resetTilt();
    }

    const tiltStyle = computed(() => ({
        "--rx": `${state.rx}deg`,
        "--ry": `${state.ry}deg`,
        "--glare-x": `${state.glareX}%`,
        "--glare-y": `${state.glareY}%`,
        transform: `rotateX(${state.rx}deg) rotateY(${state.ry}deg)`,
    }));

    return {
        state,
        tiltStyle,
        start,
        stop,
        onTouchStart,
        onTouchMove,
        onTouchEnd,
    };
}
