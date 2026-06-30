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

// ===== 双行底部标注 =====
export interface FootNote {
  l1: string;
  l2: string;
}

// ===== 随机组合结果 =====
export interface ReleaseCombo {
  theme: ReleaseTheme;
  cat: CatMeta;
  msg: string;
  foot: FootNote;
}

export const themes: ReleaseTheme[] = [
  {
    id: "default",
    label: "经典黑框",
    cls: "",
    title: "✦ 内耗释放器",
    meta: "☁ 长按释放紧绷的思绪",
    fwHint: ["○ 扫描思绪气泡", "◎ 释放紧绷神经", "● 即将清空"],
    err: "[E] bug被猫拍扁了",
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
    err: "[E] 下载被猫中断",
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
  "今天下班后\n去小区草丛找找\n雨后探头的小猫\n找到了算赚到\n找不到就当散步",
  "今天允许自己\n放下那些没回的消息\n没做完的事情\n天不会塌下来\n你值得喘一口气",
  "今天不想努力了\n只想躺着被猫踩\n被踩一下算一下\n踩完了就起来\n继续搬砖",
  "把烦恼压缩打包\n扔进系统垃圾箱\n清空回收站\n释放 256MB\n心情内存",
  "允许自己卡在\n 99% 不动\n等一会就好了\n生活不是进度条\n不用每次都加载完",
  "今天允许你\n把待办划掉一半\n剩下的一半\n明天再说\n不够就后天",
];

export const footNotes: FootNote[] = [
  { l1: "生活不是考卷", l2: "允许自己搞砸" },
  { l1: "允许自己躺平", l2: "明天再说" },
  { l1: "及格就行", l2: "真的。" },
  { l1: "不是不上进", l2: "是活得明白了" },
  { l1: "系统提示", l2: "你已用完今天的焦虑配额" },
];

export const themeConfetti: Record<string, string[]> = {
  default: ["🌸", "✨", "🎉", "🎊", "💫", "🌟", "🎀", "🎈", "🌼", "🕊", "🌺", "✧"],
  terminal: ["▄", "▀", "▓", "░", "█", "▌", "▐", "▖", "▗", "▘", "▙", "▚"],
  recycle: ["📄", "📎", "🗂️", "⚙️", "🧩", "🔗", "📌", "✂️", "📏", "🖇️", "📐", "📁"],
  quantum: ["⚛️", "✦", "◈", "✧", "⋆", "⚡", "∞", "⊕", "⊗", "⊘", "⊙", "⊚"],
  loading: ["🌸", "✨", "🎉", "🎊", "💫", "🌟", "🎀", "🎈", "🌼", "🕊", "🌺", "✧"],
  battery: ["🌸", "✨", "🎉", "🎊", "💫", "🌟", "🎀", "🎈", "🌼", "🕊", "🌺", "✧"],
};
