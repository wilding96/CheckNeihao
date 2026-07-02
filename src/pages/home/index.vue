<template>
    <view class="gq-container">
        <!-- ===== 品牌头 ===== -->
        <view class="gq-header">
            <view class="brand-box">
                <text class="brand-title">NEI HAO</text>
                <text class="brand-sub">内耗检测器 // 赛博解压工具</text>
            </view>
            <view class="tag-badge">纯属娱乐</view>
        </view>

        <!-- ========== 首页 ========== -->
        <view class="home-area animate-fade">
            <view class="hero-block">
                <view class="hero-eyebrow">
                    <text class="hero-dot"></text>
                    <text>纯娱乐 · 赛博自检</text>
                </view>
                <view class="hero-duo">
                    <view class="hero-duo-lines">
                        <text class="hero-line1">{{ heroLine1 }}</text>
                        <text class="hero-line2">{{ heroLine2 }}</text>
                    </view>
                    <text class="hero-line-bigq">?</text>
                </view>
            </view>

            <view class="scene-grid">
                <view
                    v-for="scene in sceneListShuffled"
                    :key="scene.id"
                    class="scene-card"
                    :class="'scene-card-' + scene.id"
                    @click="startScene(scene.id)"
                >
                    <view class="scene-card-body">
                        <text class="scene-card-eyebrow">{{
                            scene.eyebrow
                        }}</text>
                        <text class="scene-card-name">{{ scene.name }}</text>
                        <text class="scene-card-tagline">{{
                            scene.tagline
                        }}</text>
                    </view>
                    <text class="scene-card-arrow">→</text>
                </view>
            </view>

            <view
                class="random-card random-card-disabled"
                @click="onMixComingSoon"
            >
                <view class="random-badge">MIX</view>
                <text class="random-label">随机抽查 · 综合命题混合出题</text>
                <text class="random-tag">敬请期待</text>
            </view>

            <view class="home-footnote">
                <text>仅供截图发朋友圈装酷 · 不构成任何心理诊断</text>
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref } from "vue";
import sceneList from "@/data/questions.json";
import { onLoad, onShareAppMessage, onShareTimeline } from "@dcloudio/uni-app";

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    [key: string]: any;
}

// 首页 Hero 区随机文案（冷幽默反讽风·内耗疑问句）
const heroPhrases: { l1: string; l2: string }[] = [
    { l1: "晚上不会又", l2: "要加班吧" },
    { l1: "什么时", l2: "候发工资" },
    { l1: "我是不是", l2: "回错消息了" },
    { l1: "领导刚才那", l2: "句话什么意思" },
    { l1: "余额还够", l2: "撑到月底吗" },
    { l1: "刚才那个", l2: "消息我回什么" },
    { l1: "我是不是", l2: "说错话了" },
    { l1: "别人是不是", l2: "觉得我很蠢" },
    { l1: "再这样下去", l2: "怎么办" },
    { l1: "周末到底有", l2: "没有自己的时间" },
    { l1: "我是不是该", l2: "换个活法了" },
    { l1: "刚才他看了我", l2: "那一眼什么意思" },
    { l1: "这活真做", l2: "不完了吧" },
    { l1: "房租马", l2: "上要交了" },
    { l1: "我这样", l2: "正常吗" },
];

const heroLine1 = ref("今天又在");
const heroLine2 = ref("烦什么");

onLoad(() => {
    const pick = heroPhrases[Math.floor(Math.random() * heroPhrases.length)];
    heroLine1.value = pick.l1;
    heroLine2.value = pick.l2;
});

// Fisher-Yates 洗牌
const shuffle = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

const sceneListShuffled = shuffle(sceneList as Scene[]);

onShareAppMessage(() => ({
    title: "今天又在烦什么？来测测你的精神内耗值",
    path: "/pages/home/index",
}));

onShareTimeline(() => ({
    title: "今天又在烦什么？来测测你的精神内耗值",
}));

const startScene = (id: string) => {
    uni.navigateTo({
        url: "/pages/quiz/index?sceneId=" + id,
    });
};

const onMixComingSoon = () => {
    uni.showToast({ title: "敬请期待", icon: "none" });
};
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   GQ 赛博印刷设计系统
   ======================================== */

/* ===== 容器 ===== */
.gq-container {
    padding: 40rpx 48rpx 80rpx;
    background-color: #f9f8f6;
    min-height: 100vh;
    color: #1a1a1a;
    font-family:
        -apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC",
        "Microsoft YaHei", sans-serif;
}

/* ===== 品牌头 ===== */
.gq-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-bottom: 2rpx solid #1a1a1a;
    padding-bottom: 20rpx;
    margin-bottom: 56rpx;
}
.brand-title {
    font-size: 52rpx;
    font-weight: 900;
    letter-spacing: 6rpx;
    line-height: 1;
}
.brand-sub {
    font-size: 20rpx;
    color: #9a9a9a;
    font-weight: 500;
    margin-top: 8rpx;
    display: block;
    letter-spacing: 1rpx;
}
.tag-badge {
    color: #1a1a1a;
    font-size: 20rpx;
    font-weight: 700;
    letter-spacing: 2rpx;
    flex-shrink: 0;
    border: 2rpx solid #1a1a1a;
    padding: 6rpx 16rpx;
}

/* ========================================
   首页
   ======================================== */
.home-area {
    display: flex;
    flex-direction: column;
}

/* Hero 区 */
.hero-block {
    margin-bottom: 48rpx;
}
.hero-eyebrow {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-bottom: 28rpx;
    font-size: 22rpx;
    color: #999;
    font-weight: 700;
    letter-spacing: 3rpx;
}
.hero-dot {
    width: 12rpx;
    height: 12rpx;
    background-color: #cc4b37;
    flex-shrink: 0;
}
.hero-duo {
    display: flex;
    align-items: stretch;
}
.hero-duo-lines {
    display: flex;
    flex-direction: column;
    flex: 1;
}
.hero-line1 {
    font-size: 68rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1.2;
}
.hero-line2 {
    font-size: 68rpx;
    font-weight: 900;
    color: #ccc;
    line-height: 1.2;
}
.hero-line-bigq {
    font-size: 136rpx;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 0.95;
    flex-shrink: 0;
}

/* 场景卡片网格 */
.scene-grid {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-bottom: 24rpx;
}

.scene-card {
    position: relative;
    border: 2rpx solid #1a1a1a;
    padding: 28rpx 36rpx;
    display: flex;
    align-items: center;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.scene-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.scene-card-body {
    flex: 1;
}
.scene-card-school .scene-card-body,
.scene-card-life .scene-card-body {
    text-align: right;
    padding-left: 80rpx;
}
.scene-card-eyebrow {
    font-size: 18rpx;
    font-weight: 700;
    opacity: 0.35;
    letter-spacing: 3rpx;
    margin-bottom: 8rpx;
    display: block;
}
.scene-card-work .scene-card-eyebrow {
    color: #3b5998;
}
.scene-card-school .scene-card-eyebrow {
    color: #b8960c;
}
.scene-card-family .scene-card-eyebrow {
    color: #cc4b37;
}
.scene-card-life .scene-card-eyebrow {
    color: #2e8b57;
}
.scene-card-name {
    font-size: 40rpx;
    font-weight: 900;
    color: #1a1a1a;
    display: block;
    margin-bottom: 6rpx;
    line-height: 1.2;
}
.scene-card-tagline {
    font-size: 22rpx;
    color: #888;
    font-weight: 500;
    line-height: 1.5;
    display: block;
}
.scene-card-arrow {
    font-size: 40rpx;
    color: #1a1a1a;
    opacity: 0.15;
    flex-shrink: 0;
    margin-left: 16rpx;
}

/* 场景卡片平铺单色 */
.scene-card-work {
    background-color: #e3eaf4;
}
.scene-card-school {
    background-color: #faf3d8;
}
.scene-card-family {
    background-color: #fbeae4;
}
.scene-card-life {
    background-color: #e6f7ef;
}

/* 随机出题卡片 */
.random-card {
    display: flex;
    align-items: center;
    padding: 32rpx 40rpx;
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    gap: 20rpx;
}
.random-card:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.random-badge {
    background-color: #1a1a1a;
    color: #f9f8f6;
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    padding: 6rpx 14rpx;
    flex-shrink: 0;
}
.random-label {
    font-size: 26rpx;
    color: #888;
    font-weight: 500;
    flex: 1;
}
.random-arrow {
    font-size: 36rpx;
    color: #1a1a1a;
    opacity: 0.15;
    flex-shrink: 0;
}
.random-tag {
    font-size: 20rpx;
    color: #bbb;
    font-weight: 900;
    letter-spacing: 2rpx;
    flex-shrink: 0;
}
.random-card-disabled {
    opacity: 0.5;
    pointer-events: auto;
}
.random-card-disabled:active {
    transform: none;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}

.home-footnote {
    margin-top: 48rpx;
    font-size: 20rpx;
    color: #bbb;
    text-align: center;
    line-height: 1.6;
}

/* ===== 通用动效 ===== */
.animate-fade {
    animation: fadeIn 0.4s ease forwards;
}
@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(16rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
