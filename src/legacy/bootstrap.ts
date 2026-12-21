// Provides the browser globals the legacy app expects (previously CDN scripts).
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import "jspdf-autotable";

export function installLegacyGlobals() {
  if (typeof window === "undefined") return;
  const w = window as unknown as Record<string, unknown>;
  w["XLSX"] = XLSX;
  w["jspdf"] = { jsPDF };
  // The DMA workspace always uses the WALABI light theme.
  try {
    localStorage.setItem("theme", "light");
    localStorage.removeItem("theme_variant");
    document.documentElement.classList.remove(
      "dark",
      "theme-chatgpt",
      "theme-cursor",
      "theme-nightblue",
    );
  } catch {
    /* ignore */
  }
}
