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
    title: "还有十五分钟下班，{boss}在群里丢了段含糊需求。你看还是装没看见？",
    diagnosis: "替离线的人跑脑内线程",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "秒脑补方案A到E。{boss}已关机，你替他值夜班。",
      feedback: "你给一条模糊消息跑了整晚CPU。没人结算。",
    },
    optionB: {
      label: "打了半行又删，回「收到」。红点消了，喉咙还卡着。",
      feedback: "你假装淡定，但神经系统已存档。",
    },
    optionC: {
      label: "不看。明早回「收到，我梳理下」。下班后不对外开放。",
      feedback: "不是逃，是权限管理：非紧急禁止访问。",
    },
  },
  {
    title: "今天 {boss} 从你 {workplace} 走过——没停，没说话。你怎么想？",
    diagnosis: "他走路，你写悬疑片",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "复盘到深夜：是不是瞥了我？那个停顿是不是暗示？",
      feedback: "他走了三步。你脑补了一整季。大概率在想晚饭。",
    },
    optionB: {
      label: "咯噔一下切回工作页。十分钟后无事发生——心还悬着。",
      feedback: "切窗口是求生本能。放过自己：没事就是没事。",
    },
    optionC: {
      label: "没注意。活干完该干嘛干嘛——他只是在走路。",
      feedback: "不替领导的路赋予任何含义。",
    },
  },
  {
    title: "周会轮到你汇报，活只做了一半。怎么讲？",
    diagnosis: "铺垫太长，怕露底",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "铺垫比正片还长。用动词厚度掩饰结果薄度。",
      feedback: "大家都看出来了，包括你自己。",
    },
    optionB: {
      label: "「在推进，有卡点」——甩话筒给下一个。",
      feedback: "没撒谎，也没交卷。卡点还在繁殖。",
    },
    optionC: {
      label: "「A/B已交付，C等配合，下周D。」说完停。",
      feedback: "不铺垫不卖惨。精准交付。",
    },
  },
  {
    title: "{colleague}在茶水间小声议论，你隐约听到自己的名字。你怎么想？",
    diagnosis: "为不确定的对话写剧本",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "两小时脑内循环「他们在说啥」，翻聊天记录找线索。",
      feedback: "你自编自演一整出。他们可能只是在聊午饭。",
    },
    optionB: {
      label: "心紧一下，告诉自己「听清再说」。半小时心神不宁。",
      feedback: "警觉正常，你没让猜测吃掉一整天。",
    },
    optionC: {
      label: "没听清，没追问，继续干活。",
      feedback: "不对不确定信息做情绪响应。",
    },
  },
  {
    title: "周末手机一震——{colleague}在群里问了个不急的事，不是你负责的活儿。回还是不回？",
    diagnosis: "周末替人跑完响应链",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "秒回。明明周一也行——但不回就觉自己不负责。回完又后悔。",
      feedback: "周末替别人跑完闭环。休息不是待机模式。",
    },
    optionB: {
      label: "标未读，决定周一回。但标完还是想了两分钟。",
      feedback: "两分钟是税。你在降税率，挺好。",
    },
    optionC: {
      label: "看一眼锁屏。周末消息周末不处理。",
      feedback: "你把「紧急」和「别人觉得紧急」分清了。",
    },
  },
  // ── 学习场景 ──
  {
    title: "刷朋友圈：有人拿offer、有人发论文、有人海外定位。你什么感受？",
    diagnosis: "拿花絮跟精选集比",
    sceneId: "study",
    sceneShort: "学习",
    sceneName: "学习焦虑粉碎机",
    optionA: {
      label: "心跳变重，脑内弹幕「你看看人家」。刚才还好，现在觉自己一事无成。",
      feedback: "别人发精选集。你拿花絮比预告片——展示橱窗的设计问题。",
    },
    optionB: {
      label: "点赞，扣手机。有点不是滋味，但各有各节奏。",
      feedback: "酸和释然可以共存。扣手机就是边界保护。",
    },
    optionC: {
      label: "点赞划走。别人的进度条不参与我的评分。",
      feedback: "比较防火墙运转正常。继续走自己的路。",
    },
  },
  {
    title: "{teacher}在群里发了段话，你读了三遍——是在说你吗？",
    diagnosis: "群发消息当加密电文破译",
    sceneId: "study",
    sceneShort: "学习",
    sceneName: "学习焦虑粉碎机",
    optionA: {
      label: "逐字拆：「有些同学」是谁？没点名是不是给我留面子？两小时跑情感分析。",
      feedback: "群发破译成加密批评。大概率他发完就忘了。",
    },
    optionB: {
      label: "有点忐忑。没点名就当不是我——但下次见面可能还心虚。",
      feedback: "雷达响了，正常。没点名就不是说你。",
    },
    optionC: {
      label: "读一遍，没点名。没点名就不是说我。关掉。",
      feedback: "「泛指豁免权」：没写你名字就不是填空题。",
    },
  },
  {
    title: "{classmate}还在学，你眼皮打架了——走还是不走？",
    diagnosis: "早走=不够努力？",
    sceneId: "study",
    sceneShort: "学习",
    sceneName: "学习焦虑粉碎机",
    optionA: {
      label: "硬撑。他还在学你有什么资格睡？磨到他收书包才走。",
      feedback: "把早走翻译成不够努力。没有裁判的意志力选美。",
    },
    optionB: {
      label: "又验算一道才说「够了」。等他先站，假装自然收东西。",
      feedback: "明明很困，偏要等体面退场。他甚至没注意。",
    },
    optionC: {
      label: "合书，走。效率不拼坐多久——今晚睡眠是明天预付款。",
      feedback: "别人的灯亮着，不代表你的也要亮。",
    },
  },
  {
    title: "期末成绩出了，比预期低。你在教务系统前愣住了——怎么想？",
    diagnosis: "一个分数否定整个人生",
    sceneId: "study",
    sceneShort: "学习",
    sceneName: "学习焦虑粉碎机",
    optionA: {
      label: "反复登录确认没输错，算了三遍绩点。脑内生成「我是废物」论证。",
      feedback: "一个分数升级成对人生的否定。教务系统不是人格鉴定中心。",
    },
    optionB: {
      label: "有点难受，关页面发呆。告诉自己「这门确实没考好」。",
      feedback: "失望真的。没让一个数字定义一整天——算赢了。",
    },
    optionC: {
      label: "看一眼，记分数，关页面。一门课就是一门课。",
      feedback: "放在该在的位置：成绩单的一行，不是判决书一页。",
    },
  },
  // ── 家庭场景 ──
  {
    title: "{parent}发了一条长语音：「我不是要管你，但是……」——你怎么回？",
    diagnosis: "「不是要管你」＝准备管你",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "转文字逐句拆潜台词，写三版回复又删——回「知道了」。胸闷一下午。",
      feedback: "你用一下午消化一条你不同意的指令。",
    },
    optionB: {
      label: "听一半回「好的我看看」。有点烦但没崩。",
      feedback: "接收了消息，没接收命令。最经济的成年子女策略。",
    },
    optionC: {
      label: "回「好」。该干嘛干嘛——一条语音不能决定你心情。",
      feedback: "一字回复术。长语音被压成恰好足够的火力。",
    },
  },
  {
    title: "家族群被长辈@：「做人不能太自私，要多想想这个家。」你怎么接？",
    diagnosis: "教科书级道德绑架",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "胃收紧。飞速回想自己哪错了，打四行又删——回「我知道了」。憋一天。",
      feedback: "没具体内容的消息你上钩了。身体比大脑先点头。",
    },
    optionB: {
      label: "叹口气，回表情包糊弄。那句话还在脑子里转。",
      feedback: "表情包挡了正面交锋。找个人吐个槽，让它流出去。",
    },
    optionC: {
      label: "看一眼，手机扣过去。不构成对话的消息不接招。",
      feedback: "别人的情绪是TA的行李，你不用拎。",
    },
  },
  {
    title: "过年饭局，{relative}第三年问「工资多少」「有对象了吗」。你怎么答？",
    diagnosis: "年更问题你不欠答案",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "心跳加速，编模糊数字，低头狂夹菜——半小时想逃。",
      feedback: "年年一个问题，年年一样受刑。你不欠TA简历。",
    },
    optionB: {
      label: "笑说「还行还行」，转到车和天气。躲过去了，心还堵。",
      feedback: "转移是手艺。弹片蹭到了，但没正中靶心。",
    },
    optionC: {
      label: "「够花。随缘。」夹菜，继续吃。",
      feedback: "回应但不交代。信息量刚好。",
    },
  },
  {
    title: "{parent}当众数落你{partner}。空气冻住，你筷子都不敢动。怎么办？",
    diagnosis: "你以为你是润滑油，其实是砂纸中间的肉",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "开口打圆场，左右安抚，把错往自己揽。回家被质问「为什么不帮我说话」。",
      feedback: "打圆场的人，最后两头都不买账。",
    },
    optionB: {
      label: "低头夹菜等话题过去。整顿饭没吃出味道。",
      feedback: "沉默是自我保护。事后私下聊——比饭桌上沉默有用。",
    },
    optionC: {
      label: "放下筷子：「别这么说，他有他的道理。」继续吃，不解释。",
      feedback: "一句话就够了。你不是裁判，是队友。",
    },
  },
  // ── 生活场景 ──
  {
    title: "今晚没什么事，躺着刷手机，刷到有人在老街巷子里炒板栗。然后呢？",
    diagnosis: "刷别人的生活，漏了自己的晚上",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "盯着看了五分钟，刷到下一条再下一条。放下手机：又躺掉一晚上。",
      feedback: "借了很多人的在场感，走时发现自己那晚全是借来的。",
    },
    optionB: {
      label: "有点馋——要不明天买点？然后划走了。",
      feedback: "看一眼馋一下收手。偶尔想起也不算遗憾。",
    },
    optionC: {
      label: "停几秒——决定明天买。闹钟设好，绕个路的事。",
      feedback: "给自己一份具体的快乐承诺。不为发朋友圈。",
    },
  },
  {
    title: "下班路上，耳机忽然播到一首老歌。旋律一响，某个夏天的画面自己冒出来了——你怎么反应？",
    diagnosis: "一首歌翻出没处理完的情绪",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "胸口一紧立刻切歌，但一整天都闷着。",
      feedback: "切歌切不掉那个夏天。身体比你诚实。",
    },
    optionB: {
      label: "愣两秒让它放完。到家眼眶有点热，说不出为什么。",
      feedback: "让情绪穿堂而过，不阻拦。不是所有感受都需要注解。",
    },
    optionC: {
      label: "让它放着，跟着哼了几句。今天能听到，运气不错。",
      feedback: "来时听，走时放。不抓不躲。",
    },
  },
  {
    title: "有件大事你做不了主，遥遥无期。「什么都改变不了」涌上来——怎么熬？",
    diagnosis: "灾难模拟器开满功率",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "躺床上把坏结局翻一夜。越想越清醒，像一切在往最坏加速。",
      feedback: "提前咀嚼还没发生的痛苦，一遍遍当真。",
    },
    optionB: {
      label: "刷短视频转移，刷完更空。翻身迷糊睡了。",
      feedback: "身体用困意强制关机。不完美但有效。",
    },
    optionC: {
      label: "起来擦桌子叠三件衣服：至少这些是确定的。",
      feedback: "微小确定感——把控制权拿回一点点。",
    },
  },
  {
    title: "周日傍晚天快黑了，两天没干啥——焦虑涌上来。你怎么过？",
    diagnosis: "「没产出」≠「没价值」",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "脑内列下周待办越列越多，最后三小时在自责里过完。",
      feedback: "把休息翻译成失败。休息不是犯罪。",
    },
    optionB: {
      label: "下楼走一圈，洗澡，告诉自己「周一再说」。",
      feedback: "散步+洗澡=免费重启键。焦虑还在，但换了跑道。",
    },
    optionC: {
      label: "继续躺。周日就是用来浪费的。",
      feedback: "把「没干啥」改名为「在充电」。",
    },
  },
  {
    title: "刷到一条「{salary_or_success}」的帖子，手指停了——你什么反应？",
    diagnosis: "算法投喂焦虑，你要接吗",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "从头看到尾三遍，怀疑人生——虽然跟你完全不搭。",
      feedback: "为一条焦虑广告搭进睡眠。发帖的可能也在焦虑。",
    },
    optionB: {
      label: "看两屏关掉，酸了两分钟，然后去干别的。",
      feedback: "酸正常。多数暴富帖在卖课。",
    },
    optionC: {
      label: "划走。别人赚多少跟我今晚要做什么没关系。",
      feedback: "你识破了一次投喂：不接，就不痛。",
    },
  },
  // ===== 职场场景 · 新增 =====
  {
    title: "你用AI写了方案交上去，总监在会上夸「这个思路很有想法」。你什么反应？",
    diagnosis: "夸的是你还是prompt",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "心跳加速说「谢谢」，心里想算不算作弊——每次开会都心虚。",
      feedback: "夸的是人还是prompt？你分不清，但把心虚背起来了。",
    },
    optionB: {
      label: "笑一笑。暗爽心虚对半，事后吐槽「我自己都没细看」。",
      feedback: "功劳接了。不多不少，介乎之间是上班常态。",
    },
    optionC: {
      label: "「谢谢。」坐下。没多说一个字。",
      feedback: "结果摆在那——谁写的重要吗。",
    },
  },
  {
    title: "刷到同行公司裁员消息——你会默默算自己的N+1够活几个月吗？",
    diagnosis: "给还没发生的事做了张Excel",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "算三遍补偿金、列月支出、翻招聘软件——HR根本没找你。",
      feedback: "焦虑比HR的名单先到。全套应急预案跑完。",
    },
    optionB: {
      label: "看两眼关掉，心跳快了几下。告诉自己「不是我们公司」。",
      feedback: "余光扫了一下悬崖。没掉下去，但知道它在。",
    },
    optionC: {
      label: "刷过去。别人的裁员不是我的KPI——活还在，电脑还开着。",
      feedback: "别人的地震不是你的震中。",
    },
  },
  {
    title: "{colleague}每天加班到十点。你六点活干完了，走的时候心虚吗？",
    diagnosis: "准时下班像在犯罪现场撤离",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "收书包跟做贼，绕开所有人。电梯里还在想「他们觉得我不够拼？」",
      feedback: "把准时下班活成越狱。合同写了六点——按合同办事。",
    },
    optionB: {
      label: "多坐十五分钟假装忙，把那封已读邮件又打开看一遍。",
      feedback: "为「准时」多付十五分钟演出费。观众没注意。",
    },
    optionC: {
      label: "准时收东西走。活干完了为什么要有负罪感？",
      feedback: "加班≠产出。灯亮着≠人在工作。",
    },
  },
  {
    title: "打开招聘软件刷了半小时——自己岗位薪资两年前就到顶了。什么感受？",
    diagnosis: "赛道变窄，不是你的腿短",
    sceneId: "work",
    sceneShort: "职场",
    sceneName: "职场全责大师",
    optionA: {
      label: "从行业报告看到天花板，心情从平静到绝望七分钟。怀疑整个职业选择。",
      feedback: "一个数字否定过去五年。上月还在帮实习生改方案——你跑在高原上。",
    },
    optionB: {
      label: "看了，关掉，有点闷。大环境就这样——咖啡不太香了。",
      feedback: "讯息是真的，你没必要假装不受影响。明天那杯还是热的。",
    },
    optionC: {
      label: "看了，认清行情。行情不可控——但今天该交的能交好。",
      feedback: "你控制不了曲线，能控制今天下午交什么。",
    },
  },
  // ===== 学习场景 · 新增 =====
  {
    title: "明天答辩，PPT改到第八版。指导老师说「可以了」——你还改吗？",
    diagnosis: "为已通过的东西继续加码",
    sceneId: "study",
    sceneShort: "学习",
    sceneName: "学习焦虑粉碎机",
    optionA: {
      label: "改到凌晨三点越改越慌，把可能被问的问题列了两页——一半不会问到。",
      feedback: "为十五分钟答辩准备诺贝尔奖水准。老师都说可以了。",
    },
    optionB: {
      label: "又改了第三页动画和第五页字体。躺床上还在排练开场白。",
      feedback: "第八版了。唯一在改的是你对自己的苛刻眼光。",
    },
    optionC: {
      label: "关电脑。八版够了——多改一遍不加分。",
      feedback: "剩下的改版不是加分，是给焦虑减税。",
    },
  },
  {
    title: "选方向/选{teacher}，所有人都给了建议。每种都有道理——你更乱了。怎么选？",
    diagnosis: "选项越多，你的答案越远",
    sceneId: "study",
    sceneShort: "学习",
    sceneName: "学习焦虑粉碎机",
    optionA: {
      label: "列成表对比两天：优劣、发展、天花板——越比对越选不出。",
      feedback: "别人地图全装进导航——报错：太多目的地。",
    },
    optionB: {
      label: "听所有人的，选最被推荐的。签字时心还飘——是自己的决定吗？",
      feedback: "选了最安全的路，方向盘停在别人手里。",
    },
    optionC: {
      label: "关了所有建议。问自己：凌晨两点愿为哪个方向起床。答案会来。",
      feedback: "别人的答案在笔记本上，你自己的在凌晨两点的心跳里。",
    },
  },
  // ===== 家庭场景 · 新增 =====
  {
    title: "月底转了笔钱给家里，卡里余额比预期少——你没跟任何人说。怎么想？",
    diagnosis: "你在养两个家",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "盯着余额看了很久，想开口说能不能少点——话说不出口。",
      feedback: "每月转账一次，你的憋也一次。同时照顾两个人的面子。",
    },
    optionB: {
      label: "转了，有点心疼但该给的。剩下日子紧一点。",
      feedback: "责任感和钱包同时在画勾。勾完就要精打细算。",
    },
    optionC: {
      label: "这月少转一点，给自己留五百。愧疚三分钟——先站着才能扶别人。",
      feedback: "第一次给自己留底气。三分钟愧疚是税——付完就安心。",
    },
  },
  {
    title: "饭桌上{relative}群攻「也该要孩子了」「你同学都二胎了」。你端着碗——怎么回？",
    diagnosis: "人生规划被端上了餐桌",
    sceneId: "family",
    sceneShort: "家庭",
    sceneName: "面子税征收处",
    optionA: {
      label: "低头吃饭，笑得很勉强。一顿饭咽下去的全是没说出口的话。",
      feedback: "胃在消化一整桌人的期待。没有一句你咽得下去。",
    },
    optionB: {
      label: "「快了快了。」应付过去。没吃出味道，但糊弄就算赢。",
      feedback: "「快了」是饭桌上最经济防弹衣。软但挡蹭。",
    },
    optionC: {
      label: "「生不生是我们自己的事。」夹菜，继续吃。不道歉不解释。",
      feedback: "不需要给一桌人提供人生说明书。",
    },
  },
  // ===== 生活场景 · 新增 =====
  {
    title: "体检报告在抽屉里放三天了还没拆。不看就等于没事吗？",
    diagnosis: "未拆封的信封替你保管平静",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "每次路过抽屉加快脚步。不做检查时好好的，做完反而觉得哪都不对。",
      feedback: "给自己加了个词：「我可能有点」。这是对未读报告的持仓。",
    },
    optionB: {
      label: "第三天拆了——还行，有几个箭头不算吓人。松了口气又想那几项。",
      feedback: "打开了。大多数好消息——但你还在看那几行箭头。",
    },
    optionC: {
      label: "当天拆了记下异常，挂了号。怕的不因避开而消失——因面对而缩小。",
      feedback: "一次挂号换三个月安心。恐惧从信封倒出来变成一行数据。",
    },
  },
  {
    title: "{friend}叫你去旅游——算了算预算说「最近忙」。今年第三次了，怎么破？",
    diagnosis: "「最近忙」=「我没钱」",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "拒绝后两天看别人旅游朋友圈，又酸又苦。连点赞都在算。",
      feedback: "一个「忙」字用三次——后面跟着不敢打开的旅行App。",
    },
    optionB: {
      label: "说「手头紧，下次吧」。这次没撒谎——松了口气。",
      feedback: "第一次把「没钱」放出口袋。不好意思正常，但没说谎。",
    },
    optionC: {
      label: "拒绝后约替代方案：「周末来我家煮面。」没钱不等于不见面。",
      feedback: "省了机票没省见人。一碗面——人情不打折。",
    },
  },
  {
    title: "试图躺平三天。第三天晚上焦虑到失眠——躺不平又卷不动。怎么办？",
    diagnosis: "脑子没批这个休假",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "躺三天越躺越焦虑，脑内跑完全部未完成的事——比上班还累。",
      feedback: "身体放倒了，脑内按了快进。三天跑完所有带版本号的结局。",
    },
    optionB: {
      label: "躺两天觉得不对，起来洗了个碗。手在动的时候脑子没空。",
      feedback: "洗一个碗——手替脑子做了决定。躺平不是一动不动。",
    },
    optionC: {
      label: "重新定义「躺平」：不干不该你干的。打了把游戏，睡了。",
      feedback: "从字典里删了「躺平」，换成「不参与的权力」。",
    },
  },
  {
    title: "打开屏幕使用时间——日均8小时。你关掉了页面。什么感受？",
    diagnosis: "手机比你更了解你的作息",
    sceneId: "life",
    sceneShort: "生活",
    sceneName: "我的一地鸡毛",
    optionA: {
      label: "看完刷得更凶——焦虑驱动的刷手机，像着火房间继续拉窗帘。",
      feedback: "用更多小时消化这个8小时。数字不变，屏幕后的你也没变。",
    },
    optionB: {
      label: "有点心虚，设了限额——第三天就关了。但至少那三天被约住了。",
      feedback: "三天没有下拉刷新的平静，大脑记得住。",
    },
    optionC: {
      label: "看一眼，放下出去走一圈。多走一步比多看一屏值。",
      feedback: "用脚替了手指。这一小时不归屏幕管。",
    },
  },
  // ===== 恋爱脑场景 =====
  {
    title: "{partner}已读不回两小时。你脑内在演什么剧情？",
    diagnosis: "灾难加载速度超过5G",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "心跳加快，翻遍TA所有社交平台找上线时间。每多一分钟就多一层戏：冷战了、烦我了、出事了——三选一。",
      feedback: "你在替一条已读不回跑完所有最坏剧本。TA可能只是在忙。",
    },
    optionB: {
      label: "反复点开对话框、关上、再点开。想发点什么又觉得发什么都暴露自己在等——于是继续等。",
      feedback: "什么都没发，但注意力已经锁在那行「已读」上了。",
    },
    optionC: {
      label: "放下手机做别的：不回可能真的在忙或者休息。",
      feedback: "你把安全感从TA的回复速度上拿回来了。",
    },
  },
  {
    title: "你翻了{partner}的{ex}的社交账号——从最新一条翻到三年前。这是什么心态？",
    diagnosis: "给已结束的关系做免费审计",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "越翻越比：颜值/钱/成功。为一个退场的人今晚睡不着。",
      feedback: "跟一个不参赛的人比。裁判只有你，给自己最低分。",
    },
    optionB: {
      label: "翻了十分钟就关了。有点好笑但酸。",
      feedback: "比以前关得快。酸没退完，门是关上的。",
    },
    optionC: {
      label: "没翻。剧本换了——不需要为下映电影继续排片。",
      feedback: "比较回路已关闭。前一场票房不关你事。",
    },
  },
  {
    title: "吵架后{partner}说「随你便」。三个字你翻了一夜——怎么办？",
    diagnosis: "三个字做完整长文本分析",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "分析潜台词到天亮：不在乎？不想谈？有别人？——脑内十二集狗血剧。",
      feedback: "三个字拍十二集网剧。自编自导自演。TA早睡了。",
    },
    optionB: {
      label: "没回，凌晨发「晚安」试探水温。没睡好，至少挂了信号灯。",
      feedback: "没追问——这是进步。一个信号灯就够了。",
    },
    optionC: {
      label: "回「冷静下明天说」。手机扣过去。",
      feedback: "把无限解读权交给明天的对话。",
    },
  },
  {
    title: "{partner}今天话特别少。你翻了所有对话找线索——是不是你做错了什么？",
    diagnosis: "把沉默当刑侦",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "翻聊天记录/复盘每句话/确认哪里错——心里开始打鼓。",
      feedback: "把别人的累当成对你的评级。替TA写了整天的日记。",
    },
    optionB: {
      label: "感觉到但没问。闷一晚，翻来覆去等不到天亮验证。",
      feedback: "不追是进步。虽然今晚安全感被扣了点利息。",
    },
    optionC: {
      label: "「今天是不是累了？」TA说嗯。你没追问——累就是累。",
      feedback: "问一个问题，收一个答案，停住。最简单的信任。",
    },
  },
  {
    title: "约会出门前衣服换了三套——最后穿了第一套。还有衣服在椅子上、在床上。你换不换？",
    diagnosis: "为七十几块的饭办时装周",
    sceneId: "love",
    sceneShort: "恋爱",
    sceneName: "恋爱脑退散中心",
    optionA: {
      label: "镜子前挑刺到迟到。TA催「到哪了」，你还在换第四套。",
      feedback: "五套服装竞选，全员落选。TA在等你，不是等走秀。",
    },
    optionB: {
      label: "换两套强行出门。一路想没穿那件会不会更好。",
      feedback: "把自己推出了门，心还挂衣柜里。TA看了一眼就笑了。",
    },
    optionC: {
      label: "穿最舒服的出门。TA约的是你，不是你的衣服。",
      feedback: "省四十分钟衣柜面试——够买一束花了。",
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
  study: { key: "workplace", pool: placePool.school }, // 学习场景复用 workplace 槽位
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
    study: [
      "「朋友圈PTSD」别人的进度是你给自己出的考卷。关掉红点，立刻。",
      "「间歇性比较」酸完能把自己拉回来。降低刷新频率即可。",
      "「比较系统已卸载」学自己的，不看别人。",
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
