// ===== 释放器主题配置 =====
export interface ReleaseTheme {
  id: string;
  label: string;
  cls: string;
  title: string;
  meta: string;
  fwHint: [string, string, string];
  err: string;
}

// ===== 猫咪元数据 =====
export interface CatMeta {
  id: string;
  label: string;
}

// ===== 随机组合结果 =====
export interface ReleaseCombo {
  theme: ReleaseTheme;
  cat: CatMeta;
  msg: string;
}

export const themes: ReleaseTheme[] = [
  {
    id: "default",
    label: "经典黑框",
    cls: "",
    title: "✦ 内耗释放器",
    meta: "☁ 长按释放紧绷的思绪",
    fwHint: ["○ 扫描思绪气泡", "◎ 释放紧绷神经", "● 即将清空"],
    err: "[E] bug被小动物拍扁了",
  },
  {
    id: "terminal",
    label: "终端 sudo",
    cls: "fw-theme-terminal",
    title: "$ rm -rf /内耗/",
    meta: "root@localhost ■ 长按执行",
    fwHint: ["扫描进程中...", "KILLING: 烦恼守护进程", "✔ Done."],
    err: "[E] 404 · 进程未找到",
  },
  {
    id: "recycle",
    label: "回收站",
    cls: "fw-theme-recycle",
    title: "清空内耗",
    meta: "🗑 长按回收 · 空间+256MB",
    fwHint: ["整理碎片中", "压缩缓存...", "回收完成 ✓"],
    err: "[E] 被丢进回收站了",
  },
  {
    id: "quantum",
    label: "量子观测",
    cls: "fw-theme-quantum",
    title: "观察者效应",
    meta: "⚛ 观测即改变 · 长按坍缩",
    fwHint: ["扫描叠加态", "波函数震荡中", "⚡ 坍缩完成"],
    err: "[E] 观测者干扰了结果",
  },
  {
    id: "loading",
    label: "加载条",
    cls: "fw-theme-loading",
    title: "释放进度",
    meta: "⏳ 长按加速下载",
    fwHint: ["连接中...", "正在解压烦恼", "解除完成 ✓"],
    err: "[E] 下载被小动物中断",
  },
  {
    id: "battery",
    label: "电池充电",
    cls: "fw-theme-battery",
    title: "电量恢复中",
    meta: "🔋 长按充满",
    fwHint: ["涓流充电", "快充模式", "⚡ 满电"],
    err: "[E] 电量焦虑已消除",
  },
];

export const cats: CatMeta[] = [
  { id: "v1", label: "死鱼眼黑猫" },
  { id: "v2", label: "圆眼红围脖" },
  { id: "v3", label: "歪头大眼睛" },
  { id: "v4", label: "仰头翻肚猫" },
];

export const msgs: string[] = [
  "今天下班后\n去小区草丛找找\n雨后探头的小动物\n找到了算赚到\n找不到就当散步",
  "今天允许自己\n放下那些没回的消息\n没做完的事情\n天不会塌下来\n你值得喘一口气",
  "今天不想努力了\n只想和毛茸茸贴贴\n贴一下算一下\n充完电就起来\n继续搬砖",
  "把烦恼压缩打包\n扔进系统垃圾箱\n清空回收站\n释放 256MB\n心情内存",
  "允许自己卡在\n99% 不动\n等一会就好了\n生活不是进度条\n不用每次都加载完",
  "今天允许你\n把待办划掉一半\n剩下的一半\n明天再说\n不够就后天",
  "那些让你焦虑的事\n三个月后再看\n根本不是事\n现在先喝口水",
  "你已经做得够好了\n不是的——\n这句话不是安慰\n是事实",
  "允许自己\n偶尔摆烂\n地球照转\n天没塌\n歇够了再走",
  "别把网图\n当成别人的人生\n你看到的\n只是他们的精选集",
  "今天起\n下班后不回非紧急消息\n这不是摸鱼\n这是对自己负责",
  "别人的评价\n是他的作业\n你的感受\n才是你的答案",
  "累了就休息\n这不是偷懒\n这是系统维护\n强制重启",
  "今天的你\n已经达标了\n剩下的\n明天再说",
  "今天允许自己\n把「应该」换成「可以」\n可以不回复\n可以不解释\n可以不完美",
  "你的情绪\n不需要向任何人\n出示发票\n难受就难受\n它自己会过期",
  "把手机翻过去\n世界不会塌\nTA 不回\n只是 TA 的事\n不是你的错",
  "今天做的每一件小事\n都在替你活着\n洗个碗也算\n喝口水也算\n你已经在路上了",
  "别总为别人\n把灯留到凌晨\n你的电量\n也只够照亮一个人\n那个人是你",
  "烦恼不是你的任务\n是路过你头顶的云\n抬头看看\n然后继续走\n它自己会散"];


export const themeConfetti: Record<string, string[]> = {
  default: ["🌸", "✨", "🎉", "🎊", "💫", "🌟", "🎀", "🎈", "🌼", "🕊", "🌺", "✧"],
  terminal: ["▄", "▀", "▓", "░", "█", "▌", "▐", "▖", "▗", "▘", "▙", "▚"],
  recycle: ["📄", "📎", "🗂️", "⚙️", "🧩", "🔗", "📌", "✂️", "📏", "🖇️", "📐", "📁"],
  quantum: ["⚛️", "✦", "◈", "✧", "⋆", "⚡", "∞", "⊕", "⊗", "⊘", "⊙", "⊚"],
  loading: ["🌸", "✨", "🎉", "🎊", "💫", "🌟", "🎀", "🎈", "🌼", "🕊", "🌺", "✧"],
  battery: ["🌸", "✨", "🎉", "🎊", "💫", "🌟", "🎀", "🎈", "🌼", "🕊", "🌺", "✧"],
};
