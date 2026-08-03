import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import MedInsightWorkbench from "../app/medinsight-workbench";
import "../app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MedInsightWorkbench />
  </StrictMode>,
);
