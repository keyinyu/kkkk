"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  SYNC_DELETED_STORAGE,
  SYNC_KEY_STORAGE,
  createEmptyDeletedState,
  fetchCloudState,
  formatSyncKey,
  generateSyncKey,
  getSyncApiOrigin,
  mergeWorkspaceStates,
  normalizeSyncKey,
  saveCloudState,
} from "./cloud-sync";
import type { CloudWorkspaceState, SyncDeletedState } from "./cloud-sync";
import "./sync.css";

type View = "overview" | "records" | "analysis" | "experts" | "knowledge" | "library" | "travel";
type RecordKind = "拜访" | "课题" | "研究" | "会议";
type ExpertTag = "KOL" | "新增KOL" | "普通";
type InsightTag = "有用" | "待跟进" | "无用";
type KnowledgeCategory = "基础信息" | "用法用量" | "循证证据" | "安全性" | "相互作用" | "场景问答" | "合规边界";
type SyncStatus = "未开启" | "正在同步" | "已同步" | "等待云端" | "同步冲突" | "同步失败";

type Expert = {
  id: number;
  updatedAt?: string;
  name: string;
  hospital: string;
  department: string;
  title: string;
  tag: ExpertTag;
  focus: string;
  visits: number;
};

type MslRecord = {
  id: number;
  updatedAt?: string;
  kind: RecordKind;
  date: string;
  day: number;
  time: string;
  expert: string;
  hospital: string;
  department: string;
  title: string;
  goal: string;
  content: string;
  insight: string;
  insightTag: InsightTag;
  visitNo: number;
  duration: string;
  audio?: string;
  project?: {
    studyType: string;
    protocolFile: string;
    sheetUrl: string;
    status: string;
  };
  meeting?: {
    meetingType: string;
    location: string;
    agendaFile: string;
    focus: string;
  };
};

type Trip = {
  id: number;
  updatedAt?: string;
  dateRange: string;
  from: string;
  to: string;
  purpose: string;
  status: "待出发" | "进行中" | "已完成";
  transport: string;
  hotel: string;
};

type ProductKnowledge = {
  id: string;
  updatedAt?: string;
  category: KnowledgeCategory;
  question: string;
  answer: string;
  highlights: string[];
  source: string;
  boundary: string;
  keywords: string[];
  manual?: boolean;
};

const expertsSeed: Expert[] = [
  {
    id: 1,
    name: "王景川",
    hospital: "上海市第一人民医院",
    department: "睡眠医学中心",
    title: "主任医师",
    tag: "KOL",
    focus: "OSA 共病失眠、呼吸安全",
    visits: 3,
  },
  {
    id: 2,
    name: "李岚",
    hospital: "华东医院",
    department: "心理医学科",
    title: "主任医师",
    tag: "新增KOL",
    focus: "焦虑抑郁共病失眠",
    visits: 2,
  },
  {
    id: 3,
    name: "刘启明",
    hospital: "上海市精神卫生中心",
    department: "成瘾医学科",
    title: "副主任医师",
    tag: "KOL",
    focus: "BZD 减停与转换",
    visits: 2,
  },
  {
    id: 4,
    name: "周若宁",
    hospital: "复旦大学附属中山医院",
    department: "老年医学科",
    title: "副主任医师",
    tag: "普通",
    focus: "老年失眠与多重用药",
    visits: 1,
  },
  {
    id: 5,
    name: "陈卓",
    hospital: "上海交通大学医学院附属瑞金医院",
    department: "呼吸与危重症医学科",
    title: "主任医师",
    tag: "新增KOL",
    focus: "COPD、OSA 与睡眠管理",
    visits: 1,
  },
];

const recordsSeed: MslRecord[] = [
  {
    id: 1,
    kind: "拜访",
    date: "2026-07-31",
    day: 31,
    time: "10:30",
    expert: "王景川",
    hospital: "上海市第一人民医院",
    department: "睡眠医学中心",
    title: "第三次拜访 · OSA 共病失眠",
    goal: "验证价格顾虑是否化解，并了解科室准入所需材料。",
    content:
      "王主任认可 DORA 在 OSA 患者中的呼吸安全价值，但认为科室准入不能只靠小样本 RCT。他更希望看到全严重度人群的数据整合、真实世界使用反馈，以及药事会可直接审阅的循证摘要。对于价格，他认为应精准定位于传统药受限或效果减退的患者，而不是泛化使用。",
    insight:
      "基于科室准入需要兼顾证据层级与院内决策效率，专家认为 OSA 全严重度证据与真实世界反馈必须形成可审阅的完整证据链，因此我们可以准备一页式准入循证包并邀请其共同确认核心终点。",
    insightTag: "待跟进",
    visitNo: 3,
    duration: "36 分钟",
    audio: "王景川主任_0731.m4a",
  },
  {
    id: 2,
    kind: "会议",
    date: "2026-07-29",
    day: 29,
    time: "14:00",
    expert: "会议日程",
    hospital: "线上会议室",
    department: "学术会议",
    title: "精神科联合科室会",
    goal: "联用安全性、共病失眠跨科室协作。",
    content:
      "多位医生关注 SSRI 初期加重失眠时的处理，以及长期联用的安全性。李主任提出，比单纯强调睡眠改善更重要的是不干扰现有抗抑郁方案，并希望获得西酞普兰联用研究全文。",
    insight:
      "基于精神科首先关注原有治疗方案的稳定性，专家认为联用安全是接受新机制的前置条件，因此我们可以下次聚焦 PK 相互作用证据并收集 1–2 例使用反馈。",
    insightTag: "有用",
    visitNo: 2,
    duration: "48 分钟",
    meeting: {
      meetingType: "科室会",
      location: "线上会议室",
      agendaFile: "精神科联合科室会_日程.pdf",
      focus: "联用安全性、共病失眠跨科室协作",
    },
  },
  {
    id: 3,
    kind: "课题",
    date: "2026-07-24",
    day: 24,
    time: "09:30",
    expert: "刘启明",
    hospital: "上海市精神卫生中心",
    department: "成瘾医学科",
    title: "BZD 转换病例系列课题讨论",
    goal: "确认观察终点与课题可行性。",
    content:
      "刘主任认为延迟交叉减量法可落地，但真实世界患者依从性与戒断症状记录是难点。建议将 BWSQ、ISI 和原药减量比例作为核心观察指标，并把 4–8 周转换完成率作为探索终点。",
    insight:
      "基于成瘾患者转换过程的依从性决定课题质量，专家认为标准化量表与减量节点必须同步记录，因此我们可以把访视表简化为三阶段并先开展 5 例可行性观察。",
    insightTag: "有用",
    visitNo: 2,
    duration: "42 分钟",
    project: {
      studyType: "IIT",
      protocolFile: "BZD转换病例系列_IIT方案_v2.1.pdf",
      sheetUrl: "https://docs.google.com/spreadsheets/",
      status: "方案讨论中",
    },
  },
  {
    id: 4,
    kind: "研究",
    date: "2026-07-18",
    day: 18,
    time: "16:00",
    expert: "周若宁",
    hospital: "复旦大学附属中山医院",
    department: "老年医学科",
    title: "老年失眠安全性证据交流",
    goal: "了解老年科用药决策中最关键的安全维度。",
    content:
      "周主任最关心跌倒、认知与多重用药，不接受仅以年龄亚组推断总体安全性。希望看到真实世界老年人群资料和与 CYP3A4 相关的相互作用速查。",
    insight:
      "基于老年科将可管理的用药风险置于单一疗效之前，专家认为相互作用与跌倒风险的可操作信息更有价值，因此我们可以用风险分层清单替代泛化的安全性宣讲。",
    insightTag: "待跟进",
    visitNo: 1,
    duration: "28 分钟",
  },
];

const tripsSeed: Trip[] = [
  {
    id: 1,
    dateRange: "08/06 — 08/08",
    from: "上海",
    to: "杭州",
    purpose: "华东睡眠医学协作会",
    status: "待出发",
    transport: "G7351 · 08/06 08:05",
    hotel: "杭州城中香格里拉 · 2 晚",
  },
  {
    id: 2,
    dateRange: "07/18 — 07/19",
    from: "上海",
    to: "南京",
    purpose: "老年睡眠管理专题会",
    status: "已完成",
    transport: "G7008 · 已归档",
    hotel: "南京金陵饭店 · 已归档",
  },
];

const productKnowledgeSeed: ProductKnowledge[] = [
  {
    id: "positioning-mechanism",
    category: "基础信息",
    question: "达利雷生的产品定位和作用机制是什么？",
    answer: "现有资料将其描述为用于成人失眠治疗的双重食欲素受体拮抗剂（DORA），通过阻断 OX1R/OX2R、降低过度觉醒信号来促进睡眠。",
    highlights: ["靶点：OX1R / OX2R", "作用方向：降低过度觉醒", "不作用于 GABA 受体"],
    source: "盐酸达利雷生片说明书；MSL 首次拜访资料第二、三章",
    boundary: "机制信息不能外推为治疗焦虑或抑郁；获批适应证与具体表述以中国最新版说明书为准。",
    keywords: ["机制", "DORA", "食欲素", "OX1R", "OX2R", "GABA", "适应证"],
  },
  {
    id: "indication-reassessment",
    category: "基础信息",
    question: "中国说明书中的适应证和复评提示是什么？",
    answer: "用于治疗以入睡困难和／或睡眠维持困难为特征的成人失眠患者。若治疗 7–10 天后仍未改善，应重新评估是否存在需要处理的共病或其他诊断。",
    highlights: ["人群：成人", "症状：入睡困难和／或睡眠维持困难", "7–10 天未改善：重新评估"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：适应证、注意事项）",
    boundary: "适应证不等同于对所有睡眠问题均适用；诊断、共病筛查与治疗复评由临床医生完成。",
    keywords: ["适应证", "成人", "入睡困难", "睡眠维持", "失眠", "7天", "10天", "复评"],
  },
  {
    id: "dose-quick-check",
    category: "用法用量",
    question: "常规剂量和服药时间怎么快速核对？",
    answer: "中国说明书推荐每晚 25–50 mg，最多每晚一次；在睡前 30 分钟内服用，且距离计划醒来至少 7 小时。随餐或餐后不久服用可能延迟起效。",
    highlights: ["每晚：25–50 mg", "最多每晚一次", "计划醒来前至少 7 小时"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：用法用量）",
    boundary: "剂量由医生结合合并用药和肝功能确定；患者不应自行增减剂量或重复服药。",
    keywords: ["剂量", "25mg", "50mg", "肝功能", "CYP3A4", "抑制剂", "诱导剂", "睡前"],
  },
  {
    id: "hepatic-cyp3a4-dose",
    category: "相互作用",
    question: "肝功能和 CYP3A4 联用如何调整？",
    answer: "中度肝功能损害（Child-Pugh 7–9 分）或联用中效 CYP3A4 抑制剂时，说明书将最大剂量限制为每晚 25 mg；重度肝损害、强效 CYP3A4 抑制剂，以及中／强效 CYP3A4 诱导剂列为不推荐或避免使用。",
    highlights: ["中度肝损害：最大 25 mg", "中效 CYP3A4 抑制剂：25 mg", "强抑制剂及中／强诱导剂：避免"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：用法用量、药物相互作用）",
    boundary: "需核对具体药物的酶作用强度；本卡不替代完整合并用药审查。",
    keywords: ["肝功能", "Child-Pugh", "CYP3A4", "强效抑制剂", "中效抑制剂", "诱导剂", "剂量调整"],
  },
  {
    id: "pk-profile",
    category: "基础信息",
    question: "关键药代参数有哪些？",
    answer: "资料列示达峰时间约 1–2 小时、终末半衰期约 8 小时，主要经 CYP3A4 代谢；高脂餐可能延迟达峰，因此交流时应同时提示规范服用。",
    highlights: ["Tmax：约 1–2 小时", "终末半衰期：约 8 小时", "主要代谢通路：CYP3A4"],
    source: "盐酸达利雷生片说明书（药代动力学）；MSL FAQ 13",
    boundary: "药代参数用于解释作用时间，不等同于对个体次日功能或驾驶安全的保证。",
    keywords: ["药代", "PK", "Tmax", "半衰期", "8小时", "高脂餐", "代谢"],
  },
  {
    id: "contraindications",
    category: "安全性",
    question: "哪些情况属于说明书禁忌？",
    answer: "对本品活性成分或任何辅料有超敏反应者，以及发作性睡病患者禁用。",
    highlights: ["超敏反应：禁用", "发作性睡病：禁用", "用药前核对诊断与过敏史"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：禁忌）",
    boundary: "禁忌清单之外仍需完整评估警示、不良反应、共病和合并用药。",
    keywords: ["禁忌", "过敏", "超敏", "发作性睡病", "narcolepsy"],
  },
  {
    id: "common-adverse-reactions",
    category: "安全性",
    question: "III 期研究中常见不良反应有哪些？",
    answer: "说明书汇总的研究 1 中，发生率至少 5% 且高于安慰剂的最常见不良反应为头痛。嗜睡／疲劳、头晕和恶心也在不良反应表中列出。",
    highlights: ["头痛：25 mg 6%、50 mg 7%、安慰剂 5%", "嗜睡／疲劳：6%、5%、4%", "头晕：2%、3%、2%"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：不良反应，研究 1）",
    boundary: "百分比来自特定临床试验，并非个体发生率预测；完整安全性交流不能只列常见事件。",
    keywords: ["不良反应", "头痛", "嗜睡", "疲劳", "头晕", "恶心", "发生率"],
  },
  {
    id: "driving-next-day",
    category: "安全性",
    question: "次日功能和驾驶风险应怎样沟通？",
    answer: "本品属于中枢神经系统抑制剂，可能影响日间觉醒。说明书提示，50 mg 在部分受试者中观察到驾驶能力受损；睡眠时间不足或超过推荐剂量时风险更高。",
    highlights: ["保证至少 7 小时睡眠时间", "50 mg：部分受试者出现驾驶能力受损", "剂量越高，日间损害风险可能增加"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：中枢抑制和日间损害）",
    boundary: "群体平均结果不能保证个体次日无影响；患者应根据医生建议判断是否驾驶或操作机器。",
    keywords: ["驾驶", "次日", "日间功能", "中枢抑制", "觉醒", "7小时", "操作机器"],
  },
  {
    id: "alcohol-cns-depressants",
    category: "相互作用",
    question: "与酒精或其他中枢抑制剂合用要注意什么？",
    answer: "酒精及其他中枢神经系统抑制剂可能与本品产生叠加作用，增加中枢抑制和日间损害风险。说明书要求避免饮酒；与其他中枢抑制剂合用时可能需要调整剂量。",
    highlights: ["避免饮酒", "中枢抑制作用可能叠加", "合用时重新评估剂量与日间风险"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：注意事项、药物相互作用）",
    boundary: "不要把某一种联用研究外推为所有镇静药物均安全；需逐一核对药物与患者风险。",
    keywords: ["酒精", "饮酒", "中枢抑制剂", "镇静", "联用", "日间损害"],
  },
  {
    id: "complex-sleep-behaviour",
    category: "安全性",
    question: "出现复杂睡眠行为时如何处理？",
    answer: "梦游、睡眠驾驶或在未完全清醒时进行其他活动可发生于首次或后续使用。若出现复杂睡眠行为，说明书要求立即停药，并进行医学评估。",
    highlights: ["可在首次或后续用药时发生", "可伴事后遗忘", "出现后：立即停药并评估"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：复杂睡眠行为）",
    boundary: "这是重要安全警示，不应以发生率低或既往无病史为由淡化。",
    keywords: ["梦游", "睡眠驾驶", "复杂睡眠行为", "遗忘", "停药", "安全警示"],
  },
  {
    id: "depression-suicide-warning",
    category: "安全性",
    question: "抑郁或自杀风险相关警示是什么？",
    answer: "说明书提示，失眠和抑郁可能相互关联；对抑郁患者使用镇静催眠药后，抑郁症状恶化及自杀想法或行为的风险可能增加，需要监测异常情绪与行为变化。",
    highlights: ["关注抑郁症状变化", "关注自杀想法或行为", "异常变化需要及时医学评估"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：抑郁恶化／自杀想法）",
    boundary: "本品未获批用于治疗焦虑或抑郁；任何情绪量表变化都不能外推为抗抑郁疗效。",
    keywords: ["抑郁", "自杀", "情绪", "警示", "焦虑", "行为变化"],
  },
  {
    id: "phase-3-evidence",
    category: "循证证据",
    question: "III 期研究对夜间睡眠与日间功能说明了什么？",
    answer: "两项多中心随机双盲 III 期试验显示，25 mg 和 50 mg 改善部分睡眠结局；50 mg 组同时改善了失眠相关日间功能量表结局。",
    highlights: ["研究设计：两项随机双盲 III 期试验", "夜间：睡眠结局改善", "日间：50 mg 组 IDSIQ 结局改善"],
    source: "Mignot E, et al. Lancet Neurol. 2022；01_核心临床研究/03_Mignot2022达利雷生3期.pdf",
    boundary: "引用时需同时说明剂量、终点、时间点及与安慰剂的比较，不把群体结果承诺为个体获益。",
    keywords: ["III期", "疗效", "WASO", "LPS", "IDSIQ", "日间功能", "Mignot"],
  },
  {
    id: "citalopram-interaction",
    category: "相互作用",
    question: "与西酞普兰联用的证据边界是什么？",
    answer: "健康受试者 I 期研究评估了达利雷生 50 mg 与西酞普兰 20 mg 联用，未观察到有临床意义的相互 PK 影响；PD 表现仍需结合中枢抑制效应谨慎解读。",
    highlights: ["人群：健康受试者", "设计：I 期 PK/PD 研究", "不能外推到所有 SSRI/SNRI 或复杂共病患者"],
    source: "Berger B, et al. Eur Neuropsychopharmacol. 2021; PMID: 34098518",
    boundary: "不要概括为“与所有抗抑郁药都无相互作用”；具体合并用药仍应查询说明书和相互作用数据库。",
    keywords: ["西酞普兰", "SSRI", "抗抑郁药", "相互作用", "PK", "PD", "联用"],
  },
  {
    id: "osa-respiratory",
    category: "安全性",
    question: "OSA／COPD 共病失眠的呼吸安全证据如何表述？",
    answer: "说明书汇总了未治疗轻度至重度 OSA 及中度 COPD 患者的研究，整体上未见呼吸暂停／低通气指标增加或夜间血氧下降；交流时仍需说明研究规模、周期与人群边界。",
    highlights: ["OSA：未治疗轻度至重度研究", "COPD：中度患者研究", "指标：AHI 与夜间 SpO₂"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：呼吸功能受损）；Boof ML, et al. Sleep Med. 2022",
    boundary: "不能表述为“绝对不抑制呼吸”或覆盖所有呼吸功能受损患者；严重共病仍需个体评估。",
    keywords: ["OSA", "COPD", "呼吸", "AHI", "血氧", "SpO2", "睡眠呼吸暂停", "安全"],
  },
  {
    id: "long-term-evidence",
    category: "循证证据",
    question: "长期使用和停药相关证据怎么说？",
    answer: "40 周扩展研究共纳入 804 人、801 人接受治疗；总体治疗期间不良事件发生率在各组间相近。研究中睡眠与日间功能改善得以维持，停药观察期未见提示戒断相关症状或反跳加重。",
    highlights: ["总观察期：最长约 12 个月", "入组 804 人，治疗 801 人", "研究未见新的长期安全信号"],
    source: "Kunz D, et al. CNS Drugs. 2023;37:93–106；01_核心临床研究/02_Kunz2023长期扩展.pdf",
    boundary: "长期研究不等于所有患者均适合无限期用药；需结合诊断复评、不良反应和个体治疗目标。",
    keywords: ["长期", "12个月", "耐受", "停药", "反跳", "安全性", "Kunz"],
  },
  {
    id: "older-adults",
    category: "循证证据",
    question: "老年患者的疗效和安全性证据如何解读？",
    answer: "随机试验的年龄亚组分析显示，≥65 岁与较年轻成人在夜间睡眠结局上均有改善；50 mg 的日间功能改善方向相近。中国说明书不要求仅因年龄减量，但提示嗜睡／疲劳可能随年龄增加，并强调跌倒风险。",
    highlights: ["亚组：≥65 岁 364 人", "夜间结局：老年与较年轻成人均改善", "说明书：警惕嗜睡、疲劳与跌倒"],
    source: "Fietze I, et al. Drugs Aging. 2022;39:795–810；01_核心临床研究/01_Daridorexant老年vs年轻二次分析.pdf；中国说明书",
    boundary: "亚组结果不应表述为“老年人绝无跌倒风险”；多重用药、认知、步态与既往跌倒史仍需个体评估。",
    keywords: ["老年", "65岁", "跌倒", "嗜睡", "疲劳", "年龄亚组", "剂量"],
  },
  {
    id: "special-populations",
    category: "用法用量",
    question: "特殊人群用药有哪些快速核对点？",
    answer: "中度肝损害者最大剂量为每晚 25 mg，重度肝损害者不推荐使用；老年患者无需仅因年龄调整剂量。儿童和青少年的安全性与有效性尚未确立。",
    highlights: ["中度肝损害：最大 25 mg", "重度肝损害：不推荐", "儿童／青少年：尚未确立"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：特殊人群用药）",
    boundary: "特殊人群卡片仅作筛查提示；妊娠、哺乳、肝肾功能和合并用药仍需回到完整说明书。",
    keywords: ["特殊人群", "肝损害", "老年", "儿童", "青少年", "剂量"],
  },
  {
    id: "pregnancy-lactation",
    category: "安全性",
    question: "妊娠与哺乳期证据有哪些边界？",
    answer: "妊娠期尚无可用的人体数据。哺乳研究显示，单次 50 mg 后进入乳汁的量约为母体剂量的 0.02%，但不能排除婴儿过度嗜睡风险。",
    highlights: ["妊娠：缺乏人体数据", "乳汁暴露：约母体剂量 0.02%", "婴儿过度嗜睡风险不能排除"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：孕妇及哺乳期妇女用药）",
    boundary: "低乳汁暴露不等于已证实对婴儿安全；应由医生综合母体获益、喂养计划与婴儿风险决策。",
    keywords: ["妊娠", "怀孕", "哺乳", "乳汁", "婴儿", "嗜睡", "0.02%"],
  },
  {
    id: "abuse-dependence",
    category: "安全性",
    question: "滥用、依赖和停药应该怎样准确表述？",
    answer: "说明书记录，在最长 12 个月的临床研究中未报告提示药物滥用倾向的事件；停药后也未观察到提示戒断的体征或症状。",
    highlights: ["最长研究期：12 个月", "临床研究中未报告滥用倾向事件", "停药观察中未见提示戒断的体征或症状"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：药物滥用和依赖）；Kunz 2023 长期扩展研究",
    boundary: "应表述为“研究中未观察到”，不能简化为“完全无依赖、无反跳”或对所有人作保证。",
    keywords: ["滥用", "依赖", "戒断", "停药", "反跳", "12个月"],
  },
  {
    id: "narrow-index-substrates",
    category: "相互作用",
    question: "对窄治疗指数药物和 P-gp 底物要注意什么？",
    answer: "说明书提示，本品可能增加部分窄治疗指数 CYP3A4 底物或 P-gp 底物的暴露；合用时应查阅相应底物药物说明书并加强监测。",
    highlights: ["窄治疗指数 CYP3A4 底物：谨慎", "P-gp 底物：可能增加暴露", "按底物说明书决定监测或调整"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：药物相互作用）",
    boundary: "不能仅凭通路判断临床后果；需核对具体药物、剂量、治疗窗和患者状态。",
    keywords: ["窄治疗指数", "CYP3A4底物", "P-gp", "地高辛", "暴露", "监测", "相互作用"],
  },
  {
    id: "european-guideline-cbti",
    category: "循证证据",
    question: "2023 欧洲失眠指南如何定位 CBT-I 与药物治疗？",
    answer: "指南将 CBT-I 推荐为成人慢性失眠的一线治疗，包括存在共病者；当 CBT-I 不足时，可考虑药物干预。指南对食欲素受体拮抗剂的使用提出了分时长、权衡获益与风险的建议。",
    highlights: ["CBT-I：慢性失眠一线", "CBT-I 不足：可考虑药物", "长期用药：个案权衡并定期复评"],
    source: "Riemann D, et al. J Sleep Res. 2023;32:e14035；04_指南与共识/05.05_2023-欧洲失眠指南.pdf",
    boundary: "这是欧洲指南，不替代中国说明书或本地诊疗规范；交流时需说明地区与证据更新时间。",
    keywords: ["指南", "欧洲", "CBT-I", "认知行为治疗", "一线治疗", "慢性失眠"],
  },
  {
    id: "nice-review-cycle",
    category: "合规边界",
    question: "NICE TA922 对使用与复评周期提出了什么建议？",
    answer: "NICE 建议在长期失眠且 CBT-I 已尝试但无效、不可获得或不适用时考虑达利雷生；开始治疗后 3 个月内评估疗效，反应不足则停用，继续治疗者应定期复评。",
    highlights: ["适用前提：CBT-I 无效、不可获得或不适用", "3 个月内评估", "继续治疗：定期复评"],
    source: "NICE Technology Appraisal TA922 (2023)；04_指南与共识/05.01_2023 NICE 技术评价指南.pdf",
    boundary: "NICE 建议服务于英国 NHS，并包含卫生经济学判断；不能直接当作中国适应证、报销或处方规则。",
    keywords: ["NICE", "TA922", "英国", "CBT-I", "3个月", "复评", "停药", "NHS"],
  },
  {
    id: "onset-expectation",
    category: "场景问答",
    question: "患者问“多久入睡、多久起效”，怎样回答更准确？",
    answer: "说明书要求在睡前 30 分钟内服用，但这不是“30 分钟必然入睡”的承诺。III 期研究中的 LPS 是群体平均终点及较基线变化，不能直接换算为某位患者当晚的固定入睡时间。",
    highlights: ["睡前 30 分钟内服用", "LPS 是研究终点，不是个体倒计时", "7–10 天未改善：重新评估"],
    source: "盐酸达利雷生片说明书（用法用量、注意事项）；Mignot E, et al. Lancet Neurol. 2022；《达利雷生 FAQ》V2",
    boundary: "不承诺首夜起效、固定分钟数或必须连续使用某一疗程；应结合规范服药、睡眠机会、共病和合并用药评估。",
    keywords: ["多久入睡", "多久起效", "起效", "LPS", "睡前30分钟", "首夜", "疗效评估", "7天", "10天"],
  },
  {
    id: "night-awakening-redose",
    category: "用法用量",
    question: "夜间醒来后可以追加一片吗？",
    answer: "不可以自行追加。中国说明书规定每晚服用不得超过一次，并要求距计划觉醒时间至少 7 小时；夜间再次服用可能造成超量或增加次日功能受损风险。",
    highlights: ["每晚最多一次", "距计划觉醒至少 7 小时", "夜间醒来不追加"],
    source: "盐酸达利雷生片说明书（2025-06-17 核准版：用法用量）；《达利雷生 FAQ》V2 问题 11",
    boundary: "患者不应自行补服、加量或改变服药时间；反复夜间觉醒应由医生重新评估失眠表型与治疗方案。",
    keywords: ["夜间醒来", "起夜", "追加", "补服", "重复服药", "每晚一次", "7小时", "过量"],
  },
  {
    id: "renal-impairment-pk",
    category: "用法用量",
    question: "肾功能不全患者需要怎样核对？",
    answer: "中国说明书药代资料显示，轻度至重度肾功能不全在未接受透析的研究条件下，对达利雷生药代动力学无临床显著影响；与肝功能不同，说明书未因肾功能单独列出最大 25 mg 的限制。",
    highlights: ["证据性质：特殊人群药代资料", "重度肾损害研究：未接受透析", "仍需核对共病与合并用药"],
    source: "盐酸达利雷生片说明书（临床药理：特殊人群）；《达利雷生 FAQ》V2 问题 17",
    boundary: "不能外推至透析患者，也不代表肾功能不全患者无需整体风险评估；实际处方仍以最新版说明书和医生判断为准。",
    keywords: ["肾功能", "肾功能不全", "肾损害", "透析", "肌酐清除率", "特殊人群", "剂量调整"],
  },
  {
    id: "sleep-paralysis-hallucinations",
    category: "安全性",
    question: "睡眠瘫痪、入睡前幻觉或猝倒样症状如何沟通？",
    answer: "说明书提示可能出现睡眠性瘫痪、入睡前／醒前幻觉，以及食欲素受体拮抗剂相关的轻度猝倒样症状。处方前应向患者解释这些事件，出现后需及时医学评估。",
    highlights: ["睡眠瘫痪：25 mg 0.5%、50 mg 0.3%", "入睡前／醒前幻觉：25 mg 0.6%", "关注数秒至数分钟的腿部无力"],
    source: "盐酸达利雷生片说明书（不良反应、注意事项）",
    boundary: "发生率来自特定试验；不能与发作性睡病混为一谈。发作性睡病本身属于禁忌。",
    keywords: ["睡眠瘫痪", "鬼压床", "入睡前幻觉", "醒前幻觉", "猝倒", "腿无力", "发作性睡病"],
  },
  {
    id: "nightmares-abnormal-dreams",
    category: "安全性",
    question: "出现梦魇、异常做梦或“梦多”时怎么处理？",
    answer: "梦魇或异常做梦属于说明书列出的上市后偶见不良反应。应了解发生时间、严重程度、是否伴梦游或其他复杂睡眠行为，并由医生判断继续观察、调整或停药。",
    highlights: ["上市后：偶见", "先区分单纯梦境与复杂睡眠行为", "伴梦游等行为：立即停药并评估"],
    source: "盐酸达利雷生片说明书（上市后经验、复杂睡眠行为）；《达利雷生 FAQ》V2 问题 8–9",
    boundary: "“梦多”不是药物起效的证明，也不能统一承诺一周后自行缓解；若出现复杂睡眠行为，应按说明书立即停药。",
    keywords: ["梦魇", "噩梦", "异常做梦", "梦多", "梦游", "复杂睡眠行为", "上市后"],
  },
  {
    id: "sleep-architecture-phase2",
    category: "循证证据",
    question: "达利雷生对睡眠结构的证据到什么程度？",
    answer: "一项日本 II 期试验的 PSG 再分析纳入 47 名失眠患者，短期交叉观察显示随剂量增加，LPS、WASO 和持续觉醒次数下降，N1 时长减少，N2、N3 与 REM 时长增加。",
    highlights: ["样本量：47 人", "设计：随机短期交叉、每个条件 2 晚", "PSG：睡眠连续性与分期指标"],
    source: "Yagi T, et al. Sleep Biol Rhythms. 2026; doi:10.1007/s41105-025-00628-2；07_相关资料/P19 日本 II 期睡眠结构文献",
    boundary: "样本小、年龄 16–64 岁且排除了多种共病；不能概括为对所有患者“完全恢复自然睡眠结构”，也不能替代长期临床结局。",
    keywords: ["睡眠结构", "PSG", "N1", "N2", "N3", "REM", "NREM", "睡眠片段化", "日本II期"],
  },
  {
    id: "dora-indirect-comparison",
    category: "循证证据",
    question: "可以直接比较达利雷生、莱博雷生和苏沃雷生谁更好吗？",
    answer: "现有系统评价与网络荟萃分析提示多种 DORA 均能改善失眠结局，但不同药物间多数结论来自跨试验的间接比较，并非头对头随机试验。选择仍需结合适应证、剂量、药代、安全性和个体需求。",
    highlights: ["2025 网络荟萃：8 项试验、5,198 人", "各活性治疗均优于安慰剂的部分结局", "药物间比较主要为间接证据"],
    source: "Kishi T, et al. Transl Psychiatry. 2025;15:211；Tang M, et al. Psychopharmacology. 2025；06_科室幻灯/08.07",
    boundary: "不能把排序概率或跨试验差异表述为确定的临床优劣；研究设计、人群、剂量和终点异质性必须同时说明。",
    keywords: ["DORA比较", "莱博雷生", "苏沃雷生", "网络荟萃", "meta分析", "头对头", "间接比较", "排名"],
  },
  {
    id: "rls-evidence-boundary",
    category: "场景问答",
    question: "RLS／不宁腿综合征共病失眠能否推荐达利雷生？",
    answer: "资料中仅见一项 21 人、5 个睡眠中心的前瞻性观察性研究，提示失眠和 RLS 量表改善。该证据可用于提出研究问题，不能作为已证实的 RLS 治疗结论。",
    highlights: ["样本量：21 人", "研究类型：观察性、无随机对照", "结局：IRLS、ISI 等量表"],
    source: "Fernando L, et al. Sleep Europe 2024, P742；05_学习资料/07.05_rsl.pptx",
    boundary: "RLS 不是达利雷生中国获批适应证；不能替代铁代谢、药物诱因、神经系统疾病及标准治疗评估。",
    keywords: ["RLS", "不宁腿", "IRLS", "腿动", "观察性研究", "超适应证", "铁蛋白"],
  },
  {
    id: "ad-evidence-status",
    category: "场景问答",
    question: "AD／轻度认知障碍合并失眠的证据现状是什么？",
    answer: "所提供幻灯显示，食欲素系统与 AD 睡眠障碍存在机制研究，部分已发表干预数据来自苏沃雷生；达利雷生在 MCI／轻中度 AD 合并失眠中的资料主要为在研试验设计，尚不能当作已证实疗效。",
    highlights: ["机制相关不等于疾病修饰", "不同 DORA 的证据不能互相替代", "达利雷生资料：在研试验设计"],
    source: "05_学习资料/07.03_AD 相关失眠新进展：来自食欲素的新视角.pptx（DARIDOR-ALZ：NCT05924425）",
    boundary: "达利雷生未获批治疗 AD、MCI 或认知下降；不得外推为延缓 AD 进展或降低 Aβ／tau 的确定结论。",
    keywords: ["AD", "阿尔茨海默病", "MCI", "认知障碍", "DARIDOR-ALZ", "Aβ", "tau", "在研"],
  },
  {
    id: "post-stroke-insomnia-boundary",
    category: "场景问答",
    question: "卒中后失眠场景中，产品证据怎样落位？",
    answer: "卒中后失眠负担较高，但所提供专题幻灯主要整合卒中睡眠管理和一般成人失眠证据，并未提供达利雷生改善卒中结局的专门随机对照证据。交流重点应回到失眠诊断、共病筛查与用药安全。",
    highlights: ["先区分卒中后失眠与其他睡眠障碍", "核对吞咽、跌倒、认知和多重用药风险", "不外推至卒中复发或功能恢复"],
    source: "05_学习资料/07.06_卒中相关失眠管理的现状与进展_v2.0.pptx；中国失眠诊疗指南",
    boundary: "获批适应证仍是成人失眠；不能声称达利雷生能够改善神经功能、预防卒中复发或促进卒中康复。",
    keywords: ["卒中", "脑卒中", "卒中后失眠", "AIS", "TIA", "康复", "多重用药", "证据边界"],
  },
  {
    id: "migraine-insomnia-boundary",
    category: "场景问答",
    question: "偏头痛合并失眠时可以怎样讨论？",
    answer: "提供的专题资料支持偏头痛与失眠需要双向筛查，但其中达利雷生内容主要来自成人失眠研究。可以讨论失眠症状和治疗目标，不能据此推断其可预防或治疗偏头痛。",
    highlights: ["识别失眠与偏头痛的双向影响", "核对镇痛药、预防药及中枢抑制剂", "产品证据仍以成人失眠终点为主"],
    source: "05_学习资料/医学幻灯/偏头痛专题/偏头痛合并失眠治疗进展及展望.pptx；盐酸达利雷生片说明书",
    boundary: "偏头痛不是获批适应证；头痛同时也是临床试验中常见不良反应之一，需避免把共病讨论变成疗效暗示。",
    keywords: ["偏头痛", "头痛", "共病失眠", "镇痛药", "预防药", "超适应证", "双向筛查"],
  },
  {
    id: "blood-pressure-weight-boundary",
    category: "安全性",
    question: "能否说达利雷生“完全不影响血压、食欲和体重”？",
    answer: "不能使用绝对表述。III 期研究和说明书未把持续血压或体重改变列为突出的常见安全性信号，但“未观察到明确趋势”或“未作为常见不良反应报告”不等于个体绝对不会发生变化。",
    highlights: ["避免“完全不影响”", "结合基线共病和其他药物", "异常变化按临床需要监测与评估"],
    source: "Mignot E, et al. Lancet Neurol. 2022；盐酸达利雷生片说明书；《达利雷生 FAQ》V2 问题 19–20",
    boundary: "食欲素的生物学功能不能直接推导临床体重效应；个体血压或体重变化也不能未经评估即归因或排除药物。",
    keywords: ["血压", "高血压", "低血压", "体重", "食欲", "代谢", "完全不影响", "安全性"],
  },
  {
    id: "bzd-switching",
    category: "场景问答",
    question: "遇到 BZD 减停或转换问题，MSL 应如何回应？",
    answer: "先确认原药、剂量、疗程、依赖/戒断风险和共病，再讨论资料中的延迟交叉减量框架；把它作为学术讨论起点，而不是统一处方模板。",
    highlights: ["先评估原方案与戒断风险", "转换节奏必须个体化", "需要医生持续随访与安全监测"],
    source: "达利雷生_MSL首次拜访话术_FAQ情景增强版；达利雷生_四步探寻_情景专家示例手册（仅作场景框架）",
    boundary: "不得建议患者自行停药或换药；具体减量比例与周期必须由临床医生依据患者情况决定。",
    keywords: ["BZD", "苯二氮卓", "减停", "转换", "戒断", "交叉减量", "依赖"],
  },
  {
    id: "compliance-boundary",
    category: "合规边界",
    question: "哪些产品表述需要立即踩刹车？",
    answer: "不要把趋势性情绪评分变化表述为治疗焦虑或抑郁；不要用“绝对安全、完全无依赖、适合所有 OSA”等绝对话术；不确定的数据先查证后回复。",
    highlights: ["适应证边界", "证据层级与样本边界", "不良反应和警示不能省略"],
    source: "MSL 首次拜访资料：MSL 不能踩的红线；产品说明书",
    boundary: "所有对外材料须经过公司医学、法规与合规流程审核，本页仅支持内部检索和备访。",
    keywords: ["合规", "红线", "超适应证", "焦虑", "抑郁", "绝对安全", "说明书"],
  },
];

const navItems: { id: View; label: string; glyph: string }[] = [
  { id: "records", label: "记录", glyph: "▣" },
  { id: "analysis", label: "分析", glyph: "▥" },
  { id: "knowledge", label: "知识快检", glyph: "⌕" },
  { id: "experts", label: "专家库", glyph: "♧" },
];

const kindMeta: Record<RecordKind, { color: string; soft: string; glyph: string }> = {
  拜访: { color: "#1E4D8C", soft: "#EAF2FB", glyph: "V" },
  课题: { color: "#746790", soft: "#F0EDF7", glyph: "P" },
  研究: { color: "#39796F", soft: "#E8F3F0", glyph: "R" },
  会议: { color: "#9A694A", soft: "#F7EFE9", glyph: "M" },
};

const recordLanguage: Record<
  RecordKind,
  {
    goal: string;
    content: string;
    cycle: string;
    nextGoal: string;
    materials: string;
    sequence: string;
  }
> = {
  拜访: {
    goal: "拜访前目标",
    content: "拜访结束记录",
    cycle: "下次拜访周期",
    nextGoal: "下次拜访目标",
    materials: "建议携带资料",
    sequence: "次拜访",
  },
  课题: {
    goal: "课题阶段目标",
    content: "课题进展记录",
    cycle: "下次推进节点",
    nextGoal: "下一阶段目标",
    materials: "建议准备材料",
    sequence: "次课题沟通",
  },
  研究: {
    goal: "研究问题与目标",
    content: "研究与证据记录",
    cycle: "下次更新周期",
    nextGoal: "下一步研究目标",
    materials: "建议补充文献或数据",
    sequence: "次研究交流",
  },
  会议: {
    goal: "会议目标",
    content: "会议纪要",
    cycle: "会后跟进周期",
    nextGoal: "会后行动目标",
    materials: "建议会议资料",
    sequence: "次会议记录",
  },
};

const analysisPlans: Record<
  RecordKind,
  {
    reason: string;
    belief: string;
    action: string;
    gapTitle: string;
    accepted: string;
    concern: string;
    evidence: string;
    cycle: string;
    nextGoal: string;
    materials: string[];
  }
> = {
  拜访: {
    reason: "科室准入需要兼顾证据层级、临床适用人群与院内决策效率。",
    belief: "OSA 全严重度证据与真实世界反馈必须形成可快速审阅的完整证据链。",
    action: "准备一页式准入循证包，并邀请专家共同确认核心终点与证据局限。",
    gapTitle: "接受呼吸安全价值，尚未接受当前证据表达方式",
    accepted: "呼吸安全是 OSA 共病失眠的重要未满足需求",
    concern: "小样本研究不足以直接支撑院内准入",
    evidence: "全严重度整合、真实世界反馈、局限性说明",
    cycle: "2 周后 · 08/14",
    nextGoal: "请专家共同审阅准入循证包结构，确认药事会最关心的 3 个终点。",
    materials: ["OSA 全严重度证据摘要", "真实世界反馈模板", "一页式药事会循证包"],
  },
  课题: {
    reason: "病例系列能否落地，取决于减量过程、依从性与戒断症状是否被标准化记录。",
    belief: "BWSQ、ISI、原药减量比例及转换完成率应构成课题的核心观察框架。",
    action: "先用三阶段访视表开展 5 例可行性观察，再据此优化正式课题方案。",
    gapTitle: "认可课题方向，仍需降低真实世界执行负担",
    accepted: "延迟交叉减量法具有临床观察价值",
    concern: "患者依从性和戒断症状记录可能不完整",
    evidence: "简化访视表、量表使用说明、可行性样本反馈",
    cycle: "10 天后 · 08/10",
    nextGoal: "确认三阶段访视表字段，并敲定首批 5 例纳入与随访流程。",
    materials: ["课题概念书", "三阶段访视表", "BWSQ / ISI 量表说明"],
  },
  研究: {
    reason: "老年失眠用药决策优先考虑跌倒、认知、多重用药与相互作用的可管理性。",
    belief: "仅用年龄亚组数据不足以完成风险判断，需要真实世界资料与相互作用速查。",
    action: "将安全证据整理成风险分层清单，并补充 CYP3A4 与老年人群真实世界资料。",
    gapTitle: "关注安全性，但证据需转化为临床风险管理工具",
    accepted: "老年患者需要区别于一般成人的安全性讨论",
    concern: "年龄亚组不能覆盖多病共存与多重用药情境",
    evidence: "跌倒、认知、相互作用及真实世界老年人群数据",
    cycle: "3 周后 · 08/21",
    nextGoal: "验证风险分层清单是否覆盖老年科最常见的用药决策场景。",
    materials: ["老年安全性文献表", "CYP3A4 相互作用速查", "风险分层清单"],
  },
  会议: {
    reason: "精神科医生首先关注新增助眠方案是否会干扰既有抗抑郁治疗。",
    belief: "联用安全性是接受新机制的前置条件，且需要可追溯的研究全文支持。",
    action: "会后发送西酞普兰联用研究，并围绕 1–2 例临床观察安排小范围复盘。",
    gapTitle: "已形成共同关注点，等待会后证据闭环",
    accepted: "共病失眠是精神科与睡眠科的共同管理问题",
    concern: "新增治疗是否影响现有抗抑郁方案",
    evidence: "联用 PK 研究全文、长期安全性资料、临床观察反馈",
    cycle: "1 周内 · 08/07",
    nextGoal: "完成会后资料回传，并确认下一次小范围病例讨论的专家与问题清单。",
    materials: ["西酞普兰联用研究全文", "会议问题清单", "病例反馈模板"],
  },
};

type GeneratedAnalysis = (typeof analysisPlans)[RecordKind] & {
  topic: string;
  confidence: number;
  matchedKeyword: string;
  summary: string;
};

const analysisThemeRules: Array<{
  topic: string;
  keywords: string[];
  confidence: number;
  plan: Omit<GeneratedAnalysis, "topic" | "confidence" | "matchedKeyword" | "summary">;
}> = [
  {
    topic: "生物节律",
    keywords: ["生物节律", "昼夜节律", "节律", "时相", "睡眠窗口", "作息", "入睡时间", "起床时间", "晨间光照", "chronotype"],
    confidence: 94,
    plan: {
      reason: "入睡时间、起床时间以及光照和活动安排共同影响睡眠—觉醒节律，需要先判断是否存在节律错位。",
      belief: "应区分节律延迟、作息不规律与单纯失眠，并用连续记录确认稳定的时间模式后再讨论干预。",
      action: "围绕睡眠日记、固定起床时间、晨间光照与用药时点整理节律管理框架，下次请专家确认适用人群与观察指标。",
      gapTitle: "关注生物节律价值，仍需把节律类型和可观察指标说清",
      accepted: "睡眠—觉醒节律与失眠症状需要一并评估",
      concern: "缺少连续作息、光照和活动数据，难以判断具体节律问题",
      evidence: "7–14 天睡眠日记、工作日与休息日差异、光照及用药时点记录",
      cycle: "1–2 周后",
      nextGoal: "请专家确认节律评估框架，并明确最值得连续记录的 3–5 个时间指标。",
      materials: ["7–14 天睡眠日记模板", "睡眠时相与光照记录表", "节律管理证据摘要"],
    },
  },
  {
    topic: "呼吸安全与 OSA",
    keywords: ["osa", "呼吸暂停", "呼吸安全", "低通气", "血氧", "copd", "打鼾"],
    confidence: 93,
    plan: analysisPlans.拜访,
  },
  {
    topic: "BZD 减停与转换",
    keywords: ["bzd", "苯二氮", "减停", "戒断", "转换", "交叉减量", "反跳"],
    confidence: 92,
    plan: {
      reason: "减停或转换能否安全落地，取决于原药暴露、戒断风险、依从性和症状变化是否被连续记录。",
      belief: "不能使用统一减量模板，应先完成个体风险分层，再确定节奏、量表和随访节点。",
      action: "整理原药剂量、疗程、BWSQ／ISI 与转换完成率字段，用简化访视表和专家共同确认可执行路径。",
      gapTitle: "认可减停需求，仍需个体化风险分层与过程记录",
      accepted: "规范记录能降低减停与转换过程中的不确定性",
      concern: "统一模板可能忽略依赖程度、共病和既往减药经历",
      evidence: "原药暴露、戒断症状、ISI／BWSQ 和随访节点",
      cycle: "7–10 天后",
      nextGoal: "确认减停风险分层字段，并选择少量病例验证访视表的可执行性。",
      materials: ["减停风险分层表", "BWSQ／ISI 量表说明", "个体化访视记录模板"],
    },
  },
  {
    topic: "情绪共病与联合用药",
    keywords: ["ssri", "抑郁", "焦虑", "西酞普兰", "抗抑郁", "情绪", "联合用药"],
    confidence: 91,
    plan: analysisPlans.会议,
  },
  {
    topic: "老年安全性与多重用药",
    keywords: ["老年", "跌倒", "认知", "多重用药", "谵妄", "肌少症"],
    confidence: 91,
    plan: analysisPlans.研究,
  },
  {
    topic: "剂量与相互作用",
    keywords: ["cyp3a4", "相互作用", "肝功能", "肾功能", "剂量", "抑制剂", "诱导剂", "合并用药"],
    confidence: 90,
    plan: {
      reason: "剂量判断必须同时结合器官功能、代谢通路与合并用药，单看常规剂量容易遗漏暴露变化。",
      belief: "需要把患者分层和相互作用强度转化为可快速核对的剂量边界。",
      action: "制作器官功能与 CYP3A4 联用速查表，并请专家确认高频合并用药和最易混淆的边界。",
      gapTitle: "认可需要剂量分层，仍缺少便于临床核对的工具",
      accepted: "器官功能和代谢相互作用会共同影响用药判断",
      concern: "不同相互作用强度与特殊人群边界容易混淆",
      evidence: "最新版说明书、相互作用研究和常见合并用药清单",
      cycle: "1 周后",
      nextGoal: "确认速查表是否覆盖科室最常见的剂量与合并用药问题。",
      materials: ["剂量调整速查表", "CYP3A4 相互作用分层", "特殊人群说明书摘录"],
    },
  },
];

function firstRecordSentence(record: MslRecord) {
  const sentence = record.content
    .split(/[。！？\n]/)
    .map((item) => item.trim())
    .find(Boolean) ?? record.goal ?? record.title;
  return sentence.length > 48 ? `${sentence.slice(0, 48)}…` : sentence;
}

function buildRecordAnalysis(record: MslRecord): GeneratedAnalysis {
  const corpus = `${record.title} ${record.goal} ${record.content}`.toLowerCase();
  const matchedRule = analysisThemeRules.find((rule) =>
    rule.keywords.some((keyword) => corpus.includes(keyword.toLowerCase())),
  );

  const genericPlan = {
    reason: `本次记录的核心讨论是“${firstRecordSentence(record)}”，分析应回到这一场景和专家原话。`,
    belief: "专家已经表达了具体临床观察或顾虑，但仍需要把适用人群、判断依据与证据边界进一步结构化。",
    action: "把本次表达整理为可核验的问题清单，下次围绕专家最关注的判断依据、证据缺口和可执行指标逐项确认。",
    gapTitle: "已识别当前主题，仍需把专家判断转化为可核验的问题",
    accepted: "本次记录中的临床问题值得继续讨论",
    concern: "现有信息尚不足以明确适用人群、证据边界和执行条件",
    evidence: "专家原话、目标患者特征、关键判断依据及相关原始证据",
    cycle: "1–2 周后",
    nextGoal: "确认专家最关心的判断依据，并将本次讨论收敛为 2–3 个可回答的医学问题。",
    materials: ["本次记录原文摘要", "医学问题核验清单", "相关原始证据目录"],
  };
  const plan = matchedRule?.plan ?? genericPlan;
  const topic = matchedRule?.topic ?? "本次记录主题";
  const matchedKeyword = matchedRule?.keywords.find((keyword) => corpus.includes(keyword.toLowerCase())) ?? "专家原话";
  const sentencePart = (value: string) => value.replace(/[。！？；，\s]+$/g, "");

  return {
    ...plan,
    topic,
    confidence: matchedRule?.confidence ?? 86,
    matchedKeyword,
    summary: `基于${sentencePart(plan.reason)}，专家认为${sentencePart(plan.belief)}，因此我们可以${sentencePart(plan.action)}。`,
  };
}

const tagClass: Record<ExpertTag | InsightTag, string> = {
  KOL: "tag-kol",
  新增KOL: "tag-new-kol",
  普通: "tag-regular",
  有用: "tag-useful",
  待跟进: "tag-follow",
  无用: "tag-unused",
};

function apiRecordToMslRecord(item: Record<string, unknown>): MslRecord | null {
  const kind = item.kind;
  if (kind !== "拜访" && kind !== "课题" && kind !== "研究" && kind !== "会议") return null;
  const details = (item.details ?? {}) as {
    project?: MslRecord["project"];
    meeting?: MslRecord["meeting"];
  };
  const date = String(item.date ?? "2026-07-31");
  const numericId = Number(item.id);
  if (!Number.isFinite(numericId)) return null;
  return {
    id: numericId,
    kind,
    date,
    day: Number(date.slice(-2)) || 1,
    time: String(item.time ?? "09:00"),
    expert: String(item.expert ?? "待补充专家"),
    hospital: String(item.hospital ?? "待补充医院"),
    department: String(item.department ?? "待补充科室"),
    title: String(item.title ?? "未命名记录"),
    goal: String(item.goal ?? ""),
    content: String(item.content ?? ""),
    insight: String(item.insight ?? ""),
    insightTag:
      item.insight_tag === "有用" || item.insight_tag === "无用" ? item.insight_tag : "待跟进",
    visitNo: Number(item.visit_no ?? 1),
    duration: String(item.duration ?? "待补充"),
    audio: typeof item.audio_key === "string" ? item.audio_key : undefined,
    project: details.project,
    meeting: details.meeting,
  };
}

function IconButton({
  label,
  children,
  onClick,
}: {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button className="icon-button" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

function Logo() {
  return (
    <div className="brand-lockup" aria-label="MedInsight">
      <span className="brand-mark" aria-hidden="true"><img src="logo-whale-v2.png" alt="" /></span>
      <span className="brand-word">
        Med<span>Insight</span>
      </span>
    </div>
  );
}

export default function MedInsightWorkbench() {
  const [view, setView] = useState<View>("records");
  const [recordKindFilter, setRecordKindFilter] = useState<"全部" | RecordKind>("全部");
  const [records, setRecords] = useState<MslRecord[]>(recordsSeed);
  const [experts, setExperts] = useState<Expert[]>(expertsSeed);
  const [trips, setTrips] = useState<Trip[]>(tripsSeed);
  const [manualKnowledge, setManualKnowledge] = useState<ProductKnowledge[]>([]);
  const [deletedEntities, setDeletedEntities] = useState<SyncDeletedState>(createEmptyDeletedState);
  const [selectedRecord, setSelectedRecord] = useState<MslRecord>(recordsSeed[0]);
  const [recordModal, setRecordModal] = useState(false);
  const [recordDraftKind, setRecordDraftKind] = useState<RecordKind>("拜访");
  const [editingRecord, setEditingRecord] = useState<MslRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<MslRecord | null>(null);
  const [expertToDelete, setExpertToDelete] = useState<Expert | null>(null);
  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
  const [expertModal, setExpertModal] = useState(false);
  const [toast, setToast] = useState("");
  const [localReady, setLocalReady] = useState(false);
  const [syncKey, setSyncKey] = useState("");
  const [syncModal, setSyncModal] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("未开启");
  const [lastSyncedAt, setLastSyncedAt] = useState("");
  const [syncReady, setSyncReady] = useState(false);
  const syncRevision = useRef(0);
  const skipNextCloudPush = useRef(false);
  const workspaceRef = useRef<CloudWorkspaceState>({
    records: recordsSeed,
    experts: expertsSeed,
    trips: tripsSeed,
    manualKnowledge: [],
    deleted: createEmptyDeletedState(),
  });
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      const storedRecords = window.localStorage.getItem("medinsight.records.v1");
      const storedExperts = window.localStorage.getItem("medinsight.experts.v1");
      const storedTrips = window.localStorage.getItem("medinsight.trips.v1");
      const storedManualKnowledge = window.localStorage.getItem("medinsight.knowledge.manual.v1");
      const storedSyncKey = window.localStorage.getItem(SYNC_KEY_STORAGE);
      const storedDeletedEntities = window.localStorage.getItem(SYNC_DELETED_STORAGE);
      if (storedRecords) {
        const parsed = JSON.parse(storedRecords) as MslRecord[];
        if (Array.isArray(parsed) && parsed.length) {
          setRecords(parsed);
          const firstInsightRecord = parsed.find((item) => item.kind === "拜访" || item.kind === "研究");
          if (firstInsightRecord) setSelectedRecord(firstInsightRecord);
        }
      }
      if (storedExperts) {
        const parsed = JSON.parse(storedExperts) as Expert[];
        if (Array.isArray(parsed) && parsed.length) setExperts(parsed);
      }
      if (storedTrips) {
        const parsed = JSON.parse(storedTrips) as Trip[];
        if (Array.isArray(parsed) && parsed.length) setTrips(parsed);
      }
      if (storedManualKnowledge) {
        const parsed = JSON.parse(storedManualKnowledge) as ProductKnowledge[];
        if (Array.isArray(parsed)) {
          setManualKnowledge(
            parsed
              .filter((item) => item && item.question && item.answer && item.source)
              .map((item) => ({ ...item, manual: true })),
          );
        }
      }
      if (storedDeletedEntities) {
        const parsed = JSON.parse(storedDeletedEntities) as Partial<SyncDeletedState>;
        setDeletedEntities({ ...createEmptyDeletedState(), ...parsed });
      }
      if (storedSyncKey) setSyncKey(normalizeSyncKey(storedSyncKey));
    } catch {
      // Invalid browser data falls back to the curated seed content.
    } finally {
      setLocalReady(true);
    }
  }, []);

  useEffect(() => {
    if (!localReady) return;
    window.localStorage.setItem("medinsight.records.v1", JSON.stringify(records));
    window.localStorage.setItem("medinsight.experts.v1", JSON.stringify(experts));
    window.localStorage.setItem("medinsight.trips.v1", JSON.stringify(trips));
    window.localStorage.setItem("medinsight.knowledge.manual.v1", JSON.stringify(manualKnowledge));
    window.localStorage.setItem(SYNC_DELETED_STORAGE, JSON.stringify(deletedEntities));
  }, [deletedEntities, experts, localReady, manualKnowledge, records, trips]);

  useEffect(() => {
    workspaceRef.current = {
      records,
      experts,
      trips,
      manualKnowledge,
      deleted: deletedEntities,
    };
  }, [deletedEntities, experts, manualKnowledge, records, trips]);

  useEffect(() => {
    if (!localReady) return;
    if (!syncKey) {
      setSyncReady(false);
      setSyncStatus("未开启");
      return;
    }
    if (!getSyncApiOrigin()) {
      setSyncReady(false);
      setSyncStatus("等待云端");
      return;
    }

    let cancelled = false;
    setSyncStatus("正在同步");
    fetchCloudState(syncKey)
      .then(async (payload) => {
        if (cancelled) return;
        if (!payload.state) {
          const saved = await saveCloudState(syncKey, workspaceRef.current, 0);
          if (cancelled) return;
          syncRevision.current = saved.revision;
          setLastSyncedAt(new Date(saved.updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }));
          setSyncReady(true);
          setSyncStatus("已同步");
          return;
        }
        const merged = mergeWorkspaceStates(payload.state, workspaceRef.current);
        let revision = payload.revision;
        let updatedAt = payload.updatedAt;
        if (JSON.stringify(merged) !== JSON.stringify(payload.state)) {
          const saved = await saveCloudState(syncKey, merged, payload.revision);
          if (cancelled) return;
          revision = saved.revision;
          updatedAt = saved.updatedAt;
        }
        const cloudRecords = merged.records as MslRecord[];
        skipNextCloudPush.current = true;
        setRecords(cloudRecords);
        setExperts(merged.experts as Expert[]);
        setTrips(merged.trips as Trip[]);
        setManualKnowledge((merged.manualKnowledge ?? []) as ProductKnowledge[]);
        setDeletedEntities({ ...createEmptyDeletedState(), ...merged.deleted });
        const firstInsight = cloudRecords.find((item) => item.kind === "拜访" || item.kind === "研究");
        if (firstInsight) setSelectedRecord(firstInsight);
        syncRevision.current = revision;
        setLastSyncedAt(updatedAt ? new Date(updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "刚刚");
        setSyncReady(true);
        setSyncStatus("已同步");
      })
      .catch(() => {
        if (cancelled) return;
        setSyncReady(false);
        setSyncStatus("同步失败");
      });

    return () => {
      cancelled = true;
    };
  }, [localReady, syncKey]);

  useEffect(() => {
    if (!localReady || !syncKey || !syncReady) return;
    if (skipNextCloudPush.current) {
      skipNextCloudPush.current = false;
      return;
    }
    setSyncStatus("正在同步");
    const timer = window.setTimeout(() => {
      const localState: CloudWorkspaceState = {
        records,
        experts,
        trips,
        manualKnowledge,
        deleted: deletedEntities,
      };
      saveCloudState(syncKey, localState, syncRevision.current)
        .then((payload) => {
          syncRevision.current = payload.revision;
          setLastSyncedAt(new Date(payload.updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }));
          setSyncStatus("已同步");
        })
        .catch(async (error: Error & { status?: number }) => {
          if (error.status !== 409) {
            setSyncStatus("同步失败");
            return;
          }
          setSyncStatus("同步冲突");
          try {
            const latest = await fetchCloudState(syncKey);
            if (!latest.state) return;
            const merged = mergeWorkspaceStates(latest.state, localState);
            const saved = await saveCloudState(syncKey, merged, latest.revision);
            const cloudRecords = merged.records as MslRecord[];
            skipNextCloudPush.current = true;
            setRecords(cloudRecords);
            setExperts(merged.experts as Expert[]);
            setTrips(merged.trips as Trip[]);
            setManualKnowledge((merged.manualKnowledge ?? []) as ProductKnowledge[]);
            setDeletedEntities({ ...createEmptyDeletedState(), ...merged.deleted });
            const firstInsight = cloudRecords.find((item) => item.kind === "拜访" || item.kind === "研究");
            if (firstInsight) setSelectedRecord(firstInsight);
            syncRevision.current = saved.revision;
            setLastSyncedAt(new Date(saved.updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }));
            setSyncStatus("已同步");
            setToast("两台设备的修改已合并并保存");
          } catch {
            setSyncStatus("同步失败");
          }
        });
    }, 850);
    return () => window.clearTimeout(timer);
  }, [deletedEntities, experts, localReady, manualKnowledge, records, syncKey, syncReady, trips]);

  useEffect(() => {
    if (!syncKey || !syncReady) return;
    let checking = false;
    const pullIfNewer = async () => {
      if (checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const payload = await fetchCloudState(syncKey);
        if (payload.state && payload.revision > syncRevision.current) {
          const merged = mergeWorkspaceStates(payload.state, workspaceRef.current);
          const shouldPushMergedState = JSON.stringify(merged) !== JSON.stringify(payload.state);
          const cloudRecords = merged.records as MslRecord[];
          skipNextCloudPush.current = !shouldPushMergedState;
          setRecords(cloudRecords);
          setExperts(merged.experts as Expert[]);
          setTrips(merged.trips as Trip[]);
          setManualKnowledge((merged.manualKnowledge ?? []) as ProductKnowledge[]);
          setDeletedEntities({ ...createEmptyDeletedState(), ...merged.deleted });
          const firstInsight = cloudRecords.find((item) => item.kind === "拜访" || item.kind === "研究");
          if (firstInsight) setSelectedRecord(firstInsight);
          syncRevision.current = payload.revision;
          setLastSyncedAt(payload.updatedAt ? new Date(payload.updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "刚刚");
          setSyncStatus(shouldPushMergedState ? "正在同步" : "已同步");
          setToast(shouldPushMergedState ? "正在合并两台设备的修改" : "已同步另一台设备上的修改");
        }
      } catch {
        setSyncStatus("同步失败");
      } finally {
        checking = false;
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void pullIfNewer();
    };
    const timer = window.setInterval(pullIfNewer, 5000);
    window.addEventListener("focus", pullIfNewer);
    window.addEventListener("online", pullIfNewer);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", pullIfNewer);
      window.removeEventListener("online", pullIfNewer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [syncKey, syncReady]);

  useEffect(() => {
    if (window.location.hostname.endsWith(".github.io")) return;
    let cancelled = false;
    fetch("/api/records")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((payload: { records?: Record<string, unknown>[]; deletedIds?: string[] }) => {
        if (cancelled) return;
        const stored = (payload.records ?? [])
          .map(apiRecordToMslRecord)
          .filter((record): record is MslRecord => Boolean(record));
        const deletedIds = new Set((payload.deletedIds ?? []).map(Number));
        if (!stored.length && !deletedIds.size) return;
        const storedIds = new Set(stored.map((record) => record.id));
        const merged = [
          ...stored,
          ...recordsSeed.filter((record) => !storedIds.has(record.id) && !deletedIds.has(record.id)),
        ];
        setRecords(merged);
        setSelectedRecord((current) =>
          merged.find((record) => record.id === current.id) ??
          merged.find((record) => record.kind === "拜访" || record.kind === "研究") ??
          current,
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const openAnalysis = (record: MslRecord) => {
    if (record.kind === "课题" || record.kind === "会议") {
      setRecordKindFilter(record.kind);
      setView("records");
      return;
    }
    setSelectedRecord(record);
    setView("analysis");
  };

  const openRecordModal = (kind?: RecordKind) => {
    setEditingRecord(null);
    setRecordDraftKind(kind ?? (recordKindFilter === "全部" ? "拜访" : recordKindFilter));
    setRecordModal(true);
  };

  const editRecord = (record: MslRecord) => {
    setEditingRecord(record);
    setRecordDraftKind(record.kind);
    setRecordModal(true);
  };

  const clearDeletedEntity = (group: keyof SyncDeletedState, id: string | number) => {
    const entityId = String(id);
    setDeletedEntities((current) => ({
      ...current,
      [group]: current[group].filter((item) => item.id !== entityId),
    }));
  };

  const markDeletedEntity = (group: keyof SyncDeletedState, id: string | number) => {
    const entityId = String(id);
    const deletedAt = new Date().toISOString();
    setDeletedEntities((current) => ({
      ...current,
      [group]: [
        ...current[group].filter((item) => item.id !== entityId),
        { id: entityId, deletedAt },
      ],
    }));
  };

  const saveRecord = async (record: MslRecord) => {
    const isEditing = Boolean(editingRecord);
    const savedRecord = { ...record, updatedAt: new Date().toISOString() };
    clearDeletedEntity("records", savedRecord.id);
    setRecords((current) =>
      isEditing
        ? current.map((item) => (item.id === savedRecord.id ? savedRecord : item))
        : [savedRecord, ...current],
    );
    if (savedRecord.kind === "拜访" || savedRecord.kind === "研究") setSelectedRecord(savedRecord);
    setRecordModal(false);
    setEditingRecord(null);
    setToast(
      isEditing
        ? "记录修改已保存"
        : savedRecord.kind === "拜访" || savedRecord.kind === "研究"
        ? "记录已保存，可继续生成医学洞察"
        : savedRecord.kind === "课题"
          ? "课题方案与数据入口已保存"
          : "会议日程已保存",
    );
    if (window.location.hostname.endsWith(".github.io")) return;
    try {
      await fetch("/api/records", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(savedRecord),
      });
    } catch {
      // The interface remains usable during local preview.
    }
  };

  const deleteRecord = async (record: MslRecord) => {
    markDeletedEntity("records", record.id);
    setRecords((current) => current.filter((item) => item.id !== record.id));
    if (selectedRecord.id === record.id) {
      const next = records.find(
        (item) => item.id !== record.id && (item.kind === "拜访" || item.kind === "研究"),
      );
      if (next) setSelectedRecord(next);
      if (view === "analysis") setView("records");
    }
    setRecordToDelete(null);
    setToast("记录已删除");
    if (window.location.hostname.endsWith(".github.io")) return;
    try {
      await fetch(`/api/records?id=${encodeURIComponent(record.id)}`, { method: "DELETE" });
    } catch {
      // The optimistic deletion remains usable during local preview.
    }
  };

  const addExpert = async (expert: Expert) => {
    const savedExpert = { ...expert, updatedAt: new Date().toISOString() };
    clearDeletedEntity("experts", savedExpert.id);
    setExperts((current) => [savedExpert, ...current]);
    setExpertModal(false);
    setToast(`${expert.name} 已加入专家列表`);
    if (window.location.hostname.endsWith(".github.io")) return;
    try {
      await fetch("/api/experts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(savedExpert),
      });
    } catch {
      // The interface remains usable during local preview.
    }
  };

  const deleteExpert = (expert: Expert) => {
    markDeletedEntity("experts", expert.id);
    setExperts((current) => current.filter((item) => item.id !== expert.id));
    setExpertToDelete(null);
    setToast(`${expert.name}的专家档案已删除，既往记录仍然保留`);
  };

  const deleteTrip = (trip: Trip) => {
    markDeletedEntity("trips", trip.id);
    setTrips((current) => current.filter((item) => item.id !== trip.id));
    setTripToDelete(null);
    setToast(`${trip.from}至${trip.to}的出差行程已删除`);
  };

  const importExperts = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const imported = lines.slice(1).map((line, index) => {
        const [name, hospital, department, rawTag] = line
          .split(",")
          .map((cell) => cell.trim());
        const tag: ExpertTag =
          rawTag === "KOL" || rawTag === "新增KOL" ? rawTag : "普通";
        return {
          id: Date.now() + index,
          updatedAt: new Date().toISOString(),
          name: name || `导入专家 ${index + 1}`,
          hospital: hospital || "待补充医院",
          department: department || "待补充科室",
          title: "待补充职称",
          tag,
          focus: "待补充学术关注",
          visits: 0,
        };
      });
      if (imported.length) {
        setExperts((current) => [...imported, ...current]);
        setToast(`已导入 ${imported.length} 位专家`);
      } else {
        setToast("请使用 CSV：姓名,医院,科室,标签");
      }
      event.target.value = "";
    };
    reader.readAsText(file, "utf-8");
  };

  const activateCloudSync = (value: string) => {
    const normalized = normalizeSyncKey(value);
    if (normalized.length < 20) {
      setToast("同步码至少需要 20 位，请检查后重试");
      return false;
    }
    window.localStorage.setItem(SYNC_KEY_STORAGE, normalized);
    syncRevision.current = 0;
    setSyncReady(false);
    setSyncKey(normalized);
    setSyncStatus(getSyncApiOrigin() ? "正在同步" : "等待云端");
    setSyncModal(false);
    setToast("同步码已保存；另一台设备输入同一同步码即可同步");
    return true;
  };

  const disableCloudSync = () => {
    window.localStorage.removeItem(SYNC_KEY_STORAGE);
    syncRevision.current = 0;
    setSyncReady(false);
    setSyncKey("");
    setSyncStatus("未开启");
    setLastSyncedAt("");
    setSyncModal(false);
    setToast("已停止此设备的云端同步，本机记录仍会保留");
  };

  const exportRecords = () => {
    const header = ["类型", "日期", "时间", "专家", "医院", "科室", "目标", "原始记录", "医学洞察", "洞察标签"];
    const rows = records.map((record) => [
      record.kind,
      record.date,
      record.time,
      record.expert,
      record.hospital,
      record.department,
      record.goal,
      record.content,
      record.insight,
      record.insightTag,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "MSL记录导出.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    setToast("记录已导出");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <nav className="main-nav" aria-label="主导航">
          <p className="nav-caption">记录模块</p>
          <button
            className={`nav-item all-records ${view === "records" && recordKindFilter === "全部" ? "active" : ""}`}
            onClick={() => {
              setRecordKindFilter("全部");
              setView("records");
            }}
          >
            <span className="nav-glyph">◎</span>
            全部记录
            <span className="nav-count">{records.length}</span>
          </button>
          {(["拜访", "课题", "研究", "会议"] as RecordKind[]).map((item) => (
            <button
              key={item}
              className={`nav-item ${view === "records" && recordKindFilter === item ? "active" : ""}`}
              onClick={() => {
                setRecordKindFilter(item);
                setView("records");
              }}
            >
              <span className="nav-glyph" style={{ background: kindMeta[item].soft, color: kindMeta[item].color }}>{kindMeta[item].glyph}</span>
              {item}
              <span className="nav-count">{records.filter((record) => record.kind === item).length}</span>
            </button>
          ))}
          <div className="sidebar-divider compact" />
          <p className="nav-caption">知识工具</p>
          <button
            className={`nav-item ${view === "knowledge" ? "active" : ""}`}
            onClick={() => setView("knowledge")}
          >
            <span className="nav-glyph knowledge-glyph">⌕</span>
            产品知识快检
            <span className="nav-count">{productKnowledgeSeed.length + manualKnowledge.length}</span>
          </button>
          <div className="sidebar-divider compact" />
          <p className="nav-caption">行程工具</p>
          <button
            className={`nav-item ${view === "travel" ? "active" : ""}`}
            onClick={() => setView("travel")}
          >
            <span className="nav-glyph travel-glyph">⌁</span>
            出差行程
            <span className="nav-count">{trips.length}</span>
          </button>
          <div className="sidebar-divider" />
          <p className="nav-caption">本月统计</p>
          <div className="sidebar-stats">
            <div><strong>{records.length}</strong><span>总记录</span></div>
            <div><strong>{records.filter((record) => record.insight.length > 30).length}</strong><span>已分析</span></div>
            <div><strong>{records.filter((record) => record.insightTag === "有用").length}</strong><span>有用洞察</span></div>
          </div>
        </nav>
        <button className="sidebar-library" onClick={() => setView("library")}>
          <span>▤</span> 四步探寻与资料库
        </button>
        <button className="sidebar-create" onClick={() => openRecordModal()}>
          ＋ 新增记录
        </button>
      </aside>

      <main className="main-stage">
        <header className="mobile-header">
          <button className="mobile-brand" onClick={() => { setRecordKindFilter("全部"); setView("records"); }} aria-label="返回记录首页">
            <img src="logo-whale-v2.png" alt="" />
            <span><strong>MedInsight</strong><small>MSL 医学工作台</small></span>
          </button>
          <div className="mobile-header-actions">
            <button className={`mobile-sync-button ${syncStatus === "已同步" ? "connected" : syncKey ? "pending" : ""}`} onClick={() => setSyncModal(true)} aria-label={syncKey ? `云端${syncStatus}` : "开启跨设备同步"}>
              <span>☁</span><i />
            </button>
            <button className="mobile-header-add" onClick={() => openRecordModal()} aria-label="新增记录">＋</button>
          </div>
        </header>
        <header className="topbar">
          <div className="top-segmented" aria-label="功能导航">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={view === item.id ? "active" : ""}
                onClick={() => setView(item.id)}
              >
                <span>{item.glyph}</span>{item.label}
              </button>
            ))}
          </div>
          <div className="top-actions">
            <button className={`top-text-action sync-entry ${syncStatus === "已同步" ? "connected" : syncKey ? "pending" : ""}`} onClick={() => setSyncModal(true)}>
              <i /> {syncKey ? syncStatus : "跨设备同步"}
            </button>
            <button className="top-text-action" onClick={() => fileInput.current?.click()}>⇧ 导入专家</button>
            <button className="top-text-action" onClick={exportRecords}>⇩ 导出记录</button>
          </div>
        </header>

        <div className={`page-wrap ${view === "records" ? "record-page-wrap" : ""}`}>
          {view === "records" && (
            <MobileKindStrip
              current={recordKindFilter}
              onChange={(kind) => {
                setRecordKindFilter(kind);
                setView("records");
              }}
            />
          )}
          {view === "overview" && (
            <Overview
              records={records}
              experts={experts}
              openAnalysis={openAnalysis}
              onNewRecord={() => openRecordModal()}
              goRecords={() => setView("records")}
            />
          )}
          {view === "records" && (
            <RecordsCenter
              records={records}
              experts={experts}
              kind={recordKindFilter}
              setKind={setRecordKindFilter}
              openAnalysis={openAnalysis}
              onNewRecord={openRecordModal}
              onNotice={setToast}
              onEdit={editRecord}
              onDelete={setRecordToDelete}
            />
          )}
          {view === "analysis" && (
            <AnalysisPanel
              record={selectedRecord}
              records={records}
              onSelect={setSelectedRecord}
              onBack={() => setView("records")}
              onEdit={() => editRecord(selectedRecord)}
              onDelete={() => setRecordToDelete(selectedRecord)}
              onTag={(tag) => {
                const updatedAt = new Date().toISOString();
                setSelectedRecord((record) => ({ ...record, insightTag: tag, updatedAt }));
                setRecords((current) =>
                  current.map((record) =>
                    record.id === selectedRecord.id
                      ? { ...record, insightTag: tag, updatedAt }
                      : record,
                  ),
                );
                setToast(`洞察已标记为「${tag}」`);
              }}
            />
          )}
          {view === "experts" && (
            <ExpertsPanel
              experts={experts}
              records={records}
              onAdd={() => setExpertModal(true)}
              onImport={() => fileInput.current?.click()}
              onDelete={setExpertToDelete}
              openAnalysis={openAnalysis}
            />
          )}
          {view === "knowledge" && (
            <KnowledgePanel
              manualKnowledge={manualKnowledge}
              onAdd={(item) => {
                const savedItem = { ...item, manual: true, updatedAt: new Date().toISOString() };
                clearDeletedEntity("manualKnowledge", savedItem.id);
                setManualKnowledge((current) => [savedItem, ...current]);
              }}
              onDelete={(item) => {
                markDeletedEntity("manualKnowledge", item.id);
                setManualKnowledge((current) => current.filter((card) => card.id !== item.id));
              }}
              onNotice={setToast}
            />
          )}
          {view === "library" && <LibraryPanel />}
          {view === "travel" && (
            <TravelPanel
              trips={trips}
              onAdd={(trip) => {
                const savedTrip = { ...trip, updatedAt: new Date().toISOString() };
                clearDeletedEntity("trips", savedTrip.id);
                setTrips((current) => [savedTrip, ...current]);
                setToast("出差行程已保存，可继续补充车票与住宿");
              }}
              onDelete={setTripToDelete}
              onNotice={setToast}
            />
          )}
        </div>
      </main>

      <nav className="mobile-nav" aria-label="手机主导航">
        <button className={view === "records" ? "active" : ""} onClick={() => { setRecordKindFilter("全部"); setView("records"); }}><span>▣</span><small>记录</small></button>
        <button className={view === "analysis" ? "active" : ""} onClick={() => setView("analysis")}><span>✦</span><small>分析</small></button>
        <button className="mobile-create" onClick={() => openRecordModal()} aria-label="新增记录"><span>＋</span></button>
        <button className={view === "experts" ? "active" : ""} onClick={() => setView("experts")}><span>♧</span><small>专家</small></button>
        <button className={view === "knowledge" ? "active" : ""} onClick={() => setView("knowledge")}><span>⌕</span><small>快检</small></button>
        <button className={view === "travel" ? "active" : ""} onClick={() => setView("travel")}><span>⌁</span><small>行程</small></button>
      </nav>

      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        hidden
        onChange={importExperts}
      />
      {recordModal && (
        <RecordModal
          experts={experts}
          initialKind={recordDraftKind}
          initialRecord={editingRecord}
          onClose={() => {
            setRecordModal(false);
            setEditingRecord(null);
          }}
          onSave={saveRecord}
        />
      )}
      {expertModal && (
        <ExpertModal
          onClose={() => setExpertModal(false)}
          onSave={addExpert}
        />
      )}
      {recordToDelete && (
        <DeleteRecordModal
          record={recordToDelete}
          onClose={() => setRecordToDelete(null)}
          onConfirm={() => deleteRecord(recordToDelete)}
        />
      )}
      {expertToDelete && (
        <DeleteEntityModal
          eyebrow="DELETE EXPERT"
          title="删除这份专家档案？"
          description={`“${expertToDelete.name} · ${expertToDelete.hospital}”将从专家列表移除，既往拜访、研究和洞察记录仍会保留。`}
          confirmLabel="确认删除专家"
          onClose={() => setExpertToDelete(null)}
          onConfirm={() => deleteExpert(expertToDelete)}
        />
      )}
      {tripToDelete && (
        <DeleteEntityModal
          eyebrow="DELETE TRIP"
          title="删除这段出差行程？"
          description={`“${tripToDelete.dateRange} · ${tripToDelete.from}至${tripToDelete.to}”及已记录的交通、住宿信息将从行程列表移除。`}
          confirmLabel="确认删除行程"
          onClose={() => setTripToDelete(null)}
          onConfirm={() => deleteTrip(tripToDelete)}
        />
      )}
      {syncModal && (
        <SyncModal
          activeKey={syncKey}
          status={syncStatus}
          lastSyncedAt={lastSyncedAt}
          serviceReady={Boolean(getSyncApiOrigin())}
          onClose={() => setSyncModal(false)}
          onActivate={activateCloudSync}
          onDisable={disableCloudSync}
          onNotice={setToast}
        />
      )}
      {toast && <div className="toast">✓ {toast}</div>}
    </div>
  );
}

function MobileKindStrip({
  current,
  onChange,
}: {
  current: "全部" | RecordKind;
  onChange: (kind: "全部" | RecordKind) => void;
}) {
  return (
    <nav className="mobile-kind-strip" aria-label="记录类型">
      {(["全部", "拜访", "课题", "研究", "会议"] as const).map((item) => (
        <button className={current === item ? "active" : ""} onClick={() => onChange(item)} key={item}>
          {item}
        </button>
      ))}
    </nav>
  );
}

function SyncModal({
  activeKey,
  status,
  lastSyncedAt,
  serviceReady,
  onClose,
  onActivate,
  onDisable,
  onNotice,
}: {
  activeKey: string;
  status: SyncStatus;
  lastSyncedAt: string;
  serviceReady: boolean;
  onClose: () => void;
  onActivate: (key: string) => boolean;
  onDisable: () => void;
  onNotice: (message: string) => void;
}) {
  const [draft, setDraft] = useState(formatSyncKey(activeKey));
  const [revealed, setRevealed] = useState(!activeKey);
  const normalizedDraft = normalizeSyncKey(draft);
  const copyKey = async () => {
    const value = normalizeSyncKey(activeKey || draft);
    if (!value) return;
    try {
      await navigator.clipboard.writeText(formatSyncKey(value));
      onNotice("同步码已复制，请妥善保管");
    } catch {
      onNotice("请长按同步码手动复制");
    }
  };
  const createKey = () => {
    setDraft(formatSyncKey(generateSyncKey()));
    setRevealed(true);
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal compact-modal sync-modal" role="dialog" aria-modal="true" aria-labelledby="sync-modal-title">
        <div className="modal-head">
          <div>
            <span className="section-kicker">PRIVATE CLOUD SYNC</span>
            <h2 id="sync-modal-title">电脑与手机使用同一份记录</h2>
          </div>
          <button onClick={onClose} aria-label="关闭">×</button>
        </div>

        <div className={`sync-service-note ${serviceReady ? "ready" : "waiting"}`}>
          <span>{serviceReady ? "✓" : "!"}</span>
          <div>
            <strong>{serviceReady ? `云端${status}` : "云端同步服务等待开通"}</strong>
            <p>{serviceReady ? (lastSyncedAt ? `最近同步 ${lastSyncedAt}；保存后立即加密上传，并每 5 秒检查另一台设备的修改。` : "记录、专家、出差行程与手动知识卡片会先在本机加密，再自动同步。") : "当前仍会安全保存在本机；云端开通后可直接启用。"}</p>
          </div>
        </div>

        <div className="sync-code-panel">
          <div className="sync-code-heading">
            <div><small>私有同步码</small><strong>{activeKey ? "此设备已保存" : "创建新同步码或输入已有同步码"}</strong></div>
            {activeKey && <button onClick={() => setRevealed((value) => !value)}>{revealed ? "隐藏" : "显示"}</button>}
          </div>
          <label className="sync-code-input">
            <input
              type={activeKey && !revealed ? "password" : "text"}
              value={draft}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setDraft(formatSyncKey(event.target.value).slice(0, 29))}
            />
            <button type="button" onClick={copyKey} disabled={!normalizedDraft}>复制</button>
          </label>
          <p>在另一台设备打开同一网址，输入这组同步码即可在线读取、修改并保存同一份数据。同步码不会上传，服务器仅保存加密后的内容；请勿把同步码发给无关人员。</p>
        </div>

        <div className="sync-modal-actions">
          <button className="secondary-button large" onClick={createKey}>生成新同步码</button>
          <button className="primary-button large" disabled={normalizedDraft.length < 20} onClick={() => onActivate(normalizedDraft)}>
            {activeKey ? "更新并重新同步" : "启用跨设备同步"}
          </button>
        </div>
        {activeKey && <button className="sync-disable" onClick={onDisable}>仅停止此设备同步</button>}
      </section>
    </div>
  );
}

function Overview({
  records,
  experts,
  openAnalysis,
  onNewRecord,
  goRecords,
}: {
  records: MslRecord[];
  experts: Expert[];
  openAnalysis: (record: MslRecord) => void;
  onNewRecord: () => void;
  goRecords: () => void;
}) {
  const latest = records[0];
  return (
    <>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">FRIDAY · 31 JULY</p>
          <h1>今日医学工作台</h1>
          <p>今天有 2 项拜访计划，1 条医学洞察等待跟进。</p>
        </div>
        <div className="welcome-actions">
          <button className="secondary-button" onClick={goRecords}>
            查看日历
          </button>
          <button className="primary-button large" onClick={onNewRecord}>
            ＋ 记录一次交流
          </button>
        </div>
      </section>

      <section className="metric-grid">
        <MetricCard label="本月专家交流" value="12" delta="+3" note="较上月" tone="blue" />
        <MetricCard label="待跟进洞察" value="4" delta="2" note="本周到期" tone="rose" />
        <MetricCard label="活跃课题" value="3" delta="1" note="待确认终点" tone="green" />
        <MetricCard label="专家覆盖" value="18" delta="72%" note="季度目标" tone="sand" />
      </section>

      <section className="dashboard-grid">
        <article className="card today-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">今日计划</span>
              <h2>把每次交流都变成下一步</h2>
            </div>
            <button className="text-button" onClick={goRecords}>全部记录 →</button>
          </div>
          <div className="agenda">
            <div className="agenda-time">10:30</div>
            <div className="agenda-line"><i /></div>
            <div className="agenda-content">
              <div className="agenda-topline">
                <span className="kind-pill visit">拜访</span>
                <span className="visit-count">第 3 次</span>
              </div>
              <h3>王景川 主任</h3>
              <p>上海市第一人民医院 · 睡眠医学中心</p>
              <div className="goal-box">
                <span>拜访前目标</span>
                验证价格顾虑是否化解，确认准入所需的证据材料。
              </div>
              <div className="material-row">
                <span>建议携带</span>
                <b>OSA 呼吸安全证据摘要</b>
                <b>药事会循证包</b>
              </div>
            </div>
          </div>
          <div className="agenda">
            <div className="agenda-time">15:00</div>
            <div className="agenda-line muted"><i /></div>
            <div className="agenda-content compact">
              <div className="agenda-topline">
                <span className="kind-pill meeting">会议</span>
                <span className="visit-count">首次沟通</span>
              </div>
              <h3>陈卓 主任</h3>
              <p>瑞金医院 · 呼吸与危重症医学科</p>
            </div>
          </div>
        </article>

        <article className="card insight-feature">
          <div className="card-heading">
            <div>
              <span className="section-kicker rose">医学洞察</span>
              <h2>从记录到可行动见解</h2>
            </div>
            <span className={`tag ${tagClass[latest.insightTag]}`}>
              {latest.insightTag}
            </span>
          </div>
          <div className="insight-orbit" aria-hidden="true">
            <span>因</span><i /><span>观</span><i /><span>行</span>
          </div>
          <div className="insight-formula">
            <span className="formula-label">最新洞察</span>
            <p>
              <mark>基于</mark> 科室准入需要兼顾证据层级与院内决策效率，
              <mark>专家认为</mark> 全严重度证据与真实世界反馈必须形成完整证据链，
              <mark>因此我们可以</mark> 准备一页式准入循证包并共同确认核心终点。
            </p>
          </div>
          <div className="insight-footer">
            <span>王景川主任 · 07/31</span>
            <button className="primary-button soft" onClick={() => openAnalysis(latest)}>
              查看完整分析 →
            </button>
          </div>
        </article>

        <article className="card follow-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker green">跟进雷达</span>
              <h2>即将到期</h2>
            </div>
            <span className="count-bubble">4</span>
          </div>
          {[
            ["李岚", "发送西酞普兰联用研究全文", "今天", "urgent"],
            ["刘启明", "提交病例系列观察框架", "3 天", "soon"],
            ["周若宁", "补充老年用药相互作用速查", "6 天", ""],
          ].map(([name, task, due, cls]) => (
            <div className="follow-item" key={name}>
              <span className={`follow-status ${cls}`} />
              <div>
                <strong>{name}</strong>
                <p>{task}</p>
              </div>
              <time>{due}</time>
            </div>
          ))}
        </article>

        <article className="card coverage-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker sand">专家关系</span>
              <h2>本月触达</h2>
            </div>
            <button className="text-button">查看专家 →</button>
          </div>
          <div className="coverage-ring">
            <div className="ring-chart"><span>72<small>%</small></span></div>
            <div>
              <strong>18 / 25</strong>
              <p>季度专家覆盖目标</p>
            </div>
          </div>
          <div className="avatar-stack">
            {experts.slice(0, 5).map((expert) => (
              <span key={expert.id} title={expert.name}>{expert.name.slice(0, 1)}</span>
            ))}
            <b>+13</b>
          </div>
        </article>
      </section>
    </>
  );
}

function MetricCard({
  label,
  value,
  delta,
  note,
  tone,
}: {
  label: string;
  value: string;
  delta: string;
  note: string;
  tone: string;
}) {
  return (
    <article className={`metric-card ${tone}`}>
      <div className="metric-icon">{tone === "blue" ? "◌" : tone === "rose" ? "✦" : tone === "green" ? "⌁" : "◍"}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
      <span className="metric-note"><b>{delta}</b> {note}</span>
    </article>
  );
}

function RecordsCenter({
  records,
  experts,
  kind,
  setKind,
  openAnalysis,
  onNewRecord,
  onNotice,
  onEdit,
  onDelete,
}: {
  records: MslRecord[];
  experts: Expert[];
  kind: "全部" | RecordKind;
  setKind: (kind: "全部" | RecordKind) => void;
  openAnalysis: (record: MslRecord) => void;
  onNewRecord: (kind?: RecordKind) => void;
  onNotice: (message: string) => void;
  onEdit: (record: MslRecord) => void;
  onDelete: (record: MslRecord) => void;
}) {
  const [layout, setLayout] = useState<"列表" | "日历" | "专家">("日历");
  const filtered = kind === "全部" ? records : records.filter((r) => r.kind === kind);

  if (kind === "课题") {
    return (
      <ProjectCenter
        records={filtered}
        onNew={() => onNewRecord("课题")}
        onNotice={onNotice}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  if (kind === "会议") {
    return (
      <MeetingCenter
        records={filtered}
        onNew={() => onNewRecord("会议")}
        onNotice={onNotice}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  return (
    <>
      <div className="records-toolbar refined-toolbar">
        <div className="layout-switch">
          {(["日历", "专家", "列表"] as const).map((item) => (
            <button key={item} onClick={() => setLayout(item)} className={layout === item ? "active" : ""}>
              <span>{item === "日历" ? "□" : item === "专家" ? "♧" : "≡"}</span>
              {item}视图
            </button>
          ))}
        </div>
        <button className="current-module" onClick={() => setKind("全部")}>
          <span style={kind === "全部" ? undefined : { background: kindMeta[kind].soft, color: kindMeta[kind].color }}>
            {kind === "全部" ? "◎" : kindMeta[kind].glyph}
          </span>
          {kind === "全部" ? "全部记录" : `${kind}记录`}
          <b>{filtered.length}</b>
        </button>
        <label className="inline-search"><span>⌕</span><input placeholder="搜索专家、医院、记录内容…" /></label>
        <button className="toolbar-add" onClick={() => onNewRecord(kind === "全部" ? undefined : kind)}>＋</button>
      </div>
      {layout === "列表" && (
        <div className="record-list">
          {filtered.map((record) => (
            <RecordCard key={record.id} record={record} openAnalysis={openAnalysis} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      )}
      {layout === "日历" && <CalendarView records={filtered} openAnalysis={openAnalysis} />}
      {layout === "专家" && (
        <div className="expert-timeline-layout">
          <div className="expert-index">
            <h3>按专家查看</h3>
            {experts.map((expert, index) => (
              <button className={index === 0 ? "active" : ""} key={expert.id}>
                <span>{expert.name.slice(0, 1)}</span>
                <div><strong>{expert.name}</strong><small>{expert.department}</small></div>
                <b>{expert.visits}</b>
              </button>
            ))}
          </div>
          <ExpertTimeline records={records.filter((record) => record.kind === "拜访" && record.expert === "王景川")} openAnalysis={openAnalysis} />
        </div>
      )}
    </>
  );
}

function ProjectCenter({
  records,
  onNew,
  onNotice,
  onEdit,
  onDelete,
}: {
  records: MslRecord[];
  onNew: () => void;
  onNotice: (message: string) => void;
  onEdit: (record: MslRecord) => void;
  onDelete: (record: MslRecord) => void;
}) {
  return (
    <section className="specialized-page project-page">
      <div className="specialized-title">
        <div>
          <span className="section-kicker">PROJECT HUB</span>
          <h1>课题只保留方案与数据入口</h1>
          <p>上传 IIT 等课题方案，连接在线表格；进展直接回到原表维护。</p>
        </div>
        <button className="primary-button large" onClick={onNew}>＋ 接入课题</button>
      </div>
      <div className="project-connect-strip">
        <button onClick={onNew}><span>↥</span><div><strong>导入课题方案</strong><small>PDF / DOCX · 支持版本更新</small></div></button>
        <button onClick={() => onNotice("请选择在线表格服务并粘贴共享链接")}><span>⌗</span><div><strong>接入在线表格</strong><small>飞书表格 / 腾讯文档 / Google Sheets</small></div></button>
      </div>
      <div className="project-list">
        {records.map((record) => {
          const project = record.project;
          return (
            <article className="project-row" key={record.id}>
              <div className="project-file-icon">P</div>
              <div className="project-main">
                <div className="project-tags"><span>{project?.studyType ?? "课题"}</span><i>{project?.status ?? "待完善"}</i></div>
                <h2>{record.title.replace("课题讨论", "")}</h2>
                <p>{project?.protocolFile ?? "尚未上传方案"}</p>
              </div>
              <div className="project-owner"><small>负责人</small><strong>{record.expert}</strong><span>{record.hospital}</span></div>
              <div className="sheet-link-card">
                <span>在线数据表</span>
                <strong>已接入 · 自动同步</strong>
                <small>最近同步 今天 09:42</small>
              </div>
              <div className="project-actions">
                <button onClick={() => onEdit(record)}>修改</button>
                <a href={project?.sheetUrl || "#"} target="_blank" rel="noreferrer">打开表格 ↗</a>
                <button className="danger-text" onClick={() => onDelete(record)}>删除</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function MeetingCenter({
  records,
  onNew,
  onNotice,
  onEdit,
  onDelete,
}: {
  records: MslRecord[];
  onNew: () => void;
  onNotice: (message: string) => void;
  onEdit: (record: MslRecord) => void;
  onDelete: (record: MslRecord) => void;
}) {
  return (
    <section className="specialized-page meeting-page">
      <div className="specialized-title">
        <div>
          <span className="section-kicker">MEETING SCHEDULE</span>
          <h1>会议只看日程、类型与重点</h1>
          <p>可直接导入日程文件，不混入拜访目标、专家观念或复访字段。</p>
        </div>
        <div className="specialized-actions">
          <button className="secondary-button large" onClick={() => onNotice("支持导入 ICS、CSV 或日程截图")}>⇧ 导入日程</button>
          <button className="primary-button large" onClick={onNew}>＋ 新增会议</button>
        </div>
      </div>
      <div className="meeting-summary">
        <div><strong>{records.length}</strong><span>本月会议</span></div>
        <div><strong>{records.filter((record) => record.meeting?.meetingType === "科室会").length}</strong><span>科室会</span></div>
        <div><strong>1</strong><span>待准备材料</span></div>
      </div>
      <div className="meeting-agenda">
        {records.map((record) => (
          <article className="meeting-row" key={record.id}>
            <div className="meeting-date"><strong>{record.day}</strong><span>7月 · {record.time}</span></div>
            <div className="meeting-main">
              <span className="meeting-type">{record.meeting?.meetingType ?? "学术会议"}</span>
              <h2>{record.title}</h2>
              <p><b>重点</b>{record.meeting?.focus ?? record.goal}</p>
            </div>
            <div className="meeting-location"><small>地点 / 方式</small><strong>{record.meeting?.location ?? "待补充"}</strong></div>
            <div className="meeting-row-actions">
              <button className="agenda-file" onClick={() => onNotice(`${record.meeting?.agendaFile ?? "会议日程"} 已就绪`)}>
                <span>▤</span><div><strong>会议日程</strong><small>{record.meeting?.agendaFile ?? "未上传"}</small></div>
              </button>
              <div><button onClick={() => onEdit(record)}>修改</button><button className="danger-text" onClick={() => onDelete(record)}>删除</button></div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function RecordCard({
  record,
  openAnalysis,
  onEdit,
  onDelete,
}: {
  record: MslRecord;
  openAnalysis: (record: MslRecord) => void;
  onEdit: (record: MslRecord) => void;
  onDelete: (record: MslRecord) => void;
}) {
  const meta = kindMeta[record.kind];
  const analyzable = record.kind === "拜访" || record.kind === "研究";
  return (
    <article className="record-card">
      <div className="record-date">
        <strong>{record.day}</strong>
        <span>7月 · {record.time}</span>
      </div>
      <div className="record-kind-mark" style={{ background: meta.soft, color: meta.color }}>{meta.glyph}</div>
      <div className="record-body">
        <div className="record-meta-row">
          <span className="kind-text" style={{ color: meta.color }}>{record.kind}</span>
          <i>·</i>
          <span>
            {record.kind === "课题"
              ? `${record.project?.studyType ?? "课题"} · ${record.project?.status ?? "待完善"}`
              : record.kind === "会议"
                ? record.meeting?.meetingType ?? "会议日程"
                : `第 ${record.visitNo} ${recordLanguage[record.kind].sequence}`}
          </span>
          <i>·</i>
          <span>{record.kind === "课题" ? "在线表格已接入" : record.kind === "会议" ? record.meeting?.location : record.duration}</span>
          {record.audio && <span className="audio-badge">◖ 音频已转写</span>}
        </div>
        <h3>{record.title}</h3>
        {analyzable && <p className="record-expert"><strong>{record.expert} 主任</strong> · {record.hospital} · {record.department}</p>}
        <p className="record-summary">
          {record.kind === "课题"
            ? record.project?.protocolFile
            : record.kind === "会议"
              ? `重点：${record.meeting?.focus ?? record.goal}`
              : record.content}
        </p>
        <div className="record-bottom">
          {analyzable ? (
            <>
              <span className={`tag ${tagClass[record.insightTag]}`}>{record.insightTag}</span>
              <span className="mini-insight">✦ 已生成医学洞察</span>
              <button className="analysis-link" onClick={() => openAnalysis(record)}>查看分析 →</button>
            </>
          ) : (
            <span className="light-record-state">{record.kind === "课题" ? "方案与数据入口已归档" : "日程与重点已归档"}</span>
          )}
          <div className="record-row-actions">
            <button onClick={() => onEdit(record)}>修改</button>
            <button className="danger-text" onClick={() => onDelete(record)}>删除</button>
          </div>
        </div>
      </div>
    </article>
  );
}

function CalendarView({ records, openAnalysis }: { records: MslRecord[]; openAnalysis: (record: MslRecord) => void }) {
  const now = new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }));
  const toDateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const todayKey = toDateKey(now);
  const monthPrefix = `${visibleMonth.year}-${String(visibleMonth.month + 1).padStart(2, "0")}`;
  const firstDay = new Date(visibleMonth.year, visibleMonth.month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(visibleMonth.year, visibleMonth.month, 1 - mondayOffset);
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    return {
      date,
      dateKey: toDateKey(date),
      day: date.getDate(),
      muted: date.getMonth() !== visibleMonth.month,
    };
  });
  const monthRecords = records.filter((record) => record.date.startsWith(monthPrefix));
  const changeMonth = (delta: number) => {
    setVisibleMonth((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };
  const goToday = () => {
    const today = new Date();
    setVisibleMonth({ year: today.getFullYear(), month: today.getMonth() });
  };
  return (
    <article className="calendar-card">
      <div className="calendar-head">
        <div className="month-controls">
          <button aria-label="上个月" onClick={() => changeMonth(-1)}>‹</button>
          <strong>{visibleMonth.year}年{visibleMonth.month + 1}月</strong>
          <button aria-label="下个月" onClick={() => changeMonth(1)}>›</button>
        </div>
        <div className="calendar-legend" aria-label="四类记录图例">
          {(["拜访", "课题", "研究", "会议"] as RecordKind[]).map((item) => (
            <span key={item}><i style={{ background: kindMeta[item].color }} />{item}</span>
          ))}
        </div>
        <span className="calendar-scope">本月 {monthRecords.length} 条</span>
        <button className="today-button" onClick={goToday}>今天</button>
      </div>
      <div className="calendar-week">
        {["一", "二", "三", "四", "五", "六", "日"].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="calendar-grid">
        {cells.map((cell) => {
          const dayRecords = records.filter((record) => record.date === cell.dateKey);
          return (
            <div className={`calendar-day ${cell.dateKey === todayKey ? "today" : ""} ${cell.muted ? "muted-day" : ""}`} key={cell.dateKey}>
              <span>{cell.day}</span>
              {dayRecords.map((record) => (
                <button className="calendar-event" onClick={() => openAnalysis(record)} style={{ background: kindMeta[record.kind].soft, color: kindMeta[record.kind].color }} key={record.id}>
                  <i style={{ background: kindMeta[record.kind].color }} />
                  {record.time} {record.kind === "会议" || record.kind === "课题" ? record.title : record.expert}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </article>
  );
}

function ExpertTimeline({ records, openAnalysis }: { records: MslRecord[]; openAnalysis: (record: MslRecord) => void }) {
  return (
    <article className="timeline-card">
      <div className="timeline-profile">
        <span className="avatar large-avatar">王</span>
        <div><h2>王景川 主任</h2><p>上海市第一人民医院 · 睡眠医学中心</p></div>
        <span className="tag tag-kol">KOL</span>
      </div>
      <div className="relationship-summary">
        <div><small>当前观念</small><strong>认可呼吸安全价值，关注证据层级与准入可行性</strong></div>
        <div><small>建议周期</small><strong>2 周后复访</strong></div>
        <div><small>下次目标</small><strong>共同确认准入循证包核心结构</strong></div>
      </div>
      <div className="timeline">
        {records.map((record) => (
          <div className="timeline-event" key={record.id}>
            <span className="timeline-node">{record.visitNo}</span>
            <div>
              <time>{record.date} · 第 {record.visitNo} 次拜访</time>
              <h3>{record.title}</h3>
              <p>{record.content}</p>
              <button onClick={() => openAnalysis(record)}>打开记录与洞察 →</button>
            </div>
          </div>
        ))}
        <div className="timeline-event future">
          <span className="timeline-node">＋</span>
          <div>
            <time>建议 08/14 · 下次拜访</time>
            <h3>准入证据链共创</h3>
            <p>携带：OSA 全严重度研究摘要、真实世界反馈模板、药事会一页式循证包。</p>
          </div>
        </div>
      </div>
    </article>
  );
}

function AnalysisPanel({
  record,
  records,
  onSelect,
  onBack,
  onTag,
  onEdit,
  onDelete,
}: {
  record: MslRecord;
  records: MslRecord[];
  onSelect: (record: MslRecord) => void;
  onBack: () => void;
  onTag: (tag: InsightTag) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<"原始记录" | "文字转写">("文字转写");
  const language = recordLanguage[record.kind];
  const plan = buildRecordAnalysis(record);
  const analysisRecords = records.filter((item) => item.kind === "拜访" || item.kind === "研究");
  const runAnalysis = () => {
    setRunning(true);
    window.setTimeout(() => setRunning(false), 1400);
  };
  return (
    <>
      <PageTitle
        eyebrow="洞察分析"
        title="从专家表达，形成下一步医学行动"
        description="原始记录与分析结果并列保留，按 MSL 逻辑提炼原因、专家观念、行动与证据缺口。"
        action={<div className="title-actions"><button className="analysis-back-button" onClick={onBack}>← 返回记录</button><button className="secondary-button large" onClick={onEdit}>修改记录</button><button className="secondary-button large danger-outline" onClick={onDelete}>删除</button><button className={`primary-button large ${running ? "loading" : ""}`} onClick={runAnalysis}>{running ? "正在分析…" : "重新分析"}</button></div>}
      />
      <div className="analysis-selector">
        <span>当前分析</span>
        <select value={record.id} onChange={(event) => onSelect(records.find((item) => item.id === Number(event.target.value)) ?? record)}>
          {analysisRecords.map((item) => <option value={item.id} key={item.id}>{item.date} · {item.expert} · {item.title}</option>)}
        </select>
        <span className="analysis-status">● 分析已完成</span>
      </div>
      <div className={`analysis-layout ${running ? "analysis-running" : ""}`}>
        <article className="card transcript-panel">
          <div className="panel-tabs">
            {(["原始记录", "文字转写"] as const).map((item) => (
              <button className={tab === item ? "active" : ""} onClick={() => setTab(item)} key={item}>{item}</button>
            ))}
          </div>
          <div className="source-meta">
            <div className="record-kind-mark" style={{ background: kindMeta[record.kind].soft, color: kindMeta[record.kind].color }}>{kindMeta[record.kind].glyph}</div>
            <div>
              <strong>{record.expert} 主任 · 第 {record.visitNo} {language.sequence}</strong>
              <span>{record.date} {record.time} · {record.hospital}</span>
            </div>
            {record.audio && <button className="audio-player">▶ 00:00 / 36:18</button>}
          </div>
          <div className="previsit-goal">
            <span>{language.goal}</span>
            <p>{record.goal}</p>
          </div>
          <div className="transcript">
            {tab === "原始记录" ? (
              <p>{record.content}</p>
            ) : record.id === 1 && /OSA|呼吸暂停|呼吸安全/i.test(`${record.title} ${record.goal} ${record.content}`) ? (
              <>
                <div className="speaker"><span>MSL</span><time>10:31</time></div>
                <p>王主任您好，上次咱们聊到 OSA 患者用药的两难，您提到价格和准入证据的问题。我回去做了准备，今天想针对这两点再听听您的判断。</p>
                <div className="speaker expert"><span>王景川</span><time>10:34</time></div>
                <p>价格不是唯一问题。OSA 这类患者确实需要呼吸安全的选择，但如果做院内准入，药事会不会只看机制。小样本研究能说明方向，我还要看到全严重度数据怎么串起来，最好有真实世界反馈。</p>
                <div className="speaker"><span>MSL</span><time>10:42</time></div>
                <p>如果把轻中度、重度 OSA 和 COPD 的证据做成一条完整证据链，再加一页脱敏的患者反馈，会更有帮助吗？</p>
                <div className="speaker expert"><span>王景川</span><time>10:44</time></div>
                <p>会。但别做成厚厚一摞资料。药事会需要快速看懂：目标患者是谁、传统方案为什么受限、关键终点是什么、证据的局限在哪里。你们如果能做成一页式，我愿意先帮你看。</p>
                <div className="highlight-quote">“别做成厚厚一摞资料。药事会需要快速看懂，也要写清证据局限。”</div>
              </>
            ) : (
              <>
                <div className="speaker expert"><span>{record.expert}</span><time>{record.time}</time></div>
                <p>{record.content}</p>
                <div className="highlight-quote">已从{language.content}中识别专家观念、顾虑、证据需求与后续承诺。</div>
              </>
            )}
          </div>
        </article>

        <div className="analysis-result">
          <article className="card insight-card-large">
            <div className="analysis-card-title">
              <div className="ai-gem">✦</div>
              <div><span>MEDICAL INSIGHT</span><h2>核心医学见解</h2></div>
              <span className="confidence">置信度 {plan.confidence}%</span>
            </div>
            <div className="analysis-scope"><span>当前主题</span><strong>{plan.topic}</strong><i>匹配“{plan.matchedKeyword}”</i><small>仅使用本次记录的标题、目标与原文</small></div>
            <div className="logic-chain">
              <div className="logic-step reason"><span>01</span><small>基于 · 原因</small><p>{plan.reason}</p></div>
              <div className="logic-arrow">→</div>
              <div className="logic-step belief"><span>02</span><small>专家认为 · 观念</small><p>{plan.belief}</p></div>
              <div className="logic-arrow">→</div>
              <div className="logic-step action"><span>03</span><small>因此我们可以 · 行动</small><p>{plan.action}</p></div>
            </div>
            <div className="insight-plain">
              <span>一段话医学洞察</span>
              <p>{plan.summary}</p>
            </div>
            <div className="tag-decision">
              <span>洞察分类</span>
              <div>
                {(["有用", "待跟进", "无用"] as InsightTag[]).map((tag) => (
                  <button onClick={() => onTag(tag)} className={`${tagClass[tag]} ${record.insightTag === tag ? "selected" : ""}`} key={tag}>{record.insightTag === tag ? "✓ " : ""}{tag}</button>
                ))}
              </div>
            </div>
          </article>
          <div className="analysis-subgrid">
            <article className="card evidence-gap">
              <span className="section-kicker">专家观念与证据缺口</span>
              <h3>{plan.gapTitle}</h3>
              <ul>
                <li><b>已认同</b> {plan.accepted}</li>
                <li><b>主要顾虑</b> {plan.concern}</li>
                <li><b>需要证据</b> {plan.evidence}</li>
              </ul>
            </article>
            <article className="card next-action">
              <span className="section-kicker rose">下一步行动计划</span>
              <div className="next-cycle"><small>{language.cycle}</small><strong>{plan.cycle}</strong></div>
              <div className="next-goal"><small>{language.nextGoal}</small><p>{plan.nextGoal}</p></div>
              <div className="carry-list">
                <small>{language.materials}</small>
                {plan.materials.map((material) => <span key={material}>{material}</span>)}
              </div>
            </article>
          </div>
          <div className="compliance-note">医学合规提示：分析结果仅用于内部医学思考。对外交流前请核对原文、说明书与最新获批适应证；不得将趋势性结果表述为治疗焦虑/抑郁的获批疗效。</div>
        </div>
      </div>
    </>
  );
}

function ExpertsPanel({
  experts,
  records,
  onAdd,
  onImport,
  onDelete,
  openAnalysis,
}: {
  experts: Expert[];
  records: MslRecord[];
  onAdd: () => void;
  onImport: () => void;
  onDelete: (expert: Expert) => void;
  openAnalysis: (record: MslRecord) => void;
}) {
  const [filter, setFilter] = useState<"全部" | ExpertTag>("全部");
  const visible = filter === "全部" ? experts : experts.filter((expert) => expert.tag === filter);
  return (
    <>
      <PageTitle
        eyebrow="专家档案"
        title="理解专家，而不只是保存姓名"
        description="用关系阶段、核心观念、证据偏好与历次交流构成可持续更新的专家画像。"
        action={<div className="title-actions"><button className="secondary-button" onClick={onImport}>⇧ 导入专家</button><button className="primary-button large" onClick={onAdd}>＋ 新增专家</button></div>}
      />
      <div className="expert-summary">
        <div><span>专家总数</span><strong>{experts.length}</strong></div>
        <div><span>KOL</span><strong>{experts.filter((e) => e.tag === "KOL").length}</strong></div>
        <div><span>新增 KOL</span><strong>{experts.filter((e) => e.tag === "新增KOL").length}</strong></div>
        <div><span>本月已触达</span><strong>12</strong></div>
      </div>
      <div className="expert-toolbar">
        <label className="inline-search"><span>⌕</span><input placeholder="搜索姓名、医院或关注领域…" /></label>
        <div className="segmented">
          {(["全部", "KOL", "新增KOL", "普通"] as const).map((tag) => <button className={filter === tag ? "active" : ""} onClick={() => setFilter(tag)} key={tag}>{tag}</button>)}
        </div>
      </div>
      <div className="expert-grid">
        {visible.map((expert) => {
          const latest = records.find((record) => record.expert === expert.name);
          return (
            <article className="expert-card" key={expert.id}>
              <div className="expert-card-top">
                <span className="avatar expert-avatar">{expert.name.slice(0, 1)}</span>
                <div><h3>{expert.name}</h3><p>{expert.title} · {expert.department}</p></div>
                <span className={`tag ${tagClass[expert.tag]}`}>{expert.tag}</span>
              </div>
              <p className="expert-hospital">{expert.hospital}</p>
              <div className="focus-box"><small>核心学术关注</small><strong>{expert.focus}</strong></div>
              <div className="expert-card-stats"><span><b>{expert.visits}</b> 次交流</span><span><b>{latest ? 1 : 0}</b> 条洞察</span><span><b>{latest?.insightTag === "待跟进" ? 1 : 0}</b> 待跟进</span></div>
              <div className="expert-card-footer">
                <small>{latest ? `最近：${latest.date}` : "尚未拜访"}</small>
                <div className="expert-card-actions">
                  <button disabled={!latest} onClick={() => latest && openAnalysis(latest)}>查看画像 →</button>
                  <button className="expert-delete-button" onClick={() => onDelete(expert)} aria-label={`删除${expert.name}的专家档案`}>删除</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function KnowledgePanel({
  manualKnowledge,
  onAdd,
  onDelete,
  onNotice,
}: {
  manualKnowledge: ProductKnowledge[];
  onAdd: (item: ProductKnowledge) => void;
  onDelete: (item: ProductKnowledge) => void;
  onNotice: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"全部" | KnowledgeCategory>("全部");
  const [expanded, setExpanded] = useState<string | null>(productKnowledgeSeed[0].id);
  const [showAddCard, setShowAddCard] = useState(false);
  const [manualToDelete, setManualToDelete] = useState<ProductKnowledge | null>(null);
  const categories: ("全部" | KnowledgeCategory)[] = [
    "全部",
    "基础信息",
    "用法用量",
    "循证证据",
    "安全性",
    "相互作用",
    "场景问答",
    "合规边界",
  ];

  const allKnowledge = [...manualKnowledge, ...productKnowledgeSeed];
  const popularQueries = ["OSA 呼吸安全", "梦魇 异常做梦", "肾功能", "DORA 比较", "RLS", "AD 在研", "BZD 转换", "日间功能"];
  const normalized = query.trim().toLowerCase();
  const visible = allKnowledge.filter((item) => {
    if (category !== "全部" && item.category !== category) return false;
    if (!normalized) return true;
    const haystack = [item.question, item.answer, item.source, item.boundary, ...item.highlights, ...item.keywords]
      .join(" ")
      .toLowerCase();
    return normalized.split(/\s+/).every((term) => haystack.includes(term));
  });

  const addManualCard = (item: ProductKnowledge) => {
    onAdd(item);
    setExpanded(item.id);
    setCategory("全部");
    setQuery("");
    setShowAddCard(false);
    onNotice("核验卡片已添加，并标记为待核验");
  };

  const deleteManualCard = (item: ProductKnowledge) => {
    onDelete(item);
    if (expanded === item.id) setExpanded(null);
    setManualToDelete(null);
    onNotice("手动核验卡片已删除");
  };

  const copySummary = async (item: ProductKnowledge) => {
    const text = `${item.question}\n${item.answer}\n\n关键点：${item.highlights.join("；")}\n来源：${item.source}\n边界：${item.boundary}`;
    try {
      await navigator.clipboard.writeText(text);
      onNotice("产品知识要点已复制");
    } catch {
      onNotice("当前浏览器未开放复制权限");
    }
  };

  return (
    <>
      <PageTitle
        eyebrow="PRODUCT KNOWLEDGE QUICK FINDER"
        title="产品知识快检"
        description="围绕机制、用法用量、循证、安全性与场景问题快速定位答案；每条结果同时保留来源、证据层级和适用边界。"
        action={
          <div className="knowledge-title-actions">
            <span className="knowledge-status"><i />{productKnowledgeSeed.length} 条已核验{manualKnowledge.length ? ` · ${manualKnowledge.length} 条待核验` : ""}</span>
            <button className="primary-button large knowledge-add-button" onClick={() => setShowAddCard(true)}>＋ 新增核验卡片</button>
          </div>
        }
      />
      <section className="knowledge-search-hero">
        <div className="knowledge-search-box">
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="输入关键词，如：OSA、剂量、梦魇、肾功能、RLS…"
            aria-label="搜索产品知识"
          />
          {query && <button onClick={() => setQuery("")} aria-label="清空搜索">×</button>}
        </div>
        <div className="knowledge-popular">
          <small>高频快检</small>
          {popularQueries.map((item) => <button key={item} onClick={() => setQuery(item)}>{item}</button>)}
        </div>
        <div className="knowledge-corpus-summary">
          <div><span>资料库已扫描</span><strong>123 份去重可读资料</strong></div>
          <p>覆盖 FAQ、学习资料、科室幻灯与相关文献 · 说明书优先，原始研究交叉核验</p>
          <small>公开网页只发布核验后的摘要，不上传原始文件</small>
        </div>
      </section>
      <div className="knowledge-category-strip" aria-label="产品知识分类">
        {categories.map((item) => (
          <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>
        ))}
      </div>
      <div className="knowledge-result-heading">
        <div><span>检索结果</span><b>{visible.length}</b></div>
        <small>内容来自已提供的产品资料，并按原始研究或说明书边界重新整理</small>
      </div>
      {visible.length ? (
        <div className="knowledge-grid" aria-live="polite">
          {visible.map((item) => {
            const isExpanded = expanded === item.id;
            return (
              <article className={`knowledge-card category-${item.category} ${item.manual ? "manual" : ""} ${isExpanded ? "expanded" : ""}`} key={item.id}>
                <div className="knowledge-card-head">
                  <div><span>{item.category}</span>{item.manual && <b>待核验 · 手动</b>}</div>
                  <div className="knowledge-card-actions">
                    <button onClick={() => copySummary(item)}>复制要点</button>
                    {item.manual && <button className="knowledge-delete-button" onClick={() => setManualToDelete(item)}>删除</button>}
                  </div>
                </div>
                <h2>{item.question}</h2>
                <p className="knowledge-answer">{item.answer}</p>
                {isExpanded && (
                  <div className="knowledge-detail">
                    <div className="knowledge-highlights">
                      {item.highlights.map((point) => <span key={point}>{point}</span>)}
                    </div>
                    <div className="knowledge-source"><small>证据来源</small><p>{item.source}</p></div>
                    <div className="knowledge-boundary"><b>适用边界</b><p>{item.boundary}</p></div>
                  </div>
                )}
                <button className="knowledge-expand" onClick={() => setExpanded(isExpanded ? null : item.id)}>
                  {isExpanded ? "收起详细边界 ↑" : "查看来源与边界 ↓"}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="knowledge-empty"><span>⌕</span><h3>暂未找到匹配内容</h3><p>可缩短关键词，或切换到“全部”分类再次检索。</p><button onClick={() => { setQuery(""); setCategory("全部"); }}>查看全部知识</button></div>
      )}
      <div className="knowledge-compliance">
        <span>!</span>
        <div><b>医学合规提示</b><p>本模块仅用于内部医学准备，不替代最新版中国说明书、公司获批材料或临床判断；对外交流前请核对原文、适应证、剂量、不良反应与警示。</p></div>
      </div>
      {showAddCard && <KnowledgeCardModal onClose={() => setShowAddCard(false)} onSave={addManualCard} />}
      {manualToDelete && (
        <DeleteEntityModal
          eyebrow="DELETE KNOWLEDGE CARD"
          title="删除这张手动核验卡片？"
          description={`“${manualToDelete.question}”将从同步空间移除，资料库中的已核验卡片不会受影响。`}
          confirmLabel="确认删除卡片"
          onClose={() => setManualToDelete(null)}
          onConfirm={() => deleteManualCard(manualToDelete)}
        />
      )}
    </>
  );
}

function KnowledgeCardModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (item: ProductKnowledge) => void;
}) {
  const [category, setCategory] = useState<KnowledgeCategory>("场景问答");
  const splitValues = (value: FormDataEntryValue | null) =>
    String(value ?? "")
      .split(/[\n,，;；]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      id: `manual-${Date.now()}`,
      category,
      question: String(data.get("question") || "待核验问题"),
      answer: String(data.get("answer") || "待补充答案"),
      highlights: splitValues(data.get("highlights")),
      source: String(data.get("source") || "待核对来源"),
      boundary: String(data.get("boundary") || "对外使用前需完成医学、法规与合规核验。"),
      keywords: splitValues(data.get("keywords")),
      manual: true,
    });
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal compact-modal knowledge-card-modal" onSubmit={submit}>
        <div className="modal-head"><div><span className="section-kicker">NEW VERIFICATION CARD</span><h2>新增核验卡片</h2></div><button type="button" onClick={onClose} aria-label="关闭">×</button></div>
        <div className="knowledge-manual-note"><span>待</span><p><strong>手动添加后默认标记为“待核验”</strong>请保留准确来源与适用边界；开启同步后卡片会在手机与电脑之间更新，但不会上传原始资料文件。</p></div>
        <div className="form-grid knowledge-form-grid">
          <label><span>卡片分类</span><select value={category} onChange={(event) => setCategory(event.target.value as KnowledgeCategory)}>{(["基础信息", "用法用量", "循证证据", "安全性", "相互作用", "场景问答", "合规边界"] as KnowledgeCategory[]).map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span>检索关键词</span><input name="keywords" placeholder="用逗号分隔，如：肾功能、透析" /></label>
          <label className="full"><span>核验问题</span><input name="question" required placeholder="输入希望快速检索的问题" /></label>
          <label className="full"><span>核验结论</span><textarea name="answer" required placeholder="写入简洁、可核对的医学结论" /></label>
          <label className="full"><span>关键点</span><textarea name="highlights" placeholder="每行一个关键点，或用分号分隔" /></label>
          <label className="full"><span>证据来源</span><input name="source" required placeholder="说明书章节、文献、指南或内部资料名称" /></label>
          <label className="full"><span>适用边界</span><textarea name="boundary" required placeholder="注明人群、研究设计、适应证或不能外推的范围" /></label>
        </div>
        <div className="modal-foot"><p>建议完成原文核验后再复制用于备访材料。</p><button type="button" className="secondary-button" onClick={onClose}>取消</button><button className="primary-button large">保存待核验卡片</button></div>
      </form>
    </div>
  );
}

function LibraryPanel() {
  const [active, setActive] = useState("四步探寻");
  const resources = [
    { title: "OSA / COPD 呼吸安全证据包", type: "证据摘要", meta: "轻中度、重度 OSA 与 COPD · 6 篇核心文献", tone: "blue" },
    { title: "焦虑抑郁共病失眠交流包", type: "场景资料", meta: "双通路机制、12 个月数据、SSRI 联用", tone: "rose" },
    { title: "BZD 延迟交叉减量实操流程", type: "工具模板", meta: "准备期、转换期、稳定期 · 含访视表", tone: "green" },
    { title: "老年与多重用药速查", type: "证据摘要", meta: "跌倒、认知、CYP3A4、肝肾功能", tone: "sand" },
  ];
  return (
    <>
      <PageTitle
        eyebrow="循证资料库"
        title="为下一次科学交流，带对资料"
        description="按临床挑战、专家画像与拜访阶段组织证据，所有资料均与记录和行动计划相连。"
        action={<button className="primary-button large">＋ 添加资料</button>}
      />
      <div className="library-layout">
        <aside className="library-nav">
          {["四步探寻", "呼吸安全", "共病失眠", "BZD 转换", "老年用药", "日间功能", "FAQ 话术"].map((item) => <button onClick={() => setActive(item)} className={active === item ? "active" : ""} key={item}>{item}<span>›</span></button>)}
        </aside>
        <div className="library-main">
          <article className="framework-card">
            <div>
              <span className="section-kicker">MSL SCIENTIFIC EXCHANGE</span>
              <h2>四步探寻</h2>
              <p>骨架不变，场景变奏：首次拜访做学术破冰，复访深化观念，会议形成群体辐射，异议成为洞察入口。</p>
            </div>
            <div className="framework-steps">
              <span><b>01</b><strong>开场</strong><small>身份 + 临床挑战</small></span>
              <i>→</i>
              <span><b>02</b><strong>论述</strong><small>问题 → 机制 → 证据</small></span>
              <i>→</i>
              <span><b>03</b><strong>探寻</strong><small>患者、现状、顾虑</small></span>
              <i>→</i>
              <span><b>04</b><strong>收尾</strong><small>学到什么 + 接口</small></span>
            </div>
            <div className="framework-rule"><b>一次交流只聚焦一个患者画像、一个主问题。</b> 收尾把时间留给专家表达，他的回答就是你的洞察原料。</div>
          </article>
          <div className="library-heading"><h3>推荐资料</h3><button>查看全部 24 份 →</button></div>
          <div className="resource-grid">
            {resources.map((resource) => (
              <article className="resource-card" key={resource.title}>
                <div className={`resource-cover ${resource.tone}`}><span>MI</span><small>{resource.type}</small></div>
                <div><span className="resource-type">{resource.type}</span><h3>{resource.title}</h3><p>{resource.meta}</p><button>打开资料 →</button></div>
              </article>
            ))}
          </div>
          <div className="redline-card"><span>!</span><div><strong>MSL 医学合规红线</strong><p>不将未获批适应证表述为治疗获益；不承诺处方或患者数量；拿不准的证据先查证再回复；所有结论保留原始文献与适用边界。</p></div></div>
          <div className="collaboration-card">
            <span>协作边界</span>
            <div><b>医药代表</b><p>广覆盖、发现学术需求、记录医生关注点</p></div>
            <i>→</i>
            <div><b>MSL</b><p>深聚焦、机制与证据解读、观念洞察与学术支持</p></div>
            <small>代表打开局面，MSL 接住深度问题并形成可追踪的医学行动。</small>
          </div>
        </div>
      </div>
    </>
  );
}

function TravelPanel({
  trips,
  onAdd,
  onDelete,
  onNotice,
}: {
  trips: Trip[];
  onAdd: (trip: Trip) => void;
  onDelete: (trip: Trip) => void;
  onNotice: (message: string) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [from, setFrom] = useState("上海");
  const [to, setTo] = useState("");
  const [purpose, setPurpose] = useState("");
  const [startDate, setStartDate] = useState("2026-08-12");
  const [endDate, setEndDate] = useState("2026-08-13");
  const [ticketFile, setTicketFile] = useState<File | null>(null);
  const [hotelFile, setHotelFile] = useState<File | null>(null);

  const submitTrip = (event: FormEvent) => {
    event.preventDefault();
    const shortDate = (value: string) => value.slice(5).replace("-", "/");
    onAdd({
      id: Date.now(),
      dateRange: `${shortDate(startDate)} — ${shortDate(endDate)}`,
      from: from || "待补充",
      to: to || "待补充",
      purpose: purpose || "待补充出差事由",
      status: "待出发",
      transport: ticketFile?.name || "车票 / 机票待接入",
      hotel: hotelFile?.name || "住宿待接入",
    });
    setShowModal(false);
  };

  return (
    <>
      <PageTitle
        eyebrow="TRAVEL DESK"
        title="出差行程"
        description="把会议或拜访对应的交通、住宿与行程放在一起，记录模块仍保持医学内容本身。"
        action={<button className="primary-button large" onClick={() => setShowModal(true)}>＋ 新增出差</button>}
      />
      {trips.length ? <section className="travel-overview">
        <article className="travel-hero">
          <div className="travel-hero-top"><span>下一段行程</span><b>{trips[0]?.status}</b></div>
          <div className="route-line">
            <div><strong>{trips[0]?.from}</strong><small>出发</small></div>
            <span><i />⌁<i /></span>
            <div><strong>{trips[0]?.to}</strong><small>到达</small></div>
          </div>
          <h2>{trips[0]?.purpose}</h2>
          <p>{trips[0]?.dateRange}</p>
        </article>
        <article className="travel-connect-card train">
          <span className="travel-connect-icon">票</span>
          <div><small>交通凭证</small><strong>{trips[0]?.transport}</strong><p>支持车票、机票订单或行程单</p></div>
          <button onClick={() => onNotice("交通凭证入口已打开")}>接入 / 更新</button>
        </article>
        <article className="travel-connect-card hotel">
          <span className="travel-connect-icon">住</span>
          <div><small>住宿信息</small><strong>{trips[0]?.hotel}</strong><p>支持酒店订单、确认函与发票</p></div>
          <button onClick={() => onNotice("住宿信息入口已打开")}>接入 / 更新</button>
        </article>
      </section> : <section className="travel-empty"><span>⌁</span><h2>还没有出差行程</h2><p>新增后可集中管理关联会议、交通与住宿信息。</p><button className="primary-button" onClick={() => setShowModal(true)}>＋ 新增出差</button></section>}
      <section className="trip-history">
        <div className="section-head"><div><span className="section-kicker">ALL TRIPS</span><h2>全部行程</h2></div><span>{trips.length} 段</span></div>
        {trips.map((trip) => (
          <article className="trip-row" key={trip.id}>
            <time>{trip.dateRange}</time>
            <div className="trip-route"><strong>{trip.from}<i>→</i>{trip.to}</strong><span>{trip.purpose}</span></div>
            <div className="trip-assets"><span>票 {trip.transport}</span><span>住 {trip.hotel}</span></div>
            <div className="trip-row-actions"><b className={`trip-status ${trip.status === "已完成" ? "done" : ""}`}>{trip.status}</b><button className="trip-delete-button" onClick={() => onDelete(trip)} aria-label={`删除${trip.from}至${trip.to}的出差行程`}>删除</button></div>
          </article>
        ))}
      </section>
      {showModal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setShowModal(false)}>
          <form className="modal compact-modal" onSubmit={submitTrip}>
            <div className="modal-head"><div><span className="section-kicker">NEW TRIP</span><h2>新增出差行程</h2></div><button type="button" onClick={() => setShowModal(false)}>×</button></div>
            <div className="form-grid">
              <label><span>出发地</span><input value={from} onChange={(event) => setFrom(event.target.value)} /></label>
              <label><span>目的地</span><input value={to} onChange={(event) => setTo(event.target.value)} placeholder="例如：杭州" /></label>
              <label><span>出发日期</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
              <label><span>返回日期</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
              <label className="full"><span>出差事由</span><input value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="关联会议、拜访或课题" /></label>
            </div>
            <div className="travel-file-grid">
              <label className={ticketFile ? "connected" : ""}><input type="file" accept="image/*,.pdf" onChange={(event) => setTicketFile(event.target.files?.[0] ?? null)} /><span>票</span><div><strong>{ticketFile?.name || "导入车票 / 机票"}</strong><small>订单截图、PDF 或电子行程单</small></div></label>
              <label className={hotelFile ? "connected" : ""}><input type="file" accept="image/*,.pdf" onChange={(event) => setHotelFile(event.target.files?.[0] ?? null)} /><span>住</span><div><strong>{hotelFile?.name || "导入住宿订单"}</strong><small>酒店确认函、订单截图或发票</small></div></label>
            </div>
            <div className="modal-foot"><p>行程仅管理交通与住宿，不进入医学洞察。</p><button type="button" className="secondary-button" onClick={() => setShowModal(false)}>取消</button><button className="primary-button large">保存行程</button></div>
          </form>
        </div>
      )}
    </>
  );
}

function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <section className="page-title">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><span>{description}</span></div>
      {action}
    </section>
  );
}

function RecordModal({
  experts,
  initialKind,
  initialRecord,
  onClose,
  onSave,
}: {
  experts: Expert[];
  initialKind: RecordKind;
  initialRecord: MslRecord | null;
  onClose: () => void;
  onSave: (record: MslRecord) => void;
}) {
  const [kind, setKind] = useState<RecordKind>(initialRecord?.kind ?? initialKind);
  const [expertName, setExpertName] = useState(initialRecord?.expert ?? experts[0]?.name ?? "");
  const [content, setContent] = useState(initialRecord?.content ?? "");
  const [goal, setGoal] = useState(initialRecord?.goal ?? "");
  const [title, setTitle] = useState(
    initialRecord?.kind === "课题" || initialRecord?.kind === "会议" ? initialRecord.title : "",
  );
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [projectType, setProjectType] = useState(initialRecord?.project?.studyType ?? "IIT");
  const [protocolFile, setProtocolFile] = useState<File | null>(null);
  const [sheetUrl, setSheetUrl] = useState(initialRecord?.project?.sheetUrl ?? "");
  const [meetingType, setMeetingType] = useState(initialRecord?.meeting?.meetingType ?? "科室会");
  const [meetingFocus, setMeetingFocus] = useState(initialRecord?.meeting?.focus ?? "");
  const [meetingLocation, setMeetingLocation] = useState(initialRecord?.meeting?.location ?? "");
  const [agendaFile, setAgendaFile] = useState<File | null>(null);
  const [recordDateTime, setRecordDateTime] = useState(
    initialRecord ? `${initialRecord.date}T${initialRecord.time}` : "2026-07-31T10:30",
  );
  const [uploading, setUploading] = useState(false);
  const expert = experts.find((item) => item.name === expertName) ?? experts[0];
  const language = recordLanguage[kind];
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setUploading(true);
    let audioKey = audioFile?.name ?? initialRecord?.audio ?? "";
    if (audioFile && kind === "拜访") {
      if (window.location.hostname.endsWith(".github.io")) {
        audioKey = audioFile.name;
      } else {
      try {
        const form = new FormData();
        form.append("audio", audioFile);
        const response = await fetch("/api/audio", { method: "POST", body: form });
        const result = (await response.json()) as { key?: string };
        audioKey = result.key ?? audioKey;
      } catch {
        audioKey = audioFile.name;
      }
      }
    }
    const id = initialRecord?.id ?? Date.now();
    const [recordDate, recordTime] = recordDateTime.split("T");
    const isInsightRecord = kind === "拜访" || kind === "研究";
    const recordTitle =
      kind === "课题"
        ? title || `${projectType} 课题`
        : kind === "会议"
          ? title || "未命名会议"
          : initialRecord?.title || `${kind} · ${goal || "待完善主题"}`;
    onSave({
      id,
      kind,
      date: recordDate || "2026-07-31",
      day: Number((recordDate || "2026-07-31").slice(-2)) || 31,
      time: recordTime || new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }),
      expert: kind === "会议" ? "会议日程" : expertName || "待补充负责人",
      hospital: kind === "会议" ? meetingLocation || "待补充地点" : expert?.hospital ?? "待补充医院",
      department: kind === "会议" ? meetingType : expert?.department ?? "待补充科室",
      title: recordTitle,
      goal: kind === "会议" ? meetingFocus || "待补充会议重点" : goal || `待补充${language.goal}`,
      content:
        kind === "课题"
          ? `${protocolFile?.name || initialRecord?.project?.protocolFile || "方案待上传"}${sheetUrl ? "；在线表格已接入" : "；在线表格待接入"}`
          : kind === "会议"
            ? meetingFocus || "待补充会议重点"
            : content || (audioFile ? `音频已上传，等待自动转写后补充${language.content}。` : `待补充${language.content}。`),
      insight: initialRecord?.insight ?? (isInsightRecord ? "点击“生成医学洞察”，系统将按原因、专家观念与可行动计划进行分析。" : ""),
      insightTag: initialRecord?.insightTag ?? "待跟进",
      visitNo: initialRecord?.visitNo ?? (kind === "拜访" ? (expert?.visits ?? 0) + 1 : 1),
      duration: initialRecord?.duration ?? "待补充",
      audio: kind === "拜访" ? audioKey || undefined : undefined,
      project:
        kind === "课题"
          ? {
              studyType: projectType,
              protocolFile: protocolFile?.name || initialRecord?.project?.protocolFile || "方案待上传",
              sheetUrl,
              status: initialRecord?.project?.status ?? "新建",
            }
          : undefined,
      meeting:
        kind === "会议"
          ? {
              meetingType,
              location: meetingLocation || "待补充地点",
              agendaFile: agendaFile?.name || initialRecord?.meeting?.agendaFile || "日程待上传",
              focus: meetingFocus || "待补充会议重点",
            }
          : undefined,
    });
    setUploading(false);
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head"><div><span className="section-kicker">{initialRecord ? "EDIT RECORD" : "NEW RECORD"}</span><h2>{initialRecord ? `修改${kind}记录` : kind === "课题" ? "接入课题方案" : kind === "会议" ? "新增会议日程" : kind === "研究" ? "新增研究记录" : "记录一次专家拜访"}</h2></div><button type="button" onClick={onClose}>×</button></div>
        <label className="form-label">记录板块</label>
        <div className="kind-picker">
          {(["拜访", "课题", "研究", "会议"] as RecordKind[]).map((item) => <button type="button" className={kind === item ? "active" : ""} onClick={() => setKind(item)} key={item}><span style={{ background: kindMeta[item].soft, color: kindMeta[item].color }}>{kindMeta[item].glyph}</span>{item}</button>)}
        </div>
        {kind === "课题" ? (
          <>
            <div className="form-grid project-form-grid">
              <label><span>课题名称</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：BZD 转换病例系列" /></label>
              <label><span>课题类型</span><select value={projectType} onChange={(event) => setProjectType(event.target.value)}><option>IIT</option><option>RWS</option><option>病例系列</option><option>其他</option></select></label>
              <label><span>负责人 / PI</span><select value={expertName} onChange={(event) => setExpertName(event.target.value)}>{experts.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
              <label><span>在线表格链接</span><input type="url" value={sheetUrl} onChange={(event) => setSheetUrl(event.target.value)} placeholder="粘贴飞书、腾讯文档或 Google Sheets 链接" /></label>
            </div>
            <label className={`file-connect-box ${protocolFile || initialRecord?.project?.protocolFile ? "connected" : ""}`}>
              <input type="file" accept=".pdf,.doc,.docx" onChange={(event) => setProtocolFile(event.target.files?.[0] ?? null)} />
              <span>{protocolFile ? "✓" : "↥"}</span>
              <div><strong>{protocolFile?.name || initialRecord?.project?.protocolFile || "导入课题方案"}</strong><small>{protocolFile || initialRecord?.project?.protocolFile ? "方案已就绪，可继续更新版本" : "PDF / DOCX · 后续可继续更新版本"}</small></div>
            </label>
          </>
        ) : kind === "会议" ? (
          <>
            <div className="form-grid">
              <label><span>会议名称</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="填写会议名称" /></label>
              <label><span>日期与时间</span><input type="datetime-local" value={recordDateTime} onChange={(event) => setRecordDateTime(event.target.value)} /></label>
              <label><span>会议类型</span><select value={meetingType} onChange={(event) => setMeetingType(event.target.value)}><option>科室会</option><option>学术年会</option><option>区域会</option><option>内部会</option><option>线上会</option></select></label>
              <label><span>地点 / 会议方式</span><input value={meetingLocation} onChange={(event) => setMeetingLocation(event.target.value)} placeholder="会场、城市或线上链接" /></label>
              <label className="full"><span>会议重点</span><input value={meetingFocus} onChange={(event) => setMeetingFocus(event.target.value)} placeholder="本次需要关注或准备的重点" /></label>
            </div>
            <label className={`file-connect-box ${agendaFile || initialRecord?.meeting?.agendaFile ? "connected" : ""}`}>
              <input type="file" accept=".ics,.csv,.pdf,image/*" onChange={(event) => setAgendaFile(event.target.files?.[0] ?? null)} />
              <span>{agendaFile ? "✓" : "↥"}</span>
              <div><strong>{agendaFile?.name || initialRecord?.meeting?.agendaFile || "导入会议日程"}</strong><small>支持 ICS、CSV、PDF 或日程截图</small></div>
            </label>
          </>
        ) : (
          <>
            <div className="form-grid">
              <label><span>日期与时间</span><input type="datetime-local" value={recordDateTime} onChange={(event) => setRecordDateTime(event.target.value)} /></label>
              <label><span>专家</span><select value={expertName} onChange={(event) => setExpertName(event.target.value)}>{experts.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
              <label className="full"><span>{language.goal}</span><input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder={`${language.goal}：希望验证、推进或解决什么？`} /></label>
            </div>
            <label className="form-label">{language.content}</label>
            <div className={`content-tabs ${kind === "研究" ? "single" : ""}`}>
              <textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder={kind === "研究" ? "记录研究问题、证据结论、局限与专家判断…" : "手动记录专家原话、临床观察、顾虑、证据需求与约定事项…"} />
              {kind === "拜访" && (
                <label className={`audio-drop ${audioFile || initialRecord?.audio ? "has-file" : ""}`}>
                  <input type="file" accept="audio/*" onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)} />
                  <span>{audioFile ? "✓" : "◖"}</span>
                  <strong>{audioFile?.name || initialRecord?.audio || "导入拜访音频"}</strong>
                  <small>{audioFile ? "保存后进入转写队列" : "支持 MP3、M4A、WAV，自动生成文字版本"}</small>
                </label>
              )}
            </div>
          </>
        )}
        <div className="modal-foot"><p>{kind === "课题" ? "这里只保留方案、负责人和在线数据入口。" : kind === "会议" ? "会议不生成拜访目标或复访内容。" : "原始记录与后续分析结果将同时保留。"}</p><button type="button" className="secondary-button" onClick={onClose}>取消</button><button className="primary-button large" disabled={uploading}>{uploading ? "正在保存…" : initialRecord ? "保存修改" : kind === "课题" ? "保存课题入口" : kind === "会议" ? "保存会议日程" : "保存并继续分析 →"}</button></div>
      </form>
    </div>
  );
}

function DeleteRecordModal({
  record,
  onClose,
  onConfirm,
}: {
  record: MslRecord;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-record-title">
        <button className="delete-modal-close" type="button" onClick={onClose} aria-label="关闭">×</button>
        <span className="delete-icon">⌫</span>
        <span className="section-kicker rose">DELETE RECORD</span>
        <h2 id="delete-record-title">删除这条{record.kind}记录？</h2>
        <p>“{record.title}”及其关联内容将被移除。此操作不会删除专家档案。</p>
        <div className="delete-modal-actions">
          <button className="secondary-button large" onClick={onClose}>取消</button>
          <button className="danger-button large" onClick={onConfirm}>确认删除</button>
        </div>
      </section>
    </div>
  );
}

function DeleteEntityModal({
  eyebrow,
  title,
  description,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  eyebrow: string;
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-entity-title">
        <button className="delete-modal-close" type="button" onClick={onClose} aria-label="关闭">×</button>
        <span className="delete-icon">⌫</span>
        <span className="section-kicker rose">{eyebrow}</span>
        <h2 id="delete-entity-title">{title}</h2>
        <p>{description}</p>
        <div className="delete-modal-actions">
          <button className="secondary-button large" onClick={onClose}>取消</button>
          <button className="danger-button large" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}

function ExpertModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (expert: Expert) => void;
}) {
  const [tag, setTag] = useState<ExpertTag>("新增KOL");
  const formRef = useRef<HTMLFormElement>(null);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      id: Date.now(),
      name: String(data.get("name") || "新专家"),
      hospital: String(data.get("hospital") || "待补充医院"),
      department: String(data.get("department") || "待补充科室"),
      title: String(data.get("title") || "待补充职称"),
      tag,
      focus: String(data.get("focus") || "待补充学术关注"),
      visits: 0,
    });
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal compact-modal" onSubmit={submit} ref={formRef}>
        <div className="modal-head"><div><span className="section-kicker">NEW EXPERT</span><h2>新增专家档案</h2></div><button type="button" onClick={onClose}>×</button></div>
        <div className="form-grid">
          <label><span>专家姓名</span><input name="name" required placeholder="请输入姓名" /></label>
          <label><span>职称</span><input name="title" placeholder="主任医师" /></label>
          <label className="full"><span>医院</span><input name="hospital" required placeholder="医院全称" /></label>
          <label><span>科室</span><input name="department" required placeholder="科室" /></label>
          <label><span>专家标签</span><select value={tag} onChange={(event) => setTag(event.target.value as ExpertTag)}><option>KOL</option><option>新增KOL</option><option>普通</option></select></label>
          <label className="full"><span>核心学术关注</span><input name="focus" placeholder="例如：OSA 共病失眠、呼吸安全" /></label>
        </div>
        <div className="modal-foot"><p>后续拜访与洞察会自动汇入该专家时间轴。</p><button type="button" className="secondary-button" onClick={onClose}>取消</button><button className="primary-button large">保存专家</button></div>
      </form>
    </div>
  );
}
