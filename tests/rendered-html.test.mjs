import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("builds the MedInsight MSL workbench surface", async () => {
  const [page, workbench, css, hosting] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/medinsight-workbench.tsx", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
    readFile(new URL("dist/.openai/hosting.json", root), "utf8"),
  ]);

  assert.match(page, /MedInsightWorkbench/);
  assert.match(workbench, /记录模块/);
  assert.match(workbench, /"拜访", "课题", "研究", "会议"/);
  assert.match(workbench, /基于 · 原因/);
  assert.match(workbench, /专家认为 · 观念/);
  assert.match(workbench, /因此我们可以 · 行动/);
  assert.match(workbench, /2026年7月/);
  assert.match(css, /\.calendar-grid/);
  assert.match(css, /border-radius/);
  assert.match(hosting, /"d1": "DB"/);
  assert.match(hosting, /"r2": "AUDIO_BUCKET"/);

  await Promise.all([
    access(new URL("dist/server/index.js", root)),
    access(new URL("dist/client/og.png", root)),
    access(new URL("dist/.openai/drizzle/0000_groovy_donald_blake.sql", root)),
  ]);
});
