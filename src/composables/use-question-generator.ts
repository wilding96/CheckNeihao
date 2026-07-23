/**
 * use-question-generator — 纯前端每日一题生成器
 *
 * 模板组合式：每套模板是手写完整文本 + 词位变体。
 * 90% 内容为手写以保证文案质感，10% 词位变体提供组合多样性。
 *
 * 入口: getDailyQuestion() → Question (与 questions.json 格式一致)
 */

// ===== 词位变体池 =====

const characterPool: Record<string, string[]> = {
  boss: ["领导", "老板", "主管", "部门老大"],
  colleague: ["同事", "同组人", "搭子", "隔壁工位的"],
  teacher: ["导师", "老师", "教授"],
  classmate: ["同学", "室友", "同门"],
  parent: ["你妈", "你爸", "家长", "亲妈"],
  relative: ["亲戚", "三舅", "二姨", "姑妈"],
  friend: ["朋友", "闺蜜", "哥儿们", "老朋友"],
  partner: ["对象", "另一半", "伴侣", "TA"],
  ex: ["前任", "TA 前任", "EX"],
  stranger: ["陌生人", "网友", "不熟的人"],
  self: ["自己", "脑子", "潜意识"],
};

type CharRole = keyof typeof characterPool;

const placePool: Record<string, string[]> = {
  workplace: ["工位旁", "身后", "旁边", "对面", "办公室门口"],
  home: ["客厅", "沙发上", "饭桌上", "卧室里"],
  public: ["路上", "地铁里", "咖啡店", "食堂"],
  school: ["图书馆", "教室", "实验室", "研讨室"],
  online: ["群里", "朋友圈", "对话框里", "消息列表"],
};

const timePool: Record<string, string[]> = {
  afterWork: ["下班前", "周末", "周五晚上", "下班后"],
  night: ["深夜", "凌晨", "睡前"],
  morning: ["早上", "早晨", "一大早就"],
  break: ["休息时", "午饭", "摸鱼时", "午休"],
  deadline: ["DDL 前", "马上交的时候", "截止前"],
};

const triggerPool: Record<string, string[]> = {
  message: ["发了一条消息", "发了条消息", "发来一条消息"],
  walkBy: ["从身边走过", "路过工位", "从旁边经过"],
  look: ["看了你一眼", "瞥了你一眼", "盯着你看了几秒"],
  silence: ["沉默了几秒", "没说话", "没回复"],
  notification: ["手机震了一下", "弹了个通知", "屏幕亮了"],
  ping: ["在群里@了你", "在群里@所有人", "群里@你"],
};

type TrigKey = keyof typeof triggerPool;

// ===== 模板系统 =====

interface QuestionSlot {
  pool: CharRole | "trigger";
  role?: CharRole; // for trigger entries
  key: string;
}

interface GenTemplate {
  /** 标题模板: {boss} 从你 {workplace} 走过—— {silence} */
  title: string;
  /** aDiagnosis */
  diagnosis: string;
  /** 场景类别 (用于展示) */
  sceneId: string;
  sceneShort: string;
  sceneName: string;
  /** A / B / C 完整选项 */
  optionA: { label: string; feedback: string };
  optionB: { label: string; feedback: string };
  optionC: { label: string; feedback: string };
}

/**
 * 填充模板: 替换 {key} 为对应词位变体池中的随机值
 * seeder 确保同一天同模板产出相同填充
 */
function fillTemplate(
  tpl: string,
  picks: Record<string, string>,
): string {
  return tpl.replace(/\{(\w+)\}/g, (_, key) => picks[key] ?? `{${key}}`);
}

// ===== 模板库 =====
// 每套模板括号内的 {xxx} 会自动从词位池填充
// 同一模板内的变体保持一致性, 避免 "领导从你工位旁走过——发了一条消息" 这种不搭的组合

const templates: GenTemplate[] = [
  // ── 职场场景 ──
  {
    title: "{boss}下班前在群里发了一段含糊需求，手机震了，还有十五分钟下班",
    diagnosis: "为离线的人跑脑内线程——无人知晓",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "秒看秒解，从方案A脑补到方案E。{boss}可能早已关机看电视，你替他值了今晚的夜班——无偿、无人知晓。",
      feedback: "你在为一个已经离线的人，跑了一整晚的脑内进程。没有工资条，甚至没有人知道你来了。",
    },
    optionB: {
      label: "看了一眼，打了半行字又删了，回了「收到」。红点消了，但那半行删掉的字还在你喉咙里卡着。",
      feedback: "你试过假装没上心。但你的神经系统比你诚实——它已经存档了。",
    },
    optionC: {
      label: "不看。明早回一句「收到，我梳理一下」。下班后的时间是系统维护窗口，不对外开放。",
      feedback: "你不是在逃，你是在正确的时间窗口拒绝了一次非法访问。",
    },
  },
  {
    title: "今天 {boss} 从你 {workplace} 走过——没停，没说话",
    diagnosis: "{boss}步伐读出悬疑片——只是在想晚饭",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "他走过去之后你还在原地复盘：他是不是瞥了我屏幕一眼？那个停顿是不是意味深长？晚上躺床上还在过电影。",
      feedback: "他走了三步路。你在脑子里给他加了一场内心戏、两套潜台词、一个完整的人事档案备注。他可能只是在想晚饭吃什么。",
    },
    optionB: {
      label: "心里咯噔一下，快速切回工作页面。过了十分钟发现无事发生——但那个咯噔的感觉还在嗓子眼卡着。",
      feedback: "条件反射切窗口——你的肌肉记忆比你本人更有求生欲。咯噔是正常的，十分钟能缓过来就算及格。",
    },
    optionC: {
      label: "没注意他走过去。活干完了你该干嘛干嘛——他只是在走路，不是在给你打分。",
      feedback: "你已学会一门核心技术：不替领导的走路赋予任何含义。他只是在走路。",
    },
  },
  {
    title: "周会轮到你汇报，手头有一半活还拖着，前面轮着别人讲的时候你根本没听进去",
    diagnosis: "铺垫比正片长——你怕被看穿",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "铺垫比正片还长。你在用动词的厚度掩饰结果的薄度——全场在等你的「但是」结束。",
      feedback: "每个听众都看出来了。包括你自己。",
    },
    optionB: {
      label: "「还在推进，有些卡点」——快速把话筒丢给下一个人。那些卡点正在你的待办列表里安静地繁殖。",
      feedback: "标准滑行。没撒谎，也没交卷。",
    },
    optionC: {
      label: "「A、B已交付，C等配合，下周D。」说完，停。不铺垫、不卖惨。",
      feedback: "精准。没人想听你的心路历程——他们只想知道你什么时候干完。",
    },
  },
  {
    title: "{colleague}在茶水间小声议论，你隐约听到自己的名字",
    diagnosis: "为不确定的对话写剧本——大概率聊午饭",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "接下来两小时脑子里全在循环「他们在说什么」。翻了最近所有聊天记录找线索——很可能只是聊午饭。",
      feedback: "你为一个不确定的对话编写了完整剧本并亲自出演。他们可能只是在说昨天的菜。",
    },
    optionB: {
      label: "心里紧了一下，告诉自己「听到了再说」。还是有半小时心神不宁。",
      feedback: "警觉正常。半小时的损耗在可接受范围内——你没让猜测吃掉一整天。",
    },
    optionC: {
      label: "没听清，没追问，继续干活。没听到就等于没有。不是逃避，是精力管理。",
      feedback: "你掌握了一门核心技术：不对不确定的信息做情绪响应。",
    },
  },
  {
    title: "周末手机一震——{colleague}在群里问了个不急的事，不是你负责的活儿",
    diagnosis: "周末替人跑完响应周期——该关机了",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "秒回。明明周一再说也行——但你觉得不回就是不负责任，虽然这根本不是你的活。回完又后悔了。",
      feedback: "你在周末替别人的事跑完了整个响应周期。你的休息时间不是待机模式。",
    },
    optionB: {
      label: "看到了，标记未读。有点烦但决定周一再回——不过标记完还是想了两分钟。",
      feedback: "标记未读是你的防御动作。有效，但不彻底——那两分钟是税。",
    },
    optionC: {
      label: "看了一眼，锁屏。周末的消息周末不处理。你不是已读不回，你是下班了。",
      feedback: "你学会了区分「紧急」和「别人觉得紧急」。周末的对话框没有优先级。",
    },
  },
  // ── 学校场景 ──
  {
    title: "刷朋友圈：有人拿offer、有人发论文、有人海外定位。手指停在屏幕上",
    diagnosis: "拿自己的花絮跟别人的精选集比",
    sceneId: "school",
    sceneShort: "学校",
    sceneName: "同辈压力拆解中心",
    optionA: {
      label: "心跳变重。脑子里自动循环「你看看人家」弹幕。刚才还挺好的，现在忽然觉得自己一事无成。",
      feedback: "别人发的是精选集，你拿自己的花絮去跟预告片比——不是你的问题，是展示橱窗的设计问题。",
    },
    optionB: {
      label: "点了个赞，手机扣桌上。有点不是滋味，但又觉得各有各的节奏。酸和释然，都有。",
      feedback: "酸和接纳可以共存。把手机扣过去本身就是一种边界保护——你不想看了。",
    },
    optionC: {
      label: "点赞，划走。她过得不错，但和今晚要干的事没关系。别人的进度条不参与我的评分。",
      feedback: "同辈比较防火墙运转正常。路过橱窗看了一眼，继续走自己的路。",
    },
  },
  {
    title: "{teacher}在群里发了段话，你读了三遍，琢磨他是不是在说你",
    diagnosis: "群发消息破译成加密电文——压根没密码",
    sceneId: "school",
    sceneShort: "学校",
    sceneName: "同辈压力拆解中心",
    optionA: {
      label: "逐字拆解：「有些同学」是谁？没点名是不是在给我留面子？接下来两小时都在跑情感分析模型。",
      feedback: "你把一条群发消息破译成了加密批评电文。大概率他发完就忘了——没有密码本，因为本来就没密码。",
    },
    optionB: {
      label: "有点忐忑，犹豫要不要私聊问问——没点名就当不是我。但下次见到{teacher}可能还是心虚。",
      feedback: "雷达响了，正常。但你没让忐忑吃掉接下来的两小时。没点名就不是说你——这是你能给自己的最好安全感。",
    },
    optionC: {
      label: "读一遍，没点名。没点名就不是说我。关对话框，继续写论文/干活。",
      feedback: "你已掌握「泛指豁免权」。一段话里没有你的名字时——它不是留给你的填空题。",
    },
  },
  {
    title: "{classmate}还在学，你眼皮打架了——走不走",
    diagnosis: "「比别人早走」=「不够努力」？",
    sceneId: "school",
    sceneShort: "学校",
    sceneName: "同辈压力拆解中心",
    optionA: {
      label: "硬撑。他还在学你有什么资格睡？一个哈欠接一个，磨到他收书包才如释重负站起来。",
      feedback: "你把「比别人早走」翻译成了「不够努力」。你撑的不是学习，是一场没有裁判的意志力选美。",
    },
    optionB: {
      label: "又验算了一道题才对自己说「今天够了」。但等他先站起来，才假装自然地跟着收东西。",
      feedback: "明明很困，却要等一个体面的退场时机。他甚至不会注意到你走了。",
    },
    optionC: {
      label: "合上书，走。效率不是拼谁坐得更久。今晚的睡眠是明天效率的预付款。",
      feedback: "已解锁「按需学习，按需休息」模式。别人的灯亮着，不代表你的灯也需要亮着。",
    },
  },
  {
    title: "期末成绩出了，比预期的低。在教务系统前愣住",
    diagnosis: "一个分数否定整个人生——看得起教务系统了",
    sceneId: "school",
    sceneShort: "学校",
    sceneName: "同辈压力拆解中心",
    optionA: {
      label: "反复登录系统确认有没有输错，算了三遍绩点。脑子里自动生成「我是个废物」论证链。",
      feedback: "一个分数被你升级成了对整个人生的否定。教务系统不是人格鉴定中心。",
    },
    optionB: {
      label: "有点难受，关掉页面发了会儿呆。告诉自己「这门确实没考好」，然后去翻下一门课的笔记。",
      feedback: "失望是真的。但你没让一个数字定义一整天的情绪——这已经算赢了。",
    },
    optionC: {
      label: "看了一眼，记下分数，关页面。一门课就是一门课——不是对你全部能力的终审判决。",
      feedback: "你把一个分数放在它该在的位置：成绩单的一行，不是人生判决书的一页。",
    },
  },
  // ── 家庭场景 ──
  {
    title: "{parent}发了一条长语音，开头是「我不是要管你，但是……」",
    diagnosis: "「我不是要管你」——后面一定是管你",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "听完秒转文字，逐句分析潜台词，打了三版回复又全删了——最后回了「知道了妈」。胸闷一下午。",
      feedback: "「我不是要管你」后面跟的一定是管你。你花了一下午消化了一条你并不同意的指令。",
    },
    optionB: {
      label: "听了一半，回了「好的我看看」。有点烦但也没崩——反正她说完了她爽了就行。",
      feedback: "「好的我看看」是成年子女最经济的应答策略。你接收了消息，没接收命令。",
    },
    optionC: {
      label: "听完，回「好」。然后该干嘛干嘛。一条语音不能决定你今天下午的心情。",
      feedback: "你已解锁「一字回复术」。从一条长语音里提取出了恰好足够的应答火力。",
    },
  },
  {
    title: "家族群被长辈@：「做人不能太自私，要多想想这个家。」",
    diagnosis: "教科书级道德绑架——替空话补全罪名",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "胃先收紧。飞速检索自己做错了什么，输入框打了四行又全删了，最后回了一个「我知道了」。憋了一整天。",
      feedback: "教科书级道德绑架引起的内脏反应。那句话没具体内容——但你上钩了。身体比大脑先点头。",
    },
    optionB: {
      label: "叹了口气，回了个表情包想糊弄过去。但那句话还是在脑子里转了好几圈。",
      feedback: "表情包替你挡了一次正面交锋，但委屈还在。找个人吐个槽，让它从你身体里流出去。",
    },
    optionC: {
      label: "看了一眼，手机扣过去。没有具体内容的消息不构成对话。不回怼、不解释、不接招。",
      feedback: "教科书级冷处理。她的情绪是她的行李，你不用帮她拎。把自己从被告席上挪走。",
    },
  },
  {
    title: "过年饭局，{relative}第三年问「工资多少」「有对象了吗」——在同一张桌子上",
    diagnosis: "年更问题准备了第三年方案——不欠谁答案",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "心跳加速，编了个模糊数字，低头狂夹菜。接下来半小时都在想怎么体面离席。",
      feedback: "你为一个年更问题准备了第三年的逃离方案。他的问题没变，你的反应也没变。",
    },
    optionB: {
      label: "笑了笑说「还行还行」，把话题转到{relative}新换的车。成功躲过，但心里还是堵了一下。",
      feedback: "转移话题是门手艺。弹药虽然还是蹭到了你，但至少没正中靶心。",
    },
    optionC: {
      label: "「够花。随缘。」夹菜，继续吃。你的个人信息不欠任何人一个完整答案。",
      feedback: "「够花」——两个字的信息量刚好。回答了，但没有交代。",
    },
  },
  {
    title: "{parent}当众数落你{partner}。气氛冻住。你坐在中间，筷子都不敢动",
    diagnosis: "润滑油？你其实是砂纸中间那块肉",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "开口打圆场，左右安抚，把错往自己身上揽。回家还要被质问「为什么不帮我说话」——两头不落好。",
      feedback: "你以为自己是润滑油，其实是两块砂纸中间的那块肉。打圆场的人，最后两头都不买账。",
    },
    optionB: {
      label: "假装低头夹菜，等话题自己过去。心里不舒服，又不想撕破脸。整顿饭没吃出味道。",
      feedback: "沉默是自我保护，也是未完成的表态。事后私下跟两边都聊聊——比在饭桌上沉默有用。",
    },
    optionC: {
      label: "放下筷子，平静说：「别这么说，他有他的道理。」继续吃饭，不解释。",
      feedback: "一句话就够了。不解释、不争论、不替任何人道歉。你不是裁判，你是队友。",
    },
  },
  // ── 生活场景 ──
  {
    title: "今晚没什么事，躺在沙发上刷手机。刷到一条视频，有人在老街巷子里炒板栗",
    diagnosis: "盯着别人生活看五分钟——胸口被碰一下",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "盯着看了五分钟，然后刷到下一条、再下一条。放下手机的时候觉得——怎么又躺了一个晚上。有种说不出的空。",
      feedback: "你不是闲着，你是把所有别人的生活片段都刷了一遍，唯独没有跟自己待五分钟。那种刷完手机的虚空感，不是因为你没做事——是因为你借了一堆别人的「在场感」，走的时候发现自己的那个晚上全是借来的。",
    },
    optionB: {
      label: "看的时候确实有点馋。念头飘了一下——要不明天路过买点？然后划走了。",
      feedback: "你的快乐边界很清晰：看一眼、馋一下、放下手机、结束。不高估、不深追。",
    },
    optionC: {
      label: "看到这条的时候停了几秒。翻了个身，决定——明天买一袋。闹钟设好了，明天路过的时候绕一下。",
      feedback: "你看到了一件小事，做了一个明天要去的小决定。不是为了发朋友圈，是觉得自己值得拥有一袋热板栗。",
    },
  },
  {
    title: "下班路上，耳机里忽然播到一首老歌。歌词全忘了，但旋律一响，某个夏天的画面自己冒出来了",
    diagnosis: "一首歌调出没翻的记忆——情绪碎片整理",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "画面冒出来的瞬间胸口一紧，赶紧切了歌。之后一整天都觉得闷闷的，像被什么堵住了。",
      feedback: "你学会了一件事：切歌切不掉那个夏天。身体比你诚实——它记住了你没处理完的部分。",
    },
    optionB: {
      label: "愣了两秒，接着又让它放完了。到家的时候发现眼眶有点热，但说不上来为什么。",
      feedback: "你在三秒内做了一件事：让情绪穿堂而过，没有阻拦。不是所有感受都需要注解。",
    },
    optionC: {
      label: "让它放着，跟着哼了几句。到家的时候心想——今天能听到这首歌，运气不错。",
      feedback: "你没有试图占有这首歌，也没有急着翻出它的名字。来的时候听，走的时候放。",
    },
  },
  {
    title: "有件大事你做不了主，遥遥无期。一种「什么都改变不了」的感觉涌上来",
    diagnosis: "灾难模拟器跑了一整夜——全部还没发生",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "躺在床上把所有坏结局翻来覆去想了一晚上。越想越清醒，越觉得一切在往最坏的方向加速。",
      feedback: "你在脑子里跑了一整夜灾难模拟器，而它们全部还没发生。这就是预演性内耗：提前咀嚼还没到来的痛苦，每一遍都跟真的一样痛。",
    },
    optionB: {
      label: "刷了半小时短视频想转移注意力，刷完更空了。翻了翻身，迷迷糊糊睡着了。",
      feedback: "逃避式入睡——不算完美，但也不糟。身体比你聪明：大脑不肯关机，它用困意帮你强制切断。",
    },
    optionC: {
      label: "爬起来把桌面擦了，把三件T恤叠整齐。低头看了三秒——不是所有事都失控。这三件衣服，至少是确定的。",
      feedback: "这就是「微小的确定感」。当全世界都在随机函数里狂奔，你回到自己手边。",
    },
  },
  {
    title: "周日傍晚，天快黑了。什么都没干的两天——焦虑忽然涌上来",
    diagnosis: "「什么都没干」≠「什么都不是」",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "脑子里开始列下周所有要做的事，越想越多越焦虑。周日的最后三小时在自责里过完了。",
      feedback: "你把「什么都没干」翻译成了「我什么都不是」。休息不是犯罪——你只是过了两天没产出的日子。",
    },
    optionB: {
      label: "有点不安，下楼走了一圈。回来洗了个澡，跟自己说「下周再说」。焦虑没消失，但淡了。",
      feedback: "散步和洗澡是成年人的两个免费重启键。焦虑还在，但至少换了条跑道。",
    },
    optionC: {
      label: "躺在沙发上继续没干什么。周日就是用来浪费的——周一的事周一再说。",
      feedback: "你把「什么都没干」重新定义为「休息」。周日不拿来浪费，哪天配？",
    },
  },
  {
    title: "刷到一条「{salary_or_success}」的帖子，手指停了",
    diagnosis: "算法投喂的焦虑你照单全收？",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "从头看到尾看了三遍，越看越觉得自己的处境是低保。开始怀疑人生选择——虽然这帖子跟你完全不搭。",
      feedback: "你为一个算法推荐给你的焦虑搭进了当晚的睡眠。发帖的人可能也在焦虑。",
    },
    optionB: {
      label: "看了两屏，关掉。有点酸，但心里清楚这种帖子水分很大。酸了两分钟然后去干别的了。",
      feedback: "酸了两分钟——正常。没给这条帖子更多时间——算法投喂的焦虑，你没全接。",
    },
    optionC: {
      label: "划走。别人赚多少跟你今天要做什么没关系。算法给你推焦虑，你没接。",
      feedback: "你识破了一次算法投喂。别人的收入不是你的KPI——你不参与这场比试。",
    },
  },
  // ===== 职场场景 · 新增 =====
  {
    title: "你用AI写了方案交上去，总监会上夸「这个思路很有想法」——你没好意思说不是你想的",
    diagnosis: "夸的是你，还是那个prompt",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "心跳加速坐下，嘴上说了「谢谢」，心里在想这算不算学术不端——虽然你也没抄谁的。接下来每次开会都心虚。",
      feedback: "夸的是你还是那个 prompt？你分不清——总监也分不清。但你选择了把这心虚背起来继续上班。",
    },
    optionB: {
      label: "笑了笑。暗爽和心虚对半开，事后跟朋友吐槽「TA夸的那个方案我自己都没细看」。",
      feedback: "你把功劳接住了——但也只是接住了。工具没错，不看也没错，介乎之间就是上班的常态。",
    },
    optionC: {
      label: "「谢谢。」坐下。没再多说一个字。",
      feedback: "你没有主动报备工具，也没有心虚到解释。结果摆在那里——谁写的重要吗。",
    },
  },
  {
    title: "刷到同行公司裁员消息——你开始默默算自己的N+1够活几个月",
    diagnosis: "给还没发生的事做了张Excel表——HR还没找你",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "算了三遍补偿金、列了家庭月支出、翻了所有招聘软件——虽然HR根本没找你谈过话。",
      feedback: "你在为一个还没发生的裁员跑完了全套应急预案。你的焦虑比HR的名单先到。",
    },
    optionB: {
      label: "看了两眼关掉，心跳还是快了几下。告诉自己「不是那家公司的」——但今天干活手感不太对。",
      feedback: "余光扫了一下悬崖。没掉下去，但知道它在那里——这一天剩下的时间都是跛的。",
    },
    optionC: {
      label: "刷过去。别人的裁员不是你的KPI——你的活还在，你的电脑还开着。今天的事今天干完。",
      feedback: "你把来自别处的坏消息留在了别处。别人的地震不是你的震中。",
    },
  },
  {
    title: "{colleague}每天加班到十点。你六点走的时候有点心虚——明明活干完了",
    diagnosis: "准时下班像在犯罪现场撤离——你的合同写了六点",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "收书包跟做贼一样，绕开所有人出公司。电梯里还在想「他们会不会觉得我不够拼」。",
      feedback: "你把准时下班活成了越狱。你的合同写了六点——你只是按合同办事。",
    },
    optionB: {
      label: "犹豫了一下，多坐了十五分钟假装忙。把那封已读的邮件又打开看了一遍。",
      feedback: "你为「准时」多付了十五分钟的演出费。观众可能甚至没注意到你的存在。",
    },
    optionC: {
      label: "准时收东西走。活干完了为什么要有负罪感——加班不等于产出，只是在多开一盏灯。",
      feedback: "你破译了「加班=努力」这个世纪骗局。灯亮着不等于人在工作。",
    },
  },
  {
    title: "打开招聘软件刷了半小时——发现自己的岗位薪资两年前就到顶了。关掉App切回来",
    diagnosis: "你在巅峰之后继续划水——赛道变窄，不是你的腿短",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "从行业薪资报告看到自己职位的天花板，心情从平静到绝望用了七分钟。开始怀疑整个职业生涯的选择。",
      feedback: "一个数字让你否定了过去五年的每一天。你忘了一个月前你还在帮实习生改方案——你不是不干活，你只是跑在了高原上。",
    },
    optionB: {
      label: "看了，关掉，有点闷。心里清楚大环境就这样——但一整个下午的咖啡都不太香了。",
      feedback: "讯息本身是真的，你没必要假装不受影响。下午的咖啡不香——正常的。明天早上那杯还是热的。",
    },
    optionC: {
      label: "看了，认清行情。行情不是你能控制的——但今天该干的活还是能干好。关掉页面，回到手边。",
      feedback: "你从一张表里读出了上限——然后退出了那个页面。你无法控制一个行业的薪资曲线，但你能控制今天下午交什么东西。",
    },
  },
  // ===== 学校场景 · 新增 =====
  {
    title: "明天答辩，PPT改到第八版。每次打开都觉得还有地方不对——虽然指导老师说「可以了」",
    diagnosis: "为一个已经通过的东西继续加码——答辩不是诺贝尔奖",
    sceneId: "school",
    sceneShort: "学校",
    sceneName: "同辈压力拆解中心",
    optionA: {
      label: "改到凌晨三点越改越慌，觉得每一页都有漏洞。把所有可能被问到的问题列了两页纸——虽然一半不会问到。",
      feedback: "你在为一场十五分钟的答辩准备了诺贝尔奖级别的水准。老师都说了「可以」——但你的脑子有它自己的想法。",
    },
    optionB: {
      label: "又改了第三页的动画和第五页的字体。跟自己说够了——但躺床上还在排练开场白。",
      feedback: "第八版了。唯一还在改的，是你看PPT时对自己的苛刻眼光。",
    },
    optionC: {
      label: "关上电脑。八版够了——多改一遍不会多一分。你的时间不该花在你已经掌握的东西上。",
      feedback: "你对「够好了」有了一个量化的定义：老师说可以的时候。剩下的改版不是给自己加分，是在给焦虑减税。",
    },
  },
  {
    title: "选{teacher}/选方向，所有人都给了建议。每一种建议听起来都有道理——你更乱了",
    diagnosis: "选项越多，你的答案越远——把别人的地图装进你的导航",
    sceneId: "school",
    sceneShort: "学校",
    sceneName: "同辈压力拆解中心",
    optionA: {
      label: "把所有建议列成表对比了两天，列了优劣、以后发展、收入天花板——越比对越选不出来。每种分析都像正确答案。",
      feedback: "你把别人的全部地图都装进了自己的导航，现在导航正报错：太多目的地。选一个你凌晨两点愿意起床干的事——剩下的是噪音。",
    },
    optionB: {
      label: "听了所有人的，最后选了最被推荐的那个。签了字心里还是有点飘——不确定是不是自己的决定。",
      feedback: "你把选择权委托了出去。选了最安全的路，但方向盘还停在别人手里。",
    },
    optionC: {
      label: "关了所有建议。问了自己一个问题：你凌晨两点愿意为哪个方向起床。答案出来的时候，什么都没填——但你知道了。",
      feedback: "你终于问了自己一个问题，而不是追着问了所有人。别人的答案写在你笔记本上——你自己的写在凌晨两点的心跳里。",
    },
  },
  // ===== 家庭场景 · 新增 =====
  {
    title: "月底看了给家里转的那笔钱，卡里余额比预期少——你没跟任何人说",
    diagnosis: "你在养两个家：一个他们的，一个你自己的——每个月还得自己辟粮",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "转完盯着余额看了很久，心里堵了一整晚。想开口说能不能少点——又觉得这话说不出口。你是被寄回来的。",
      feedback: "每月的转账一次、你的憋一次。你为这笔钱做的，不仅是转账——是同时照顾了两个人的面子。",
    },
    optionB: {
      label: "转了，有点心疼但没多想。该给的。不过剩下的日子确实比平时紧了点。",
      feedback: "责任感和钱包同时在画勾——勾完了，后面的日子就要精打细算。",
    },
    optionC: {
      label: "这月稍微少转了点，给自己留了五百块。愧疚三分钟，然后觉得合理——你先得自己站着，才能扶别人。",
      feedback: "你第一次为自己留了五百块钱的底气。三分钟的愧疚是税——付完税就可以用这笔底气安心过余下的日子。",
    },
  },
  {
    title: "饭桌上{relative}群攻「也该要孩子了吧」「你看你同学都二胎了」。你端着碗，米饭忽然没味道了",
    diagnosis: "你的子宫/人生规划被端上了餐桌——每道菜都有了说明书",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "低头吃饭，笑得很勉强。嘴里咀嚼声很大，盖不住心里的咆哮。一顿饭咽下去的全是没有说出口的话。",
      feedback: "你的身体在吃饭，但你的胃在消化一整桌人的期待。没有一句话是你能咽下去的。",
    },
    optionB: {
      label: "「快了快了。」应付过去。一整顿饭没吃出味道——但糊弄过去就算赢了。",
      feedback: "「快了」是成年人在饭桌上最经济的防弹衣。软，但挡蹭——没让子弹打透。",
    },
    optionC: {
      label: "「生不生是我们自己的事。」夹菜，继续吃。没有道歉，没有解释。",
      feedback: "一句话就够了。你不需要给一桌子人提供你的人生说明书。他们的问题——他们自己消化。",
    },
  },
  // ===== 生活场景 · 新增 =====
  {
    title: "体检报告放在抽屉里第三天了还没打开——不看就等于没事",
    diagnosis: "一个未拆封的信封替你保管了平静——你跟它签了份沉默协议",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "每次路过抽屉都加快脚步。不做检查的时候健健康康——做完检查反而每天都觉得自己可能有点什么。今天又加了一笔。",
      feedback: "体检没查出你什么，但你给自己加了一个新词：「我可能有点」。三个字，是你对这份未读报告的持仓。",
    },
    optionB: {
      label: "第三天打开看了一眼——还行，有几个箭头但不算吓人。松了口气，然后又在想那几项偏高的。",
      feedback: "打开了。大多数是好消息——但你还在看那几行带箭头的。习惯性地。",
    },
    optionC: {
      label: "当天就拆了，记下那几项异常的，挂了号。害怕的事不会因为你避开它就消失——但它会因为你去面对而缩小。",
      feedback: "你把恐惧从信封里倒了出来，它变成了一行数据。挂号比糊弄自己好用——一次挂号，换三个月安心。",
    },
  },
  {
    title: "{friend}叫你去旅游——你算了算预算后说「最近忙」。这是你今年第三次用「忙」拒绝钱包负担不起的快乐",
    diagnosis: "「最近忙」翻译过来是「我没钱」——你在用一个谎言替另一个谎言保底",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "拒绝了但接下来两天都在看别人的旅游朋友圈，又酸又苦。连点赞都在计算——点完赞心里更堵。",
      feedback: "你用一个字拒绝了三次——每一次「忙」后面都跟着一个不敢打开的旅行App。你的钱包替你说了实话，但你的朋友圈没有。",
    },
    optionB: {
      label: "说了「最近手头紧，下次吧」。这次没撒谎——说出来反倒松了口气。虽然还是有点不好意思。",
      feedback: "你第一次把「没钱」放出口袋。这次没有包装语——直接拿出来。不好意思是正常，但没说「忙」。",
    },
    optionC: {
      label: "拒绝之后约了个不花钱的替代方案：「要不周末到我家煮面。」没钱不等于不能见面。",
      feedback: "你把消费降级降到了一个精准的位置：省了机票，没省见人。一碗自家煮的面——人情没有打折。",
    },
  },
  {
    title: "你试图躺平三天。第三天晚上焦虑到失眠——躺又躺不平，卷又卷不动",
    diagnosis: "躺平是物理动作还是心理战——你的脑子没批这个休假",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "躺了三天越躺越焦虑，脑子里跑完了所有未完成的事连结局都跑完了——什么都没做，但比上班还累。",
      feedback: "你以为躺平是把身体放倒——其实是在脑子里按了快进键。你三天什么都没干，但跑完了所有未完成的事连版本号都跑完了。",
    },
    optionB: {
      label: "躺了两天后觉得不对劲，起来做了点小事——洗了个碗。焦虑没消失，但好多了。手在动的时候脑子没空。",
      feedback: "洗了一个碗——不算大事，但你的手替你的脑子做了决定。躺平不是一动不动，是留在需要的范围里。",
    },
    optionC: {
      label: "把「躺平」重新定义：不是什么都不干，是不干不该你干的。打了把游戏，睡了。",
      feedback: "你从字典里删了「躺平」，换成了「不参与的权力」。这把游戏不背责任——它只背时间。",
    },
  },
  {
    title: "打开屏幕使用时间——日均8小时。你关掉了页面。有些数字知道不如不知道",
    diagnosis: "你的手机比你自己更了解你的作息——它没撒谎，你也没听",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "看完那个数字之后刷得更凶了——焦虑驱动的刷手机像一个在着火房间里继续拉窗帘。越刷越心虚，越心虚越刷。",
      feedback: "你看到了8小时——然后用更多小时去消化这个8小时。数字没变，屏幕另一头的自己也没变。",
    },
    optionB: {
      label: "有点心虚，设了个时间限额——虽然第三天就关了。但至少那三天你的手被约住了。",
      feedback: "三天。你为屏幕缩减的战争只持续了三天——但那三天你的大脑体验了什么叫不被下拉刷新的平静。",
    },
    optionC: {
      label: "看了一眼，放下来出去走了一圈。多走一步比多看一屏值。你用腿替了手指——今天这8小时里，有一小时不归它管。",
      feedback: "你没有试图「减少时间」，你用脚替换了手指。一小时离开屏幕——不是戒断，是出发。",
    },
  },
  // ===== 恋爱脑场景 =====
  {
    title: "{partner}已读不回两小时。你在脑子里已经把分手流程走完了——从拉黑到搬家。你不知道TA只是在洗澡",
    diagnosis: "两小时不回=已经不爱你了=孤独终老——你的灾难模拟器加载速度超过5G",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "翻了TA所有社交平台、看了最后上线时间、在脑子里过完了整场分手戏——连谁分猫都想好了。第三个小时TA回了「刚才在洗澡」。",
      feedback: "你在两小时内跑完了一场离婚诉讼、一份离婚协议书、一个搬家方案。TA其实只是在洗头。",
    },
    optionB: {
      label: "发了句「在忙吗」，发完又撤回了。看了三遍那个「已读」——心里在过电影但嘴里没说。",
      feedback: "你忍住了一次追问——虽然没忍住撤回。进步了：上次你没撤回。",
    },
    optionC: {
      label: "放下手机干了点别的。两小时不回就是两小时没看手机——也可能只是在拉屎。你没把自己的安全感寄存在对方的回复速度上。",
      feedback: "你用一次「不反应」打破了对安全感的外部依赖。TA回的时候——你已经在做自己的事了。",
    },
  },
  {
    title: "你翻了{partner}的{ex}的社交账号——从最新一条翻到三年前。现在的你看起来像个私家侦探",
    diagnosis: "为一段已结束的关系做免费事后审计——你连费用都没收",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "每翻一条都在比：TA前任比我好看/比我有钱/比我成功。三年前的内容让你今晚睡不着——为一个已经退场的人继续比赛。",
      feedback: "你在跟一个不参赛的人比试——全场的裁判只有你，而你给自己打了全场最低分。",
    },
    optionB: {
      label: "翻了十分钟，关了。做的事有点好笑——但心里还是有点酸。最后看了一眼TA最近的时间线就关了。",
      feedback: "你只查了十分钟——比以前强。酸还没退完，但门是关上了。",
    },
    optionC: {
      label: "没翻。他们分手了。现在跟TA在一起的是你——剧本已经换了。你不需要为一部已经下映的电影继续排片。",
      feedback: "你为自己的比较回路按了一个强有力的关闭键。前一场电影的票房——不关你的事。",
    },
  },
  {
    title: "吵架后{partner}说了一句「随你便」。三个字让你翻了一整夜",
    diagnosis: "「随你便」三字经——你的大脑做了一次完整的长文本情绪分析",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "盯着那三个字分析了一晚上潜台词：TA是不是不在乎了/不想谈了/已经有别人了。脑子里跑完了一部狗血剧的全十二集。",
      feedback: "三个字让你拍了一部十二集网剧——自编、自导、自演、独自观影。TA早已睡着了。",
    },
    optionB: {
      label: "心里堵但没回复，凌晨一点发了句「晚安」——试探水温。发完还是没睡好，但至少挂了个信号灯。",
      feedback: "你发了一个字作为试探——一个没有追问的信号。没回复没追问，比之前强了一点。",
    },
    optionC: {
      label: "回「冷静一下明天再说」。手机扣过去。三个字需要一晚上的解读——还是明天的对话？你选了后者。",
      feedback: "你把三个字的无限解读权交还给了时间。手机扣过去——今晚的剧情不在这台机器里。",
    },
  },
  {
    title: "{partner}今天话特别少。你翻了今天所有对话找线索——是不是你又做错了什么",
    diagnosis: "你把对方累到不想说话的每个晚上都当成刑事侦查——TA可能只是没睡好",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "翻聊天记录/回想每个细节/确认哪句话说错了/猜测是不是TA在生气——其实TA很可能只是今天没睡好。但你替TA写完了整本日记。",
      feedback: "你把一场累解释为对你个人的评级。你替TA完成了一整天的工作复盘——只是复盘的判断全是错的。",
    },
    optionB: {
      label: "感觉到了但没问。闷闷地睡了一夜——第二天发现TA确实只是累了。白担心了。",
      feedback: "你选择不追——这是进步。只是今晚你的安全感还是被那点沉默扣了点利息。",
    },
    optionC: {
      label: "「今天是不是累了？」TA说嗯。你没追问——累了就是累了。不需要在你身上找原因。",
      feedback: "你问了一个问题、收到了一个答案、就停住了。TA的累和你无关——这是你能给出的最简单的信任。",
    },
  },
  {
    title: "约会出门前衣服换了三套——最后穿了第一套。还有三件在椅子上，两件在床上",
    diagnosis: "你在地板上检阅了全部衣橱——只为了吃一顿人均七十的饭",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "站在镜子前反复审视，觉得每件都缺点什么。迟到了十分钟——TA发消息问「到哪了」，你还在换第四套。",
      feedback: "你为一顿饭组织了五套服装的竞选——全数没有胜选。TA在餐厅等着，不是等着看你的新衣服。",
    },
    optionB: {
      label: "换了两套，跟自己说够了好看了。出门但心里还在想那件没穿的会不会更好——到了餐厅还在想。",
      feedback: "你把自己推出了门——虽然心里还挂着一件没穿上的。到餐厅的时候，TA只看了一眼就笑了。",
    },
    optionC: {
      label: "穿最舒服的那套出门。TA约的是你不是你的衣服——你省了四十分钟的衣橱面试。",
      feedback: "你在衣柜前节省了四十分钟——这四十分钟你用来买了一束花。结果比换第五套好看得多。",
    },
  },
];

// ===== 词位变体填充映射 =====
// 每个模板中出现的 {key} 对应这里的分组
// 确保同一模板内一次性完成填充，上下文协调

interface SlotFillEntry {
  /** 词位键 */
  key: string;
  /** 词位池来源 */
  pool: string[];
}

const slotFillers: Record<string, SlotFillEntry> = {
  boss: { key: "boss", pool: characterPool.boss },
  colleague: { key: "colleague", pool: characterPool.colleague },
  teacher: { key: "teacher", pool: characterPool.teacher },
  classmate: { key: "classmate", pool: characterPool.classmate },
  parent: { key: "parent", pool: characterPool.parent },
  relative: { key: "relative", pool: characterPool.relative },
  friend: { key: "friend", pool: characterPool.friend },
  partner: { key: "partner", pool: characterPool.partner },
  ex: { key: "ex", pool: characterPool.ex },
  workplace: { key: "workplace", pool: placePool.workplace },
  school: { key: "workplace", pool: placePool.school }, // 学校场景复用 workplace 槽位
  salary_or_success: {
    key: "salary_or_success",
    pool: ["月入五万的副业", "同学已经买房了", "00后年薪百万", "同龄人财富自由了"],
  },
};

/**
 * 简单确定性随机（基于日期 + 模板索引）
 * 同一天 = 相同种子 = 相同结果
 */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

export interface GeneratedOption {
  letter: string;
  label: string;
  score: number;
  feedback: string;
}

export interface GeneratedQuestion {
  id: string;
  title: string;
  aDiagnosis: string;
  sceneId: string;
  sceneShort: string;
  sceneName: string;
  options: GeneratedOption[];
}

/**
 * 获取今日题目
 * 使用当前日期作为种子，每天同一题
 * 第二次调用不会重新生成
 */
let cached: GeneratedQuestion | null = null;

export function getDailyQuestion(): GeneratedQuestion {
  if (cached) return cached;
  const q = generateForDate(new Date());
  cached = q;
  return q;
}

/**
 * 清除今日缓存（主要用于开发/测试）
 */
export function clearDailyCache() {
  cached = null;
}

export interface DailyRecord {
  date: string;
  questionId: string;
  optionIndex: number;
  score: number;
  answered: boolean;
}

/**
 * 为指定日期生成题目（用于查看过往记录）
 */
export function getQuestionForDate(date: Date): GeneratedQuestion {
  return generateForDate(date);
}

function generateForDate(date: Date): GeneratedQuestion {
  const dateKey =
    `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

  // 从日期生成确定性种子
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) & 0x7fffffff;
  }

  const rand = seededRandom(seed);

  // 选模板
  const tplIdx = Math.floor(rand() * templates.length);
  const tpl = templates[tplIdx];

  // 为每个槽位生成确定性随机选择
  const picks: Record<string, string> = {};

  // 提取模板中所有 {key}
  const allText =
    tpl.title +
    tpl.diagnosis +
    tpl.optionA.label +
    tpl.optionA.feedback +
    tpl.optionB.label +
    tpl.optionB.feedback +
    tpl.optionC.label +
    tpl.optionC.feedback;
  const slotKeys = [...new Set(allText.match(/\{(\w+)\}/g)?.map((s) => s.slice(1, -1)) ?? [])];

  for (const key of slotKeys) {
    const filler = slotFillers[key];
    if (filler) {
      // 同一 key 在同一天使用同一选择
      const subSeed = Math.floor(rand() * 100000);
      const subRand = seededRandom(subSeed + seed);
      const idx = Math.floor(subRand() * filler.pool.length);
      picks[key] = filler.pool[idx];
    } else {
      picks[key] = `{${key}}`; // fallback: 保留原文
    }
  }

  // 填充所有文本
  const fill = (s: string) => fillTemplate(s, picks);

  return {
    id: `daily-${dateKey}`,
    title: fill(tpl.title),
    aDiagnosis: fill(tpl.diagnosis),
    sceneId: tpl.sceneId,
    sceneShort: tpl.sceneShort,
    sceneName: tpl.sceneName,
    options: [
      { letter: "A", label: fill(tpl.optionA.label), score: 30, feedback: fill(tpl.optionA.feedback) },
      { letter: "B", label: fill(tpl.optionB.label), score: 14, feedback: fill(tpl.optionB.feedback) },
      { letter: "C", label: fill(tpl.optionC.label), score: 8, feedback: fill(tpl.optionC.feedback) },
      { letter: "D", label: "以上都不符合", score: 0, feedback: "" },
    ],
  };
}

/**
 * 获取每日判词（选项A诊断语）
 */
export function getDailyVerdict(question: GeneratedQuestion, optionIndex: number): string {
  if (optionIndex === 0) {
    return question.aDiagnosis;
  }
  const sceneVerdicts: Record<string, [string, string, string]> = {
    work: [
      "「替空气加班」你的脑子下班后还赖在工位上开项目会。没人付你钱。",
      "「间歇性替人脑补」多数时候清醒，偶尔自动替别人想完了所有方案。减频就行。",
      "「下班即离线」你不替任何人做免费脑力劳动。工位抽屉已锁。",
    ],
    school: [
      "「朋友圈PTSD」你在别人的精选集里反复确认自己的失败。关掉红点，立刻。",
      "「间歇性比较综合症」酸完能把自己拉回来。降低刷新频率即可。",
      "「比较系统已卸载」路过橱窗看了一眼，继续走自己的路。",
    ],
    family: [
      "「边界未上锁」你的底线是一扇没关的门。谁都能推。建议装锁。",
      "「面子税间歇性缴纳」偶尔还是会心软。税率已经在降了。",
      "「防火墙运转正常」你学会了不伤人的前提下，完整地保护自己。",
    ],
    life: [
      "「灾难预演成瘾」脑中消防演习一周三次，每次都当真。火从来没烧起来。",
      "「快乐打折会员」允许自己高兴，然后马上觉得不好意思。开心不需要资格证。",
      "「边角料快乐终身会员」你从生活的碎屑里也能捡出糖来。不挑食的人饿不死。",
    ],
    love: [
      "「恋爱脑全功率运转」对方的一个句号你都能读出八百字潜台词。不累吗。",
      "「间歇性情感侦察兵」大多数时候清醒，偶尔自动开启前任对比模式。减频就行。",
      "「情绪边界已上锁」不回你消息就是去洗澡了——你的安全感不寄存在TA的回复速度上。",
    ],
  };
  const score = question.options[optionIndex]?.score ?? 14;
  const idx = score >= 25 ? 0 : score >= 12 ? 1 : 2;
  return (sceneVerdicts[question.sceneId] ?? sceneVerdicts.life)[idx];
}

/**
 * 检查今天是否已经答过
 */
export function hasAnsweredToday(): boolean {
  const today = new Date().toDateString();
  const records = getDailyRecords();
  return records.some((r) => r.date === today);
}

/**
 * 获取连续打卡天数
 */
export function getStreak(): number {
  const records = getDailyRecords();
  if (records.length === 0) return 0;
  let streak = 0;
  const today = new Date();
  // 从今天往前数
  for (let i = 0; i < 366; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();
    const found = records.find((r) => r.date === dateStr);
    if (found && found.answered) {
      streak++;
    } else if (i > 0) {
      // 今天没答但昨天答了 → streak 仍然有效
      // 今天没答且昨天也没答 → 断链
      break;
    }
  }
  return streak;
}

/**
 * 获取历史最高连续打卡天数
 */
export function getLongestStreak(): number {
  const records = getDailyRecords();
  if (records.length === 0) return 0;

  const dates = records
    .filter((r) => r.answered)
    .map((r) => new Date(r.date))
    .sort((a, b) => b.getTime() - a.getTime());

  if (dates.length === 0) return 0;

  let best = 1;
  let cur = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = (dates[i - 1].getTime() - dates[i].getTime()) / (1000 * 60 * 60 * 24);
    if (diff <= 2) {
      cur++;
    } else {
      best = Math.max(best, cur);
      cur = 1;
    }
  }
  return Math.max(best, cur);
}

/**
 * 提交今日答题记录
 */
export function submitDailyRecord(
  questionId: string,
  optionIndex: number,
  score: number,
) {
  const today = new Date().toDateString();
  const records = getDailyRecords();
  const existing = records.findIndex((r) => r.date === today);
  const entry = {
    date: today,
    questionId,
    optionIndex,
    score,
    answered: true,
  };
  if (existing >= 0) {
    records[existing] = entry;
  } else {
    records.push(entry);
  }
  uni.setStorageSync("daily_records", JSON.stringify(records));
}

export interface DailyRecord {
  date: string;
  questionId: string;
  optionIndex: number;
  score: number;
  answered: boolean;
}

export function getDailyRecords(): DailyRecord[] {
  try {
    const raw = uni.getStorageSync("daily_records");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** 获取指定日期的答题记录 */
export function getRecordForDate(date: Date): DailyRecord | undefined {
  const dateStr = date.toDateString();
  return getDailyRecords().find((r) => r.date === dateStr);
}
