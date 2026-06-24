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
        <text class="hero-line1">今天又在</text>
        <text class="hero-line2">操心别人的</text>
        <text class="hero-line3">哪门子事</text>
      </view>

      <view class="scene-grid">
        <!-- 职场 -->
        <view class="scene-card card-scene" :class="'scene-' + sceneList[0].id" @click="startScene(sceneList[0].id)">
          <view class="card-texture"></view>
          <text class="card-bg-num">01</text>
          <view class="card-body">
            <view class="card-eyebrow">职场 · WORK</view>
            <text class="card-name">{{ '职场全责大师' }}</text>
            <text class="card-tagline">下班前看到的最后一句话，决定了今晚睡不睡得着</text>
          </view>
          <view class="card-arrow">{{ '>' }}</view>
        </view>

        <!-- 家庭 -->
        <view class="scene-card card-scene" :class="'scene-' + sceneList[1].id" @click="startScene(sceneList[1].id)">
          <view class="card-texture"></view>
          <text class="card-bg-num">02</text>
          <view class="card-body">
            <view class="card-eyebrow">生活 · FAMILY</view>
            <text class="card-name">面子税征收处</text>
            <text class="card-tagline">不是在过节，是在过关</text>
          </view>
          <view class="card-arrow">{{ '>' }}</view>
        </view>

        <!-- 亲子 -->
        <view class="scene-card card-scene" :class="'scene-' + sceneList[2].id" @click="startScene(sceneList[2].id)">
          <view class="card-texture"></view>
          <text class="card-bg-num">03</text>
          <view class="card-body">
            <view class="card-eyebrow">亲子 · PARENTING</view>
            <text class="card-name">完美爸妈焦虑症</text>
            <text class="card-tagline">及格就行，真的。</text>
          </view>
          <view class="card-arrow">{{ '>' }}</view>
        </view>

        <!-- 自我 -->
        <view class="scene-card card-scene" :class="'scene-' + sceneList[3].id" @click="startScene(sceneList[3].id)">
          <view class="card-texture"></view>
          <text class="card-bg-num">04</text>
          <view class="card-body">
            <view class="card-eyebrow">自我 · SELF</view>
            <text class="card-name">微小快乐捕手</text>
            <text class="card-tagline">生活给的快乐大多是低保级别的，但确实挺甜的</text>
          </view>
          <view class="card-arrow">{{ '>' }}</view>
        </view>
      </view>

      <view class="random-strip" @click="startRandom">
        <text class="random-star">*</text>
        <text class="random-label">随机抽查 · 12 道命题混合出题</text>
        <text class="random-arrow">{{ '>' }}</text>
      </view>

      <view class="home-footnote">
        <text>仅供截图发朋友圈使用 · 不构成任何心理诊断</text>
      </view>
    </view>

    <!-- ========== 答题 ========== -->
    <view v-if="pageState === 'quiz'" class="quiz-area">
      <!-- 顶部栏 -->
      <view class="quiz-top-bar" :class="'boder-' + activeSceneId">
        <text class="quiz-back" @click="backToHome">{{ '<' }} 返回</text>
        <view class="quiz-scene-tag" :class="'tag-' + activeSceneId">{{ currentSceneShort }}</view>
        <text class="quiz-progress">{{ currentIndex + 1 }}/{{ currentQuestions.length }}</text>
      </view>

      <!-- 进度圆点 -->
      <view class="progress-dots">
        <view
          v-for="dotIdx in dotCount"
          :key="dotIdx"
          class="dot"
          :class="[
            dotIdx - 1 < currentIndex ? 'dot-done' : '',
            dotIdx - 1 === currentIndex ? 'dot-current' : '',
            dotIdx - 1 > currentIndex ? 'dot-pending' : '',
            dotIdx - 1 === currentIndex ? 'dot-' + activeSceneId : '',
          ]"
        ></view>
      </view>

      <!-- 题目 + 选项 -->
      <view class="question-block" :class="{ 'slide-out': slideDir === 'left', 'slide-in': slideDir === 'right' }">
        <view class="question-container">
          <view class="title-main">
            <text class="quote-mark">"</text>
            <text class="title-text">{{ currentQuestion.title }}</text>
          </view>
        </view>

        <view class="options-container">
          <view
            v-for="(opt, idx) in currentQuestion.options"
            :key="opt.label"
            class="gq-option-card"
            :class="[
              idx === 0 && moveCount > 0 && moveCount < 3 ? 'flash-danger' : '',
              idx === 0 && moveCount >= 3 && selectedOptionIndex !== idx ? 'option-hit' : '',
              selectedOptionIndex === idx ? 'option-selected' : '',
              selectedOptionIndex === idx ? 'opt-' + activeSceneId : '',
              feedbackMode === 1 && selectedOptionIndex === idx && idx !== 0 ? 'opt-faded' : '',
              feedbackMode === 2 && selectedOptionIndex === idx && idx !== 0 ? 'opt-neon' : '',
              feedbackMode === 3 && selectedOptionIndex === idx && idx !== 0 ? 'opt-fever' : '',
            ]"
            :style="idx === 0 ? optionAStyle : ''"
            @click="onOptionClick(idx, opt)"
          >
            <view class="option-index">0{{ idx + 1 }}</view>
            <text class="option-text">{{ opt.label }}</text>
            <view v-if="selectedOptionIndex === idx" class="option-check" :class="'check-' + activeSceneId"></view>
          </view>
        </view>

        <!-- 反馈 -->
        <view v-if="systemFeedback" class="gq-toast-bar"
          :class="[
            feedbackMode === 1 ? 'toast-faded' : '',
            feedbackMode === 2 ? 'toast-neon' : '',
            feedbackMode === 3 ? 'toast-fever' : '',
          ]"
        >
          <view class="toast-indicator" :class="'toast-' + activeSceneId"></view>
          <text class="toast-content">{{ systemFeedback }}</text>
        </view>
      </view>

      <!-- 下一题箭头 -->
      <view
        v-if="showNextArrow"
        class="next-arrow"
        :class="'arrow-' + activeSceneId"
        @click="goNextQuestion"
      >
        <text class="next-label">{{ isLastQuestion ? '查看结果' : '下一题' }}</text>
        <text class="next-icon">{{ '>' }}</text>
      </view>
    </view>

    <!-- ========== 结果 ========== -->
    <view v-if="pageState === 'result'" class="result-area animate-fade">
      <!-- 顶标 -->
      <view class="rs-top">
        <text class="rs-tag">DIAGNOSIS REPORT</text>
        <view class="rs-scene" :class="'tag-' + activeSceneId">{{ '#' }} {{ currentSceneShort }}</view>
      </view>

      <!-- 分数区：数字 + 横条 -->
      <view class="rs-score-block">
        <view class="rs-score-row">
          <text class="rs-number">{{ firewallDone ? finalScore : sceneScore }}</text>
          <text class="rs-percent">%</text>
        </view>
        <text class="rs-label">{{ sceneResultLabel }}</text>
        <!-- 横条进度 -->
        <view class="rs-bar-wrap">
          <view
            class="rs-bar-fill"
            :class="'rs-bar-' + activeSceneId"
            :style="{ width: (firewallDone ? finalScore : sceneScore) + '%' }"
          ></view>
        </view>
      </view>

      <!-- 判词 -->
      <view class="rs-verdict">
        <text class="rs-verdict-title">{{ verdictTitle }}</text>
        <text class="rs-verdict-desc">{{ verdictDesc }}</text>
      </view>

      <!-- 防火墙区域 - 用容器固定，防止释放后 touchend 穿透 -->
      <view v-if="sceneScore >= 60" class="fw-zone" @touchend="onFirewallTouchEnd" @touchcancel="onFirewallTouchEnd">
        <view
          v-show="!firewallDone"
          class="fw-card"
          :class="{
            'fw-stage1': firewallPressing && firewallStage === 1,
            'fw-stage2': firewallPressing && firewallStage === 2,
            'fw-stage3': firewallPressing && firewallStage === 3,
          }"
          @touchstart="onFirewallTouchStart"
        >
          <view class="fw-label">交互</view>
          <view class="fw-track">
            <view class="fw-bar" :class="{
              'fw-bar-hot': !firewallPressing,
              'fw-bar-stage1': firewallStage === 1,
              'fw-bar-stage2': firewallStage === 2,
              'fw-bar-stage3': firewallStage === 3,
            }"></view>
          </view>
          <view class="fw-prompt-wrap">
            <text class="fw-prompt" :class="{ 'fw-prompt-flash': firewallStage === 3 }">{{ fwStageText }}</text>
          </view>
          <view v-if="firewallPressing" class="fw-particles">
            <view class="fw-particle" v-for="n in 6" :key="n" :class="'fw-p' + n"></view>
          </view>
        </view>

        <!-- 释放完成 -->
        <view v-show="firewallDone" class="fw-done-block">
          <view class="fw-done-line1">
            <text class="fw-done-tag">[ SUCCESS ]</text>
          </view>
          <text class="fw-done-msg">{{ firewallSuccessMsg }}</text>
          <view class="fw-done-meta">
            <text class="fw-done-action">此操作判定为理智成人状态</text>
            <text class="fw-done-score">自洽分 +{{ firewallBonus }}%</text>
          </view>
        </view>
      </view>

      <!-- 底部按钮区 - 加宽间隔防误触 -->
      <view class="rs-footer">
        <view class="rs-footer-spacer"></view>
        <view class="rs-btn rs-btn-back" @click="backToHome"><text>{{ '<' }} 重新选择场景</text></view>
        <view class="rs-btn rs-btn-retry" @click="retryScene"><text>再测一次</text></view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

interface Option {
  label: string
  score: number
  feedback: string
}

interface Question {
  title: string
  options: Option[]
}

interface Scene {
  id: string
  short: string
  name: string
  tagline: string
  questions: Question[]
}

type PageState = 'home' | 'quiz' | 'result'

// ==================== 题库 ====================
const sceneList: Scene[] = [
  {
    id: 'work', short: '职场',
    name: '职场全责大师',
    tagline: '下班前看到的最后一句话，决定了今晚睡不睡得着',
    questions: [
      {
        title: '十二点十分你已经躺在家里的沙发上了，两点半才溜回工位。良心会痛吗？',
        options: [
          { label: '痛。一路走一路心跳加速，生怕走廊里碰见领导，连"出去办事了"的台词都在脑子里过了三遍，虽然根本就没有出门。', score: 30, feedback: '警报！你的良心正在为一场没人看的独角戏疯狂加班。领导可能压根没发现你不在——他在刷短视频。' },
          { label: '不痛。这算我自己给自己发的一笔隐形加班补贴。上班时间干完，下班多一分钟都不送。', score: 10, feedback: '逻辑无懈可击。你已成功将"溜号"重新定义为"对本司薪酬福利体系的合理预期管理"。' },
        ],
      },
      {
        title: '还有十五分钟下班。群里领导发了一段含糊不清的需求。手机震了。你看了吗？',
        options: [
          { label: '秒看，秒开始脑子里翻 Plan B 到 Plan E，一边骂他话都讲不清楚，一边替他把所有模糊的地方全脑补完了。', score: 30, feedback: '你今晚脑子里开的这场项目会，参会人员只有你自己。领导早就关掉手机在看电视了。你的脑力劳动是免费的，你知道吗？' },
          { label: '不看，当没看见。明天早上九点准时回一句"收到了我梳理一下"，今晚先把今晚还给自己。', score: 8, feedback: '完美。这叫"延迟响应"，不叫"已读不回"。下班后的时间不是用来替别人梳理需求的，是用来梳理自己的。' },
        ],
      },
      {
        title: '周会上轮到你汇报，手头有一半的活还拖着。你怎么说？',
        options: [
          { label: '用长篇铺垫解释背景难度、说明尚在推进中、强调多方协调中——说白了就是在拖时间，心里慌得不行但也确实没辙。', score: 25, feedback: '你的"铺垫段落"已经快比正式汇报长了，全场人心里都清楚——从第三句开始就在等你总结。下次试试直接念进度，别念心路历程。' },
          { label: '"本周推进了 A 和 B，C 还在等配合，下周重点做 D。"说完了，不解释不卖惨不铺垫。', score: 8, feedback: '可以。没有人真的关心你的过程，大家只想知道"干完了没、什么时候能干完、要不要我来扛"。简洁是对所有人的尊重，包括你。' },
        ],
      },
    ],
  },
  {
    id: 'family', short: '生活',
    name: '面子税征收处',
    tagline: '不是在过节，是在过关',
    questions: [
      {
        title: '家庭群里长辈突然 @ 你："做人不能太自私，要多想想这个家。"你看到这句话的第一感受是？',
        options: [
          { label: '胃先收紧了。脑子飞速检索"我最近是不是做错了什么"，输入框里打了四行字又全删了，最后发出去一句"我知道了"。', score: 30, feedback: '你正在经历的是一次教科书级别的"道德绑架引起的内脏反应"。那句话的本质就是一个诱饵——它没有任何具体内容，但你上钩了。' },
          { label: '看了一眼，把手机扣过去，打开微博刷了两条段子，回来回了一个"收到"表情。然后就当这件事没发生。', score: 10, feedback: '教科书级的"冷处理"。她的情绪是她的行李，你不用帮她拎。把自己从"被审判席"上挪走是第一优先级。' },
        ],
      },
      {
        title: '节假日长辈说"我去看看外婆"，潜台词是把带娃的活甩给你然后自己回老家透气。你怎么做？',
        options: [
          { label: '嘴上答应了，心里委屈到要爆炸。气的是她拿"尽孝"当挡箭牌，但你又不知道该怎么戳穿，最后一个人扛着怨气过完整个假期。', score: 30, feedback: '每一次不掀牌，都在给你的情绪信用卡累积高利息负债。而且是复利。你答应了这一次，下一次她连借口都省了。' },
          { label: '掏出手机，当着她的面叫了一辆顺风车，目的地输入她老家地址，微笑着说"妈，帮您约好了，路上注意安全"。', score: 5, feedback: '教科书级反击。你一分钱没多花，一句不好听的话没讲，但主权宣告完成。她没台阶可借，因为你已经把所有的台阶都亲手搬走了。' },
        ],
      },
      {
        title: '你爱人在饭桌上被你妈当众数落了。气氛冻得能拧出水。你坐在二人中间，筷子都不敢动。',
        options: [
          { label: '第一反应开口打圆场，左右各安抚一句，把错全往自己身上揽。饭吃完胃疼，回家还要被爱人质问"你刚才为什么不帮我说话"。', score: 25, feedback: '你以为自己是润滑油，其实你是两块砂纸中间那块肉。打圆场的人，最后的结局往往是两头都不买账——而且你胃疼只有你自己知道。' },
          { label: '放下筷子，平静说："妈，他是成年人了，他的话有他的道理。"然后继续夹菜吃饭，不再解释。', score: 8, feedback: '给你鼓掌。你没有掀桌子，也没有和稀泥。有时候一句话就够了——不解释、不争论、不替任何人道歉，但态度已经在了。' },
        ],
      },
    ],
  },
  {
    id: 'parent', short: '亲子',
    name: '完美爸妈焦虑症',
    tagline: '及格就行，真的',
    questions: [
      {
        title: '深夜两点，娃哭得撕心裂肺，你抱着她在客厅转圈。你脑子里有个声音在循环，它说的是什么？',
        options: [
          { label: '"我是不是根本不适合当爸妈。"困到灵魂出窍还在审判自己，越困越觉得自己不够好，越焦虑越清醒，凌晨三点的客厅变成了自我批判的法庭。', score: 25, feedback: '完美主义这颗种子，从你决定"绝对不要成为自己父母那样"的那天就已经埋下了。此刻它在深夜两点开着审判庭——陪审团是你自己，法官是你自己，罪犯也是你自己。' },
          { label: '"没事的，正常的。今晚的目标不是哄睡，是撑到天亮不崩溃。"甚至打开手机拍了一段娃嚎啕大哭的视频，打算等她长大了嘲笑她。', score: 8, feedback: '你已经自发安装了"降低预期"的核心补丁——今晚的目标只是撑过去。任何超过"不崩溃"的要求都是给自己加的戏，删掉就好。' },
        ],
      },
      {
        title: '体检报告有个指标偏低，医生说"观察看看，问题不大"。晚上娃都睡了，你却还在醒着——在干什么？',
        options: [
          { label: '一页一页刷小红书，把所有类似情况的帖子全看了，越看越觉得"这个症状我家也有"——凌晨三点，你脑子里已经排出了七八种可怕的诊断。', score: 30, feedback: '医生说的是"没啥大事"，你的算法推荐在第三页变成了"罕见但可能"。一个模糊的"观察"，被你的搜索行为自动翻译成了"最坏情况预警"。放下手机，今晚的焦虑到此为止。' },
          { label: '信医生的。第二天在桌子角上贴了个便签："医生说观察。没说有问题。别给自己加戏。"然后该干嘛干嘛。', score: 10, feedback: '这便签就是你给自己安装的最强防焦虑补丁。写下来比反复想有用一百倍，因为写在纸上的字是不会在下滑刷新中变成别的样子的。' },
        ],
      },
      {
        title: '你队友的带娃方式和你完全是两个世界。你看他一副"糊弄学十级选手"的样子，但娃居然没哭欸。你怎么做？',
        options: [
          { label: '走过去，嘴上说"我来吧我来吧"，心里已经翻了一个完整的白眼。累到崩溃但还是忍不了他的"不标准操作"，仿佛全世界只有你的方式才对。', score: 25, feedback: '你已经在不知不觉中把自己活成了"带娃唯一指定品牌"。你不是不信他，你是不信除了你之外的任何人。每次"我来吧"，都是把自己进一步推向了没有援军的孤岛。' },
          { label: '转身进另一个房间，戴上耳机。只要不出危险不哭不闹，一种带法跟另一种带法之间没有对错，只是口味不一样。', score: 5, feedback: '这就是"分工育儿"的精髓——每个人都用自己的节奏来，只要不出事，别管他手上的动作跟你的是不是一致。把自己从"唯一负责人"的位置上解放出来，真的很轻松。' },
        ],
      },
    ],
  },
  {
    id: 'bug', short: '自我',
    name: '微小快乐捕手',
    tagline: '生活给的快乐大多是低保级别的，但确实挺甜的',
    questions: [
      {
        title: '刷到一首好歌想息屏听。一按锁屏歌就停了。评论区说：点暂停、再点播放的瞬间下拉控制栏，手速够快就能黑屏播。你试了。试了几次？',
        options: [
          { label: '第一次没成，开始烦躁。又试了好几次也没成，越想"这么小的事我都搞不定"就越生气——本来刷歌是为了放松，现在更烦了。', score: 25, feedback: '你把一次手速挑战不知不觉升级成了"自我能力鉴定"。这就是内耗最擅长的事——把一件可有可无的bug操作，偷偷翻译成"你看你连这个都搞不定"。下次别上当。' },
          { label: '第一次没成，咦？调了个角度重来。第二次啪一下，黑屏了、歌还在放。一个人在黑黢黢的屏幕前咧着嘴笑了好几秒。纯开心。', score: 5, feedback: '这种"啪一下"就是当代成年人最缺的东西：一次确定的、完全靠自己双手做出来的微小掌控。你赢了屏幕上一小块黑暗。它不贵，但它是你的。' },
        ],
      },
      {
        title: '歌在黑屏里放着。你脑子里立刻冒出了一句什么？',
        options: [
          { label: '"我居然为这点事高兴成这样，我的生活是有多无聊啊。"快乐只撑了五秒，被一阵"我好像只配拥有这种低保快乐"的羞耻感盖过去了。', score: 30, feedback: '你体内有一套"快乐折扣系统"，它不允许任何低于一定价位的快乐进入。卡bug的开心也是开心。不需要花大钱、不需要有名字、不需要发朋友圈。它成立，因为你觉得它成立。' },
          { label: '什么都没想。就在黑暗里听完了一整首歌。然后发现在这凭空多出来的几分钟里，胸口好像没有那么堵了。', score: 5, feedback: '这段时间没有任何App记录过，也没有任何人知道。它就是单纯的、一小块的平静。发生在没人看见的黑暗里，但你知道——那几分钟是今天挣来的。' },
        ],
      },
      {
        title: '碰到一件大事，你做不了主，结果遥遥无期。一种巨大的"我好像什么都改变不了"的感觉从脚底往上涌。这时候你做了什么？',
        options: [
          { label: '躺在床上把所有可能的坏结局翻来覆去想了一晚上，越想越清醒，越想越凉，觉得一切都在往最坏的方向加速。', score: 30, feedback: '你在大脑里跑了一整夜灾难模拟器，而实际上它们全部还没有发生。这是"预演性内耗"：提前咀嚼还没有到来的痛苦，并且咀嚼了很多遍。' },
          { label: '从床上爬起来，把写字台擦了，然后把三件T恤仔细叠齐。叠得很整齐。低头看了它们三秒钟，忽然觉得，好像也不是所有的事都失控。', score: 8, feedback: '这就是寻找"微小的确定感"。当全世界都在随机函数里狂奔的时候，你选择回到自己的手边——哪怕只是叠了一件T恤，也是在告诉自己：我还是可以做一些事情的。今天的不确定性太多，但这三件衣服，至少是确定的。' },
        ],
      },
    ],
  },
]

// ===== 状态 =====
const pageState = ref<PageState>('home')
const activeSceneId = ref('')
const currentIndex = ref(0)
const totalScore = ref(0)
const systemFeedback = ref('')
const moveCount = ref(0)
const selectedOptionIndex = ref<number | null>(null)
const showNextArrow = ref(false)
const slideDir = ref<string>('')
const optionAStyle = ref('')
const feedbackMode = ref(0) // 0=default, 1=faded, 2=neon, 3=fever
const aClickCount = ref(0) // tracks total A-option interactions (dodge + select), capped at 3
const firewallPressing = ref(false)
const firewallDone = ref(false)
const firewallBonus = ref(0)
const firewallStage = ref(0) // 0=idle, 1=light, 2=medium, 3=intense
const firewallTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const stage1Timer = ref<ReturnType<typeof setTimeout> | null>(null)
const stage2Timer = ref<ReturnType<typeof setTimeout> | null>(null)

const activeScene = computed(() => sceneList.find((s) => s.id === activeSceneId.value))
const currentSceneName = computed(() => activeScene.value?.name ?? '')
const currentSceneShort = computed(() => activeScene.value?.short ?? '')
const currentQuestions = computed(() => {
  if (activeSceneId.value === '__random__') {
    const all = sceneList.flatMap((s) => s.questions)
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[all[i], all[j]] = [all[j], all[i]]
    }
    return all
  }
  return activeScene.value?.questions ?? []
})
const currentQuestion = computed(() => currentQuestions.value[currentIndex.value])
const dotCount = computed(() => currentQuestions.value.length)
const isLastQuestion = computed(() => currentIndex.value >= currentQuestions.value.length - 1)

const sceneScore = computed(() => {
  if (currentQuestions.value.length === 0) return 0
  const totalMax = currentQuestions.value.length * 30
  return Math.round((totalScore.value / totalMax) * 100)
})

const sceneResultLabel = computed(() => {
  const s = sceneScore.value
  if (s >= 70) return '内耗浓度偏高'
  if (s >= 40) return '内耗浓度中等'
  return '内耗浓度较低'
})

const verdictTitle = computed(() => {
  const s = sceneScore.value
  if (s >= 70) return '「高危内耗人格 · 建议立即重启」'
  if (s >= 40) return '「间歇性操心体质 · 还需再修炼」'
  return '「坦诚从心 · 已练成自我解放大师」'
})

const verdictDesc = computed(() => {
  const s = sceneScore.value
  if (s >= 70) return '你的大脑在免费替所有人跑马拉松，良心的提醒已经震到邻居都不敢说。建议立即停下来——停止免费赠送你的注意力和脑力，关掉那些根本不属于你的闹钟，把精力还给自己。'
  if (s >= 40) return '你间歇性地替全人类操心，但偶尔也能清醒地对自己说"关我什么事"。还需要多刷几遍人生，才能彻底卸载那个名叫"不好意思拒绝"的出厂设置。'
  return '身体已经很诚实地执行了午休摆烂，脑子里的良心闹钟也懒得响了。你已经摸索到了成年人最舒适的生存状态——不替别人动脑子，只干自己该干的活，下班后心无挂碍。这很难得。'
})

const finalScore = computed(() => {
  return Math.min(sceneScore.value + firewallBonus.value, 100)
})

// ===== 导航 =====
const startScene = (id: string) => {
  activeSceneId.value = id
  currentIndex.value = 0
  totalScore.value = 0
  systemFeedback.value = ''
  moveCount.value = 0
  selectedOptionIndex.value = null
  showNextArrow.value = false
  optionAStyle.value = ''
  slideDir.value = ''
  feedbackMode.value = 0
  aClickCount.value = 0
  pageState.value = 'quiz'
}

const startRandom = () => startScene('__random__')

const backToHome = () => {
  pageState.value = 'home'
  currentIndex.value = 0
  totalScore.value = 0
  systemFeedback.value = ''
  moveCount.value = 0
  selectedOptionIndex.value = null
  showNextArrow.value = false
  optionAStyle.value = ''
  activeSceneId.value = ''
  feedbackMode.value = 0
  aClickCount.value = 0
}

const retryScene = () => {
  const id = activeSceneId.value
  startScene(id)
}

// ===== 防火墙长按交互 =====
const firewallSuccessMsg = computed(() => {
  switch (activeSceneId.value) {
    case 'work': return '成功拒绝替领导动脑子，主频已冷却，认知盈余未流失。'
    case 'family': return '已断开道德绑架连接，情绪带宽回收完毕，主权防火墙已上线。'
    case 'parent': return '完美主义主进程已终止，及格线模式已激活，焦虑线程已释放。'
    case 'bug': return '自我审判回路已熔断，微小快乐权限已恢复，低压模式已启用。'
    default: return '高能耗进程已终止，心理防火墙已重建，认知资源已释放。'
  }
})

const fwStageText = computed(() => {
  if (!firewallPressing.value && firewallStage.value === 0) return '单指长按该区域，执行强行断电 / 节能释放'
  if (firewallStage.value === 1) return '[   ] 正在检测高压进程…'
  if (firewallStage.value === 2) return '[>  ] 定位过度负责模块中…'
  return '[>> ] 即将执行强制终止 — 请保持按压'
})

const onFirewallTouchStart = () => {
  if (firewallDone.value) return
  firewallPressing.value = true
  firewallStage.value = 1

  stage1Timer.value = setTimeout(() => {
    firewallStage.value = 2
  }, 700)

  stage2Timer.value = setTimeout(() => {
    firewallStage.value = 3
  }, 1400)

  firewallTimer.value = setTimeout(() => {
    firewallPressing.value = false
    firewallStage.value = 0
    firewallDone.value = true
    firewallBonus.value = 15 + Math.floor(Math.random() * 11)
  }, 2000)
}

const onFirewallTouchEnd = () => {
  if (firewallDone.value) return
  firewallPressing.value = false
  firewallStage.value = 0
  if (firewallTimer.value) { clearTimeout(firewallTimer.value); firewallTimer.value = null }
  if (stage1Timer.value) { clearTimeout(stage1Timer.value); stage1Timer.value = null }
  if (stage2Timer.value) { clearTimeout(stage2Timer.value); stage2Timer.value = null }
}

// ===== 答题 =====
const onOptionClick = (idx: number, opt: Option) => {
  // 已经选了题就不能再点
  if (showNextArrow.value) return

  // 闪避
  if (idx === 0) {
    if (moveCount.value < 3) {
      moveCount.value++
      aClickCount.value++
      feedbackMode.value = aClickCount.value
      const d = moveCount.value * 50
      const angle = Math.random() * Math.PI * 2
      const dx = Math.round(Math.cos(angle) * d)
      const dy = Math.round(Math.sin(angle) * d)
      optionAStyle.value = `transform: translate(${dx}px, ${dy}px); transition: all 0.25s cubic-bezier(0.25, 1, 0.5, 1);`
      if (aClickCount.value === 1) {
        systemFeedback.value = '系统检测到过度操心倾向…正在降温处理。'
      } else if (aClickCount.value === 2) {
        systemFeedback.value = '等等，你真的想好了吗？这个选项不会让你更好受的。'
      } else {
        systemFeedback.value = '最后一回了。你确定要把这个担子揽到自己身上？'
      }
      return
    }
    optionAStyle.value = 'transform: translate(0, 0); transition: all 0.35s ease;'
    aClickCount.value = 3
    feedbackMode.value = 3
  }

  // 选中
  selectedOptionIndex.value = idx
  systemFeedback.value = opt.feedback
  totalScore.value += opt.score
  moveCount.value = 99
  if (idx !== 0) feedbackMode.value = 0

  // 显示下一题箭头
  setTimeout(() => {
    showNextArrow.value = true
  }, 400)
}

const goNextQuestion = () => {
  slideDir.value = 'left'

  setTimeout(() => {
    if (currentIndex.value < currentQuestions.value.length - 1) {
      currentIndex.value++
      systemFeedback.value = ''
      moveCount.value = 0
      selectedOptionIndex.value = null
      showNextArrow.value = false
      optionAStyle.value = ''
      feedbackMode.value = 0
      aClickCount.value = 0
      slideDir.value = 'right'

      // 下一次动画复位
      setTimeout(() => {
        slideDir.value = ''
      }, 50)
    } else {
      pageState.value = 'result'
    }
  }, 250)
}

watch(pageState, (val) => {
  if (val === 'result') {
    firewallBonus.value = 0
    firewallDone.value = false
    firewallPressing.value = false
  }
})

watch(firewallDone, (done) => {
  // 已在模板中用 finalScore 响应式更新分数和横条宽度
})

</script>

<style>
page {
  background-color: #f9f8f6;
}
</style>

<style scoped>
/* ===== 容器 ===== */
.gq-container {
  padding: 40rpx 48rpx 80rpx;
  background-color: #f9f8f6;
  min-height: 100vh;
  color: #1a1a1a;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ===== 品牌头 ===== */
.gq-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  border-bottom: 4rpx solid #1a1a1a;
  padding-bottom: 20rpx;
  margin-bottom: 60rpx;
}
.brand-title { font-size: 52rpx; font-weight: 900; letter-spacing: 6rpx; line-height: 1; }
.brand-sub { font-size: 22rpx; color: #7a7a7a; font-weight: bold; margin-top: 8rpx; display: block; }
.tag-badge { background-color: #1a1a1a; color: #f9f8f6; font-size: 22rpx; padding: 8rpx 16rpx; font-weight: bold; letter-spacing: 2rpx; flex-shrink: 0; }

/* ===== 首页 ===== */
.home-area { display: flex; flex-direction: column; }
.hero-block { margin-bottom: 56rpx; }
.hero-eyebrow { display: flex; align-items: center; gap: 12rpx; margin-bottom: 28rpx; font-size: 22rpx; color: #999999; font-weight: bold; letter-spacing: 3rpx; }
.hero-dot { width: 10rpx; height: 10rpx; background-color: #ff3b30; flex-shrink: 0; }
.hero-line1 { font-size: 68rpx; font-weight: 900; color: #111111; display: block; line-height: 1.2; }
.hero-line2 { font-size: 68rpx; font-weight: 900; color: #cccccc; display: block; line-height: 1.2; }
.hero-line3 { font-size: 68rpx; font-weight: 900; color: #111111; display: block; line-height: 1.2; }

/* ===== 场景卡片 ===== */
.scene-grid { display: flex; flex-direction: column; gap: 20rpx; margin-bottom: 32rpx; }

.card-scene {
  position: relative;
  overflow: hidden;
  border: none;
  padding: 44rpx 40rpx 52rpx;
}
.card-scene:active { transform: scale(0.985); }

.card-texture {
  position: absolute; inset: 0;
  background-image: repeating-linear-gradient(45deg, transparent, transparent 6rpx, rgba(0,0,0,0.015) 6rpx, rgba(0,0,0,0.015) 7rpx);
  pointer-events: none;
}

.card-bg-num {
  position: absolute; right: 12rpx; bottom: -24rpx;
  font-size: 220rpx; font-weight: 900; color: #111111; opacity: 0.04; line-height: 1; pointer-events: none;
}

.card-body { position: relative; z-index: 1; }
.card-eyebrow { font-size: 20rpx; font-weight: bold; opacity: 0.35; letter-spacing: 3rpx; margin-bottom: 20rpx; }
.card-name { font-size: 56rpx; font-weight: 900; color: #1a1a1a; display: block; margin-bottom: 16rpx; line-height: 1.15; }
.card-tagline { font-size: 26rpx; display: block; line-height: 1.6; }

.card-arrow {
  position: absolute; right: 36rpx; top: 50%; transform: translateY(-50%);
  font-size: 52rpx; font-weight: 200; color: #1a1a1a; opacity: 0.18; z-index: 1;
}

.scene-work { background: linear-gradient(135deg, #e3eaf4 0%, #d8e1ee 40%, #e6edf5 100%); }
.scene-work .card-eyebrow { color: #3b5998; }
.scene-work .card-tagline { color: #4a5568; }
.scene-work:active { background: linear-gradient(135deg, #d2dce8 0%, #c8d4e2 100%); }

.scene-family { background: linear-gradient(180deg, #fbeae4 0%, #f6d8ce 100%); }
.scene-family .card-eyebrow { color: #cc4b37; }
.scene-family .card-tagline { color: #6b3a28; }
.scene-family:active { background: linear-gradient(180deg, #f4d8cd 0%, #edc8b8 100%); }

.scene-parent { background: linear-gradient(180deg, #faf3d8 0%, #f5e8b8 100%); }
.scene-parent .card-eyebrow { color: #b8960c; }
.scene-parent .card-tagline { color: #6b5a20; }
.scene-parent:active { background: linear-gradient(180deg, #f5ebc0 0%, #edda90 100%); }

.scene-bug { background: linear-gradient(135deg, #e6f7ef 0%, #d2f0e2 100%); }
.scene-bug .card-eyebrow { color: #2e8b57; }
.scene-bug .card-tagline { color: #3b6b52; }
.scene-bug:active { background: linear-gradient(135deg, #d2eddc 0%, #bce6ce 100%); }

/* ===== 随机条 ===== */
.random-strip {
  background-color: #1a1a1a; padding: 34rpx 40rpx; display: flex; align-items: center; gap: 16rpx; margin-top: 4rpx;
}
.random-star { font-size: 44rpx; color: #ffffff; font-weight: 900; flex-shrink: 0; }
.random-label { font-size: 28rpx; color: #aaaaaa; flex: 1; font-weight: bold; }
.random-arrow { font-size: 40rpx; color: #ffffff; opacity: 0.35; flex-shrink: 0; }
.random-strip:active { opacity: 0.85; }

.home-footnote { margin-top: 52rpx; font-size: 20rpx; color: #bbbbbb; text-align: center; line-height: 1.6; }

/* ===== 答题顶部 ===== */
.quiz-area { display: flex; flex-direction: column; }
.quiz-top-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 36rpx; padding-bottom: 20rpx; border-bottom: 2rpx solid #1a1a1a; }
.boder-work { border-bottom-color: #3b5998; }
.boder-family { border-bottom-color: #cc4b37; }
.boder-parent { border-bottom-color: #b8960c; }
.boder-bug { border-bottom-color: #2e8b57; }
.boder-__random__ { border-bottom-color: #6b46c1; }

.quiz-back { font-size: 24rpx; font-weight: bold; color: #7a7a7a; }
.quiz-back:active { color: #ff3b30; }

.quiz-scene-tag { font-size: 22rpx; font-weight: bold; }
.tag-work { color: #3b5998; }
.tag-family { color: #cc4b37; }
.tag-parent { color: #b8960c; }
.tag-bug { color: #2e8b57; }
.tag-__random__ { color: #6b46c1; }

.quiz-progress { font-size: 24rpx; font-weight: bold; color: #7a7a7a; }

/* ===== 进度圆点 ===== */
.progress-dots {
  display: flex; gap: 12rpx; margin-bottom: 48rpx; align-items: center;
}
.dot {
  width: 16rpx; height: 16rpx; border-radius: 50%;
  transition: all 0.3s ease;
}
.dot-done {
  background-color: #1a1a1a;
}
.dot-pending {
  background-color: #e5e7eb;
}
.dot-current {
  width: 24rpx; height: 24rpx;
  transform: scale(1);
  animation: dotPulse 1.2s ease infinite;
}
@keyframes dotPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}
.dot-work { background-color: #3b5998; }
.dot-family { background-color: #cc4b37; }
.dot-parent { background-color: #b8960c; }
.dot-bug { background-color: #2e8b57; }
.dot-__random__ { background-color: #6b46c1; }

/* ===== 题目切换动画 ===== */
.question-block {
  transition: all 0.25s ease;
}
.slide-out {
  opacity: 0;
  transform: translateX(-30rpx);
}
.slide-in {
  opacity: 0;
  transform: translateX(30rpx);
  animation: slideIn 0.3s ease forwards;
}
@keyframes slideIn {
  to { opacity: 1; transform: translateX(0); }
}

.question-container { margin-bottom: 56rpx; }
.title-main { position: relative; }
.quote-mark { position: absolute; left: -28rpx; top: -20rpx; font-size: 72rpx; color: rgba(0,0,0,0.05); font-family: Georgia, 'Times New Roman', serif; line-height: 1; }
.title-text { font-size: 38rpx; font-weight: 700; line-height: 1.65; color: #111111; }

/* ===== 选项 ===== */
.options-container { display: flex; flex-direction: column; gap: 24rpx; }

.gq-option-card {
  background-color: #ffffff;
  border: 2rpx solid #1a1a1a;
  padding: 28rpx 32rpx;
  display: flex;
  align-items: flex-start;
  box-shadow: 6rpx 6rpx 0 #1a1a1a;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}
.gq-option-card:active {
  background-color: #1a1a1a;
  color: #f9f8f6;
}

.option-index { font-size: 26rpx; font-weight: 900; margin-right: 18rpx; margin-top: 6rpx; border-bottom: 2rpx solid #1a1a1a; line-height: 1; flex-shrink: 0; }
.gq-option-card:active .option-index { border-color: #f9f8f6; color: #f9f8f6; }
.option-text { font-size: 28rpx; font-weight: 500; line-height: 1.7; flex: 1; }
.gq-option-card:active .option-text { color: #f9f8f6; }

/* 选中态 */
.option-selected {
  position: relative;
}
.opt-work.option-selected {
  border-color: #3b5998;
  box-shadow: 6rpx 6rpx 0 #3b5998;
  background-color: #f8faff;
}
.opt-family.option-selected {
  border-color: #cc4b37;
  box-shadow: 6rpx 6rpx 0 #cc4b37;
  background-color: #fef8f5;
}
.opt-parent.option-selected {
  border-color: #b8960c;
  box-shadow: 6rpx 6rpx 0 #b8960c;
  background-color: #fffdf5;
}
.opt-bug.option-selected {
  border-color: #2e8b57;
  box-shadow: 6rpx 6rpx 0 #2e8b57;
  background-color: #f5fdf8;
}
.opt-__random__.option-selected {
  border-color: #6b46c1;
  box-shadow: 6rpx 6rpx 0 #6b46c1;
  background-color: #faf8ff;
}

/* 对号 */
.option-check {
  position: absolute;
  right: 20rpx;
  top: 50%;
  transform: translateY(-50%);
  width: 24rpx;
  height: 24rpx;
  border-radius: 50%;
}
.check-work { background-color: #3b5998; }
.check-family { background-color: #cc4b37; }
.check-parent { background-color: #b8960c; }
.check-bug { background-color: #2e8b57; }
.check-__random__ { background-color: #6b46c1; }

.option-check::after {
  content: '';
  position: absolute;
  left: 7rpx; top: 3rpx;
  width: 8rpx; height: 13rpx;
  border: solid #ffffff;
  border-width: 0 3rpx 3rpx 0;
  transform: rotate(45deg);
}

.flash-danger {
  border-color: #ff3b30 !important;
  box-shadow: 6rpx 6rpx 0 #ff3b30 !important;
}
.option-hit {
  background-color: #1a1a1a;
  color: #f9f8f6;
}
.option-hit .option-index { border-color: #f9f8f6; color: #f9f8f6; }
.option-hit .option-text { color: #f9f8f6; }

/* ===== 反馈 ===== */
.gq-toast-bar {
  margin-top: 40rpx;
  background-color: #1a1a1a;
  color: #ffffff;
  padding: 24rpx 28rpx;
  display: flex;
  align-items: center;
  box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.1);
}
.toast-indicator { width: 8rpx; height: 32rpx; margin-right: 20rpx; flex-shrink: 0; background-color: #ff3b30; }
.toast-work { background-color: #3b5998; }
.toast-family { background-color: #cc4b37; }
.toast-parent { background-color: #b8960c; }
.toast-bug { background-color: #2e8b57; }
.toast-__random__ { background-color: #6b46c1; }
.toast-content { font-size: 26rpx; font-weight: bold; letter-spacing: 0.5rpx; line-height: 1.5; }

/* ===== 反馈模式 ===== */
/* 褪色模式 */
.toast-faded {
  background: linear-gradient(135deg, #e4e3df 0%, #f0efe9 100%);
  color: #6a6a6a;
  letter-spacing: 2rpx;
}
.toast-faded .toast-indicator { background-color: #8a8a8a !important; }
.toast-faded .toast-content { color: #6a6a6a; }

/* 霓虹模式 */
.toast-neon {
  background: linear-gradient(135deg, #050a1f 0%, #2a0845 50%, #640d5f 100%);
  animation: bgBreath 8s ease infinite;
  color: #e0e7ff;
  box-shadow: 0 0 40rpx rgba(100, 13, 95, 0.4), 0 8rpx 24rpx rgba(0,0,0,0.3);
}
.toast-neon .toast-indicator { background-color: #7c8aff !important; box-shadow: 0 0 12rpx #7c8aff; }
.toast-neon .toast-content {
  color: #e0e7ff;
  text-shadow: 2px 0 #ff3366, -2px 0 #3366ff;
}
@keyframes bgBreath {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}
.toast-neon { background-size: 200% 200%; }

/* 焦躁模式 */
.toast-fever {
  background: radial-gradient(ellipse at center, #3a0e05 0%, #0a0100 100%);
  color: #d69887;
  box-shadow: 0 0 60rpx rgba(255, 30, 0, 0.25), inset 0 0 40rpx rgba(255, 0, 0, 0.08);
}
.toast-fever .toast-indicator { background-color: #ff3b30 !important; box-shadow: 0 0 16rpx #ff3b30; }
.toast-fever .toast-content {
  color: #d69887;
  text-shadow: 2px 0 4rpx rgba(255, 60, 30, 0.4);
  animation: feverShake 0.15s ease infinite alternate;
}
@keyframes feverShake {
  0% { transform: translateX(0); }
  25% { transform: translateX(-2rpx); }
  75% { transform: translateX(2rpx); }
  100% { transform: translateX(0); }
}

/* 选项非A选中态反馈增强 */
.opt-faded { opacity: 0.7; }
.opt-neon {
  border-color: #7c8aff !important;
  box-shadow: 0 0 20rpx rgba(100, 13, 95, 0.3), 6rpx 6rpx 0 #2a0845 !important;
}
.opt-fever {
  border-color: #ff3b30 !important;
  box-shadow: 0 0 24rpx rgba(255, 30, 0, 0.3), 6rpx 6rpx 0 #3a0e05 !important;
}

/* ===== 下一题箭头 ===== */
.next-arrow {
  margin-top: 40rpx;
  padding: 28rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12rpx;
  background-color: #ffffff;
  border: 2rpx solid #1a1a1a;
  box-shadow: 6rpx 6rpx 0 #1a1a1a;
  cursor: pointer;
  transition: all 0.15s ease;
}
.next-arrow:active {
  transform: translate(3rpx, 3rpx);
  box-shadow: 3rpx 3rpx 0 #1a1a1a;
}

.next-label {
  font-size: 28rpx;
  font-weight: bold;
}
.next-icon {
  font-size: 36rpx;
  font-weight: bold;
  animation: arrowBounce 1s ease infinite;
}
@keyframes arrowBounce {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(8rpx); }
}

.arrow-work .next-label, .arrow-work .next-icon { color: #3b5998; }
.arrow-family .next-label, .arrow-family .next-icon { color: #cc4b37; }
.arrow-parent .next-label, .arrow-parent .next-icon { color: #b8960c; }
.arrow-bug .next-label, .arrow-bug .next-icon { color: #2e8b57; }
.arrow-__random__ .next-label, .arrow-__random__ .next-icon { color: #6b46c1; }

/* ===== 结果页 ===== */
.result-area {
  display: flex;
  flex-direction: column;
  padding-top: 20rpx;
}

/* ---- 顶标 ---- */
.rs-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 48rpx;
}
.rs-tag {
  font-size: 20rpx;
  font-weight: 900;
  letter-spacing: 5rpx;
  color: #888888;
}
.rs-scene {
  font-size: 22rpx;
  font-weight: bold;
}

/* ---- 分数区 ---- */
.rs-score-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 36rpx 0 32rpx;
  margin-bottom: 32rpx;
  border-top: 1rpx solid rgba(0,0,0,0.08);
  border-bottom: 1rpx solid rgba(0,0,0,0.08);
}
.rs-score-row {
  display: flex;
  align-items: baseline;
  gap: 6rpx;
  margin-bottom: 8rpx;
}
.rs-number {
  font-size: 88rpx;
  font-weight: 900;
  line-height: 1;
  color: #111111;
  letter-spacing: -2rpx;
}
.rs-percent {
  font-size: 28rpx;
  font-weight: 700;
  color: #999999;
}
.rs-label {
  font-size: 22rpx;
  color: #999999;
  font-weight: bold;
  margin-bottom: 24rpx;
  letter-spacing: 3rpx;
}
/* 横条 */
.rs-bar-wrap {
  width: 100%;
  height: 8rpx;
  background: #eeeeee;
  overflow: hidden;
  position: relative;
}
.rs-bar-fill {
  height: 100%;
  transition: width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
  animation: barGrow 0.8s ease both;
}
@keyframes barGrow {
  from { width: 0% !important; }
}
/* 场景色横条 */
.rs-bar-work { background: #3b5998; }
.rs-bar-family { background: #cc4b37; }
.rs-bar-parent { background: #b8960c; }
.rs-bar-bug { background: #2e8b57; }
.rs-bar-__random__ { background: #6b46c1; }

/* ---- 判词 ---- */
.rs-verdict {
  background: #1a1a1a;
  padding: 40rpx;
  margin-bottom: 40rpx;
}
.rs-verdict-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #f9f8f6;
  display: block;
  margin-bottom: 20rpx;
  text-align: center;
  letter-spacing: 1rpx;
}
.rs-verdict-desc {
  font-size: 24rpx;
  line-height: 1.85;
  color: #aaaaaa;
  text-align: justify;
}

/* ===== 防火墙交互卡 ===== */
/* 外层固位容器：防止 touchend 穿透到按钮 */
.fw-zone {
  margin-bottom: 32rpx;
}
.fw-card {
  background: #ffffff;
  border: 2rpx solid #1a1a1a;
  box-shadow: 6rpx 6rpx 0 #1a1a1a;
  padding: 32rpx 40rpx 28rpx;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
  position: relative;
  overflow: hidden;
}

/* --- 三档蓄力视觉 --- */
.fw-stage1 { border-color: #c0392b; box-shadow: 0 0 24rpx rgba(200, 50, 30, 0.15), 6rpx 6rpx 0 #c0392b; }
.fw-stage2 { border-color: #e74c3c; box-shadow: 0 0 40rpx rgba(231, 76, 60, 0.25), 6rpx 6rpx 0 #e74c3c; animation: fwPulse 0.6s ease infinite alternate; }
.fw-stage3 { border-color: #ff2200; box-shadow: 0 0 60rpx rgba(255, 34, 0, 0.4), 0 0 0 8rpx rgba(255, 0, 0, 0.06), 6rpx 6rpx 0 #ff2200; animation: fwRumble 0.3s ease infinite alternate; }

@keyframes fwPulse {
  from { border-color: #e74c3c; }
  to { border-color: #c0392b; }
}
@keyframes fwRumble {
  0% { transform: translate(0, 0); }
  25% { transform: translate(1rpx, -1rpx); }
  50% { transform: translate(-1rpx, 0); }
  75% { transform: translate(1rpx, 1rpx); }
  100% { transform: translate(0, -1rpx); }
}

.fw-label {
  font-size: 16rpx;
  font-weight: 900;
  color: #ffffff;
  background: #1a1a1a;
  display: inline-block;
  padding: 4rpx 12rpx;
  letter-spacing: 2rpx;
  margin-bottom: 16rpx;
}

/* 进度条 */
.fw-track {
  height: 20rpx;
  background: #eeeeee;
  margin-bottom: 16rpx;
  overflow: hidden;
  position: relative;
}
.fw-bar {
  width: 100%;
  height: 100%;
  transition: background 0.25s ease;
}
.fw-bar-hot {
  background: linear-gradient(90deg, #ff5e3a, #ff8c64, #ff5e3a);
  background-size: 200% 100%;
  animation: barSlide 0.8s ease infinite alternate;
}
@keyframes barSlide {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}
.fw-bar-stage1 {
  background: #ff5e3a;
  animation: barShrink1 0.7s ease forwards;
}
@keyframes barShrink1 {
  from { transform: scaleX(1); }
  to { transform: scaleX(0.75); }
}
.fw-bar-stage2 {
  background: linear-gradient(90deg, #ff2200, #ff5e3a, #ff2200);
  background-size: 200% 100%;
  animation: barSweep 0.35s ease infinite alternate;
  transform: scaleX(0.75);
}
@keyframes barSweep {
  from { background-position: 0% 0; }
  to { background-position: 100% 0; }
}
.fw-bar-stage3 {
  background: #ff1100;
  box-shadow: 0 0 20rpx rgba(255, 17, 0, 0.5);
  animation: barGlitch 0.15s ease infinite alternate;
  transform: scaleX(0.6);
}
@keyframes barGlitch {
  0% { opacity: 1; transform: scaleX(0.6); }
  50% { opacity: 0.3; transform: scaleX(0.55); }
  100% { opacity: 1; transform: scaleX(0.65); }
}

/* 提示文字 */
.fw-prompt-wrap { display: flex; justify-content: center; }
.fw-prompt {
  font-size: 22rpx;
  color: #888888;
  text-align: center;
  font-family: 'Courier New', 'Menlo', monospace;
  letter-spacing: 1rpx;
  transition: color 0.2s;
}
.fw-stage1 .fw-prompt { color: #999; }
.fw-stage2 .fw-prompt { color: #c0392b; }
.fw-stage3 .fw-prompt { color: #ff2200; }
.fw-prompt-flash {
  animation: promptBlink 0.3s ease infinite alternate;
}
@keyframes promptBlink {
  from { opacity: 1; }
  to { opacity: 0.5; }
}

/* 蓄力粒子 */
.fw-particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.fw-particle {
  position: absolute;
  width: 6rpx; height: 6rpx;
  border-radius: 50%;
  background: #ff3b30;
  animation: particleClimb 1.5s ease-out infinite;
  opacity: 0;
}
.fw-p1 { left: 15%; bottom: 10rpx; animation-delay: 0s; }
.fw-p2 { left: 30%; bottom: 8rpx; animation-delay: 0.25s; }
.fw-p3 { left: 50%; bottom: 12rpx; animation-delay: 0.12s; }
.fw-p4 { left: 65%; bottom: 6rpx; animation-delay: 0.38s; }
.fw-p5 { left: 80%; bottom: 10rpx; animation-delay: 0.18s; }
.fw-p6 { left: 42%; bottom: 14rpx; animation-delay: 0.32s; }
@keyframes particleClimb {
  0% { transform: translateY(0) scale(1); opacity: 0; }
  20% { opacity: 0.9; }
  80% { transform: translateY(-120rpx) scale(0.4); opacity: 0.4; }
  100% { transform: translateY(-160rpx) scale(0); opacity: 0; }
}

/* 释放完成 */
.fw-done-block {
  border: 2rpx solid #1a1a1a;
  background: #ffffff;
  padding: 40rpx;
  box-shadow: 6rpx 6rpx 0 #1a1a1a;
  animation: doneSlideIn 0.35s ease both;
}
@keyframes doneSlideIn {
  from { opacity: 0; transform: translateY(16rpx); }
  to { opacity: 1; transform: translateY(0); }
}
.fw-done-line1 { margin-bottom: 20rpx; }
.fw-done-tag {
  font-size: 20rpx;
  font-weight: 900;
  color: #2e8b57;
  letter-spacing: 4rpx;
  background: #e6f7ef;
  padding: 6rpx 16rpx;
  display: inline-block;
}
.fw-done-msg {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  line-height: 1.7;
  color: #111111;
  margin-bottom: 24rpx;
}
.fw-done-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 20rpx;
  border-top: 1rpx solid #e0e0e0;
}
.fw-done-action {
  font-size: 22rpx;
  color: #7a7a7a;
  font-weight: 500;
}
.fw-done-score {
  font-size: 26rpx;
  font-weight: 900;
  color: #2e8b57;
}

/* ===== 结果页底部按钮 ===== */
.rs-footer {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-top: 8rpx;
  padding-bottom: 40rpx;
}
.rs-footer-spacer {
  height: 48rpx;
  pointer-events: none;
}
.rs-btn {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 28rpx;
  font-size: 28rpx;
  font-weight: bold;
}
.rs-btn-back {
  background: #1a1a1a;
  color: #f9f8f6;
  letter-spacing: 2rpx;
}
.rs-btn-back:active { opacity: 0.7; }
.rs-btn-retry {
  background: transparent;
  color: #999999;
  border: none;
}
.rs-btn-retry:active { opacity: 0.5; }

.animate-fade { animation: fadeIn 0.4s ease forwards; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(20rpx); } to { opacity: 1; transform: translateY(0); } }
</style>
