<template>
    <view class="tnb" :class="{ 'tnb--cream': variant === 'cream' }" :style="rootStyle">
        <view class="tnb-inner" :class="{ 'tnb-inner--stacked': stacked }" :style="innerStyle">
            <!-- 堆叠报头：VOL + 日期一行、大标题独占一行（首页用） -->
            <template v-if="stacked">
                <view class="tnb-meta" :style="capsuleStyle">
                    <view class="tnb-meta-left">
                        <slot name="left">
                            <text v-if="leftText" class="tnb-left-text">{{ leftText }}</text>
                        </slot>
                        <text v-if="subtitle" class="tnb-meta-date">{{ subtitle }}</text>
                    </view>
                    <view class="tnb-meta-right">
                        <slot name="right">
                            <text v-if="tag" class="tnb-tag">{{ tag }}</text>
                        </slot>
                    </view>
                </view>
                <text class="tnb-title tnb-title--lg tnb-title--stacked">{{ title }}</text>
            </template>
            <template v-else>
                <view class="tnb-left">
                    <view
                        v-if="showBack"
                        class="tnb-back"
                        hover-class="tnb-back--pressed"
                        :hover-stay-time="60"
                        @click="onBack"
                    >
                        <text class="tnb-back-arrow">{{ variant === "cream" ? "‹" : "←" }}</text>
                        <text class="tnb-back-text">{{ backText }}</text>
                    </view>
                    <slot v-else name="left">
                        <text v-if="leftText" class="tnb-left-text">{{ leftText }}</text>
                    </slot>
                </view>

                <view class="tnb-center">
                    <text class="tnb-title" :class="{ 'tnb-title--lg': large }">{{ title }}</text>
                    <text v-if="subtitle" class="tnb-subtitle">{{ subtitle }}</text>
                </view>

                <view class="tnb-right" :style="capsuleStyle">
                    <slot name="right">
                        <text v-if="tag" class="tnb-tag">{{ tag }}</text>
                    </slot>
                </view>
            </template>
        </view>
    </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

const props = withDefaults(
    defineProps<{
        title?: string;
        subtitle?: string;
        tag?: string;
        leftText?: string;
        backText?: string;
        showBack?: boolean;
        large?: boolean;
        stacked?: boolean;
        /** 视觉皮肤：default 沿用既有黑线报头；cream 为每日一题三屏 / quiz 奶油白顶栏 */
        variant?: "default" | "cream";
    }>(),
    {
        title: "",
        subtitle: "",
        tag: "",
        leftText: "",
        backText: "返回",
        showBack: true,
        large: false,
        stacked: false,
        variant: "default",
    },
);

const emit = defineEmits<{
    (e: "back"): void;
}>();

const statusBarHeight = ref(0);
const navHeight = ref(44);
const capsuleInset = ref(0);

function measureTopBar() {
    try {
        const sys = uni.getSystemInfoSync() as any;
        const sb = Number(sys && sys.statusBarHeight) || 0;
        let height = 44;
        let inset = 0;

        const getMenuRect = (uni as any).getMenuButtonBoundingClientRect;
        if (typeof getMenuRect === "function") {
            const rect = getMenuRect();
            if (
                rect &&
                Number(rect.width) > 0 &&
                Number(rect.height) > 0 &&
                Number(rect.top) >= sb
            ) {
                const gap = Math.max(Number(rect.top) - sb, 4);
                height = Number(rect.height) + gap * 2;
                const windowWidth =
                    Number(sys && sys.windowWidth) ||
                    Number(sys && sys.screenWidth) ||
                    0;
                if (windowWidth > 0 && Number(rect.left) > 0) {
                    inset = Math.max(0, windowWidth - Number(rect.left) + 6);
                }
            }
        }

        // cream 皮肤在 H5（无状态栏，sb=0）补一点顶部留白，贴近设计稿顶栏比例
        statusBarHeight.value =
            sb > 0 ? sb : props.variant === "cream" ? 18 : 0;
        navHeight.value = Math.max(40, Math.round(height));
        capsuleInset.value = Math.round(inset);
    } catch {
        statusBarHeight.value = props.variant === "cream" ? 18 : 0;
        navHeight.value = 44;
        capsuleInset.value = 0;
    }
}

measureTopBar();
onMounted(measureTopBar);

const rootStyle = computed(() => ({
    paddingTop: `${statusBarHeight.value}px`,
}));

// 胶囊避让放在内容行而非根节点：让 .tnb-inner 保持满宽，底部黑线通栏
const capsuleStyle = computed(() => ({
    paddingRight: `${capsuleInset.value}px`,
}));

const innerStyle = computed(() =>
    props.stacked
        ? { minHeight: `${navHeight.value}px` }
        : { height: `${navHeight.value}px` },
);

function onBack() {
    if (!props.showBack) return;
    emit("back");
}
</script>

<style scoped>
.tnb {
    position: relative;
    z-index: 30;
    width: 100%;
    background: transparent;
    box-sizing: border-box;
}

.tnb-inner {
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 0 32rpx;
    border-bottom: 3rpx solid #24201F;
    box-sizing: border-box;
}

/* ===== 堆叠报头（首页）：VOL + 日期一行，大标题独占一行 ===== */
.tnb-inner--stacked {
    flex-direction: column;
    align-items: stretch;
    gap: 2rpx;
    padding: 12rpx 32rpx 14rpx;
}

.tnb-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12rpx;
    min-height: 36rpx;
    min-width: 0;
}

.tnb-meta-left {
    display: flex;
    align-items: baseline;
    gap: 12rpx;
    min-width: 0;
    flex: 1;
}

.tnb-meta-date {
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #6F645C;
    white-space: nowrap;
}

.tnb-meta-right {
    flex-shrink: 0;
}

.tnb-title--stacked {
    text-align: left;
    line-height: 1.15;
    padding-top: 2rpx;
    font-size: 52rpx;
}

.tnb-left {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    align-items: center;
    height: 100%;
}

.tnb-back {
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
    height: 100%;
    /* 透明 padding 扩大返回热区，视觉上仍只占左侧一小块 */
    padding: 20rpx 36rpx 20rpx 4rpx;
    margin-left: -4rpx;
    box-sizing: border-box;
    color: #24201F;
    font-size: 24rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1.2;
}

.tnb-back--pressed {
    opacity: 0.55;
}

.tnb-back-arrow {
    font-size: 28rpx;
    line-height: 1;
    font-weight: 900;
}

.tnb-back-text {
    white-space: nowrap;
}

.tnb-left-text {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    color: #6F645C;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.tnb-center {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 62%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2rpx;
}

.tnb-title {
    max-width: 100%;
    font-size: 30rpx;
    font-weight: 900;
    letter-spacing: 3rpx;
    line-height: 1.15;
    color: #24201F;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: center;
}

.tnb-title--lg {
    font-size: 44rpx;
    letter-spacing: 6rpx;
}

.tnb-subtitle {
    max-width: 100%;
    font-size: 18rpx;
    font-weight: 700;
    letter-spacing: 1rpx;
    line-height: 1.2;
    color: #6F645C;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: center;
}

.tnb-right {
    flex: 1 1 0;
    min-width: 0;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: flex-end;
}

.tnb-tag {
    display: inline-block;
    padding: 4rpx 12rpx;
    border: 2rpx solid #FF6659;
    background: #fffdf6;
    color: #FF6659;
    font-size: 18rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1.3;
    white-space: nowrap;
    box-shadow: 2rpx 2rpx 0 rgba(36, 32, 31, 0.18);
}

/* ===== 奶油白皮肤（每日一题三屏 / quiz 换皮） ===== */
.tnb--cream {
    background: #fff9f0;
}
.tnb--cream .tnb-inner {
    border-bottom: 2rpx solid rgba(36, 32, 31, 0.08);
}
.tnb--cream .tnb-back {
    color: #24201f;
    font-size: 28rpx;
    font-weight: 700;
    gap: 4rpx;
}
.tnb--cream .tnb-back-arrow {
    font-size: 46rpx;
    font-weight: 500;
    line-height: 0.9;
    margin-top: -4rpx;
}
.tnb--cream .tnb-title {
    font-size: 40rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
    color: #24201f;
}
.tnb--cream .tnb-subtitle {
    font-size: 24rpx;
    font-weight: 600;
    letter-spacing: 1rpx;
    color: #6f645c;
}
.tnb--cream .tnb-tag {
    border-color: #24201f;
    background: #ffd34e;
    color: #24201f;
    box-shadow: 2rpx 2rpx 0 #24201f;
}
</style>
