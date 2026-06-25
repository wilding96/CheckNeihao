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
        <view v-if="pageState === 'home'" class="home-area animate-fade">
            <view class="hero-block">
                <view class="hero-eyebrow">
                    <text class="hero-dot"></text>
                    <text>纯娱乐 · 赛博自检</text>
                </view>
                <view class="hero-duo">
                    <view class="hero-duo-lines">
                        <text class="hero-line1">今天又在</text>
                        <text class="hero-line2">烦什么</text>
                    </view>
                    <text class="hero-line-bigq">?</text>
                </view>
            </view>

            <view class="scene-grid">
                <view
                    v-for="(scene, si) in sceneList"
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
                <text>仅供截图发朋友圈使用 · 不构成任何心理诊断</text>
            </view>
        </view>

        <!-- ========== 答题页 ========== -->
        <view v-if="pageState === 'quiz'" class="quiz-area animate-fade">
            <!-- 顶部轻量栏 -->
            <view class="qz-top-bar">
                <text class="qz-back" @click="backToHome">← 返回</text>
                <text class="qz-scene-tag">{{ currentSceneShort }}</text>
                <text class="qz-progress"
                    >{{ currentIndex + 1 }} /
                    {{ currentQuestions.length }}</text
                >
            </view>

            <!-- 轻量进度条 -->
            <view class="qz-progress-line">
                <view
                    class="qz-progress-fill"
                    :style="{ width: progressPercent + '%' }"
                ></view>
            </view>

            <!-- 呼吸进度圆点 -->
            <view class="qz-dots">
                <view
                    v-for="i in currentQuestions.length"
                    :key="i"
                    class="qz-dot"
                    :class="[
                        i - 1 < currentIndex ? 'dot-done' : '',
                        i - 1 === currentIndex ? 'dot-current' : '',
                        i - 1 > currentIndex ? 'dot-pending' : '',
                    ]"
                ></view>
            </view>

            <!-- 题干 + 选项 -->
            <view
                class="qz-block"
                :class="{
                    'slide-out': slideDir === 'left',
                    'slide-in': slideDir === 'right',
                }"
            >
                <!-- 题干区：裸露，无背景框 -->
                <view class="qz-question-zone">
                    <text class="qz-deco-quote">"</text>
                    <text class="qz-question-text">{{
                        currentQuestion.title
                    }}</text>
                </view>

                <!-- 选项卡片 -->
                <view
                    class="qz-options"
                    :class="
                        clickAttempt === 1 && currentTrick === 3
                            ? 'trick-swap'
                            : ''
                    "
                >
                    <view
                        v-for="(opt, idx) in currentQuestion.options"
                        :key="opt.letter"
                        class="qz-option"
                        :class="[
                            selectedOptionIndex === idx ? 'is-selected' : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 1
                                ? 'trick-dangle'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 2
                                ? 'trick-soul'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 4
                                ? 'trick-loading'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 5
                                ? 'trick-flick'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 6
                                ? 'trick-dodge'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 7
                                ? 'trick-shake'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 8
                                ? 'trick-tremble'
                                : '',
                            idx === 0 && clickAttempt === 1 && currentTrick <= 2
                                ? 'shadow-red'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 5
                                ? 'shadow-red'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 6
                                ? 'shadow-red'
                                : '',
                            idx === 0 &&
                            clickAttempt === 1 &&
                            currentTrick === 7
                                ? 'shadow-red'
                                : '',
                        ]"
                        @click="onOptionClick(idx, opt)"
                    >
                        <text class="qz-opt-letter">{{ opt.letter }}</text>
                        <text class="qz-opt-text">{{ opt.label }}</text>
                    </view>
                </view>

                <!-- 情绪反馈条 -->
                <view
                    v-if="systemFeedback"
                    class="qz-feedback"
                    :class="feedbackEmotionClass"
                >
                    <view class="qz-fb-emotion-line"></view>
                    <view class="qz-fb-body">
                        <text class="qz-fb-text">{{ systemFeedback }}</text>
                    </view>
                </view>
            </view>

            <!-- 下一题按钮 -->
            <view
                v-if="showNextArrow"
                class="qz-next-btn"
                @click="goNextQuestion"
            >
                <text class="qz-next-text">{{
                    isLastQuestion ? "查看诊断报告" : "下一题"
                }}</text>
                <text class="qz-next-arrow">→</text>
            </view>
        </view>

        <!-- ========== 结果页 ========== -->
        <view v-if="pageState === 'result'" class="result-area animate-fade">
            <!-- 顶部冷淡标签 -->
            <view class="rs-header">
                <text class="rs-header-left">检测结果</text>
                <text class="rs-header-right">// 仅供参考 · 别太当真</text>
            </view>

            <!-- 分数中央大区 + GQ 平铺单色块 -->
            <view class="rs-score-zone" :class="scoreMoodClass">
                <text class="rs-score-num">{{ displayScore }}</text>
                <text class="rs-score-unit">%</text>
                <text class="rs-score-label">{{ scoreLabel }}</text>
            </view>

            <!-- 判词卡片（纯黑） -->
            <view
                v-if="clearingPhase === 'idle'"
                class="rs-verdict"
                :class="{ 'is-dissolving': clearingPhase === 'shattering' }"
            >
                <text class="rs-verdict-title">{{ verdictTitle }}</text>
                <text class="rs-verdict-text">{{ verdictDesc }}</text>
            </view>

            <!-- 判词消散过渡层 -->
            <view
                v-if="clearingPhase === 'shattering'"
                class="rs-verdict rs-verdict-dissolve"
            >
                <text class="rs-verdict-title">{{ verdictTitle }}</text>
                <text class="rs-verdict-text">{{ verdictDesc }}</text>
            </view>

            <!-- 防火墙交互区 -->
            <view
                v-if="hasPickedAnyA && clearingPhase === 'idle'"
                class="fw-zone"
            >
                <view
                    class="fw-card"
                    :class="{
                        'fw-stage-1': firewallPressing && firewallStage === 1,
                        'fw-stage-2': firewallPressing && firewallStage === 2,
                        'fw-stage-3': firewallPressing && firewallStage === 3,
                    }"
                    @touchstart.prevent="onFirewallTouchStart"
                    @touchmove.prevent
                    @touchend.prevent="onFirewallTouchEnd"
                    @touchcancel.prevent="onFirewallTouchEnd"
                >
                    <text class="fw-label">内耗释放器 · 长按清空 ↓</text>
                    <view class="fw-track">
                        <view
                            class="fw-track-bar"
                            :class="'fw-bar-s' + firewallStage"
                        ></view>
                    </view>
                    <text class="fw-prompt">{{ fwStageText }}</text>
                </view>
            </view>

            <!-- 治愈文本区（防火墙清除后） -->
            <view
                v-if="clearingPhase === 'healing'"
                class="rs-healing"
                @touchstart.stop.prevent
                @touchmove.stop.prevent
                @touchend.stop.prevent
            >
                <view class="rs-healing-emojis">
                    <text class="emoji e-1">🎉</text>
                    <text class="emoji e-2">🎊</text>
                    <text class="emoji e-3">✨</text>
                    <text class="emoji e-4">💥</text>
                    <text class="emoji e-5">🎈</text>
                    <text class="emoji e-6">🌟</text>
                    <text class="emoji e-7">🎆</text>
                    <text class="emoji e-8">🦄</text>
                    <text class="emoji e-9">🔥</text>
                    <text class="emoji e-10">💫</text>
                    <text class="emoji e-11">🍀</text>
                    <text class="emoji e-12">🌻</text>
                    <text class="emoji e-13">🕊️</text>
                    <text class="emoji e-14">🎶</text>
                    <text class="emoji e-15">🍃</text>
                    <text class="emoji e-16">⭐</text>
                    <text class="emoji e-17">💖</text>
                    <text class="emoji e-18">🌈</text>
                </view>
                <text class="rs-healing-text">{{ healingText }}</text>
                <view class="rs-healing-divider"></view>
                <text class="rs-healing-hint"
                    >长按保存平静 · 截图分享给同样需要喘口气的朋友</text
                >
            </view>

            <!-- 底部操作 -->
            <view class="rs-footer">
                <view class="rs-btn rs-btn-back" @click="backToHome"
                    >← 重新选择场景</view
                >
                <view class="rs-btn rs-btn-retry" @click="retryScene"
                    >再测一次</view
                >
            </view>
        </view>
    </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";

interface Option {
    letter: string;
    label: string;
    score: number;
    feedback: string;
}

interface Question {
    title: string;
    options: Option[];
}

interface Scene {
    id: string;
    short: string;
    eyebrow: string;
    name: string;
    tagline: string;
    questions: Question[];
    verdicts: { high: string; mid: string; low: string };
    healing: string;
}

type PageState = "home" | "quiz" | "result";
type ClearingPhase = "idle" | "shattering" | "healing";

// ==================== 题库 ====================
const sceneList: Scene[] = [
    // 1. 职场
    {
        id: "work",
        short: "职场",
        eyebrow: "WORK // 职场",
        name: "职场全责大师",
        tagline: "把不该你操的心，一份一份收回来",
        questions: [
            {
                title: "十二点十分你已经在沙发上午休了，两点半才溜回工位。心跳加速了吗？",
                options: [
                    {
                        letter: "A",
                        label: '一路心跳飙到嗓子眼，脑子里"碰到领导怎么说"的台词过了三遍。虽然走廊里根本没碰到人，但你已经消耗了一整杯咖啡的热量在焦虑上。',
                        score: 30,
                        feedback:
                            "你正在为一场没人观看的独角戏疯狂加班。领导可能压根没发现你不在——他在刷短视频。你的良心在替一个不存在的观众表演。",
                    },
                    {
                        letter: "B",
                        label: "不痛不痒。这是我自己给自己发的隐形加班补贴。工作时间干完了，午休多躺一会儿是对下午效率的合理投资。",
                        score: 10,
                        feedback:
                            '逻辑闭环。你已成功将"溜号"重新定义为"对本司薪酬福利体系的合理预期管理"。这是成年人的自洽。',
                    },
                ],
            },
            {
                title: "还有十五分钟下班，群里领导发了一段含糊不清的需求。手机震了。",
                options: [
                    {
                        letter: "A",
                        label: "秒看，秒开始在大脑里跑 Plan B 到 Plan E。一边骂他话都讲不清楚，一边替他把所有模糊的地方全脑补完了。今晚的脑内会议室，参会人员只有你自己。",
                        score: 30,
                        feedback:
                            "领导早就关掉手机在看电视了。你今晚免费替他开了一场项目会——没有加班费，没有参会记录，纯自愿。",
                    },
                    {
                        letter: "B",
                        label: '不看。明天早上九点准时回一句"收到了我梳理一下"。下班后的时间不是用来替别人梳理需求的，是用来梳理自己的。',
                        score: 8,
                        feedback:
                            '这叫"延迟响应"，不叫"已读不回"。把今晚还给今晚。你不会因为晚回一条消息而失业，但你会因为每条都回而累死。',
                    },
                ],
            },
            {
                title: "周会上轮到你汇报，手头有一半活还拖着。你怎么说？",
                options: [
                    {
                        letter: "A",
                        label: "用长篇铺垫解释背景难度、说明尚在推进中、强调多方协调中——说白了就是在拖时间。从第三句开始全场都在等你总结，只有你自己觉得铺垫得还不够。",
                        score: 25,
                        feedback:
                            '你的"铺垫段落"已经快比正式汇报长了。你的心路历程不是大家想听的——大家只想知道干完了没、什么时候能干完。',
                    },
                    {
                        letter: "B",
                        label: '"本周推进了A和B，C还在等配合，下周重点做D。"说完，不解释不卖惨不铺垫。简洁是对所有人的尊重，包括你自己。',
                        score: 8,
                        feedback:
                            "精准。没有人真的关心你的过程，只关心结果。不解释不是因为不在乎，而是你明白时间比面子贵。",
                    },
                ],
            },
        ],
        verdicts: {
            high: "「高危职场内耗体质 · 建议立即减负」",
            mid: "「间歇性职场操心选手 · 还需修炼」",
            low: "「职场自洽大师 · 已学会把心放回肚子里」",
        },
        healing:
            '从明天开始，下班后不回复任何非紧急工作消息。\n\n你的合同里没写"7×24小时在线客服"。\n\n你是在保护自己的休息权——这不叫摸鱼，这叫对自己负责。',
    },
    // 2. 学校
    {
        id: "school",
        short: "学校",
        eyebrow: "SCHOOL // 学校",
        name: "同辈压力拆解中心",
        tagline: "别人的进度条，不是你的人生KPI，照顾好自己",
        questions: [
            {
                title: "刷到同学的朋友圈——有人拿了offer、有人发了论文、有人在海外定位打卡。你往下滑的手开始变慢了。",
                options: [
                    {
                        letter: "A",
                        label: '心跳变重。脑子里开始自动播放"你看看人家"的弹幕。明明刚才心情还行，现在忽然觉得自己一事无成，连带着对今天的天气都开始不爽了。',
                        score: 30,
                        feedback:
                            '恭喜，你刚刚触发了一次标准的"朋友圈存在主义危机"。朋友圈是别人的人生精选集，不是纪实片。你拿自己的日常花絮去跟别人的预告片比——不是你的问题，是算法。',
                    },
                    {
                        letter: "B",
                        label: "点赞，划走。她过得不错——挺好的。但这和我今天下午要干的事没有半毛钱关系。别人的进度条不参与我的期末评分。",
                        score: 8,
                        feedback:
                            '你的"同辈比较防火墙"运转正常。朋友圈是别人的橱窗，你路过看了一眼，然后继续走自己的路。这个心态值得写在毕业论文致谢里。',
                    },
                ],
            },
            {
                title: "导师在群里发了一段话，你反复读了三遍，试图判断他到底是不是在说你。",
                options: [
                    {
                        letter: "A",
                        label: '开始逐字拆解——"有些同学"是谁？没提名字是不是在给我留面子？要不要主动去解释一下？接下来的两个小时，你在这段文字上运行了一整套情感分析模型。',
                        score: 25,
                        feedback:
                            "你把导师的一条群发消息破译成了加密批评电文。大概率他发完就忘了——他没有密码本，因为本来就没有密码。群消息就是群消息，不是针对你的。",
                    },
                    {
                        letter: "B",
                        label: "读一遍，没点名。没点名就不是说我。关掉对话框，继续写论文。导师的泛指不是留给你的填空题——不要主动对号入座。",
                        score: 8,
                        feedback:
                            '你已经掌握了"泛指豁免权"这一关键认知工具。当一段话没有出现你的名字时，请不要举手说"到"。你的名字不是群发消息的默认收件人。',
                    },
                ],
            },
            {
                title: "深夜图书馆，你旁边那位同学还在学。你已经困到眼皮打架了——你什么时候走？",
                options: [
                    {
                        letter: "A",
                        label: "硬撑着不走。他还在学你有什么资格回去睡？于是一个哈欠接一个哈欠地磨到对方收拾书包，你才如释重负地站起来——好像刚跑完一场没有对手的马拉松。",
                        score: 25,
                        feedback:
                            '你把"比别人早走"翻译成了"不够努力"。但他的效率曲线不参与你的考试排名。你撑的不是学习，是一场没有裁判的意志力选美。',
                    },
                    {
                        letter: "B",
                        label: "合上书，走。效率不是拼谁坐得更久。你已经学了足够多，今晚的睡眠是明天效率的预付款——不是奢侈，是投资。",
                        score: 8,
                        feedback:
                            '你已解锁"按需学习，按需休息"的成年人模式。他的灯亮着，不代表你的灯也需要亮着。你的大脑不是图书馆的24小时自习室。',
                    },
                ],
            },
        ],
        verdicts: {
            high: "「高危同辈焦虑体质 · 建议关闭朋友圈一周」",
            mid: "「间歇性比较综合症 · 时好时坏」",
            low: "「同辈压力绝缘体 · 人生是自己的项目」",
        },
        healing:
            "把朋友圈的红点关掉。真的。\n\n别人的高光时刻不是你的绩效考核。\n\n你正在做的每件事，都在以你自己的节奏往前走着——它不需要和别人对齐。",
    },
    // 3. 家庭
    {
        id: "family",
        short: "家庭",
        eyebrow: "FAMILY // 家庭",
        name: "面子税征收处",
        tagline: "道德绑架退散，你的情绪是限量版",
        questions: [
            {
                title: '家族群里长辈突然 @ 你："做人不能太自私，要多想想这个家。"你的第一反应是？',
                options: [
                    {
                        letter: "A",
                        label: '胃先收紧了。脑子飞速检索"我最近是不是做错了什么"，输入框里打了四行字又全删了，最后发出去一句"我知道了"——然后这口气憋了一整天。',
                        score: 30,
                        feedback:
                            '你正在经历的是一次教科书级别的"道德绑架引起的内脏反应"。那句话的本质是一个诱饵——它没有任何具体内容，但你上钩了。你的身体比大脑先一步做出了应激反应。',
                    },
                    {
                        letter: "B",
                        label: '看了一眼，把手机扣过去。打开微博刷了两条段子，回来回了一个"收到"表情。然后就当这件事没发生——因为没有具体内容的消息，不构成对话。',
                        score: 10,
                        feedback:
                            '教科书级的"冷处理"。她的情绪是她的行李，你不用帮她拎。把自己从"被审判席"上挪走是第一优先级。不回怼、不解释、不接招。',
                    },
                ],
            },
            {
                title: '节假日长辈说"我去看看你外婆"——潜台词是把带娃的活甩给你然后自己回老家透气。你怎么办？',
                options: [
                    {
                        letter: "A",
                        label: '嘴上答应了，心里委屈到要爆炸。气的是她拿"尽孝"当挡箭牌，但你不知道该怎么戳穿。最后一个人扛着怨气过完了整个假期，胃也痛了一个假期。',
                        score: 30,
                        feedback:
                            "每一次不掀牌，都在给你的情绪信用卡累积高利息负债。而且是复利。你答应了这一次，下一次她连借口都省了。沉默不是大度，是分期付款的痛苦。",
                    },
                    {
                        letter: "B",
                        label: '掏出手机，当着她的面帮她在App上预约了一辆去外婆家的车，微笑着说"路上注意安全"。一分钱没多花，一句不好听的话没讲，但主权宣告完成。',
                        score: 5,
                        feedback:
                            "教科书级反制。她没有台阶可借，因为你已经把所有的台阶都亲手搬走了。你不跟她吵——你只是比她更聪明地理解了她的逻辑。",
                    },
                ],
            },
            {
                title: "你爱人在饭桌上被你妈当众数落了。气氛冻得能拧出水。你坐在中间，筷子都不敢动。",
                options: [
                    {
                        letter: "A",
                        label: '第一反应开口打圆场，左右各安抚一句，把错全往自己身上揽。饭吃完胃疼，回家还要被爱人质问"你刚才为什么不帮我说话"——两头不落好。',
                        score: 25,
                        feedback:
                            "你以为自己是润滑油，其实你是两块砂纸中间那块肉。打圆场的人，最后的结局往往是两头都不买账。你的胃疼只有你自己知道——但这本来就不是你该扛的。",
                    },
                    {
                        letter: "B",
                        label: '放下筷子，平静地说："妈，他是成年人了，他的话有他的道理。"然后继续夹菜吃饭，不再解释。不掀桌，不和稀泥，但态度已经到了。',
                        score: 8,
                        feedback:
                            "一句话就够了。不解释、不争论、不替任何人道歉。你站在了该站的位置——你不是裁判，你是队友。这一筷子下去的全是底气，不是妥协。",
                    },
                ],
            },
        ],
        verdicts: {
            high: "「高危家庭内耗体质 · 道德绑架敏感型」",
            mid: "「间歇性面子税纳税户 · 还需减负」",
            low: "「家庭情绪防火墙已开启 · 边界清晰」",
        },
        healing:
            "下一次被道德绑架的时候，试着不接招。\n\n不回怼、不解释、不自证。\n\n你的情绪是限量版——别让它变成别人随手取用的公共物资。",
    },
    // 4. 生活
    {
        id: "life",
        short: "生活",
        eyebrow: "LIFE // 生活",
        name: "微小快乐捕手",
        tagline: "生活给的快乐大多是低保级别的，但确实挺甜的",
        questions: [
            {
                title: "刷到一首好歌想息屏听。一按锁屏歌就停了。评论区说：点暂停、再点播放的瞬间下拉控制栏，手速够快就能黑屏播。你试了。试了几次？",
                options: [
                    {
                        letter: "A",
                        label: '第一次没成，开始烦躁。又试了好几次也没成，越想"这么小的事我都搞不定"就越生气——本来刷歌是为了放松，现在比刷歌之前更焦虑了。',
                        score: 25,
                        feedback:
                            '你把一次手速挑战升级成了"自我能力鉴定考试"。内耗最擅长的事——把一件可有可无的bug操作偷偷翻译成"你看你连这个都搞不定"。下次别上当。',
                    },
                    {
                        letter: "B",
                        label: "第一次没成，咦？调了个角度重来。第二次啪一下，黑屏了、歌还在放。一个人在黑黢黢的屏幕前咧着嘴笑了好几秒——纯开心。没有理由的开心。",
                        score: 5,
                        feedback:
                            '这种"啪一下"是当代成年人最缺的东西：一次确定的、完全靠自己的双手做出来的微小掌控感。它不贵，不体面，不需要发朋友圈——但它是你的。',
                    },
                ],
            },
            {
                title: "歌在黑屏里放着。你脑子里立刻冒出了一句什么？",
                options: [
                    {
                        letter: "A",
                        label: '"我居然为这点事高兴成这样，我的生活是有多无聊啊。"快乐只撑了五秒，就被一阵"我好像只配拥有这种低保快乐"的羞耻感盖过去了。',
                        score: 30,
                        feedback:
                            '你体内有一套"快乐折扣系统"——它会自动给所有低于一定价位的快乐打折。卡bug的开心也是开心，不需要花大钱、不需要有名字、不需要发朋友圈。它成立，因为你觉得它成立。',
                    },
                    {
                        letter: "B",
                        label: "什么都没想。就在黑暗里听完了一整首歌。然后发现在这凭空多出来的几分钟里，胸口好像没有堵得那么厉害了。没有原因，也没有结论——但今天挣来了几分钟。",
                        score: 5,
                        feedback:
                            "这段时间没有任何App记录过，也没有任何人知道。它发生在没人看见的黑暗里，但你知道——那几分钟是今天挣来的。纯粹的、不被打分的快乐是最稀有的。",
                    },
                ],
            },
            {
                title: '碰到一件大事你做不了主，结果遥遥无期。一种"我好像什么都改变不了"的感觉从脚底往上涌。你做了什么？',
                options: [
                    {
                        letter: "A",
                        label: "躺在床上把所有可能的坏结局翻来覆去想了一晚上。越想越清醒，越想越凉，觉得一切都在往最坏的方向加速——而它其实还没有发生。",
                        score: 30,
                        feedback:
                            '你在大脑里跑了一整夜灾难模拟器，而实际上它们全部还没有发生。这就是"预演性内耗"：提前咀嚼还没有到来的痛苦，并且咀嚼了很多遍。每一遍都跟真的一样痛。',
                    },
                    {
                        letter: "B",
                        label: "从床上爬起来，把写字台擦了，然后把三件T恤仔细叠齐。叠得很整齐。低头看了它们三秒钟——好像不是所有的事都失控。今天的不确定性太多，但这三件衣服，至少是确定的。",
                        score: 8,
                        feedback:
                            '这就是"微小的确定感"。当全世界都在随机函数里狂奔的时候，你选择回到自己的手边——哪怕只是叠了一件T恤，也是在告诉自己：我还是可以做一些事情的。',
                    },
                ],
            },
        ],
        verdicts: {
            high: "「高危预演焦虑体质 · 灾难模拟器常驻型」",
            mid: "「间歇性快乐打折选手 · 还需充值」",
            low: "「微小快乐终身会员 · 快乐不分低保高配」",
        },
        healing:
            "今天开始，允许自己为任何小事高兴。\n\nbug操作成功的咧嘴笑、叠好三件衣服的踏实感、在黑暗里听完一首歌——\n\n这些快乐不需要评级，不需要解释。\n\n它们成立，因为你觉得它们成立。",
    },
];

// ===== 状态 =====
const pageState = ref<PageState>("home");
const activeSceneId = ref("");
const currentIndex = ref(0);
const totalScore = ref(0);

// quiz 内部状态
const systemFeedback = ref("");
const selectedOptionIndex = ref<number | null>(null);
const showNextArrow = ref(false);
const slideDir = ref<string>("");
const clickAttempt = ref(0); // 0=none, 1=整蛊拦截, 2=正常选中
const currentTrick = ref(0); // 1‑8 -> 八种整蛊动效
const trickHistory = ref<number[]>([]); // 本场已出过的 trick
const isLocked = ref(false);

// 防火墙状态
const firewallPressing = ref(false);
const firewallDone = ref(false);
const firewallBonus = ref(0);
const firewallStage = ref(0);
const firewallTimer = ref<ReturnType<typeof setTimeout> | null>(null);
const stage1Timer = ref<ReturnType<typeof setTimeout> | null>(null);
const stage2Timer = ref<ReturnType<typeof setTimeout> | null>(null);

// 判词消散阶段
const clearingPhase = ref<ClearingPhase>("idle");

const onSaveScreenshot = () => {
    // 截图功能推荐用原生截屏或 uni-app 插件
    uni.showToast({
        title: "请使用手机截图（电源键+音量键）",
        icon: "none",
        duration: 2000,
    });
};

// ===== 计算属性 =====
const activeScene = computed(() =>
    sceneList.find((s) => s.id === activeSceneId.value),
);
const currentSceneShort = computed(() => activeScene.value?.short ?? "");
const currentQuestions = computed(() => {
    if (activeSceneId.value === "__random__") {
        const all = sceneList.flatMap((s) => s.questions);
        for (let i = all.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [all[i], all[j]] = [all[j], all[i]];
        }
        return all;
    }
    return activeScene.value?.questions ?? [];
});
const currentQuestion = computed(
    () => currentQuestions.value[currentIndex.value],
);
const isLastQuestion = computed(
    () => currentIndex.value >= currentQuestions.value.length - 1,
);
const progressPercent = computed(() => {
    if (currentQuestions.value.length === 0) return 0;
    return (currentIndex.value / currentQuestions.value.length) * 100;
});

const feedbackEmotionClass = computed(() => {
    if (clickAttempt.value === 1) return "fb-fled";
    if (selectedOptionIndex.value === null) return "";
    return selectedOptionIndex.value === 0 ? "fb-high" : "fb-chill";
});

const isIntercepted = computed(
    () => selectedOptionIndex.value === null && systemFeedback.value !== "",
);

const sceneScore = computed(() => {
    if (currentQuestions.value.length === 0) return 0;
    const totalMax = currentQuestions.value.length * 30;
    return Math.round((totalScore.value / totalMax) * 100);
});

const displayScore = computed(() => {
    if (firewallDone.value)
        return Math.min(sceneScore.value + firewallBonus.value, 100);
    return sceneScore.value;
});

const scoreMoodClass = computed(() => {
    const s = sceneScore.value;
    if (s <= 33) return "score-faded";
    if (s <= 66) return "score-neon";
    return "score-fever";
});

const scoreLabel = computed(() => {
    const s = sceneScore.value;
    if (s <= 33) return "内耗 · 低";
    if (s <= 66) return "内耗 · 中";
    return "内耗 · 高";
});

// 判断是否需要释放按钮：只要有一题选了选项A（内耗项）
const hasPickedAnyA = computed(() => totalScore.value > 0);

const verdictTitle = computed(() => {
    const s = sceneScore.value;
    if (s >= 70) return activeScene.value?.verdicts.high ?? "「高危内耗人格」";
    if (s >= 40) return activeScene.value?.verdicts.mid ?? "「间歇性操心体质」";
    return activeScene.value?.verdicts.low ?? "「自我解放大师」";
});

const verdictDesc = computed(() => {
    const s = sceneScore.value;
    if (s >= 70)
        return "你的大脑在免费替所有人跑马拉松。良心的闹钟已经震到整栋楼都听得见了。建议立即执行一次系统性心理断电——停止免费赠送你的注意力和脑力，关掉那些根本不属于你的警报器，把精力还给唯一值得的人：你自己。";
    if (s >= 40)
        return '你间歇性地替全人类操心，但偶尔也能清醒地对自己说"关我什么事"。还需要多刷几遍认知，才能彻底卸载那个名叫"不好意思拒绝"的出厂预装软件。你已经在路上了——方向是对的。';
    return '身体已经很诚实地执行了午休摆烂策略，脑子里的焦虑闹钟也懒得响了。你已经摸到了成年人最舒适的生存状态——不替别人动脑子，只做自己该做的，下班心无挂碍。这很难得。不要觉得这是"不上进"，这叫活得明白。';
});

const healingText = computed(() => {
    return (
        activeScene.value?.healing ??
        "去你的完美主义。今天多摸鱼十分钟，是你应得的系统红利。及格就行，真的。"
    );
});

const fwStageText = computed(() => {
    if (!firewallPressing.value && firewallStage.value === 0)
        return "🔥 按住释放 · 一键清空内耗存量";
    if (firewallStage.value === 1) return "[   ] 扫描高能耗进程中…";
    if (firewallStage.value === 2) return "[>  ] 定位过度负责模块…";
    return "[>>] 即将强制终止 — 保持按压 即将释放!";
});

// ===== 导航 =====
const startScene = (id: string) => {
    activeSceneId.value = id;
    currentIndex.value = 0;
    totalScore.value = 0;
    systemFeedback.value = "";
    selectedOptionIndex.value = null;
    showNextArrow.value = false;
    slideDir.value = "";
    clickAttempt.value = 0;
    currentTrick.value = 0;
    trickHistory.value = [];
    isLocked.value = false;
    pageState.value = "quiz";
};

const backToHome = () => {
    pageState.value = "home";
    totalScore.value = 0;
    activeSceneId.value = "";
    systemFeedback.value = "";
    selectedOptionIndex.value = null;
    showNextArrow.value = false;
};

const retryScene = () => {
    const id = activeSceneId.value;
    startScene(id);
};

const onMixComingSoon = () => {
    uni.showToast({ title: "敬请期待", icon: "none" });
};

// ===== 答题交互 =====
const onOptionClick = (idx: number, opt: Option) => {
    if (isLocked.value) return;

    // 选项 A 首次点击：随机整蛊拦截（8 选 1，禁用 3 题内已出过的）
    if (idx === 0 && clickAttempt.value === 0) {
        clickAttempt.value = 1;
        // 从 1‑8 里排除最近 3 个历史记录
        const pool: number[] = [];
        for (let i = 1; i <= 8; i++) {
            if (!trickHistory.value.includes(i)) pool.push(i);
        }
        // 如果所有都出过了（极罕见），清空历史复位
        if (pool.length === 0) {
            trickHistory.value = [];
            for (let i = 1; i <= 8; i++) pool.push(i);
        }
        const pick = pool[Math.floor(Math.random() * pool.length)];
        currentTrick.value = pick;
        trickHistory.value.push(pick);
        // 只保留最近 3 条，超过的 shift 掉
        while (trickHistory.value.length > 3) trickHistory.value.shift();

        const messages: Record<number, string> = {
            1: "歪了歪了！这边好像不太稳，要不看看别的？当然你要是认准了，再点。",
            2: "魂都飘了，就剩个影子。旁边还有个选项挺踏实的——想换就换，不换接着选。",
            3: "AB 偷偷换了位，要是没看清可就不一定点到哪个了。想好了再下手。",
            4: "加载条卡在99%不动了……另一个选项已经在旁边等半天了。非它不可？再碰一下。",
            5: "弹飞了！这个念头太重扛不住。另一个选项轻巧多了——非要它的话再按。",
            6: "它自己缩到角落去了……旁边那个敞亮大方。还选它？那继续吧。",
            7: "别摇了！它在替你急。别的选项都很淡定。你要坚持的话，再点它一次。",
            8: "卡片抖成这样——别的选项可没动静。不过你说了算，要它就点下去。",
        };
        systemFeedback.value = messages[pick];
        return;
    }

    // 第二次点击：归位 → 正常选中
    if (idx === 0 && clickAttempt.value === 1) {
        clickAttempt.value = 2;
        currentTrick.value = 0;
    }

    // 正常选中
    selectedOptionIndex.value = idx;
    systemFeedback.value = opt.feedback;
    totalScore.value += opt.score;
    isLocked.value = true;

    setTimeout(() => {
        showNextArrow.value = true;
    }, 350);
};

const goNextQuestion = () => {
    slideDir.value = "left";
    setTimeout(() => {
        if (currentIndex.value < currentQuestions.value.length - 1) {
            currentIndex.value++;
            systemFeedback.value = "";
            selectedOptionIndex.value = null;
            showNextArrow.value = false;
            clickAttempt.value = 0;
            currentTrick.value = 0;
            isLocked.value = false;
            slideDir.value = "right";
            setTimeout(() => {
                slideDir.value = "";
            }, 80);
        } else {
            pageState.value = "result";
        }
    }, 200);
};

// ===== 防火墙长按 =====
const onFirewallTouchStart = () => {
    if (firewallDone.value) return;
    firewallPressing.value = true;
    firewallStage.value = 1;

    stage1Timer.value = setTimeout(() => {
        firewallStage.value = 2;
    }, 700);

    stage2Timer.value = setTimeout(() => {
        firewallStage.value = 3;
    }, 1400);

    firewallTimer.value = setTimeout(() => {
        firewallPressing.value = false;
        firewallStage.value = 0;
        firewallDone.value = true;
        firewallBonus.value = 15 + Math.floor(Math.random() * 11);
        // 触发判词消散
        clearingPhase.value = "shattering";
        setTimeout(() => {
            clearingPhase.value = "healing";
        }, 500);
    }, 2000);
};

const onFirewallTouchEnd = () => {
    if (firewallDone.value) return;
    firewallPressing.value = false;
    firewallStage.value = 0;
    if (firewallTimer.value) {
        clearTimeout(firewallTimer.value);
        firewallTimer.value = null;
    }
    if (stage1Timer.value) {
        clearTimeout(stage1Timer.value);
        stage1Timer.value = null;
    }
    if (stage2Timer.value) {
        clearTimeout(stage2Timer.value);
        stage2Timer.value = null;
    }
};

// ===== 监听 =====
watch(pageState, (val) => {
    if (val === "result") {
        firewallBonus.value = 0;
        firewallDone.value = false;
        firewallPressing.value = false;
        firewallStage.value = 0;
        clearingPhase.value = "idle";
    }
});
</script>

<style>
page {
    background-color: #f9f8f6;
}
</style>

<style scoped>
/* ========================================
   GQ 赛博印刷设计系统
   - 暖米白底 #f9f8f6
   - 纯黑细框 2rpx solid #1a1a1a
   - border-radius: 0（彻底方正）
   - box-shadow: 4rpx 4rpx 0 #1a1a1a（精致纸阴影）
   - 极大 padding 呼吸感
   - 字重 900（标题/数字）500（正文）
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

/* ========================================
   答题页
   ======================================== */
.quiz-area {
    display: flex;
    flex-direction: column;
}

/* 顶部栏 */
.qz-top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
}
.qz-back {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
}
.qz-back:active {
    color: #1a1a1a;
}
.qz-scene-tag {
    font-size: 22rpx;
    font-weight: 700;
    color: #999;
    letter-spacing: 3rpx;
}
.qz-progress {
    font-size: 24rpx;
    font-weight: 500;
    color: #999;
    font-family: "Courier New", "Menlo", monospace;
}

/* 轻量进度条 */
.qz-progress-line {
    width: 100%;
    height: 4rpx;
    background: #e8e6e0;
    margin-bottom: 28rpx;
}
.qz-progress-fill {
    height: 100%;
    background: #1a1a1a;
    transition: width 0.35s ease;
}

/* 呼吸进度圆点 */
.qz-dots {
    display: flex;
    gap: 14rpx;
    margin-bottom: 64rpx;
}
.qz-dot {
    width: 10rpx;
    height: 10rpx;
    background: #ddd;
    transition: all 0.3s ease;
}
.qz-dot.dot-done {
    background: #1a1a1a;
}
.qz-dot.dot-pending {
    background: #e0dcd4;
}
.qz-dot.dot-current {
    background: #1a1a1a;
    transform: scale(1.6);
    animation: dotBreathe 1.4s ease-in-out infinite;
}
@keyframes dotBreathe {
    0%,
    100% {
        transform: scale(1.6);
        opacity: 1;
    }
    50% {
        transform: scale(1);
        opacity: 0.35;
    }
}

/* 题目区块 */
.qz-block {
    transition:
        opacity 0.2s ease,
        transform 0.2s ease;
}
.qz-block.slide-out {
    opacity: 0;
    transform: translateX(-20rpx);
}
.qz-block.slide-in {
    opacity: 0;
    transform: translateX(20rpx);
    animation: qzSlideIn 0.25s ease forwards;
}
@keyframes qzSlideIn {
    to {
        opacity: 1;
        transform: translateX(0);
    }
}

/* 题干区 */
.qz-question-zone {
    position: relative;
    margin-bottom: 48rpx;
    padding: 0;
}
.qz-deco-quote {
    position: absolute;
    left: -12rpx;
    top: -36rpx;
    font-size: 160rpx;
    color: #1a1a1a;
    opacity: 0.03;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1;
    pointer-events: none;
}
.qz-question-text {
    font-size: 36rpx;
    font-weight: 700;
    line-height: 1.75;
    color: #1a1a1a;
}

/* 选项卡片 */
.qz-options {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
}

/* --- 卡片底座 --- */
.qz-option {
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    padding: 36rpx 36rpx;
    display: flex;
    align-items: flex-start;
    gap: 24rpx;
    box-shadow: 6rpx 6rpx 0 #1a1a1a;
    transition:
        transform 0.15s ease,
        box-shadow 0.15s ease;
    will-change: transform, box-shadow;
    position: relative;
}
/* 按下：阴影缩减 + 下沉 */
.qz-option:active {
    transform: translate(4rpx, 4rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.qz-option.is-selected {
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
}
.qz-option.is-selected .qz-opt-letter {
    color: #1a1a1a;
}

/* --- 红色阴影（四种整蛊共用） --- */
.qz-option.shadow-red {
    box-shadow: 6rpx 6rpx 0 #ff3b30;
}

/* ===== 创意一：壁画松动垂落 ===== */
.qz-option.trick-dangle {
    transform-origin: left bottom;
    animation: dangleFall 0.8s ease forwards;
}
@keyframes dangleFall {
    0% {
        transform: rotate(0deg);
    }
    20% {
        transform: rotate(-32deg);
    }
    40% {
        transform: rotate(-40deg);
    }
    55% {
        transform: rotate(-34deg);
    }
    70% {
        transform: rotate(-39deg);
    }
    85% {
        transform: rotate(-36deg);
    }
    100% {
        transform: rotate(-37deg);
    }
}

/* ===== 创意二：影子留下，肉身飘走 ===== */
.qz-option.trick-soul {
    animation: soulFly 0.45s ease forwards;
}
@keyframes soulFly {
    0% {
        transform: translateY(0);
    }
    30% {
        transform: translateY(-100rpx);
    }
    50% {
        transform: translateY(-80rpx);
    }
    70% {
        transform: translateY(-88rpx);
    }
    100% {
        transform: translateY(-85rpx);
    }
}

/* ===== 创意三：A/B 位置互换 ===== */
/* 容器 flex-direction: column-reverse 使 A/B 视觉交换 */
.qz-options.trick-swap {
    flex-direction: column-reverse !important;
    transition: none;
}

/* ===== 创意四：读不完的内耗进度 ===== */
.qz-option.trick-loading {
    overflow: hidden;
}
.qz-option.trick-loading::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    width: 99%;
    height: 8rpx;
    background: #ddd;
    border: 2rpx solid #1a1a1a;
    animation: loadStuck 2.6s steps(60) infinite;
}
@keyframes loadStuck {
    0% {
        width: 0%;
        background-color: #ddd;
    }
    25% {
        width: 60%;
        background-color: #ddd;
    }
    40% {
        width: 86%;
        background-color: #ffd4c4;
    }
    50% {
        width: 99%;
        background-color: #ffb3a0;
    }
    60% {
        width: 99.3%;
        background-color: #ff8a70;
    }
    70% {
        width: 99.1%;
        background-color: #ffb3a0;
    }
    80% {
        width: 99.5%;
        background-color: #ff5e3a;
    }
    85% {
        width: 99.8%;
        background-color: #ff3b30;
    }
    90% {
        width: 99.2%;
        background-color: #ff8a70;
    }
    95% {
        width: 99.6%;
        background-color: #ff5e3a;
    }
    100% {
        width: 99.4%;
        background-color: #ff3b30;
    }
}

/* ===== 创意五：弹飞——向外猛弹再归位 ===== */
.qz-option.trick-flick {
    animation: flickOut 0.5s ease forwards;
}
@keyframes flickOut {
    0% {
        transform: translateX(0);
    }
    30% {
        transform: translateX(120rpx);
        opacity: 0.7;
    }
    55% {
        transform: translateX(-60rpx);
        opacity: 0.85;
    }
    75% {
        transform: translateX(20rpx);
    }
    90% {
        transform: translateX(-6rpx);
    }
    100% {
        transform: translateX(0);
    }
}

/* ===== 创意六：躲右下——向右下漂移 ===== */
.qz-option.trick-dodge {
    animation: dodgeCorner 0.5s ease forwards;
}
@keyframes dodgeCorner {
    0% {
        transform: translate(0, 0);
    }
    40% {
        transform: translate(60rpx, 40rpx);
    }
    70% {
        transform: translate(70rpx, 50rpx);
    }
    100% {
        transform: translate(0, 0);
    }
}

/* ===== 创意七：震屏——快速左右横跳 ===== */
.qz-option.trick-shake {
    animation: shakePanic 0.55s ease forwards;
}
@keyframes shakePanic {
    0% {
        transform: translateX(0);
    }
    10% {
        transform: translateX(-20rpx);
    }
    20% {
        transform: translateX(18rpx);
    }
    30% {
        transform: translateX(-16rpx);
    }
    40% {
        transform: translateX(14rpx);
    }
    50% {
        transform: translateX(-12rpx);
    }
    60% {
        transform: translateX(10rpx);
    }
    70% {
        transform: translateX(-8rpx);
    }
    80% {
        transform: translateX(6rpx);
    }
    90% {
        transform: translateX(-4rpx);
    }
    100% {
        transform: translateX(0);
    }
}

/* ===== 创意八：替用户急——细线高频抖动 ===== */
.qz-option.trick-tremble {
    animation: tremble 0.6s ease forwards;
}
@keyframes tremble {
    0% {
        transform: rotate(0deg) scale(1);
    }
    15% {
        transform: rotate(-4deg) scale(1.01);
    }
    30% {
        transform: rotate(4deg) scale(1.01);
    }
    45% {
        transform: rotate(-3deg) scale(1.005);
    }
    60% {
        transform: rotate(3deg) scale(1.005);
    }
    75% {
        transform: rotate(-2deg) scale(1);
    }
    90% {
        transform: rotate(2deg) scale(1);
    }
    100% {
        transform: rotate(0deg) scale(1);
    }
}

.qz-opt-letter {
    font-size: 28rpx;
    font-weight: 900;
    color: #ccc;
    line-height: 1.3;
    flex-shrink: 0;
    min-width: 40rpx;
}
.qz-option.is-selected .qz-opt-letter {
    color: #1a1a1a;
}
.qz-opt-text {
    font-size: 28rpx;
    font-weight: 500;
    line-height: 1.75;
    color: #1a1a1a;
    flex: 1;
}

/* 情绪反馈条 */
.qz-feedback {
    margin-top: 32rpx;
    background-color: #1a1a1a;
    display: flex;
    border-left: 6rpx solid transparent;
}
.qz-feedback.fb-chill {
    border-left-color: #2e8b57;
}
.qz-feedback.fb-high {
    border-left-color: #cc4b37;
}
/* 红色情绪线（整蛊拦截时） */
.qz-feedback.fb-fled {
    border-left-color: #ff3b30;
}
.qz-fb-emotion-line {
    display: none;
}
.qz-fb-body {
    padding: 24rpx 28rpx 24rpx 22rpx;
    display: flex;
    flex-direction: column;
    gap: 12rpx;
    flex: 1;
}
.qz-fb-text {
    font-size: 24rpx;
    font-weight: 500;
    color: #ddd;
    line-height: 1.7;
    letter-spacing: 0.5rpx;
}

/* 下一题按钮 */
.qz-next-btn {
    margin-top: 48rpx;
    padding: 28rpx 36rpx;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12rpx;
    background-color: #ffffff;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    animation:
        nextBtnIn 0.35s ease 0.15s both,
        nextBtnPulse 2s ease 0.5s infinite;
}
.qz-next-btn:active {
    transform: translate(2rpx, 2rpx);
    box-shadow: 2rpx 2rpx 0 #1a1a1a;
    background-color: #1a1a1a;
}
.qz-next-btn:active .qz-next-text,
.qz-next-btn:active .qz-next-arrow {
    color: #f9f8f6;
}
.qz-next-text {
    font-size: 28rpx;
    font-weight: 700;
    color: #1a1a1a;
}
.qz-next-arrow {
    font-size: 28rpx;
    font-weight: 700;
    color: #1a1a1a;
    animation: arrowNudge 0.7s ease-in-out infinite;
}

@keyframes nextBtnIn {
    from {
        opacity: 0;
        transform: translateY(12rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
@keyframes nextBtnPulse {
    0%,
    100% {
        transform: scale(1);
    }
    50% {
        transform: scale(1.02);
    }
}
@keyframes arrowNudge {
    0%,
    100% {
        transform: translateX(0);
    }
    60% {
        transform: translateX(6rpx);
    }
}

/* ========================================
   结果页
   ======================================== */
.result-area {
    display: flex;
    flex-direction: column;
    padding-top: 20rpx;
}

/* 顶部冷淡标签 */
.rs-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 48rpx;
}
.rs-header-left {
    font-size: 20rpx;
    font-weight: 900;
    letter-spacing: 5rpx;
    color: #888;
}
.rs-header-right {
    font-size: 20rpx;
    font-weight: 500;
    color: #bbb;
    letter-spacing: 2rpx;
}

/* 分数中央大区 */
.rs-score-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 56rpx 40rpx 44rpx;
    margin-bottom: 40rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
    position: relative;
    overflow: hidden;
}

/* --- 模式一：褪色 · 疲惫但温柔 --- */
.rs-score-zone.score-faded {
    background: linear-gradient(135deg, #e4e3df, #f0efe9);
}
.rs-score-zone.score-faded .rs-score-num,
.rs-score-zone.score-faded .rs-score-unit,
.rs-score-zone.score-faded .rs-score-label {
    color: #6a6a6a;
    letter-spacing: 6rpx;
}

/* --- 模式二：霓虹 · 压抑/窒息 --- */
.rs-score-zone.score-neon {
    background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a);
    animation: neonBreathe 8s ease-in-out infinite;
}
.rs-score-zone.score-neon .rs-score-num {
    color: #c8c0ff;
    text-shadow:
        3rpx 0 0 #ff00cc,
        -3rpx 0 0 #0066ff;
}
.rs-score-zone.score-neon .rs-score-unit,
.rs-score-zone.score-neon .rs-score-label {
    color: #9999cc;
}
/* 霓虹呼吸动画 */
@keyframes neonBreathe {
    0%,
    100% {
        background: linear-gradient(180deg, #1a1a3e, #2a0a4e, #3e0a2a);
    }
    50% {
        background: linear-gradient(180deg, #12122e, #220a40, #480a30);
    }
}

/* --- 模式三：焦躁 · 焦虑/崩溃 --- */
.rs-score-zone.score-fever {
    background: radial-gradient(
        ellipse at center,
        #5a1608 0%,
        #3a0e05 40%,
        #0a0100 100%
    );
    animation: feverShake 0.15s ease infinite alternate;
}
@keyframes feverShake {
    0% {
        transform: translate(0, 0);
    }
    20% {
        transform: translate(-2rpx, 1rpx);
    }
    40% {
        transform: translate(2rpx, -1rpx);
    }
    60% {
        transform: translate(-1rpx, -1rpx);
    }
    80% {
        transform: translate(1rpx, 1rpx);
    }
    100% {
        transform: translate(0, 0);
    }
}
.rs-score-zone.score-fever .rs-score-num {
    color: #ff9980;
    text-shadow:
        4rpx 4rpx 0 rgba(255, 30, 0, 0.4),
        -2rpx -2rpx 0 rgba(255, 60, 0, 0.3);
}
.rs-score-zone.score-fever .rs-score-unit,
.rs-score-zone.score-fever .rs-score-label {
    color: #cc6a5a;
}
.rs-score-num {
    font-size: 120rpx;
    font-weight: 900;
    line-height: 1;
    letter-spacing: -4rpx;
}
.rs-score-unit {
    font-size: 32rpx;
    font-weight: 700;
    margin-top: 4rpx;
}
.rs-score-label {
    font-size: 22rpx;
    font-weight: 500;
    margin-top: 20rpx;
    letter-spacing: 3rpx;
}

/* 判词卡片（纯黑） */
.rs-verdict {
    background: #1a1a1a;
    padding: 44rpx 40rpx;
    margin-bottom: 36rpx;
    border: 2rpx solid #1a1a1a;
    box-shadow: 4rpx 4rpx 0 #1a1a1a;
}
.rs-verdict-title {
    font-size: 28rpx;
    font-weight: 700;
    color: #f9f8f6;
    display: block;
    margin-bottom: 20rpx;
    text-align: center;
    letter-spacing: 2rpx;
}
.rs-verdict-text {
    font-size: 24rpx;
    line-height: 1.9;
    color: #aaa;
    text-align: justify;
    font-weight: 500;
}

/* 判词消散动效 */
.rs-verdict-dissolve {
    animation: verdictDissolve 0.5s ease forwards;
}
@keyframes verdictDissolve {
    0% {
        opacity: 1;
        filter: blur(0);
        transform: translateY(0) scale(1);
    }
    30% {
        opacity: 0.7;
        filter: blur(2rpx);
    }
    60% {
        opacity: 0.3;
        filter: blur(6rpx);
        transform: translateY(8rpx) scale(0.98);
    }
    100% {
        opacity: 0;
        filter: blur(12rpx);
        transform: translateY(16rpx) scale(0.94);
    }
}

/* ===== 防火墙 ===== */
.fw-zone {
    margin-bottom: 28rpx;
}

.fw-card {
    background: linear-gradient(135deg, #ffffff 0%, #fdf5f3 50%, #fff 100%);
    border: 2rpx solid #cc4b37;
    padding: 32rpx 36rpx 28rpx;
    position: relative;
    overflow: hidden;
    box-shadow:
        4rpx 4rpx 0 #cc4b37,
        0 0 0 0 rgba(204, 75, 55, 0);
    animation: fwIdleGlow 2.4s ease-in-out infinite;
}
@keyframes fwIdleGlow {
    0%,
    100% {
        box-shadow:
            4rpx 4rpx 0 #cc4b37,
            0 0 0 0 rgba(204, 75, 55, 0);
    }
    50% {
        box-shadow:
            4rpx 4rpx 0 #cc4b37,
            0 0 28rpx 8rpx rgba(204, 75, 55, 0.18);
    }
}

.fw-label {
    font-size: 26rpx;
    font-weight: 900;
    color: #cc4b37;
    letter-spacing: 6rpx;
    display: block;
    margin-bottom: 16rpx;
    text-align: center;
}

/* 进度 track */
.fw-track {
    height: 22rpx;
    background: #f0e8e6;
    margin-bottom: 16rpx;
    border: 1rpx solid #d4c8c4;
}
.fw-track-bar {
    height: 100%;
    width: 100%;
    background: linear-gradient(90deg, #ff6b5b, #cc4b37);
    transition: transform 0.25s ease;
}

/* 按压各阶段 */
.fw-stage-1 {
    border-color: #cc4b37;
}
.fw-stage-1 .fw-track-bar {
    animation: fwShrink1 0.7s ease forwards;
}
@keyframes fwShrink1 {
    from {
        transform: scaleX(1);
    }
    to {
        transform: scaleX(0.7);
    }
}

.fw-stage-2 {
    border-color: #cc4b37;
}
.fw-stage-2 .fw-track-bar {
    animation: fwShrink2 0.35s ease forwards;
    transform: scaleX(0.7);
}
@keyframes fwShrink2 {
    from {
        transform: scaleX(0.7);
    }
    to {
        transform: scaleX(0.45);
    }
}

.fw-stage-3 {
    border-color: #a83122;
    animation: fwPulse 0.5s ease infinite alternate;
}
@keyframes fwPulse {
    from {
        opacity: 1;
    }
    to {
        opacity: 0.75;
    }
}
.fw-stage-3 .fw-track-bar {
    background: #a83122;
    transform: scaleX(0.3);
}

.fw-prompt {
    font-size: 22rpx;
    color: #999;
    text-align: center;
    display: block;
    font-family: "Courier New", "Menlo", "Consolas", monospace;
    letter-spacing: 1rpx;
    transition: color 0.2s;
}
.fw-stage-1 .fw-prompt {
    color: #aa6b5b;
}
.fw-stage-2 .fw-prompt {
    color: #cc4b37;
}
.fw-stage-3 .fw-prompt {
    color: #a83122;
    animation: promptBlink 0.4s ease infinite alternate;
}
@keyframes promptBlink {
    from {
        opacity: 1;
    }
    to {
        opacity: 0.35;
    }
}

/* 治愈文本区 */
.rs-healing {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 60rpx 40rpx 60rpx;
    animation: healFadeIn 0.8s ease 0.1s both;
    position: relative;
    overflow: visible;
}
@keyframes healFadeIn {
    from {
        opacity: 0;
        transform: translateY(24rpx);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* emoji 超级爆裂 · 三波连炸 · 弹跳旋转飞出 */
.rs-healing-emojis {
    position: absolute;
    top: 30rpx;
    left: 50%;
    width: 0;
    height: 0;
    pointer-events: none;
    z-index: 2;
}
.emoji {
    position: absolute;
    opacity: 0;
}

/* 第一波：中心大号疯狂炸开 (e1-e8) */
.e-1 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0s;
    font-size: 72rpx;
    left: -10rpx;
    --dx: 0rpx;
    --dy: -260rpx;
}
.e-2 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.04s;
    font-size: 60rpx;
    left: -50rpx;
    --dx: -80rpx;
    --dy: -210rpx;
}
.e-3 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.08s;
    font-size: 68rpx;
    left: 40rpx;
    --dx: 80rpx;
    --dy: -230rpx;
}
.e-4 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.03s;
    font-size: 80rpx;
    left: 80rpx;
    --dx: 160rpx;
    --dy: -150rpx;
}
.e-5 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.07s;
    font-size: 56rpx;
    left: 120rpx;
    --dx: 220rpx;
    --dy: -60rpx;
}
.e-6 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.05s;
    font-size: 64rpx;
    left: -80rpx;
    --dx: -180rpx;
    --dy: -170rpx;
}
.e-7 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.1s;
    font-size: 58rpx;
    left: -120rpx;
    --dx: -210rpx;
    --dy: -80rpx;
}
.e-8 {
    animation: emojiBlast1 1.6s cubic-bezier(0, 0.7, 0.2, 1) forwards;
    animation-delay: 0.02s;
    font-size: 76rpx;
    left: -30rpx;
    --dx: -50rpx;
    --dy: -280rpx;
}

/* 第二波：中号横扫 + 大旋转 (e9-e13) */
.e-9 {
    animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards;
    animation-delay: 0.25s;
    font-size: 52rpx;
    left: 60rpx;
    --dx: 150rpx;
    --dy: -30rpx;
}
.e-10 {
    animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards;
    animation-delay: 0.28s;
    font-size: 48rpx;
    left: -70rpx;
    --dx: -160rpx;
    --dy: 40rpx;
}
.e-11 {
    animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards;
    animation-delay: 0.22s;
    font-size: 56rpx;
    left: 10rpx;
    --dx: 30rpx;
    --dy: 220rpx;
}
.e-12 {
    animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards;
    animation-delay: 0.32s;
    font-size: 50rpx;
    left: 130rpx;
    --dx: 200rpx;
    --dy: 60rpx;
}
.e-13 {
    animation: emojiBlast2 1.6s cubic-bezier(0.1, 0.6, 0.2, 1) forwards;
    animation-delay: 0.26s;
    font-size: 54rpx;
    left: -130rpx;
    --dx: -220rpx;
    --dy: 0rpx;
}

/* 第三波：小号散弹飘落 (e14-e18) */
.e-14 {
    animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards;
    animation-delay: 0.52s;
    font-size: 44rpx;
    left: 30rpx;
    --dx: 110rpx;
    --dy: 200rpx;
}
.e-15 {
    animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards;
    animation-delay: 0.58s;
    font-size: 40rpx;
    left: -40rpx;
    --dx: -120rpx;
    --dy: 170rpx;
}
.e-16 {
    animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards;
    animation-delay: 0.5s;
    font-size: 48rpx;
    left: 100rpx;
    --dx: 150rpx;
    --dy: 150rpx;
}
.e-17 {
    animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards;
    animation-delay: 0.62s;
    font-size: 38rpx;
    left: -100rpx;
    --dx: -150rpx;
    --dy: 130rpx;
}
.e-18 {
    animation: emojiBlast3 2s cubic-bezier(0.2, 0.5, 0.3, 0.9) forwards;
    animation-delay: 0.65s;
    font-size: 42rpx;
    left: 0rpx;
    --dx: 0rpx;
    --dy: -200rpx;
}

/* 第一波动效：原地弹跳放大 → 猛炸飞出 + 高速旋转 */
@keyframes emojiBlast1 {
    0% {
        opacity: 0;
        transform: translate(0, 0) scale(0) rotate(0deg);
    }
    12% {
        opacity: 1;
        transform: translate(0, 0) scale(2.5) rotate(20deg);
    }
    28% {
        opacity: 1;
        transform: translate(0, 0) scale(1.6) rotate(80deg);
    }
    45% {
        opacity: 1;
        transform: translate(calc(var(--dx) * 0.35), calc(var(--dy) * 0.35))
            scale(1.8) rotate(220deg);
    }
    70% {
        opacity: 0.8;
        transform: translate(calc(var(--dx) * 0.75), calc(var(--dy) * 0.75))
            scale(1.1) rotate(400deg);
    }
    90% {
        opacity: 0.35;
        transform: translate(calc(var(--dx) * 0.95), calc(var(--dy) * 0.95))
            scale(0.5) rotate(520deg);
    }
    100% {
        opacity: 0;
        transform: translate(var(--dx), var(--dy)) scale(0.15) rotate(580deg);
    }
}

/* 第二波动效：横扫弹出 + 疯狂翻转 */
@keyframes emojiBlast2 {
    0% {
        opacity: 0;
        transform: translate(0, 0) scale(0.1) rotate(-30deg);
    }
    18% {
        opacity: 1;
        transform: translate(calc(var(--dx) * 0.15), calc(var(--dy) * 0.15))
            scale(2) rotate(60deg);
    }
    45% {
        opacity: 1;
        transform: translate(calc(var(--dx) * 0.55), calc(var(--dy) * 0.55))
            scale(1.5) rotate(260deg);
    }
    75% {
        opacity: 0.6;
        transform: translate(calc(var(--dx) * 0.85), calc(var(--dy) * 0.85))
            scale(0.7) rotate(420deg);
    }
    100% {
        opacity: 0;
        transform: translate(var(--dx), var(--dy)) scale(0.1) rotate(520deg);
    }
}

/* 第三波动效：弹跳散落 + 摇摆飘荡 */
@keyframes emojiBlast3 {
    0% {
        opacity: 0;
        transform: translate(0, 20rpx) scale(0);
    }
    10% {
        opacity: 1;
        transform: translate(calc(var(--dx) * 0.05), calc(var(--dy) * 0.05))
            scale(1.5);
    }
    30% {
        opacity: 0.95;
        transform: translate(calc(var(--dx) * 0.3), calc(var(--dy) * 0.3))
            scale(1.2) rotate(50deg);
    }
    55% {
        opacity: 0.7;
        transform: translate(calc(var(--dx) * 0.6), calc(var(--dy) * 0.6))
            scale(0.9) rotate(140deg);
    }
    80% {
        opacity: 0.35;
        transform: translate(calc(var(--dx) * 0.85), calc(var(--dy) * 0.85))
            scale(0.5) rotate(200deg);
    }
    100% {
        opacity: 0;
        transform: translate(var(--dx), var(--dy)) scale(0.1) rotate(260deg);
    }
}

.rs-healing-text {
    font-size: 32rpx;
    font-weight: 700;
    color: #1a1a1a;
    line-height: 2;
    text-align: center;
    white-space: pre-line;
}
.rs-healing-divider {
    width: 48rpx;
    height: 2rpx;
    background: #1a1a1a;
    margin: 48rpx 0 28rpx;
    opacity: 0.12;
}
.rs-healing-hint {
    font-size: 20rpx;
    color: #bbb;
    font-weight: 500;
    text-align: center;
    letter-spacing: 1rpx;
}

/* ===== 结果页底部 ===== */
.rs-footer {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
    margin-top: 40rpx;
    padding-bottom: 40rpx;
}
.rs-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 28rpx;
    font-size: 26rpx;
    font-weight: 700;
}
.rs-btn-back {
    background: #1a1a1a;
    color: #f9f8f6;
    letter-spacing: 2rpx;
}
.rs-btn-back:active {
    opacity: 0.7;
}
.rs-btn-retry {
    background: transparent;
    color: #999;
    border: 2rpx solid transparent;
}
.rs-btn-retry:active {
    opacity: 0.5;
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
