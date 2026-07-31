import type { Metadata } from "next";
import MedInsightWorkbench from "./medinsight-workbench";

export const metadata: Metadata = {
  title: "MedInsight · MSL 医学洞察工作台",
  description:
    "面向医学联络官的拜访记录、专家洞察、行动计划与学术资料工作台。",
};

export default function Home() {
  return <MedInsightWorkbench />;
}
