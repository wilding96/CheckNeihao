<template>
    <view class="lk-page">
        <image class="page-paper-bg" src="/static/home-art/bg-paper-cream.jpg" mode="aspectFill" aria-hidden="true" />
        <view class="page-paper-glow" aria-hidden="true"></view>
        <TopNavBar
            title="烦恼寄存柜"
            :tag="state.releasedCount > 0 ? `已送走 ${state.releasedCount} 件` : '最多保管 3 件'"
            variant="cream"
            @back="goBack"
        />

        <view class="lk-body">
            <!-- 今日值班小家伙 + 话术气泡 -->
            <view class="lk-pet-row">
                <view class="lk-pet-bubble">
                    <text class="lk-pet-bubble-text">{{ feedback || statusLine }}</text>
                    <text class="lk-pet-bubble-sub">烦恼只保存在本机，不上传</text>
                </view>
                <view class="lk-pet">
                    <PetMascot
                        :key="petNonce"
                        :visual="lead.visual"
                        :action="petAction"
                        variant="hero"
                        :size="132"
                    />
                </view>
            </view>

            <!-- 选 / 写烦恼 + 选天数 + 交给小家伙 -->
            <view class="lk-compose">
                <view class="lk-section-head">
                    <text class="lk-section-title">交给小家伙保管</text>
                    <text class="lk-section-meta">只保存在本机，不上传</text>
                </view>

                <view class="lk-tabs">
                    <view
                        v-for="group in WORRY_GROUPS"
                        :key="group.key"
                        class="lk-tab"
                        :class="{ 'is-active': activeGroup === group.key }"
                        hover-class="lk-tab--pressed"
                        :hover-stay-time="60"
                        @click="activeGroup = group.key"
                    >
                        <text>{{ group.label }}</text>
                    </view>
                </view>

                <view class="lk-presets">
                    <view
                        v-for="text in activePresets"
                        :key="text"
                        class="lk-chip"
                        :class="{ 'is-active': selectedPreset === text }"
                        hover-class="lk-chip--pressed"
                        :hover-stay-time="60"
                        @click="pickPreset(text)"
                    >
                        <text>{{ text }}</text>
                    </view>
                </view>

                <view class="lk-custom">
                    <input
                        class="lk-input"
                        :value="customText"
                        maxlength="30"
                        placeholder="或者自己写一句（最多 30 字）"
                        placeholder-class="lk-input-ph"
                        @input="onCustomInput"
                    />
                    <text class="lk-custom-count">{{ customText.length }}/30</text>
                </view>

                <view class="lk-days-row">
                    <text class="lk-days-label">保管多久</text>
                    <view class="lk-days">
                        <view
                            v-for="d in LOCKER_DAY_OPTIONS"
                            :key="d"
                            class="lk-day"
                            :class="{ 'is-active': selectedDays === d }"
                            hover-class="lk-day--pressed"
                            :hover-stay-time="60"
                            @click="selectedDays = d"
                        >
                            <text>{{ d }} 天</text>
                        </view>
                    </view>
                </view>

                <view
                    class="lk-submit"
                    hover-class="lk-submit--pressed"
                    :hover-stay-time="60"
                    @click="onComposeSubmit"
                >
                    <text>交给小家伙保管</text>
                </view>
            </view>

            <!-- 保管中 / 到期列表 -->
            <view class="lk-cabinet">
                <view class="lk-section-head">
                    <text class="lk-section-title">柜子里的烦恼</text>
                    <text class="lk-section-meta">{{ items.length }}/{{ MAX_LOCKER_ITEMS }} · 已送走 {{ state.releasedCount }} 件</text>
                </view>

                <view v-if="!items.length" class="lk-empty">
                    <image class="lk-empty-icon" src="/static/home-art/icon_locker.png" mode="aspectFit" />
                    <text class="lk-empty-text">有烦恼就来存一件，到点回来撕掉或再存 3 天。</text>
                    <text class="lk-empty-sub">最多同时保管 3 件。</text>
                </view>

                <view
                    v-for="item in items"
                    :key="item.id"
                    class="lk-item"
                    :class="{
                        'is-due': item.status === 'due',
                        'is-tearing': tearingId === item.id,
                    }"
                >
                    <view class="lk-item-top">
                        <view class="lk-item-pet">
                            <PetMascot
                                :visual="petVisualFor(item.petKey)"
                                variant="badge"
                                :size="56"
                                :animated="false"
                            />
                        </view>
                        <view class="lk-item-main">
                            <view class="lk-item-tags">
                                <view class="lk-badge" :class="{ 'lk-badge--due': item.status === 'due' }">
                                    <text>{{ item.status === "due" ? "到期了" : "保管中" }}</text>
                                </view>
                                <text class="lk-item-remain">{{ getRemainingLabel(item.dueDate, today) }}</text>
                            </view>
                            <text class="lk-item-text" :class="{ 'is-due': item.status === 'due' }">{{ item.text }}</text>
                            <text class="lk-item-meta">{{ item.createdDate }} 存入 · {{ item.days }} 天 · {{ petNameFor(item.petKey) }}保管</text>
                        </view>
                    </view>
                    <view v-if="item.status === 'due'" class="lk-item-actions">
                        <view
                            class="lk-action lk-action--tear"
                            hover-class="lk-action--pressed"
                            :hover-stay-time="60"
                            @click="onTear(item)"
                        >
                            <text>撕掉</text>
                        </view>
                        <view
                            class="lk-action lk-action--reseal"
                            hover-class="lk-action--pressed"
                            :hover-stay-time="60"
                            @click="onReseal(item)"
                        >
                            <text>再存 3 天</text>
                        </view>
                    </view>
                </view>
            </view>

            <text class="lk-footnote">纯属娱乐 · 不构成任何心理诊断</text>
        </view>

        <GuideTour
            v-model:visible="guideVisible"
            :steps="guideSteps"
            storage-key="neihao_guide_locker_v1"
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
import { getDailyPetTeam } from "@/composables/use-pet-companion";
import { getPetSpeciesName, type PetAction, type PetVisual } from "@/data/desktop-pets";
import {
    DUE_LINES,
    LOCKER_DAY_OPTIONS,
    LOCKER_STATUS_LINES,
    MAX_LOCKER_ITEMS,
    RESEAL_PET_LINES,
    SEAL_LINES,
    TEAR_PET_LINES,
    WORRY_GROUPS,
    WORRY_TEXT_MAX,
    isWorryPetKey,
    type WorryPetKey,
} from "@/data/worry-locker";
import {
    addWorry,
    getRemainingLabel,
    loadWorryLockers,
    resealWorry,
    sortWorryItems,
    tearWorry,
    type WorryItem,
    type WorryLockerState,
} from "@/composables/use-worry-locker";
import { hasSeenGuide, type GuideStep } from "@/composables/use-guide";

// 今日值班小队（只取今天，不传其它日期）
const team = getDailyPetTeam();
const lead = team.lead;

function petVisualFor(petKey: string): PetVisual {
    if (isWorryPetKey(petKey)) {
        const hit = team.pets.find((pet) => pet.key === petKey);
        if (hit) return hit.visual;
    }
    return lead.visual;
}

function petNameFor(petKey: WorryPetKey): string {
    return isWorryPetKey(petKey) ? getPetSpeciesName(petKey) : "小家伙";
}

function pickLine(lines: string[]): string {
    if (!lines || !lines.length) return "";
    return lines[Math.floor(Math.random() * lines.length)];
}

const today = ref(new Date());
const state = ref<WorryLockerState>(loadWorryLockers(today.value));
const items = computed(() => sortWorryItems(state.value.items));
const dueCount = computed(() => items.value.filter((item) => item.status === "due").length);

const feedback = ref("");
const petAction = ref<PetAction>("idle");
const petNonce = ref(0);

function pulsePet(action: PetAction) {
    petAction.value = action;
    petNonce.value += 1;
}

const statusLine = computed(() => {
    if (dueCount.value > 0) return DUE_LINES[0];
    if (!items.value.length) return LOCKER_STATUS_LINES[0];
    return LOCKER_STATUS_LINES[2];
});

// ===== 选 / 写烦恼 =====
const activeGroup = ref(WORRY_GROUPS[0].key);
const activePresets = computed(
    () => WORRY_GROUPS.find((group) => group.key === activeGroup.value)?.items ?? [],
);
const selectedPreset = ref("");
const customText = ref("");
const selectedDays = ref<number>(LOCKER_DAY_OPTIONS[0]);

const selectedText = computed(() => {
    const custom = customText.value.trim();
    return custom || selectedPreset.value;
});

function pickPreset(text: string) {
    selectedPreset.value = selectedPreset.value === text ? "" : text;
    customText.value = "";
}

function onCustomInput(event: any) {
    const value = String(event?.detail?.value ?? "");
    customText.value = value.slice(0, WORRY_TEXT_MAX);
    if (customText.value) selectedPreset.value = "";
}

function refresh() {
    today.value = new Date();
    state.value = loadWorryLockers(today.value);
}

function onComposeSubmit() {
    const text = selectedText.value;
    if (!text) {
        uni.showToast({ title: "先选一条或写一句烦恼", icon: "none" });
        return;
    }
    if (text.length > WORRY_TEXT_MAX) {
        uni.showToast({ title: `最多写 ${WORRY_TEXT_MAX} 个字`, icon: "none" });
        return;
    }
    const res = addWorry(
        { text, days: selectedDays.value, petKey: lead.key },
        new Date(),
    );
    if (!res.ok) {
        const title = res.reason === "full" ? "柜子满了，先处理一件" : "这件暂时存不进去";
        feedback.value = title;
        uni.showToast({ title, icon: "none" });
        return;
    }
    state.value = res.state;
    selectedPreset.value = "";
    customText.value = "";
    feedback.value = pickLine(SEAL_LINES);
    pulsePet("happy");
    try {
        uni.vibrateShort();
    } catch {
        // 非小程序端无震动，静默
    }
}

// ===== 到期操作：撕掉 / 再存 3 天 =====
const tearingId = ref<string | null>(null);
let tearTimer: ReturnType<typeof setTimeout> | null = null;

function cancelPendingTear() {
    if (tearTimer) {
        clearTimeout(tearTimer);
        tearTimer = null;
    }
    tearingId.value = null;
}

function onTear(item: WorryItem) {
    if (tearingId.value) return;
    if (item.status !== "due") return;
    tearingId.value = item.id;
    const line = pickLine(TEAR_PET_LINES[item.petKey] ?? TEAR_PET_LINES[lead.key]);
    tearTimer = setTimeout(() => {
        tearTimer = null;
        tearingId.value = null;
        const res = tearWorry(item.id, new Date());
        if (!res.ok) return;
        state.value = res.state;
        feedback.value = line;
        pulsePet("happy");
        try {
            uni.vibrateShort();
        } catch {
            // 静默
        }
    }, 420);
}

function onReseal(item: WorryItem) {
    // 同一条目正在「撕掉」的 420ms 动效里点了「再存 3 天」：先取消这次延期撕掉，避免误删刚续期的烦恼
    if (tearingId.value === item.id) cancelPendingTear();
    const res = resealWorry(item.id, new Date());
    if (!res.ok) return;
    state.value = res.state;
    feedback.value = pickLine(RESEAL_PET_LINES[item.petKey] ?? RESEAL_PET_LINES[lead.key]);
    pulsePet("sleep");
    try {
        uni.vibrateShort();
    } catch {
        // 静默
    }
}

// ===== 新手引导 =====
const LOCKER_GUIDE_KEY = "neihao_guide_locker_v1";
const guideInstance = getCurrentInstance();
const guideScope = guideInstance ? guideInstance.proxy : undefined;
const guideVisible = ref(false);
const guideSteps: GuideStep[] = [
    {
        target: ".lk-compose",
        text: "选一条现成的烦恼，或自己写一句；挑好保管天数，交给今天值班的小家伙。",
    },
    {
        target: ".lk-cabinet",
        text: "到期的烦恼会排在最上面；撕掉它，或者再存 3 天。",
    },
];

onMounted(() => {
    nextTick(() => {
        if (hasSeenGuide(LOCKER_GUIDE_KEY)) return;
        guideVisible.value = true;
    });
});

onShow(() => {
    refresh();
});

onBeforeUnmount(() => {
    cancelPendingTear();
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
    title: "我把烦恼交给小家伙保管了",
    path: "/pages/home/index",
}));
</script>

<style>
page {
    background-color: #FFF6EA;
}
</style>

<style scoped>
.lk-page {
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
.lk-body {
    position: relative;
    z-index: 1;
    padding: 24rpx 40rpx 80rpx;
}

/* 值班小家伙 + 话术气泡 */
.lk-pet-row {
    display: flex;
    align-items: flex-end;
    gap: 12rpx;
    margin-bottom: 24rpx;
}
.lk-pet-bubble {
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    padding: 20rpx 22rpx;
    border: 3rpx solid #24201F;
    border-radius: 24rpx;
    background: #FFFDF8;
    box-shadow: 5rpx 5rpx 0 #24201F;
    box-sizing: border-box;
}
.lk-pet-bubble::after {
    content: "";
    position: absolute;
    right: -13rpx;
    bottom: 34rpx;
    width: 22rpx;
    height: 22rpx;
    background: #FFFDF8;
    border-right: 3rpx solid #24201F;
    border-bottom: 3rpx solid #24201F;
    transform: rotate(-45deg);
}
.lk-pet-bubble-text {
    font-size: 26rpx;
    font-weight: 900;
    line-height: 1.4;
    color: #24201F;
    letter-spacing: 1rpx;
}
.lk-pet-bubble-sub {
    font-size: 19rpx;
    color: #8A7560;
    letter-spacing: 1rpx;
}
.lk-pet {
    flex-shrink: 0;
    width: 140rpx;
}

/* 通用卡片头 */
.lk-compose,
.lk-cabinet {
    border: 4rpx solid #24201F;
    border-radius: 28rpx;
    box-shadow: 8rpx 8rpx 0 #24201F;
    background: #FFFDF8;
    padding: 26rpx 24rpx;
    box-sizing: border-box;
}
.lk-compose {
    margin-bottom: 30rpx;
}
.lk-section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12rpx;
    margin-bottom: 18rpx;
}
.lk-section-title {
    font-size: 28rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 2rpx;
}
.lk-section-meta {
    font-size: 20rpx;
    font-weight: 700;
    color: #8A7560;
    letter-spacing: 1rpx;
}

/* 分组 tab */
.lk-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 10rpx;
    margin-bottom: 16rpx;
}
.lk-tab {
    padding: 10rpx 20rpx;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFFDF8;
    color: #24201F;
    font-size: 22rpx;
    font-weight: 800;
    letter-spacing: 1rpx;
    line-height: 1.2;
}
.lk-tab.is-active {
    background: #FFD34E;
    box-shadow: 3rpx 3rpx 0 #24201F;
}
.lk-tab--pressed {
    opacity: 0.75;
    transform: translateY(1rpx);
}

/* 预设烦恼纸条 */
.lk-presets {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
}
.lk-chip {
    max-width: 100%;
    padding: 11rpx 18rpx;
    border: 2rpx solid rgba(36, 32, 31, 0.5);
    border-radius: 16rpx;
    background: #FFF8EC;
    color: #24201F;
    font-size: 22rpx;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: 0.5rpx;
    box-sizing: border-box;
}
.lk-chip.is-active {
    border-color: #24201F;
    background: #FFD34E;
    box-shadow: 3rpx 3rpx 0 #24201F;
    font-weight: 900;
}
.lk-chip--pressed {
    opacity: 0.8;
    transform: translateY(1rpx);
}

/* 自写输入 */
.lk-custom {
    position: relative;
    display: flex;
    align-items: center;
    margin-top: 18rpx;
    padding: 0 16rpx;
    border: 3rpx dashed #24201F;
    border-radius: 18rpx;
    background: #FFF9F0;
    box-sizing: border-box;
}
.lk-input {
    flex: 1;
    min-width: 0;
    height: 76rpx;
    font-size: 24rpx;
    color: #24201F;
    font-weight: 600;
}
.lk-input-ph {
    color: #A69684;
    font-weight: 500;
}
.lk-custom-count {
    flex-shrink: 0;
    font-size: 18rpx;
    color: #8A7560;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
}

/* 保管天数 */
.lk-days-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16rpx;
    margin-top: 20rpx;
}
.lk-days-label {
    font-size: 22rpx;
    font-weight: 800;
    color: #6F645C;
    letter-spacing: 2rpx;
    white-space: nowrap;
}
.lk-days {
    display: flex;
    gap: 12rpx;
    flex: 1;
    justify-content: flex-end;
}
.lk-day {
    flex: 1;
    max-width: 150rpx;
    padding: 12rpx 0;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 16rpx;
    background: #FFFDF8;
    color: #24201F;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
    box-shadow: 3rpx 3rpx 0 #24201F;
}
.lk-day.is-active {
    background: #FFD34E;
}
.lk-day--pressed {
    opacity: 0.8;
    transform: translate(1rpx, 1rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
}

.lk-submit {
    margin-top: 24rpx;
    padding: 22rpx;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    background: #FF6659;
    color: #FFFDF8;
    font-size: 26rpx;
    font-weight: 900;
    letter-spacing: 4rpx;
    box-shadow: 6rpx 6rpx 0 #24201F;
}
.lk-submit--pressed {
    transform: translate(3rpx, 3rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
    opacity: 0.94;
}

/* 柜子列表 */
.lk-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10rpx;
    padding: 46rpx 20rpx 36rpx;
    border: 3rpx dashed rgba(36, 32, 31, 0.35);
    border-radius: 22rpx;
    background: #FFF9F0;
}
.lk-empty-icon {
    width: 96rpx;
    height: 96rpx;
    display: block;
}
.lk-empty-text {
    font-size: 26rpx;
    font-weight: 900;
    color: #24201F;
    letter-spacing: 1rpx;
    text-align: center;
}
.lk-empty-sub {
    font-size: 21rpx;
    color: #8A7560;
    letter-spacing: 1rpx;
    text-align: center;
}

.lk-item {
    margin-top: 18rpx;
    padding: 20rpx 18rpx;
    border: 3rpx solid #24201F;
    border-radius: 22rpx;
    background: #FFF8EC;
    box-shadow: 4rpx 4rpx 0 rgba(36, 32, 31, 0.85);
    transition: transform 0.36s ease, opacity 0.36s ease;
}
.lk-item.is-due {
    background: #FFF1EC;
    box-shadow: 4rpx 4rpx 0 #FF6659;
}
.lk-item.is-tearing {
    transform: translate(14rpx, 18rpx) rotate(4deg) scale(0.96);
    opacity: 0;
    pointer-events: none;
}
.lk-item-top {
    display: flex;
    align-items: flex-start;
    gap: 14rpx;
}
.lk-item-pet {
    flex-shrink: 0;
    width: 60rpx;
    height: 60rpx;
}
.lk-item-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
}
.lk-item-tags {
    display: flex;
    align-items: center;
    gap: 12rpx;
}
.lk-badge {
    padding: 4rpx 14rpx;
    border: 2rpx solid #24201F;
    border-radius: 999rpx;
    background: #FFFDF8;
    font-size: 18rpx;
    font-weight: 900;
    letter-spacing: 1rpx;
    color: #24201F;
    line-height: 1.3;
}
.lk-badge--due {
    background: #FF6659;
    color: #FFFDF8;
}
.lk-item-remain {
    font-size: 20rpx;
    font-weight: 700;
    color: #8A7560;
    letter-spacing: 1rpx;
}
.lk-item.is-due .lk-item-remain {
    color: #FF6659;
    font-weight: 900;
}
.lk-item-text {
    font-size: 27rpx;
    font-weight: 900;
    color: #24201F;
    line-height: 1.4;
    letter-spacing: 0.5rpx;
    word-break: break-all;
}
.lk-item-text.is-due {
    color: #24201F;
    text-decoration: line-through;
    text-decoration-color: rgba(255, 102, 89, 0.85);
    text-decoration-thickness: 4rpx;
}
.lk-item-meta {
    font-size: 19rpx;
    color: #8A7560;
    letter-spacing: 0.5rpx;
}
.lk-item-actions {
    display: flex;
    gap: 14rpx;
    margin-top: 18rpx;
}
.lk-action {
    flex: 1;
    padding: 16rpx 0;
    text-align: center;
    border: 3rpx solid #24201F;
    border-radius: 999rpx;
    font-size: 24rpx;
    font-weight: 900;
    letter-spacing: 2rpx;
    box-shadow: 4rpx 4rpx 0 #24201F;
}
.lk-action--tear {
    background: #FF6659;
    color: #FFFDF8;
}
.lk-action--reseal {
    background: #FFD34E;
    color: #24201F;
}
.lk-action--pressed {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #24201F;
    opacity: 0.94;
}

.lk-footnote {
    display: block;
    margin-top: 34rpx;
    text-align: center;
    font-size: 20rpx;
    color: #A69684;
    letter-spacing: 1rpx;
}

@media (prefers-reduced-motion: reduce) {
    .lk-item {
        transition: none;
    }
}
</style>
