<template>
    <view class="rl-page">
        <!-- 顶部栏 -->
        <view class="rl-top-bar">
            <text class="rl-back" @click="goBack">← 返回</text>
            <text class="rl-title">只想释放</text>
            <text class="rl-tag">纯属解压</text>
        </view>

        <!-- 选机制 -->
        <view v-if="phase === 'pick'" class="rl-pick">
            <!-- 假装内耗：三档风格背景（高内耗 = 发烧抖动，与结果页同语言） -->
            <view class="rl-score-box" :class="scoreBoxClass">
                <text class="rl-score-label">假装你有这么多内耗</text>
                <text class="rl-score-num">{{ score }}%</text>
                <text class="rl-score-reshuffle" @click="reshuffleScore">换一个 →</text>
            </view>

            <text class="rl-section-label">选一个释放器</text>
            <view class="rl-mech-grid">
                <view
                    class="rl-mech"
                    :class="{ 'is-active': selectedMech === 'campfire' }"
                    :style="{ background: MECH_BG.campfire }"
                    @click="select('campfire')"
                >
                    <text class="rl-mech-icon">🔥</text>
                    <text class="rl-mech-name">篝火</text>
                    <text class="rl-mech-desc">烧个干净</text>
                </view>
                <view
                    class="rl-mech"
                    :class="{ 'is-active': selectedMech === 'bubbles' }"
                    :style="{ background: MECH_BG.bubbles }"
                    @click="select('bubbles')"
                >
                    <text class="rl-mech-icon">🫧</text>
                    <text class="rl-mech-name">泡泡纸</text>
                    <text class="rl-mech-desc">逐个捏爆</text>
                </view>
                <view
                    class="rl-mech"
                    :class="{ 'is-active': selectedMech === 'tub' }"
                    :style="{ background: MECH_BG.tub }"
                    @click="select('tub')"
                >
                    <text class="rl-mech-icon">🛁</text>
                    <text class="rl-mech-name">水槽</text>
                    <text class="rl-mech-desc">拔塞放掉</text>
                </view>
                <view
                    class="rl-mech"
                    :class="{ 'is-active': selectedMech === 'puppy' }"
                    :style="{ background: MECH_BG.puppy }"
                    @click="select('puppy')"
                >
                    <text class="rl-mech-icon">🐶</text>
                    <text class="rl-mech-name">摸狗狗</text>
                    <text class="rl-mech-desc">摸摸狗头</text>
                </view>
                <view
                    class="rl-mech rl-mech-random"
                    :style="{ background: DEFAULT_BG }"
                    @click="selectRandom"
                >
                    <text class="rl-mech-icon">🎲</text>
                    <text class="rl-mech-name">随机</text>
                    <text class="rl-mech-desc">交给运气</text>
                </view>
            </view>

            <view v-if="selectedMech" class="rl-start" @click="confirmStart">
                <text>开始释放 →</text>
            </view>
        </view>

        <!-- 释放中 -->
        <view v-else-if="phase === 'playing'" class="rl-play">
            <ReleaseMachine
                :score="score"
                :mechanism="mechanism"
                @cleared="onCleared"
            />
        </view>

        <!-- 治愈海报 -->
        <view v-else-if="phase === 'healing' && combo" class="rl-heal">
            <ReleasePoster
                :message="combo.msg"
                :confetti-theme="combo.theme.id"
                :force-rare="forceRare"
            />
            <view class="rl-again" @click="reset">再来一次</view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";
import ReleaseMachine from "@/components/release-machine.vue";
import ReleasePoster from "@/components/release-poster.vue";
import { useRelease } from "@/composables/use-release";

type Mech = "campfire" | "bubbles" | "tub" | "puppy";

const phase = ref<"pick" | "playing" | "healing">("pick");
const mechanism = ref<Mech>("campfire");
const selectedMech = ref<Mech | null>(null);
const score = ref(70);
const { combo, randomize } = useRelease();
const forceRare = ref(false);

// 三种机制风格背景（与 release-machine 视觉一致）
const MECH_BG: Record<Mech, string> = {
    campfire:
        "radial-gradient(ellipse at 80% 0%, rgba(255,180,100,0.22) 0%, transparent 55%), radial-gradient(ellipse at 0% 100%, rgba(255,80,40,0.14) 0%, transparent 50%), linear-gradient(135deg, #fffaf4 0%, #fff3e0 100%)",
    bubbles:
        "radial-gradient(ellipse at 20% 10%, rgba(120,200,255,0.20) 0%, transparent 50%), radial-gradient(ellipse at 100% 100%, rgba(180,130,255,0.14) 0%, transparent 55%), linear-gradient(135deg, #f8faff 0%, #efeaff 100%)",
    tub:
        "radial-gradient(ellipse at 0% 0%, rgba(80,200,190,0.22) 0%, transparent 50%), radial-gradient(ellipse at 100% 100%, rgba(60,120,200,0.14) 0%, transparent 55%), linear-gradient(135deg, #f2fffd 0%, #e7f3ff 100%)",
    puppy:
        "radial-gradient(ellipse at 80% 0%, rgba(255,200,110,0.22) 0%, transparent 55%), radial-gradient(ellipse at 0% 100%, rgba(240,170,80,0.14) 0%, transparent 50%), linear-gradient(135deg, #fff9ef 0%, #fdf0da 100%)",
};
const DEFAULT_BG =
    "radial-gradient(ellipse at 50% 0%, rgba(204,75,55,0.14) 0%, transparent 60%), linear-gradient(135deg, #fff7f4 0%, #fbeae4 100%)";

// 假装内耗档位：低/中/高三档背景（高分档带抖动）
const scoreBoxClass = computed(() => {
    const s = score.value;
    if (s >= 70) return "rl-score-fever";
    if (s >= 40) return "rl-score-neon";
    return "rl-score-faded";
});

onMounted(() => {
    score.value = 10 + Math.floor(Math.random() * 86); // 10 ~ 95（三档都能摇到）
});

onLoad((query: any) => {
    // 调试：链接加 ?rare=1 强制本次出稀有猫
    forceRare.value = query?.rare === "1";
});

const reshuffleScore = () => {
    score.value = 10 + Math.floor(Math.random() * 86);
};

const select = (m: Mech) => {
    selectedMech.value = m;
};

const selectRandom = () => {
    const pool: Mech[] = ["campfire", "bubbles", "tub", "puppy"];
    selectedMech.value = pool[Math.floor(Math.random() * pool.length)];
};

const confirmStart = () => {
    if (!selectedMech.value) return;
    mechanism.value = selectedMech.value;
    phase.value = "playing";
};

const onCleared = () => {
    try { uni.vibrateLong(); } catch {}
    randomize();
    phase.value = "healing";
};

const reset = () => {
    phase.value = "pick";
    selectedMech.value = null;
    reshuffleScore();
};

const goBack = () => {
    uni.navigateBack({
        fail: () => uni.reLaunch({ url: "/pages/home/index" }),
    });
};

onShareAppMessage(() => ({
    title: "不想答题？来捏个泡泡，把内耗放掉",
    path: "/pages/release/index",
}));

onShareTimeline(() => ({
    title: "不想答题？来捏个泡泡，把内耗放掉",
}));
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
.rl-page {
    padding: 32rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* 顶部 */
.rl-top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 40rpx;
}
.rl-back {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
}
.rl-back:active {
    color: #1a1a1a;
}
.rl-title {
    font-size: 28rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
}
.rl-tag {
    font-size: 18rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 1rpx;
    border: 2rpx solid #cc4b37;
    padding: 2rpx 12rpx;
}

/* 分数盒子（三档内耗风格：低-灰调 / 中-霓虹 / 高-发烧抖动） */
.rl-score-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    padding: 32rpx 24rpx;
    margin-bottom: 40rpx;
    transition: background 0.3s ease;
    background: linear-gradient(135deg, #e4e3df, #f0efe9);
}
.rl-score-box.rl-score-faded .rl-score-num,
.rl-score-box.rl-score-faded .rl-score-label {
    color: #6a6a6a;
}
.rl-score-box.rl-score-neon {
    background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a);
    animation: rlNeonBreathe 8s ease-in-out infinite;
}
.rl-score-box.rl-score-neon .rl-score-num {
    color: #c8c0ff;
    text-shadow: 3rpx 0 0 #ff00cc, -3rpx 0 0 #0066ff;
}
.rl-score-box.rl-score-neon .rl-score-label {
    color: #9999cc;
}
.rl-score-box.rl-score-fever {
    background: radial-gradient(ellipse at center, #5a1608 0%, #3a0e05 40%, #0a0100 100%);
    animation: rlFeverShake 0.15s ease infinite alternate;
}
.rl-score-box.rl-score-fever .rl-score-num {
    color: #ff9980;
    text-shadow: 4rpx 4rpx 0 rgba(255, 30, 0, 0.4), -2rpx -2rpx 0 rgba(255, 60, 0, 0.3);
}
.rl-score-box.rl-score-fever .rl-score-label {
    color: #cc6a5a;
}
.rl-score-box.rl-score-fever .rl-score-reshuffle {
    color: #ff9980;
}
@keyframes rlNeonBreathe {
    0%, 100% { background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a); }
    50% { background: linear-gradient(180deg, #12122e, #220a40, #480a30); }
}
@keyframes rlFeverShake {
    0% { transform: translate(0, 0); }
    20% { transform: translate(-2rpx, 1rpx); }
    40% { transform: translate(2rpx, -1rpx); }
    60% { transform: translate(-1rpx, -1rpx); }
    80% { transform: translate(1rpx, 1rpx); }
    100% { transform: translate(0, 0); }
}
.rl-score-label {
    font-size: 20rpx;
    color: #666;
    letter-spacing: 2rpx;
    font-weight: 700;
}
.rl-score-num {
    font-size: 80rpx;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -2rpx;
    color: #1a1a1a;
}
.rl-score-reshuffle {
    margin-top: 8rpx;
    font-size: 22rpx;
    font-weight: 700;
    color: #cc4b37;
    letter-spacing: 1rpx;
}
.rl-score-reshuffle:active {
    opacity: 0.6;
}

/* 机制选择 */
.rl-section-label {
    font-size: 20rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 3rpx;
    margin-bottom: 20rpx;
    display: block;
}
.rl-mech-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20rpx;
}
.rl-mech {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    padding: 32rpx 20rpx;
    transition: box-shadow 0.15s ease, transform 0.15s ease;
}
.rl-mech:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.rl-mech.is-active {
    border-color: #cc4b37;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}
.rl-mech-icon {
    font-size: 56rpx;
    line-height: 1;
}
.rl-mech-name {
    font-size: 28rpx;
    font-weight: 900;
    color: #1a1a1a;
    letter-spacing: 2rpx;
}
.rl-mech-desc {
    font-size: 18rpx;
    color: #777;
    letter-spacing: 1rpx;
}
.rl-mech-random {
    grid-column: 1 / -1;
}

/* 开始释放 */
.rl-start {
    margin-top: 32rpx;
    padding: 26rpx;
    text-align: center;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    font-size: 26rpx;
    font-weight: 700;
    letter-spacing: 4rpx;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
    animation: rlStartIn 0.3s ease;
}
.rl-start:active {
    opacity: 0.85;
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
@keyframes rlStartIn {
    from { opacity: 0; transform: translateY(12rpx); }
    to { opacity: 1; transform: translateY(0); }
}

/* 释放中 */
.rl-play {
    padding-top: 20rpx;
}

/* 治愈海报 */
.rl-heal {
    display: flex;
    flex-direction: column;
    padding-top: 20rpx;
}
.rl-again {
    margin-top: 16rpx;
    padding: 22rpx;
    text-align: center;
    border: 2rpx solid #1a1a1a;
    background: #1a1a1a;
    color: #f9f8f6;
    font-size: 24rpx;
    font-weight: 700;
    letter-spacing: 4rpx;
    box-shadow: 4rpx 4rpx 0 #cc4b37;
}
.rl-again:active {
    opacity: 0.85;
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #cc4b37;
}
</style>
