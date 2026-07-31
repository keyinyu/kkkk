"use client";

import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

type View = "overview" | "records" | "analysis" | "experts" | "library";
type RecordKind = "拜访" | "课题" | "研究" | "会议";
type ExpertTag = "KOL" | "新增KOL" | "普通";
type InsightTag = "有用" | "待跟进" | "无用";

type Expert = {
  id: number;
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
    expert: "李岚",
    hospital: "华东医院",
    department: "心理医学科",
    title: "精神科联合科室会",
    goal: "收集共病失眠管理中的跨科室证据需求。",
    content:
      "多位医生关注 SSRI 初期加重失眠时的处理，以及长期联用的安全性。李主任提出，比单纯强调睡眠改善更重要的是不干扰现有抗抑郁方案，并希望获得西酞普兰联用研究全文。",
    insight:
      "基于精神科首先关注原有治疗方案的稳定性，专家认为联用安全是接受新机制的前置条件，因此我们可以下次聚焦 PK 相互作用证据并收集 1–2 例使用反馈。",
    insightTag: "有用",
    visitNo: 2,
    duration: "48 分钟",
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

const navItems: { id: View; label: string; glyph: string }[] = [
  { id: "records", label: "记录", glyph: "▣" },
  { id: "analysis", label: "分析", glyph: "▥" },
  { id: "experts", label: "专家库", glyph: "♧" },
];

const kindMeta: Record<RecordKind, { color: string; soft: string; glyph: string }> = {
  拜访: { color: "#6f899f", soft: "#e7edf1", glyph: "V" },
  课题: { color: "#a17d8a", soft: "#f1e8eb", glyph: "P" },
  研究: { color: "#829b8b", soft: "#e8efea", glyph: "R" },
  会议: { color: "#aa8b68", soft: "#f3ece4", glyph: "M" },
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

const tagClass: Record<ExpertTag | InsightTag, string> = {
  KOL: "tag-kol",
  新增KOL: "tag-new-kol",
  普通: "tag-regular",
  有用: "tag-useful",
  待跟进: "tag-follow",
  无用: "tag-unused",
};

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
      <span className="brand-mark" aria-hidden="true">
        <i className="ribbon ribbon-blue" />
        <i className="ribbon ribbon-rose" />
        <i className="brand-cross" />
      </span>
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
  const [selectedRecord, setSelectedRecord] = useState<MslRecord>(recordsSeed[0]);
  const [recordModal, setRecordModal] = useState(false);
  const [expertModal, setExpertModal] = useState(false);
  const [toast, setToast] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const openAnalysis = (record: MslRecord) => {
    setSelectedRecord(record);
    setView("analysis");
  };

  const addRecord = async (record: MslRecord) => {
    setRecords((current) => [record, ...current]);
    setSelectedRecord(record);
    setRecordModal(false);
    setToast("记录已保存，可继续生成医学洞察");
    try {
      await fetch("/api/records", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(record),
      });
    } catch {
      // The interface remains usable during local preview.
    }
  };

  const addExpert = async (expert: Expert) => {
    setExperts((current) => [expert, ...current]);
    setExpertModal(false);
    setToast(`${expert.name} 已加入专家列表`);
    try {
      await fetch("/api/experts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(expert),
      });
    } catch {
      // The interface remains usable during local preview.
    }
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
        <button className="sidebar-create" onClick={() => setRecordModal(true)}>
          ＋ 新增记录
        </button>
      </aside>

      <main className="main-stage">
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
            <button className="top-text-action" onClick={() => fileInput.current?.click()}>⇧ 导入专家</button>
            <button className="top-text-action" onClick={exportRecords}>⇩ 导出记录</button>
          </div>
        </header>

        <div className={`page-wrap ${view === "records" ? "record-page-wrap" : ""}`}>
          {view === "overview" && (
            <Overview
              records={records}
              experts={experts}
              openAnalysis={openAnalysis}
              onNewRecord={() => setRecordModal(true)}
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
              onNewRecord={() => setRecordModal(true)}
            />
          )}
          {view === "analysis" && (
            <AnalysisPanel
              record={selectedRecord}
              records={records}
              onSelect={setSelectedRecord}
              onTag={(tag) => {
                setSelectedRecord((record) => ({ ...record, insightTag: tag }));
                setRecords((current) =>
                  current.map((record) =>
                    record.id === selectedRecord.id
                      ? { ...record, insightTag: tag }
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
              openAnalysis={openAnalysis}
            />
          )}
          {view === "library" && <LibraryPanel />}
        </div>
      </main>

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
          onClose={() => setRecordModal(false)}
          onSave={addRecord}
        />
      )}
      {expertModal && (
        <ExpertModal
          onClose={() => setExpertModal(false)}
          onSave={addExpert}
        />
      )}
      {toast && <div className="toast">✓ {toast}</div>}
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
}: {
  records: MslRecord[];
  experts: Expert[];
  kind: "全部" | RecordKind;
  setKind: (kind: "全部" | RecordKind) => void;
  openAnalysis: (record: MslRecord) => void;
  onNewRecord: () => void;
}) {
  const [layout, setLayout] = useState<"列表" | "日历" | "专家">("日历");
  const filtered = kind === "全部" ? records : records.filter((r) => r.kind === kind);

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
        <button className="toolbar-add" onClick={onNewRecord}>＋</button>
      </div>
      {layout === "列表" && (
        <div className="record-list">
          {filtered.map((record) => (
            <RecordCard key={record.id} record={record} openAnalysis={openAnalysis} />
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
          <ExpertTimeline records={records.filter((record) => record.expert === "王景川")} openAnalysis={openAnalysis} />
        </div>
      )}
    </>
  );
}

function RecordCard({ record, openAnalysis }: { record: MslRecord; openAnalysis: (record: MslRecord) => void }) {
  const meta = kindMeta[record.kind];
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
          <span>第 {record.visitNo} {recordLanguage[record.kind].sequence}</span>
          <i>·</i>
          <span>{record.duration}</span>
          {record.audio && <span className="audio-badge">◖ 音频已转写</span>}
        </div>
        <h3>{record.title}</h3>
        <p className="record-expert"><strong>{record.expert} 主任</strong> · {record.hospital} · {record.department}</p>
        <p className="record-summary">{record.content}</p>
        <div className="record-bottom">
          <span className={`tag ${tagClass[record.insightTag]}`}>{record.insightTag}</span>
          <span className="mini-insight">✦ 已生成医学洞察</span>
          <button onClick={() => openAnalysis(record)}>查看分析 →</button>
        </div>
      </div>
    </article>
  );
}

function CalendarView({ records, openAnalysis }: { records: MslRecord[]; openAnalysis: (record: MslRecord) => void }) {
  const cells = [
    { day: 29, muted: true, key: "prev-29" },
    { day: 30, muted: true, key: "prev-30" },
    ...Array.from({ length: 31 }, (_, i) => ({ day: i + 1, muted: false, key: `day-${i + 1}` })),
    ...Array.from({ length: 9 }, (_, i) => ({ day: i + 1, muted: true, key: `next-${i + 1}` })),
  ];
  return (
    <article className="calendar-card">
      <div className="calendar-head">
        <div className="month-controls">
          <button aria-label="上个月">‹</button>
          <strong>2026年7月</strong>
          <button aria-label="下个月">›</button>
        </div>
        <div className="calendar-legend" aria-label="四类记录图例">
          {(["拜访", "课题", "研究", "会议"] as RecordKind[]).map((item) => (
            <span key={item}><i style={{ background: kindMeta[item].color }} />{item}</span>
          ))}
        </div>
        <span className="calendar-scope">当前视图 {records.length} 条</span>
        <button className="today-button">今天</button>
      </div>
      <div className="calendar-week">
        {["一", "二", "三", "四", "五", "六", "日"].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="calendar-grid">
        {cells.map((cell) => {
          const dayRecords = cell.muted ? [] : records.filter((record) => record.day === cell.day);
          return (
            <div className={`calendar-day ${cell.day === 31 && !cell.muted ? "today" : ""} ${cell.muted ? "muted-day" : ""}`} key={cell.key}>
              <span>{cell.day}</span>
              {dayRecords.map((record) => (
                <button className="calendar-event" onClick={() => openAnalysis(record)} style={{ background: kindMeta[record.kind].soft, color: kindMeta[record.kind].color }} key={record.id}>
                  <i style={{ background: kindMeta[record.kind].color }} />
                  {record.time} {record.expert}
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
  onTag,
}: {
  record: MslRecord;
  records: MslRecord[];
  onSelect: (record: MslRecord) => void;
  onTag: (tag: InsightTag) => void;
}) {
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<"原始记录" | "文字转写">("文字转写");
  const language = recordLanguage[record.kind];
  const plan = analysisPlans[record.kind];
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
        action={
          <button className={`primary-button large ${running ? "loading" : ""}`} onClick={runAnalysis}>
            {running ? "正在分析…" : "重新分析"}
          </button>
        }
      />
      <div className="analysis-selector">
        <span>当前分析</span>
        <select value={record.id} onChange={(event) => onSelect(records.find((item) => item.id === Number(event.target.value)) ?? record)}>
          {records.map((item) => <option value={item.id} key={item.id}>{item.date} · {item.expert} · {item.title}</option>)}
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
            ) : record.id === 1 ? (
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
              <span className="confidence">置信度 92%</span>
            </div>
            <div className="logic-chain">
              <div className="logic-step reason"><span>01</span><small>基于 · 原因</small><p>{plan.reason}</p></div>
              <div className="logic-arrow">→</div>
              <div className="logic-step belief"><span>02</span><small>专家认为 · 观念</small><p>{plan.belief}</p></div>
              <div className="logic-arrow">→</div>
              <div className="logic-step action"><span>03</span><small>因此我们可以 · 行动</small><p>{plan.action}</p></div>
            </div>
            <div className="insight-plain">
              <span>一段话医学洞察</span>
              <p>{record.insight}</p>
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
  openAnalysis,
}: {
  experts: Expert[];
  records: MslRecord[];
  onAdd: () => void;
  onImport: () => void;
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
                <button disabled={!latest} onClick={() => latest && openAnalysis(latest)}>查看画像 →</button>
              </div>
            </article>
          );
        })}
      </div>
    </>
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
  onClose,
  onSave,
}: {
  experts: Expert[];
  onClose: () => void;
  onSave: (record: MslRecord) => void;
}) {
  const [kind, setKind] = useState<RecordKind>("拜访");
  const [expertName, setExpertName] = useState(experts[0]?.name ?? "");
  const [content, setContent] = useState("");
  const [goal, setGoal] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const expert = experts.find((item) => item.name === expertName) ?? experts[0];
  const language = recordLanguage[kind];
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setUploading(true);
    let audioKey = audioFile?.name ?? "";
    if (audioFile) {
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
    const id = Date.now();
    onSave({
      id,
      kind,
      date: "2026-07-31",
      day: 31,
      time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }),
      expert: expertName || "待补充专家",
      hospital: expert?.hospital ?? "待补充医院",
      department: expert?.department ?? "待补充科室",
      title: `${kind} · ${goal || "待完善主题"}`,
      goal: goal || `待补充${language.goal}`,
      content: content || `音频已上传，等待自动转写后补充${language.content}。`,
      insight: "点击“生成医学洞察”，系统将按原因、专家观念与可行动计划进行分析。",
      insightTag: "待跟进",
      visitNo: kind === "拜访" ? (expert?.visits ?? 0) + 1 : 1,
      duration: "待补充",
      audio: audioKey || undefined,
    });
    setUploading(false);
  };
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head"><div><span className="section-kicker">NEW RECORD</span><h2>记录一次医学交流</h2></div><button type="button" onClick={onClose}>×</button></div>
        <label className="form-label">记录板块</label>
        <div className="kind-picker">
          {(["拜访", "课题", "研究", "会议"] as RecordKind[]).map((item) => <button type="button" className={kind === item ? "active" : ""} onClick={() => setKind(item)} key={item}><span style={{ background: kindMeta[item].soft, color: kindMeta[item].color }}>{kindMeta[item].glyph}</span>{item}</button>)}
        </div>
        <div className="form-grid">
          <label><span>日期与时间</span><input type="datetime-local" defaultValue="2026-07-31T10:30" /></label>
          <label><span>专家</span><select value={expertName} onChange={(event) => setExpertName(event.target.value)}>{experts.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
          <label className="full"><span>{language.goal}</span><input value={goal} onChange={(event) => setGoal(event.target.value)} placeholder={`${language.goal}：希望验证、推进或解决什么？`} /></label>
        </div>
        <label className="form-label">{language.content}</label>
        <div className="content-tabs">
          <textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="手动记录专家原话、临床观察、顾虑、证据需求与约定事项…" />
          <label className={`audio-drop ${audioFile ? "has-file" : ""}`}>
            <input type="file" accept="audio/*" onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)} />
            <span>{audioFile ? "✓" : "◖"}</span>
            <strong>{audioFile?.name || `导入${kind}音频`}</strong>
            <small>{audioFile ? "保存后进入转写队列" : "支持 MP3、M4A、WAV，自动生成文字版本"}</small>
          </label>
        </div>
        <div className="modal-foot"><p>原始记录与后续分析结果将同时保留。</p><button type="button" className="secondary-button" onClick={onClose}>取消</button><button className="primary-button large" disabled={uploading}>{uploading ? "正在上传音频…" : "保存并继续分析 →"}</button></div>
      </form>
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
