import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("builds the MedInsight MSL workbench surface", async () => {
  const [page, workbench, css, hosting, manifest, githubWorkflow, githubEntry, cloudSync, syncWorker] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/medinsight-workbench.tsx", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
    readFile(new URL("dist/.openai/hosting.json", root), "utf8"),
    readFile(new URL("dist/client/manifest.webmanifest", root), "utf8"),
    readFile(new URL(".github/workflows/deploy-pages.yml", root), "utf8"),
    readFile(new URL("github/main.tsx", root), "utf8"),
    readFile(new URL("app/cloud-sync.ts", root), "utf8"),
    readFile(new URL("cloudflare/sync-worker.mjs", root), "utf8"),
  ]);

  assert.match(page, /MedInsightWorkbench/);
  assert.match(workbench, /记录模块/);
  assert.match(workbench, /"拜访", "课题", "研究", "会议"/);
  assert.match(workbench, /课题只保留方案与数据入口/);
  assert.match(workbench, /在线表格链接/);
  assert.match(workbench, /会议只看日程、类型与重点/);
  assert.match(workbench, /出差行程/);
  assert.match(workbench, /导入车票 \/ 机票/);
  assert.match(workbench, /修改记录/);
  assert.match(workbench, /确认删除/);
  assert.match(workbench, /logo-whale-v2\.png/);
  assert.doesNotMatch(workbench, /brand-cross/);
  assert.match(workbench, /手机主导航/);
  assert.match(workbench, /产品知识快检/);
  assert.match(workbench, /123 份去重可读资料/);
  assert.match(workbench, /公开网页只发布核验后的摘要/);
  assert.match(workbench, /说明书优先/);
  assert.match(workbench, /计划醒来至少 7 小时/);
  assert.match(workbench, /夜间醒来后可以追加一片吗/);
  assert.match(workbench, /睡眠瘫痪、入睡前幻觉或猝倒样症状/);
  assert.match(workbench, /RLS／不宁腿综合征共病失眠/);
  assert.match(workbench, /卒中后失眠场景中/);
  assert.match(workbench, /偏头痛合并失眠时/);
  assert.match(workbench, /新增核验卡片/);
  assert.match(workbench, /medinsight\.knowledge\.manual\.v1/);
  assert.match(workbench, /删除这份专家档案/);
  assert.match(workbench, /删除这段出差行程/);
  assert.match(workbench, /buildRecordAnalysis/);
  assert.match(workbench, /当前主题/);
  assert.match(workbench, /仅使用本次记录的标题、目标与原文/);
  assert.match(workbench, /生物节律/);
  assert.match(workbench, /onClick=\{\(\) => changeMonth\(-1\)\}/);
  assert.match(workbench, /← 返回记录/);
  assert.match(workbench, /NICE Technology Appraisal TA922/);
  assert.match(workbench, /不能表述为“绝对不抑制呼吸”/);
  assert.match(workbench, /电脑与手机使用同一份记录/);
  assert.match(workbench, /私有同步码/);
  assert.match(workbench, /证据来源/);
  assert.match(workbench, /适用边界/);
  assert.match(workbench, /medinsight\.records\.v1/);
  assert.match(css, /\.mobile-header/);
  assert.match(css, /\.knowledge-search-hero/);
  assert.match(css, /\.knowledge-add-button/);
  assert.match(css, /\.expert-delete-button/);
  assert.match(css, /\.trip-delete-button/);
  assert.match(css, /\.analysis-back-button/);
  assert.match(css, /\.analysis-scope/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(manifest, /"display": "standalone"/);
  assert.match(workbench, /基于 · 原因/);
  assert.match(workbench, /专家认为 · 观念/);
  assert.match(workbench, /因此我们可以 · 行动/);
  assert.match(workbench, /visibleMonth\.year/);
  assert.match(workbench, /visibleMonth\.month \+ 1/);
  assert.match(css, /\.calendar-grid/);
  assert.match(css, /border-radius/);
  assert.match(hosting, /"d1": "DB"/);
  assert.match(hosting, /"r2": "AUDIO_BUCKET"/);
  assert.match(githubWorkflow, /actions\/deploy-pages@v4/);
  assert.match(githubEntry, /MedInsightWorkbench/);
  assert.match(cloudSync, /x-medinsight-sync-key/);
  assert.match(cloudSync, /AES-GCM/);
  assert.match(cloudSync, /medinsight:\$\{purpose\}/);
  assert.match(syncWorker, /workspace_state/);
  assert.match(syncWorker, /revision_conflict/);
  assert.match(syncWorker, /invalid_encrypted_state/);

  await Promise.all([
    access(new URL("dist/server/index.js", root)),
    access(new URL("dist/client/og-whale-v2.png", root)),
    access(new URL("dist/client/logo-whale-v2.png", root)),
    access(new URL("dist/.openai/drizzle/0000_groovy_donald_blake.sql", root)),
    access(new URL("github-dist/index.html", root)),
    access(new URL("wrangler.sync.jsonc", root)),
  ]);
});
