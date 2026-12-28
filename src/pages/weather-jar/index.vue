<template>
    <view class="wj-page">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <TopNavBar
            title="情绪天气瓶"
            :tag="jarState.shakes > 0 ? `摇过 ${jarState.shakes} 次` : '近 7 天'"
            variant="cream"
            @back="goBack"
        />

        <view class="wj-body">
            <!-- 玻璃瓶 + 值班小家伙 + 摇一摇 -->
            <view class="wj-card wj-bottle-card">
                <view class="wj-bottle" :class="{ 'is-shaking': shaking }">
                    <view class="wj-cork"></view>
                    <view class="wj-neck"></view>
                    <view class="wj-jar">
                        <view class="wj-glass-shine"></view>
                        <template v-if="summary.recordedDays === 0">
                            <view class="wj-empty">
                                <view class="wj-empty-glow"></view>
                                <text class="wj-empty-text">瓶子还空着</text>
                            </view>
                        </template>
                        <view v-else class="wj-layers">
                            <view
                                v-for="layer in jarLayers"
                                :key="layer.key"
                                class="wj-layer"
                                :class="'wj-layer--' + layer.key"
                                :style="{ height: layer.height + '%' }"
                            ></view>
                        </view>
                        <view v-if="presentKeys.length" class="wj-icons">
                            <image
                                v-for="key in presentKeys"
                                :key="key"
                                class="wj-icon"
                                :src="WEATHER_ICON[key]"
                                mode="aspectFit"
                            />
                        </view>
                    </view>
                </view>

                <view class="wj-reaction">
                    <view class="wj-reaction-pet">
                        <PetMascot
                            :key="petNonce"
                            :visual="lead.visual"
                            :action="petAction"
                            variant="companion"
                            :size="96"
                        />
                    </view>
                    <view class="wj-reaction-bubble" :class="{ 'is-fresh': reactionText }">
                        <text class="wj-reaction-text">{{ reactionText || defaultHint }}</text>
                    </view>
                </view>

                <view
                    class="wj-shake"
                    :class="{ 'is-busy': shaking }"
                    hover-class="wj-shake--pressed"
                    :hover-stay-time="60"
                    @click="onShake"
                >
                    <text>{{ shaking ? "摇一摇…" : "摇一摇" }}</text>
                </view>
            </view>

            <!-- 近 7 天条 -->
            <view class="wj-card wj-week">
                <view class="wj-section-head">
                    <text class="wj-section-title">近 7 天</text>
                    <text class="wj-section-meta">每天在首页记一下天气</text>
                </view>
                <view class="wj-week-grid">
                    <view
                        v-for="day in weekDays"
                        :key="day.dateKey"
                        class="wj-day"
                        :class="{ 'is-today': day.isToday }"
                    >
                        <text class="wj-day-wd">{{ day.weekday }}</text>
                        <view class="wj-day-icon-wrap">
                            <image
                                v-if="day.moodKey"
                                class="wj-day-icon"
                                :src="WEATHER_ICON[day.moodKey]"
                                mode="aspectFit"
                            />
                            <text v-else class="wj-day-dash">—</text>
                        </view>
                        <text class="wj-day-date">{{ day.short }}</text>
                    </view>
                </view>
            </view>

            <!-- 一周气象回响 -->
            <view class="wj-card wj-echo">
                <view class="wj-section-head">
                    <text class="wj-section-title">一周气象回响</text>
                </view>
                <view class="wj-echo-stats">
                    <view class="wj-echo-chip">
                        <text>这 7 天你记了 {{ summary.recordedDays }} 天</text>
                    </view>
                    <view v-if="summary.dominant" class="wj-echo-chip wj-echo-chip--accent">
                        <text>最常见：{{ WEATHER_JAR_LABELS[summary.dominant] }}</text>
                    </view>
                </view>
                <text class="wj-echo-line">{{ echoLine }}</text>
                <view
                    v-if="summary.recordedDays === 0"
                    class="wj-go"
                    hover-class="wj-go--pressed"
                    :hover-stay-time="60"
                    @click="goHome"
                >
                    <text>去记今天的天气 →</text>
                </view>
            </view>

            <text class="wj-footnote">纯属娱乐 · 不构成任何心理诊断</text>
        </view>

        <GuideTour
            v-model:visible="guideVisible"
            :steps="guideSteps"
            storage-key="neihao_guide_weather_jar_v1"
            :scope="guideScope"
            finish-label="知道啦"
            @finish="guideVisible = false"
            @skip="guideVisible = false"
        />
    </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { onShareAppMessage, onShow } from "@dcloudio/uni-app";
import TopNavBar from "@/components/top-nav-bar.vue";
import PetMascot from "@/components/pet-mascot.vue";
import GuideTour from "@/components/guide-tour.vue";
import { WEATHER_ICON } from "@/data/home-art";
import type { PetAction } from "@/data/desktop-pets";
import {
    SHAKE_REACTIONS,
    WEATHER_JAR_LABELS,
    WEATHER_JAR_ORDER,
    buildWeeklyEcho,
    pickShakeGroup,
    type MoodWeatherKey,
} from "@/data/weather-jar";
import {
    getWeatherJarSummary,
    jarDateKey,
    loadWeatherJarState,
    recordShake,
    type WeatherJarState,
    type WeatherJarSummary,
} from "@/composables/use-weather-jar";
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

// 今日值班小家伙（只取今天）
const lead = getDailyPetTeam().lead;

const now = ref(new Date());
const summary = ref<WeatherJarSummary>(getWeatherJarSummary(now.value));
const jarState = ref<WeatherJarState>(loadWeatherJarState());

const todayMood = computed<MoodWeatherKey | null>(() => {
    const days = summary.value.days;
    return days.length ? days[days.length - 1].moodKey : null;
});

const presentKeys = computed<MoodWeatherKey[]>(() =>
    WEATHER_JAR_ORDER.filter((key) => summary.value.counts[key] > 0),
);

const jarLayers = computed(() => {
    const total = summary.value.recordedDays;
    if (!total) return [];
    return presentKeys.value.map((key) => ({
        key,
        height: Math.round((summary.value.counts[key] / total) * 100),
    }));
});

const weekDays = computed(() => {
    const todayKey = jarDateKey(now.value);
    const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
    return summary.value.days.map((day) => {
        const [y, m, d] = day.dateKey.split("-").map((n) => Number(n));
        const date = new Date(y, m - 1, d);
        return {
            dateKey: day.dateKey,
            moodKey: day.moodKey,
            weekday: "周" + weekdays[date.getDay()],
            short: `${m}/${d}`,
            isToday: day.dateKey === todayKey,
        };
    });
});

const echoLine = computed(() =>
    buildWeeklyEcho(summary.value.recordedDays, summary.value.dominant),
);

// ===== 摇一摇 =====
const reactionText = ref("");
const petAction = ref<PetAction>("idle");
const petNonce = ref(0);
const shaking = ref(false);
let shakeTimer: ReturnType<typeof setTimeout> | null = null;

const defaultHint = computed(() =>
    summary.value.recordedDays > 0
        ? "摇一摇瓶子，听听这一周的天气。"
        : "瓶子还空着，先去首页记一下今天的天气。",
);

function onShake() {
    if (shaking.value) return;
    shaking.value = true;
    try {
        uni.vibrateShort();
    } catch {
        // 非小程序端无震动，静默
    }
    jarState.value = recordShake(new Date());
    const group = pickShakeGroup(todayMood.value, summary.value.recordedDays);
    const pool = SHAKE_REACTIONS[group];
    const reaction = pool[Math.floor(Math.random() * pool.length)];
    reactionText.value = reaction.text;
    petAction.value = reaction.action;
    petNonce.value += 1;
    if (shakeTimer) clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
        shaking.value = false;
        shakeTimer = null;
    }, 760);
}

function goHome() {
    uni.switchTab({ url: "/pages/home/index" });
}

// ===== 新手引导 =====
const WEATHER_JAR_GUIDE_KEY = "neihao_guide_weather_jar_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const guideVisible = ref(false);
const guideSteps: GuideStep[] = [
    {
        target: ".wj-bottle",
        text: "这只瓶子装着你最近 7 天的情绪天气；点下面「摇一摇」看看小家伙的反应。",
    },
    {
        target: ".wj-week",
        text: "这 7 格是每天的天气记录，空着的那天就是还没记。",
    },
];

function refresh() {
    now.value = new Date();
    summary.value = getWeatherJarSummary(now.value);
    jarState.value = loadWeatherJarState();
}

onMounted(() => {
    nextTick(() => {
        if (hasSeenGuide(WEATHER_JAR_GUIDE_KEY)) return;
        guideVisible.value = true;
    });
});

onShow(() => {
    refresh();
});

onBeforeUnmount(() => {
    if (shakeTimer) clearTimeout(shakeTimer);
    shakeTimer = null;
});

const goBack = () => {
    if (getCurrentPages().length <= 1) {
        uni.reLaunch({ url: "/pages/home/index" });
        return;
    }
    uni.navigateBack({
        fail: () => uni.reLaunch({ url: "/pages/home/index" }),
    });
};

onShareAppMessage(() => ({
    title: "我这周的情绪天气装进了一只瓶子",
    path: "/pages/home/index",
}));
</script>

<style>
page {
    background-color: #FFF6EA;
}
</style>

<style scoped>
.wj-page {
    background-color: #FFF6EA;
    min-height: 100vh;
    color: #24201F;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
    position: relative;
}
.page-paper-bg {
    position: absolute;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    pointer-events: none;
}
.page-paper-glow {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 380rpx;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(180deg, #FFEEC6 0%, rgba(255, 238, 198, 0) 100%);
}
.wj-body {
    position: relative;
    z-index: 1;
    padding: 24rpx 40rpx 80rpx;
}
.wj-card {
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    background: #FFFDF8;
    padding: 26rpx 24rpx;
    box-sizing: border-box;
    margin-bottom: 30rpx;
}
.wj-section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12rpx;
    margin-bottom: 18rpx;
}
.wj-section-title {
    font-size: 28rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 2rpx;
}
.wj-section-meta {
    font-size: 20rpx;
    font-weight: 700;
    color: #8A7560;
    letter-spacing: 1rpx;
}

/* ===== 玻璃瓶（纯 CSS） ===== */
.wj-bottle-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    background:
        radial-gradient(ellipse at 50% 0%, rgba(255, 226, 160, 0.32) 0%, transparent 60%),
        linear-gradient(180deg, #FFFDF8 0%, #FFF7EA 100%);
}
.wj-bottle {
    position: relative;
    width: 300rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    transform-origin: 50% 88%;
    animation: wjBottleIn 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.wj-bottle.is-shaking {
    animation: wjBottleShake 0.76s ease-in-out;
}
@keyframes wjBottleIn {
    0% { opacity: 0; transform: translateY(26rpx) scale(0.94); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes wjBottleShake {
    0% { transform: rotate(0deg) translateY(0); }
    12% { transform: rotate(-9deg) translateY(-4rpx); }
    26% { transform: rotate(8deg) translateY(-7rpx); }
    40% { transform: rotate(-7deg) translateY(-5rpx); }
    54% { transform: rotate(6deg) translateY(-6rpx); }
    68% { transform: rotate(-4deg) translateY(-3rpx); }
    82% { transform: rotate(3deg) translateY(-1rpx); }
    100% { transform: rotate(0deg) translateY(0); }
}
.wj-cork {
    width: 76rpx;
    height: 44rpx;
    border: 4rpx solid #24201F;
    border-radius: 14rpx 14rpx 8rpx 8rpx;
    background: linear-gradient(180deg, #D8B184 0%, #BD9362 100%);
    box-sizing: border-box;
    z-index: 2;
    margin-bottom: -8rpx;
}
.wj-neck {
    width: 96rpx;
    height: 74rpx;
    border: 4rpx solid #24201F;
    border-bottom: none;
    border-radius: 18rpx 18rpx 0 0;
    background: linear-gradient(90deg, #EAF6FD 0%, #F8FCFE 45%, #DCEFFA 100%);
    box-sizing: border-box;
    margin-bottom: -12rpx;
}
.wj-jar {
    position: relative;
    width: 280rpx;
    height: 330rpx;
    border: 4rpx solid #24201F;
    border-radius: 48rpx 48rpx 64rpx 64rpx;
    background: linear-gradient(180deg, rgba(248, 252, 254, 0.96) 0%, rgba(228, 243, 252, 0.92) 100%);
    box-shadow: inset -16rpx -12rpx 0 rgba(36, 32, 31, 0.06), 6rpx 8rpx 0 rgba(36, 32, 31, 0.14);
    overflow: hidden;
    box-sizing: border-box;
}
.wj-glass-shine {
    position: absolute;
    left: 26rpx;
    top: 34rpx;
    width: 20rpx;
    height: 112rpx;
    border-radius: 999rpx;
    background: rgba(255, 255, 255, 0.85);
    z-index: 6;
    pointer-events: none;
}
.wj-empty {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16rpx;
    z-index: 2;
}
.wj-empty-glow {
    width: 120rpx;
    height: 120rpx;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 226, 150, 0.85) 0%, rgba(255, 226, 150, 0.25) 45%, transparent 70%);
    animation: wjEmptyPulse 2.8s ease-in-out infinite;
}
@keyframes wjEmptyPulse {
    0%, 100% { transform: scale(0.92); opacity: 0.7; }
    50% { transform: scale(1.08); opacity: 1; }
}
.wj-empty-text {
    font-size: 24rpx;
    font-weight: 900;
    color: #6F645C;
    letter-spacing: 2rpx;
}
.wj-layers {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column-reverse;
    z-index: 1;
}
.wj-layer {
    position: relative;
    width: 100%;
    flex-shrink: 0;
    transition: height 0.4s ease;
    animation: wjLayerIn 0.5s ease both;
}
@keyframes wjLayerIn {
    from { opacity: 0; transform: translateY(18rpx); }
    to { opacity: 1; transform: translateY(0); }
}
.wj-layer--sunny {
    background: linear-gradient(180deg, rgba(255, 211, 78, 0.5) 0%, rgba(255, 211, 78, 0.82) 100%);
}
.wj-layer--breeze {
    background:
        repeating-linear-gradient(135deg, rgba(157, 217, 197, 0.62) 0rpx, rgba(157, 217, 197, 0.62) 14rpx, rgba(255, 255, 255, 0.22) 14rpx, rgba(255, 255, 255, 0.22) 28rpx);
}
.wj-layer--cloudy {
    background: linear-gradient(180deg, rgba(176, 184, 196, 0.42) 0%, rgba(156, 165, 180, 0.78) 100%);
}
.wj-layer--rain {
    background:
        repeating-linear-gradient(90deg, rgba(110, 143, 176, 0.55) 0rpx, rgba(110, 143, 176, 0.55) 4rpx, transparent 4rpx, transparent 24rpx),
        linear-gradient(180deg, rgba(125, 163, 200, 0.34) 0%, rgba(96, 132, 172, 0.68) 100%);
}
.wj-layer--storm {
    background: linear-gradient(180deg, rgba(98, 102, 138, 0.62) 0%, rgba(60, 63, 96, 0.9) 100%);
}
.wj-layer--storm::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 120rpx;
    height: 120rpx;
    margin: -60rpx 0 0 -60rpx;
    border-radius: 50%;
    border: 7rpx solid rgba(255, 253, 248, 0.35);
    border-right-color: transparent;
    border-bottom-color: transparent;
    animation: wjSwirl 3.2s linear infinite;
}
@keyframes wjSwirl {
    to { transform: rotate(360deg); }
}
.wj-icons {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: flex;
    flex-wrap: wrap;
    align-content: center;
    justify-content: center;
    gap: 10rpx;
    padding: 24rpx;
    box-sizing: border-box;
    pointer-events: none;
}
.wj-icon {
    width: 56rpx;
    height: 56rpx;
    display: block;
    filter: drop-shadow(0 3rpx 0 rgba(255, 253, 248, 0.7));
}

/* 小家伙 + 台词气泡 */
.wj-reaction {
    display: flex;
    align-items: flex-end;
    gap: 14rpx;
    width: 100%;
    margin-top: 22rpx;
}
.wj-reaction-pet {
    flex-shrink: 0;
    width: 102rpx;
}
.wj-reaction-bubble {
    position: relative;
    flex: 1;
    min-width: 0;
    padding: 18rpx 20rpx;
    border: 3rpx solid #24201F;
    border-radius: 22rpx;
    background: #FFFDF8;
    box-shadow: 4rpx 4rpx 0 #24201F;
    box-sizing: border-box;
    transition: background-color 0.2s ease;
}
.wj-reaction-bubble.is-fresh {
    background: #FFF4D8;
    animation: wjBubblePop 0.28s ease;
}
@keyframes wjBubblePop {
    from { transform: scale(0.94) translateY(4rpx); opacity: 0.6; }
    to { transform: scale(1) translateY(0); opacity: 1; }
}
.wj-reaction-bubble::before {
    content: "";
    position: absolute;
    left: -12rpx;
    bottom: 28rpx;
    width: 20rpx;
    height: 20rpx;
    background: #FFFDF8;
    border-left: 3rpx solid #24201F;
    border-bottom: 3rpx solid #24201F;
    transform: rotate(45deg);
}
.wj-reaction-bubble.is-fresh::before {
    background: #FFF4D8;
}
.wj-reaction-text {
    font-size: 24rpx;
    font-weight: 700;
    line-height: 1.45;
    color: #24201F;
    letter-spacing: 0.5rpx;
}

/* 摇一摇按钮 */
.wj-shake {
    margin-top: 26rpx;
    width: 100%;
    padding: 24rpx 0;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFD34E;
    color: #24201F;
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 6rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
    box-sizing: border-box;
    transition: transform 0.12s ease, box-shadow 0.12s ease;
}
.wj-shake.is-busy {
    background: #FFE9A8;
    box-shadow: 3rpx 3rpx 0 #24201F;
    transform: translate(2rpx, 2rpx);
}
.wj-shake--pressed {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
    opacity: 0.95;
}

/* ===== 近 7 天条 ===== */
.wj-week-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 8rpx;
}
.wj-day {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    padding: 12rpx 0 10rpx;
    border: 2rpx solid rgba(36, 32, 31, 0.22);
    border-radius: 16rpx;
    background: #FFF9F0;
    box-sizing: border-box;
}
.wj-day.is-today {
    border: 3rpx solid #24201F;
    background: #FFD34E;
    box-shadow: 3rpx 3rpx 0 #24201F;
}
.wj-day-wd {
    font-size: 18rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 0;
}
.wj-day-icon-wrap {
    width: 52rpx;
    height: 52rpx;
    display: flex;
    align-items: center;
    justify-content: center;
}
.wj-day-icon {
    width: 52rpx;
    height: 52rpx;
    display: block;
}
.wj-day-dash {
    font-size: 28rpx;
    font-weight: 700;
    color: #B6A691;
    line-height: 1;
}
.wj-day-date {
    font-size: 17rpx;
    font-weight: 700;
    color: #8A7560;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}
.wj-day.is-today .wj-day-date {
    color: #24201F;
}

/* ===== 一周气象回响 ===== */
.wj-echo-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
    margin-bottom: 16rpx;
}
.wj-echo-chip {
    padding: 10rpx 20rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFFDF8;
    color: #24201F;
    font-size: 22rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1.2;
}
.wj-echo-chip--accent {
    background: #FF6659;
    color: #FFFDF8;
}
.wj-echo-line {
    display: block;
    font-size: 26rpx;
    font-weight: 700;
    line-height: 1.6;
    color: #24201F;
    letter-spacing: 0.5rpx;
}
.wj-go {
    margin-top: 22rpx;
    padding: 20rpx 0;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FF6659;
    color: #FFFDF8;
    font-size: 25rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
    box-shadow: 5rpx 5rpx 0 #24201F;
}
.wj-go--pressed {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
    opacity: 0.94;
}
.wj-footnote {
    display: block;
    margin-top: 4rpx;
    text-align: center;
    font-size: 20rpx;
    color: #A69684;
    letter-spacing: 1rpx;
}

@media (prefers-reduced-motion: reduce) {
    .wj-bottle,
    .wj-bottle.is-shaking,
    .wj-empty-glow,
    .wj-layer,
    .wj-layer--storm::after,
    .wj-reaction-bubble.is-fresh {
        animation: none !important;
    }
}
</style>
