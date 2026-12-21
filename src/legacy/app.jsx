/* eslint-disable */
// Ported 1:1 from the legacy single-file app (index.html).
import React from "react";
import I18N_JSON from "./i18n-messages.json";
import { supabase } from "@/integrations/supabase/client";
import { generateDmaText } from "@/lib/ai.functions";
import { DmaAccess } from "@/components/DmaAccess";
import { DmaBrand } from "@/components/DmaBrand";
import { DmaSettings } from "@/components/DmaSettings";
import { SelfAssessmentPanel } from "@/components/SelfAssessmentPanel";
import { persistStateValue } from "@/lib/state-sync";
import { addDefinition, switchDefinition, newAssessmentDefinitionId, installBuiltinModels, setNewAssessmentModel } from "./definition-state";
import { getAssessmentProgress } from "./assessment-progress";
import { levelStatuses, achievedLevelIndex, bulletType } from "./level-status";
import { exportReportPDF } from "./report-pdf";
import { exportReportDocx } from "./report-docx";
import { radarToPng } from "./report-radar";
import { buildReportModel, findPreviousAssessment, reportContextForAI, sectionsToText } from "./report-data";
import { buildReportDocument } from "./report-document";
import nxtgenLogo from "@/assets/nxtgen-empowered-by.png";

const { useEffect, useMemo, useRef, useState } = React;
const cn = (...xs) => xs.filter(Boolean).join(" ");

// --- Icons (compact lucide-like) ---
const Icon = ({
  name,
  className = "h-4 w-4"
}) => {
  const p = {
    chart: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M4 6h3v12H4zM10 10h3v8h-3zM16 13h3v5h-3z",
      fill: "currentColor"
    })),
    chevronDown: /*#__PURE__*/React.createElement("path", {
      d: "M6 9l6 6 6-6",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    search: /*#__PURE__*/React.createElement("path", {
      d: "M21 21l-4.3-4.3M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    rotate: /*#__PURE__*/React.createElement("path", {
      d: "M2 12a10 10 0 1 0 3.1-7.3M2 4v8h8",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    download: /*#__PURE__*/React.createElement("path", {
      d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    loader2: /*#__PURE__*/React.createElement("path", {
      d: "M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    pencil: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M18 2l4 4-12 12H6v-4L18 2z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M2 22h20",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })),
    check: /*#__PURE__*/React.createElement("path", {
      d: "M5 13l4 4L19 7",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    x: /*#__PURE__*/React.createElement("path", {
      d: "M18 6 6 18M6 6l12 12",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    plus: /*#__PURE__*/React.createElement("path", {
      d: "M12 5v14M5 12h14",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    grid: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none"
    })),
    // Added trash icon for delete actions
    trash: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("polyline", {
      points: "3 6 5 6 21 6",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m5 0V4a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2v2",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })),
    sun: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "12",
      r: "4",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })),
    moon: /*#__PURE__*/React.createElement("path", {
      d: "M21 12.79A9 9 0 1 1 11.21 3a7 7 0 1 0 9.79 9.79z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    /* Added message icon for the assistant toggle */
    message: /*#__PURE__*/React.createElement("path", {
      d: "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7l-4 4V5z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }),
    // Added globe icon for language toggle
    globe: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "12",
      r: "10",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M2 12h20M12 2c3 3 4.5 7 4.5 10s-1.5 7-4.5 10c-3-3-4.5-7-4.5-10s1.5-7 4.5-10zm-9 5a15 15 0 0 1 18 0m-18 10a15 15 0 0 0 18 0",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    })),
    // Added eye icon for viewing sub-dimension results in the assessment results
    eye: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "12",
      cy: "12",
      r: "3",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none"
    })),
    // Added assessment icon for loading saved company assessments from the companies list
    assessment: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("path", {
      d: "M3 3h18a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M7 8h10M7 12h10M7 16h10",
      stroke: "currentColor",
      strokeWidth: "2",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }))
  };
  return /*#__PURE__*/React.createElement("svg", {
    className: className,
    viewBox: "0 0 24 24",
    "aria-hidden": "true"
  }, p[name] || null);
};

// --- Translation dictionary and helper ---
// A minimal English->Dutch dictionary used when the user toggles to Dutch.
// Keys correspond to trimmed text nodes or attribute values as they appear in the UI.
// --- i18n messages (go-i18n ready) ---
// The server (Go + go-i18n) should render/replace the JSON inside <script id="i18n-messages">.
// For local/offline use, a generated bundle is embedded in that script tag.
const I18N_MESSAGES = I18N_JSON;

// Basic translation function.  Looks up the given English string in the
// dictionary and returns the Dutch translation if the current language is
// Dutch; otherwise returns the original English string.  See App() for
// closure over the current language.
function translate(str, lang) {
  if (lang !== 'en' && I18N_MESSAGES[lang] && I18N_MESSAGES[lang][str]) {
    return I18N_MESSAGES[lang][str];
  }
  return str;
}

// Global shorthand translator.  Many components call t('Text') directly
// without receiving it via props.  Defining a global t() function ensures
// those calls continue to work by delegating to translate() using the
// current language stored on window.currentLang.  If currentLang has not
// been set yet it falls back to English.  Note: a local t() defined
// within App() will shadow this function where appropriate.
function t(str) {
  const lang = typeof window !== 'undefined' && window.currentLang || 'nl';
  return translate(str, lang);
}
// Expose the translator on the global window object.  In module mode
// top‑level declarations are not automatically attached to window, so
// other functions may see `t` as undefined.  Assigning it here
// ensures `t` is globally available.
if (typeof window !== 'undefined') {
  window.t = t;
}


// --- shadcn-style Primitives ---
const Button = ({
  variant = "default",
  className = "",
  children,
  ...props
}) => {
  const base = "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition focus-ring";
  const styles = {
    default: "bg-primary text-primary-foreground hover:bg-primary/90",
    primary: "bg-primary text-primary-foreground hover:bg-primary/90",
    sky: "bg-sky-600 text-white hover:bg-sky-700",
    outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
    ghost: "bg-transparent hover:bg-accent hover:text-accent-foreground"
  }[variant];
  return /*#__PURE__*/React.createElement("button", {
    className: cn(base, styles, className),
    ...props
  }, children);
};
const Label = ({
  className = "",
  ...props
}) => /*#__PURE__*/React.createElement("label", {
  className: cn("mb-1 block text-sm font-medium", className),
  ...props
});
const Input = React.forwardRef(({
  className = "",
  onKeyDown,
  ...props
}, ref) => /*#__PURE__*/React.createElement("input", {
  ref: ref,
  className: cn("w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-ring", className),
  onKeyDown: e => {
    e.stopPropagation();
    if (onKeyDown) onKeyDown(e);
  },
  ...props
}));
const TextArea = React.forwardRef(({
  className = "",
  rows = 3,
  onKeyDown,
  ...props
}, ref) => /*#__PURE__*/React.createElement("textarea", {
  ref: ref,
  rows: rows,
  className: cn("w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-ring", className),
  onKeyDown: e => {
    e.stopPropagation();
    if (onKeyDown) onKeyDown(e);
  },
  ...props
}));
const Badge = ({
  className = "",
  children,
  variant = "secondary"
}) => {
  const styles = variant === "outline" ? "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium border border-input bg-background" : "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium border border-border bg-secondary text-secondary-foreground";
  return /*#__PURE__*/React.createElement("span", {
    className: cn(styles, className)
  }, children);
};
const Checkbox = ({
  checked,
  onCheckedChange,
  id,
  label,
  mixed = false
}) => /*#__PURE__*/React.createElement("button", {
  id: id,
  type: "button",
  "aria-label": label,
  onClick: e => { e.stopPropagation(); onCheckedChange(!checked); },
  className: cn("h-4 w-4 rounded border transition focus-ring flex items-center justify-center", checked ? "bg-primary border-primary text-primary-foreground" : "bg-background border-input"),
  "aria-pressed": checked,
  "aria-checked": mixed ? "mixed" : checked,
  role: "checkbox"
}, mixed ? "−" : checked && /*#__PURE__*/React.createElement(Icon, {
  name: "check",
  className: "h-3 w-3"
}));

// Select (custom popover)
const Select = ({
  value,
  onValueChange,
  placeholder,
  items = []
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const onDoc = e => {
      var _ref$current2;
      if (!((_ref$current2 = ref.current) !== null && _ref$current2 !== void 0 && _ref$current2.contains(e.target))) setOpen(false);
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);
  const label = value || placeholder;
  return /*#__PURE__*/React.createElement("div", {
    ref: ref,
    className: "relative"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setOpen(v => !v),
    className: "w-full justify-between inline-flex items-center rounded-md px-3 py-2 text-sm font-medium border border-input bg-background hover:bg-accent focus-ring"
  }, /*#__PURE__*/React.createElement("span", {
    className: !value ? "text-muted-foreground" : ""
  }, label), /*#__PURE__*/React.createElement(Icon, {
    name: "chevronDown",
    className: "h-4 w-4 opacity-70"
  })), open && /*#__PURE__*/React.createElement("div", {
    className: "absolute z-20 mt-2 w-full rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "max-h-64 overflow-auto no-scrollbar"
  }, items.map(it => /*#__PURE__*/React.createElement("button", {
    key: it,
    onClick: () => {
      onValueChange(it);
      setOpen(false);
    },
    className: cn("w-full text-left px-2 py-2 rounded-md hover:bg-accent text-sm", value === it && "bg-accent")
  }, it)))));
};


// --- App Data ---
const DIMENSIONS = ["Business process", "People and culture", "Strategy", "Digital governance", "Technology", "Data and analysis"];
const SUB_DIMENSIONS = {"Business process":["Business process management","Processes supported with information systems","Planning and control"],"People and culture":["Collaboration","Digital mindset and culture","Knowledge and skills"],"Strategy":["Embedding digital transformation in strategy and planning","Information systems integrated into strategy"],"Digital governance":["Data management","Compliance with data regulation","Ethics of data and systems"],"Technology":["IT infrastructure","Application integration and interoperability","Technical software architecture","Cybersecurity"],"Data and analysis":["Data management","Data analysis tools","Data analysis for decision‑making"]};
const SUB_DIMENSION_PRACTICE_AREA_ALIASES = {"Business process||Business process management":["Business process management"],"Business process||Processes supported with information systems":["IS enabled process execution"],"Business process||Planning and control":["Integrated planning & control"],"People and culture||Collaboration":["Cross-functional collaboration"],"People and culture||Digital mindset and culture":["Digital culture"],"People and culture||Knowledge and skills":["Digital skills & competency dvpt."],"Strategy||Embedding digital transformation in strategy and planning":["Digital transf. strategic alignment"],"Strategy||Information systems integrated into strategy":["IS integration strategy"],"Digital governance||Data management":["Enterprise data management"],"Digital governance||Compliance with data regulation":["Data compliance mgt."],"Digital governance||Ethics of data and systems":["Data & systems ethics mgt."],"Technology||IT infrastructure":["Enterprise IT infrast. mgt."],"Technology||Application integration and interoperability":["Application integration Interoperability"],"Technology||Technical software architecture":["Enterprise software archt. design"],"Technology||Cybersecurity":["Cybersecurity risk mgt."],"Data and analysis||Data management":["Enterprise data management"],"Data and analysis||Data analysis tools":["Data & tools deployment"],"Data and analysis||Data analysis for decision‑making":["Data-driven decision analysis"]};
const TRANSITIONS = ["Level 1 to 2", "Level 2 to 3", "Level 3 to 4", "Level 4 to 5"];
const LEVELS = ["Level 1", "Level 2", "Level 3", "Level 4", "Level 5"];
const TRANSITION_TO_LEVEL = {
  "Level 1 to 2": "Level 1",
  "Level 2 to 3": "Level 2",
  "Level 3 to 4": "Level 3",
  "Level 4 to 5": "Level 4"
};

// Merge saved roadmap rows with default rows so new sub-dimension mock data is added
// without deleting any user-created or edited roadmap rows stored in localStorage.
const inferRoadmapSubDimension = r => {
  if (r && r.subDimension) return r.subDimension;
  const dim = r && r.dimension || "";
  const rowPracticeAreas = Array.isArray(r && r.practiceAreas) ? r.practiceAreas : [];
  const candidates = SUB_DIMENSIONS[dim] || [];
  return candidates.find(sd => {
    const aliases = SUB_DIMENSION_PRACTICE_AREA_ALIASES[`${dim}||${sd}`] || [];
    return rowPracticeAreas.includes(sd) || aliases.some(a => rowPracticeAreas.includes(a));
  }) || "";
};
const roadmapCoverageKey = r => `${r && r.dimension || ""}||${inferRoadmapSubDimension(r) || ""}||${r && r.transition || ""}`;
const mergeDefaultRoadmapRows = savedRows => {
  const saved = Array.isArray(savedRows) ? savedRows : [];
  const existingCoverage = new Set(saved.map(roadmapCoverageKey));
  const existingIds = new Set(saved.map(r => r && r.id).filter(Boolean));
  const missingDefaults = DATA.filter(r => !existingIds.has(r.id) && !existingCoverage.has(roadmapCoverageKey(r)));
  return [...saved, ...missingDefaults];
};
const LEVEL_TO_TRANSITION = {
  "Level 1": "Level 1 to 2",
  "Level 2": "Level 2 to 3",
  "Level 3": "Level 3 to 4",
  "Level 4": "Level 4 to 5",
  "Level 5": "No forward transition"
};
const row = (id, dimension, transition, level, objective, interventions, practices, roles, practiceAreas, metrics, subDimension) => ({
  id,
  dimension,
  transition,
  level,
  objective,
  interventions,
  practices,
  roles,
  practiceAreas,
  metrics,
  subDimension
});
const DATA = [
  row("bp-bpm-12", "Business process", "Level 1 to 2", "Level 1", "Create a documented baseline of core value-chain and support processes", ["Run process discovery workshops with operations, sales, finance and agronomy teams", "Document current-state processes, handovers, pain points and control gaps", "Assign process owners and publish a prioritized process register"], ["SIPOC", "BPMN level-1 maps", "RACI", "Process inventory"], ["Process Owner", "Business Analyst", "Operations Lead", "Quality Manager"], ["Business process management"], ["% core processes mapped", "% processes with named owner", "Top pain points logged"], "Business process management"),
  row("bp-bpm-23", "Business process", "Level 2 to 3", "Level 2", "Standardize repeatable processes and introduce basic performance management", ["Define target-state SOPs for high-volume or high-risk processes", "Agree process KPIs and review cadence", "Train teams in process execution and exception logging"], ["Standard operating procedures", "KPI tree", "Process review board", "Issue log"], ["BPM Lead", "Process Owners", "Team Leads", "Quality Manager"], ["Business process management"], ["% SOP coverage", "First-pass yield", "Cycle time variance"], "Business process management"),
  row("bp-bpm-34", "Business process", "Level 3 to 4", "Level 3", "Integrate end-to-end processes across functions and systems", ["Redesign cross-functional workflows around customer, crop or supply-chain outcomes", "Implement workflow handoffs and escalation rules", "Use process mining or event logs to identify bottlenecks"], ["End-to-end value stream mapping", "Workflow orchestration", "Process mining", "Service-level agreements"], ["BPM Lead", "Enterprise Architect", "Application Manager", "Data Analyst"], ["Business process management"], ["End-to-end lead time", "Handoff rework rate", "% automated workflow steps"], "Business process management"),
  row("bp-bpm-45", "Business process", "Level 4 to 5", "Level 4", "Optimize processes continuously using predictive insights and innovation governance", ["Establish a process excellence portfolio linked to strategic OKRs", "Apply predictive analytics to anticipate bottlenecks, waste and compliance risks", "Run controlled experiments for process automation and AI-assisted decisions"], ["Continuous improvement backlog", "Predictive process monitoring", "A/B experimentation", "Benefits realization tracking"], ["Process Excellence Lead", "Data Scientist", "Operations Director", "Risk Manager"], ["Business process management"], ["Process capability index", "Benefits realized", "% improvements sustained after 6 months"], "Business process management"),
  row("bp-is-execution-12", "Business process", "Level 1 to 2", "Level 1", "Identify where manual process steps need reliable system support", ["Map manual data capture, spreadsheet and paper-based workarounds", "Define minimum functional requirements for priority workflows", "Select quick-win tooling for capture, approvals and traceability"], ["System-fit gap analysis", "User stories", "Workflow backlog", "Minimum viable workflow"], ["Product Owner", "Process Owner", "Application Manager", "Key Users"], ["IS enabled process execution", "Processes supported with information systems"], ["Manual workarounds removed", "% priority steps supported by system", "User adoption rate"], "Processes supported with information systems"),
  row("bp-is-execution-23", "Business process", "Level 2 to 3", "Level 2", "Deploy configured applications for repeatable process execution", ["Configure ERP, farm-management, CRM or quality modules for standard workflows", "Create role-based forms, approvals and master data rules", "Train users and stabilize support process"], ["Configured workflow templates", "Role-based access", "Master data rules", "Hypercare"], ["Application Manager", "Key User Network", "IT Support", "Process Owner"], ["IS enabled process execution", "Processes supported with information systems"], ["System transaction completeness", "Support tickets per process", "Training completion"], "Processes supported with information systems"),
  row("bp-is-execution-34", "Business process", "Level 3 to 4", "Level 3", "Connect systems so process execution data flows across departments", ["Integrate operational systems with finance, inventory, planning and reporting", "Implement exception dashboards for process owners", "Automate alerts for missing data, delayed approvals and threshold breaches"], ["API integration", "Exception management", "Data validation rules", "Operational dashboards"], ["Integration Lead", "Data Engineer", "Process Owner", "Business Controller"], ["IS enabled process execution", "Processes supported with information systems"], ["Integration success rate", "Duplicate data entry reduction", "Exception resolution time"], "Processes supported with information systems"),
  row("bp-is-execution-45", "Business process", "Level 4 to 5", "Level 4", "Use intelligent systems to adapt workflows and support autonomous execution", ["Introduce rules engines or AI-assisted recommendations for routine decisions", "Use digital twins or simulation to test process changes before rollout", "Continuously tune workflows based on operational performance"], ["Decision automation", "Digital twin simulation", "Adaptive workflow rules", "Model monitoring"], ["Digital Product Owner", "Data Scientist", "Enterprise Architect", "Risk Owner"], ["IS enabled process execution", "Processes supported with information systems"], ["Automated decision accuracy", "Workflow adaptation cycle time", "Manual intervention rate"], "Processes supported with information systems"),
  row("bp-planning-control-12", "Business process", "Level 1 to 2", "Level 1", "Establish basic planning discipline and visible operational controls", ["Define planning horizons for demand, production, labour and logistics", "Create a single planning calendar and accountability checkpoints", "Set baseline KPIs for plan adherence and operational control"], ["Planning calendar", "Daily/weekly control meetings", "KPI baseline", "Responsibility matrix"], ["Operations Planner", "Production Lead", "Controller", "Process Owner"], ["Integrated planning & control", "Planning and control"], ["Plan adherence", "Schedule completeness", "Control meeting attendance"], "Planning and control"),
  row("bp-planning-control-23", "Business process", "Level 2 to 3", "Level 2", "Standardize planning inputs and introduce variance management", ["Define standard planning data inputs and ownership", "Create variance reports between plan, forecast and actuals", "Implement corrective action tracking for recurring deviations"], ["S&OP-lite", "Variance analysis", "Root-cause tracking", "Corrective action log"], ["Planning Manager", "Business Controller", "Data Steward", "Operations Lead"], ["Integrated planning & control", "Planning and control"], ["Forecast accuracy", "Variance closure rate", "Late plan changes"], "Planning and control"),
  row("bp-planning-control-34", "Business process", "Level 3 to 4", "Level 3", "Integrate planning and control across functions and systems", ["Connect sales, operations, procurement, field and financial planning", "Use scenario planning for weather, demand and capacity constraints", "Link control dashboards to management decisions"], ["Integrated business planning", "Scenario modelling", "Control tower dashboard", "Decision log"], ["S&OP Lead", "Finance Business Partner", "Supply Chain Lead", "Data Analyst"], ["Integrated planning & control", "Planning and control"], ["Cross-functional plan adherence", "Scenario cycle time", "Decision-to-action lead time"], "Planning and control"),
  row("bp-planning-control-45", "Business process", "Level 4 to 5", "Level 4", "Optimize planning with predictive and prescriptive control loops", ["Use predictive models for demand, yield, quality, capacity and disruption risk", "Introduce prescriptive recommendations for resource allocation", "Review model performance and business outcomes each planning cycle"], ["Predictive forecasting", "Prescriptive planning", "Closed-loop performance control", "Model governance"], ["Head of Planning", "Data Scientist", "Operations Director", "Risk Manager"], ["Integrated planning & control", "Planning and control"], ["Forecast bias", "Cost-to-serve improvement", "Automated recommendation acceptance"], "Planning and control"),
  row("pc-collaboration-12", "People and culture", "Level 1 to 2", "Level 1", "Establish a documented baseline for Collaboration", ["Assess current maturity, pain points and risks for cross-functional collaboration, decision forums and partner co-creation", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Cross-functional collaboration", "Collaboration"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Collaboration"),
  row("pc-collaboration-23", "People and culture", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Collaboration", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Cross-functional collaboration", "Collaboration"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Collaboration"),
  row("pc-collaboration-34", "People and culture", "Level 3 to 4", "Level 3", "Integrate Collaboration across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Cross-functional collaboration", "Collaboration"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Collaboration"),
  row("pc-collaboration-45", "People and culture", "Level 4 to 5", "Level 4", "Optimize Collaboration with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Cross-functional collaboration", "Collaboration"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Collaboration"),
  row("pc-digital-culture-12", "People and culture", "Level 1 to 2", "Level 1", "Establish a documented baseline for Digital mindset and culture", ["Assess current maturity, pain points and risks for digital awareness, adoption behaviours and experimentation culture", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Digital culture", "Digital mindset and culture"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Digital mindset and culture"),
  row("pc-digital-culture-23", "People and culture", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Digital mindset and culture", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Digital culture", "Digital mindset and culture"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Digital mindset and culture"),
  row("pc-digital-culture-34", "People and culture", "Level 3 to 4", "Level 3", "Integrate Digital mindset and culture across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Digital culture", "Digital mindset and culture"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Digital mindset and culture"),
  row("pc-digital-culture-45", "People and culture", "Level 4 to 5", "Level 4", "Optimize Digital mindset and culture with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Digital culture", "Digital mindset and culture"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Digital mindset and culture"),
  row("pc-skills-12", "People and culture", "Level 1 to 2", "Level 1", "Establish a documented baseline for Knowledge and skills", ["Assess current maturity, pain points and risks for role-based skills, learning paths and communities of practice", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Digital skills & competency dvpt.", "Knowledge and skills"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Knowledge and skills"),
  row("pc-skills-23", "People and culture", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Knowledge and skills", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Digital skills & competency dvpt.", "Knowledge and skills"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Knowledge and skills"),
  row("pc-skills-34", "People and culture", "Level 3 to 4", "Level 3", "Integrate Knowledge and skills across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Digital skills & competency dvpt.", "Knowledge and skills"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Knowledge and skills"),
  row("pc-skills-45", "People and culture", "Level 4 to 5", "Level 4", "Optimize Knowledge and skills with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Digital skills & competency dvpt.", "Knowledge and skills"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Knowledge and skills"),
  row("st-strategy-planning-12", "Strategy", "Level 1 to 2", "Level 1", "Establish a documented baseline for Embedding digital transformation in strategy and planning", ["Assess current maturity, pain points and risks for digital ambition, portfolio funding and adaptive strategy", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Digital transf. strategic alignment", "Embedding digital transformation in strategy and planning"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Embedding digital transformation in strategy and planning"),
  row("st-strategy-planning-23", "Strategy", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Embedding digital transformation in strategy and planning", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Digital transf. strategic alignment", "Embedding digital transformation in strategy and planning"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Embedding digital transformation in strategy and planning"),
  row("st-strategy-planning-34", "Strategy", "Level 3 to 4", "Level 3", "Integrate Embedding digital transformation in strategy and planning across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Digital transf. strategic alignment", "Embedding digital transformation in strategy and planning"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Embedding digital transformation in strategy and planning"),
  row("st-strategy-planning-45", "Strategy", "Level 4 to 5", "Level 4", "Optimize Embedding digital transformation in strategy and planning with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Digital transf. strategic alignment", "Embedding digital transformation in strategy and planning"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Embedding digital transformation in strategy and planning"),
  row("st-is-strategy-12", "Strategy", "Level 1 to 2", "Level 1", "Establish a documented baseline for Information systems integrated into strategy", ["Assess current maturity, pain points and risks for capability-to-system alignment and platform strategy", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["IS integration strategy", "Information systems integrated into strategy"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Information systems integrated into strategy"),
  row("st-is-strategy-23", "Strategy", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Information systems integrated into strategy", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["IS integration strategy", "Information systems integrated into strategy"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Information systems integrated into strategy"),
  row("st-is-strategy-34", "Strategy", "Level 3 to 4", "Level 3", "Integrate Information systems integrated into strategy across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["IS integration strategy", "Information systems integrated into strategy"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Information systems integrated into strategy"),
  row("st-is-strategy-45", "Strategy", "Level 4 to 5", "Level 4", "Optimize Information systems integrated into strategy with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["IS integration strategy", "Information systems integrated into strategy"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Information systems integrated into strategy"),
  row("dg-data-management-12", "Digital governance", "Level 1 to 2", "Level 1", "Establish a documented baseline for Data management", ["Assess current maturity, pain points and risks for data ownership, quality, lineage and reusable data products", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Enterprise data management", "Data management"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Data management"),
  row("dg-data-management-23", "Digital governance", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Data management", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Enterprise data management", "Data management"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Data management"),
  row("dg-data-management-34", "Digital governance", "Level 3 to 4", "Level 3", "Integrate Data management across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Enterprise data management", "Data management"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Data management"),
  row("dg-data-management-45", "Digital governance", "Level 4 to 5", "Level 4", "Optimize Data management with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Enterprise data management", "Data management"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Data management"),
  row("dg-data-compliance-12", "Digital governance", "Level 1 to 2", "Level 1", "Establish a documented baseline for Compliance with data regulation", ["Assess current maturity, pain points and risks for regulatory obligations, privacy controls and continuous monitoring", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Data compliance mgt.", "Compliance with data regulation"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Compliance with data regulation"),
  row("dg-data-compliance-23", "Digital governance", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Compliance with data regulation", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Data compliance mgt.", "Compliance with data regulation"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Compliance with data regulation"),
  row("dg-data-compliance-34", "Digital governance", "Level 3 to 4", "Level 3", "Integrate Compliance with data regulation across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Data compliance mgt.", "Compliance with data regulation"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Compliance with data regulation"),
  row("dg-data-compliance-45", "Digital governance", "Level 4 to 5", "Level 4", "Optimize Compliance with data regulation with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Data compliance mgt.", "Compliance with data regulation"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Compliance with data regulation"),
  row("dg-data-ethics-12", "Digital governance", "Level 1 to 2", "Level 1", "Establish a documented baseline for Ethics of data and systems", ["Assess current maturity, pain points and risks for responsible data principles, ethical review and assurance", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Data & systems ethics mgt.", "Ethics of data and systems"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Ethics of data and systems"),
  row("dg-data-ethics-23", "Digital governance", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Ethics of data and systems", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Data & systems ethics mgt.", "Ethics of data and systems"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Ethics of data and systems"),
  row("dg-data-ethics-34", "Digital governance", "Level 3 to 4", "Level 3", "Integrate Ethics of data and systems across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Data & systems ethics mgt.", "Ethics of data and systems"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Ethics of data and systems"),
  row("dg-data-ethics-45", "Digital governance", "Level 4 to 5", "Level 4", "Optimize Ethics of data and systems with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Data & systems ethics mgt.", "Ethics of data and systems"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Ethics of data and systems"),
  row("te-it-infrastructure-12", "Technology", "Level 1 to 2", "Level 1", "Establish a documented baseline for IT infrastructure", ["Assess current maturity, pain points and risks for infrastructure baseline, monitoring, cloud modernization and resilience", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Enterprise IT infrast. mgt.", "IT infrastructure"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "IT infrastructure"),
  row("te-it-infrastructure-23", "Technology", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for IT infrastructure", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Enterprise IT infrast. mgt.", "IT infrastructure"], ["Standard adoption", "Training completion", "Corrective actions closed"], "IT infrastructure"),
  row("te-it-infrastructure-34", "Technology", "Level 3 to 4", "Level 3", "Integrate IT infrastructure across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Enterprise IT infrast. mgt.", "IT infrastructure"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "IT infrastructure"),
  row("te-it-infrastructure-45", "Technology", "Level 4 to 5", "Level 4", "Optimize IT infrastructure with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Enterprise IT infrast. mgt.", "IT infrastructure"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "IT infrastructure"),
  row("te-app-integration-12", "Technology", "Level 1 to 2", "Level 1", "Establish a documented baseline for Application integration and interoperability", ["Assess current maturity, pain points and risks for managed APIs, integration standards and ecosystem interoperability", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Application integration Interoperability", "Application integration and interoperability"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Application integration and interoperability"),
  row("te-app-integration-23", "Technology", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Application integration and interoperability", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Application integration Interoperability", "Application integration and interoperability"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Application integration and interoperability"),
  row("te-app-integration-34", "Technology", "Level 3 to 4", "Level 3", "Integrate Application integration and interoperability across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Application integration Interoperability", "Application integration and interoperability"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Application integration and interoperability"),
  row("te-app-integration-45", "Technology", "Level 4 to 5", "Level 4", "Optimize Application integration and interoperability with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Application integration Interoperability", "Application integration and interoperability"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Application integration and interoperability"),
  row("te-software-architecture-12", "Technology", "Level 1 to 2", "Level 1", "Establish a documented baseline for Technical software architecture", ["Assess current maturity, pain points and risks for architecture baseline, standards and composable platforms", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Enterprise software archt. design", "Technical software architecture"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Technical software architecture"),
  row("te-software-architecture-23", "Technology", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Technical software architecture", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Enterprise software archt. design", "Technical software architecture"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Technical software architecture"),
  row("te-software-architecture-34", "Technology", "Level 3 to 4", "Level 3", "Integrate Technical software architecture across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Enterprise software archt. design", "Technical software architecture"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Technical software architecture"),
  row("te-software-architecture-45", "Technology", "Level 4 to 5", "Level 4", "Optimize Technical software architecture with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Enterprise software archt. design", "Technical software architecture"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Technical software architecture"),
  row("te-cybersecurity-12", "Technology", "Level 1 to 2", "Level 1", "Establish a documented baseline for Cybersecurity", ["Assess current maturity, pain points and risks for security visibility, protection, detection and adaptive cyber resilience", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Cybersecurity risk mgt.", "Cybersecurity"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Cybersecurity"),
  row("te-cybersecurity-23", "Technology", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Cybersecurity", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Cybersecurity risk mgt.", "Cybersecurity"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Cybersecurity"),
  row("te-cybersecurity-34", "Technology", "Level 3 to 4", "Level 3", "Integrate Cybersecurity across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Cybersecurity risk mgt.", "Cybersecurity"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Cybersecurity"),
  row("te-cybersecurity-45", "Technology", "Level 4 to 5", "Level 4", "Optimize Cybersecurity with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Cybersecurity risk mgt.", "Cybersecurity"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Cybersecurity"),
  row("da-data-management-12", "Data and analysis", "Level 1 to 2", "Level 1", "Establish a documented baseline for Data management", ["Assess current maturity, pain points and risks for data ownership, quality, lineage and reusable data products", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Enterprise data management", "Data management"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Data management"),
  row("da-data-management-23", "Data and analysis", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Data management", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Enterprise data management", "Data management"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Data management"),
  row("da-data-management-34", "Data and analysis", "Level 3 to 4", "Level 3", "Integrate Data management across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Enterprise data management", "Data management"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Data management"),
  row("da-data-management-45", "Data and analysis", "Level 4 to 5", "Level 4", "Optimize Data management with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Enterprise data management", "Data management"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Data management"),
  row("da-analysis-tools-12", "Data and analysis", "Level 1 to 2", "Level 1", "Establish a documented baseline for Data analysis tools", ["Assess current maturity, pain points and risks for BI tooling, self-service analytics and AnalyticsOps", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Data & tools deployment", "Data analysis tools"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Data analysis tools"),
  row("da-analysis-tools-23", "Data and analysis", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Data analysis tools", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Data & tools deployment", "Data analysis tools"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Data analysis tools"),
  row("da-analysis-tools-34", "Data and analysis", "Level 3 to 4", "Level 3", "Integrate Data analysis tools across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Data & tools deployment", "Data analysis tools"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Data analysis tools"),
  row("da-analysis-tools-45", "Data and analysis", "Level 4 to 5", "Level 4", "Optimize Data analysis tools with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Data & tools deployment", "Data analysis tools"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Data analysis tools"),
  row("da-decision-analysis-12", "Data and analysis", "Level 1 to 2", "Level 1", "Establish a documented baseline for Data analysis for decision‑making", ["Assess current maturity, pain points and risks for KPI reporting, predictive scenarios and decision intelligence", "Assign accountable owners and agree minimum standards", "Create a prioritized improvement backlog linked to business value"], ["Current-state assessment", "Ownership matrix", "Improvement backlog", "Baseline KPI definition"], ["Capability Owner", "Business Analyst", "Key Users", "Change Lead"], ["Data-driven decision analysis", "Data analysis for decision‑making"], ["Baseline coverage", "% items with owner", "Priority gaps logged"], "Data analysis for decision‑making"),
  row("da-decision-analysis-23", "Data and analysis", "Level 2 to 3", "Level 2", "Standardize and manage repeatable practices for Data analysis for decision‑making", ["Define standard procedures, templates and governance routines", "Train users and key roles on the agreed way of working", "Introduce recurring KPI reviews and corrective action tracking"], ["Standard procedure", "KPI review cadence", "Training plan", "Corrective action log"], ["Capability Lead", "Team Leads", "Change Manager", "Quality/Compliance Lead"], ["Data-driven decision analysis", "Data analysis for decision‑making"], ["Standard adoption", "Training completion", "Corrective actions closed"], "Data analysis for decision‑making"),
  row("da-decision-analysis-34", "Data and analysis", "Level 3 to 4", "Level 3", "Integrate Data analysis for decision‑making across functions, systems and governance forums", ["Connect workflows, data and decision points across departments", "Automate handoffs, controls or evidence collection where feasible", "Use dashboards to monitor exceptions, performance and value"], ["Cross-functional workflow", "Integration pattern", "Exception dashboard", "Decision log"], ["Product Owner", "Enterprise Architect", "Data/Integration Lead", "Business Controller"], ["Data-driven decision analysis", "Data analysis for decision‑making"], ["Cross-functional cycle time", "Exception resolution time", "Integration coverage"], "Data analysis for decision‑making"),
  row("da-decision-analysis-45", "Data and analysis", "Level 4 to 5", "Level 4", "Optimize Data analysis for decision‑making with predictive insight, automation and continuous innovation", ["Apply predictive or prescriptive analytics to improve decisions", "Run controlled experiments before scaling new capabilities", "Continuously monitor value, risk and adoption outcomes"], ["Predictive monitoring", "Experiment portfolio", "Automation rules", "Benefits realization tracking"], ["Executive Sponsor", "Data Scientist", "Capability Owner", "Risk Manager"], ["Data-driven decision analysis", "Data analysis for decision‑making"], ["Benefits realized", "Automation adoption", "Sustained improvement rate"], "Data analysis for decision‑making")
];

// --- Utils ---
const notify = message => {
  const el = document.createElement('div');
  el.textContent = message;
  el.style.position = 'fixed';
  el.style.right = '16px';
  el.style.bottom = '16px';
  el.style.background = 'hsl(var(--foreground))';
  el.style.color = 'hsl(var(--background))';
  el.style.padding = '10px 12px';
  el.style.borderRadius = '10px';
  el.style.boxShadow = '0 4px 16px rgba(0,0,0,0.25)';
  el.style.zIndex = '9999';
  document.body.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity .2s';
  }, 2400);
  setTimeout(() => el.remove(), 2700);
};
const listToString = arr => arr.join(", ");
const parseListMultiline = s => s.split(/\n|,/).map(t => t.trim()).filter(Boolean);
function buildExcelHtml(rows) {
  // Roadmap rows imported from older files or custom definitions can omit optional
  // fields. Convert every value to a safe string before applying HTML escaping.
  const esc = value => String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const ths = ["Transition Objective", "Interventions", "Responsible Roles", "Practices", "Practice Areas", "Metrics"].map(h => `<th style="text-align:left">${esc(h)}</th>`).join("");
  const safeRows = Array.isArray(rows) ? rows : [];
  const trs = safeRows.map(row => {
    const r = row && typeof row === "object" ? row : {};
    const td = value => {
      const normalized = Array.isArray(value) ? value.map(item => item == null ? "" : item).join("; ") : value;
      return `<td>${esc(normalized)}</td>`;
    };
    return `<tr>${td(r.objective)}${td(r.interventions)}${td(r.roles)}${td(r.practices)}${td(r.practiceAreas)}${td(r.metrics)}</tr>`;
  }).join("");
  return `<!doctype html><html><head><meta charset=\"utf-8\"/></head><body><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`;
}
function downloadBlob(filename, mime, content) {
  const blob = new Blob([content], {
    type: mime
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Report export (PDF and Word). Both formats render the same report document
// (report-document.js), built from the stored answers of the selected
// assessment, so a download always matches that company and its model.
function buildAssessmentReport(assessmentData, filters, definitionArg, definitionIdArg) {
  let state = {};
  try { state = loadDmaStateV2() || {}; } catch {}
  const defId = definitionIdArg || state.activeDefinitionId || 'default';
  const def = definitionArg || (state.definitionsById && state.definitionsById[defId]) || DEFAULT_DEFINITION;
  const companyId = filters && filters.companyId != null ? filters.companyId : null;
  const company = companyId != null ? ((state.assessmentsByDefinitionId && state.assessmentsByDefinitionId[defId]) || []).find(x => x && x.id === companyId) : null;
  let response = filters && filters.response;
  if (!response && company) response = company.resp;
  if (!response) {
    try { response = JSON.parse(localStorage.getItem(getCaseStorageKey('assessment_all_v1', defId, 'assessment_all_v1')) || '{}'); } catch { response = {}; }
  }
  const meta = { ...((response && response._meta) || {}), ...(assessmentData || {}) };
  if (!meta.startedAt && company) { const created = typeof company.id === 'number' && company.id > 1e12 ? company.id : company.savedAt; if (created) meta.startedAt = new Date(created).toISOString(); }
  const nl = window.currentLang !== 'en';
  const definitionMeta = (state.definitionMetaById && state.definitionMetaById[defId]) || {};
  const criteriaCount = (def.dimensions || []).reduce((n, d) => n + (Array.isArray(d.criteria) ? d.criteria.length : 0), 0);
  const previous = findPreviousAssessment(state, { id: companyId, org: meta.org, startedAt: meta.startedAt }, { minAnswered: Math.max(1, Math.ceil(criteriaCount / 2)) });
  const model = buildReportModel({
    definition: def,
    response: response || {},
    meta,
    previous,
    nl,
    translate: s => t(String(s ?? '')),
    modelName: definitionMeta.displayName || definitionMeta.label || '',
    // The systems inventory is shared per model, not per company, so it is not
    // used here: a report must never show another organisation's systems.
  });
  const reportText = (filters && filters.reportText) ?? (response && response._meta && response._meta.reportText) ?? '';
  return { model, document: buildReportDocument(model, reportText), nl };
}

function exportToWord(assessmentData, roadmapData, filters, definitionArg, definitionIdArg) {
  try {
    const { document: report, nl } = buildAssessmentReport(assessmentData, filters, definitionArg, definitionIdArg);
    exportReportDocx({ document: report, radarToPng, nl });
  } catch (err) {
    console.error('Word export failed', err);
    notify(t('Unable to generate the Word report. Please try again.'));
  }
}

function exportToPDF(assessmentData, roadmapData, filters, definitionArg, definitionIdArg) {
  if (typeof window === 'undefined' || !window.jspdf || !window.jspdf.jsPDF) {
    notify('PDF library not loaded. Please refresh and try again.');
    return;
  }
  try {
    const { document: report } = buildAssessmentReport(assessmentData, filters, definitionArg, definitionIdArg);
    exportReportPDF({ jsPDF: window.jspdf.jsPDF, document: report });
  } catch (err) {
    console.error('PDF export failed', err);
    notify(t('Unable to generate the PDF report. Please try again.'));
  }
}


// Helper function to get assessment results from localStorage
function getAssessmentResults(definitionArg, definitionIdArg) {
  try {
    // Resolve active definition + id if not provided
    let defId = definitionIdArg;
    let def = definitionArg;
    if (!defId || !def) {
      const s = (typeof loadDmaStateV2 === 'function' ? loadDmaStateV2() : null) || null;
      defId = defId || (s && s.activeDefinitionId ? s.activeDefinitionId : 'default');
      def = def || (s && s.definitionsById && s.definitionsById[defId] ? s.definitionsById[defId] : typeof DEFAULT_DEFINITION !== 'undefined' ? DEFAULT_DEFINITION : null);
    }
    def = def || (typeof DEFAULT_DEFINITION !== 'undefined' ? DEFAULT_DEFINITION : null);
    const key = getCaseStorageKey('assessment_all_v1', defId, 'assessment_all_v1');
    const stored = localStorage.getItem(key);
    if (!stored) return null;
    const data = JSON.parse(stored);
    const resultsDimId = def && def.resultsDimensionId ? def.resultsDimensionId : 'results';
    const dimensions = (def && Array.isArray(def.dimensions) ? def.dimensions : []).filter(d => d && d.criteria && d.criteria.length > 0 && d.id !== resultsDimId);
    return dimensions.map(dim => {
      const dimData = data[dim.id];
      if (!dimData) return null;
      const answered = Object.values(dimData).filter(v => v && v.value).length;
      if (answered === 0) return null;
      const total = Object.keys(dimData).length;
      // Compute the average score across answered questions (legacy behavior)
      const score = Object.values(dimData).reduce((acc, v) => acc + ((v === null || v === void 0 ? void 0 : v.value) || 0), 0) / answered;
      const answeredValues = Object.values(dimData).filter(v => v && typeof v.value === 'number').map(v => v.value);
      const minScore = answeredValues.length > 0 ? Math.min(...answeredValues) : undefined;
      return {
        id: dim.id,
        label: dim.label,
        answered,
        total,
        score,
        minScore
      };
    }).filter(Boolean);
  } catch (error) {
    console.error('Error getting assessment results:', error);
    return null;
  }
}

// Helper function to get assessment metadata (org, assessor, role) for the active case
function getAssessmentData(definitionIdArg) {
  try {
    var _data$_meta, _data$_meta2, _data$_meta3;
    const s = (typeof loadDmaStateV2 === 'function' ? loadDmaStateV2() : null) || null;
    const defId = definitionIdArg || (s && s.activeDefinitionId ? s.activeDefinitionId : 'default');
    const key = getCaseStorageKey('assessment_all_v1', defId, 'assessment_all_v1');
    const stored = localStorage.getItem(key);
    if (!stored) return {
      org: '',
      assessor: '',
      role: ''
    };
    const data = JSON.parse(stored);
    return {
      org: ((_data$_meta = data._meta) === null || _data$_meta === void 0 ? void 0 : _data$_meta.org) || '',
      assessor: ((_data$_meta2 = data._meta) === null || _data$_meta2 === void 0 ? void 0 : _data$_meta2.assessor) || '',
      role: ((_data$_meta3 = data._meta) === null || _data$_meta3 === void 0 ? void 0 : _data$_meta3.role) || ''
    };
  } catch (error) {
    console.error('Error getting assessment data:', error);
    return {
      org: '',
      assessor: '',
      role: ''
    };
  }
}

// Helper function to check if PDF libraries are loaded


// --- App (responsive full-width layout) ---

// Error Boundary component to catch React errors
const ErrorBoundary = ({
  children
}) => {
  const [hasError, setHasError] = React.useState(false);
  const [error, setError] = React.useState(null);
  React.useEffect(() => {
    const handleError = error => {
      setHasError(true);
      setError(error);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);
  if (hasError) {
    return /*#__PURE__*/React.createElement("div", {
      className: "p-4 bg-red-50 border border-red-200 rounded-lg"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-lg font-semibold text-red-800 mb-2"
    }, "Something went wrong"), /*#__PURE__*/React.createElement("p", {
      className: "text-red-700 mb-2"
    }, "The application encountered an error. Please refresh the page."), /*#__PURE__*/React.createElement("button", {
      onClick: () => window.location.reload(),
      className: "px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
    }, "Refresh Page"), error && /*#__PURE__*/React.createElement("details", {
      className: "mt-3"
    }, /*#__PURE__*/React.createElement("summary", {
      className: "cursor-pointer text-sm text-red-600"
    }, "Error details"), /*#__PURE__*/React.createElement("pre", {
      className: "mt-2 text-xs text-red-700 bg-red-100 p-2 rounded overflow-auto"
    }, error.message || error)));
  }
  return children;
};

// ----- Assessment model (Business process demo) -----
const BP_MODEL = {
  id: "business_process",
  label: "Business process",
  // Tooltip describing this dimension without AI terminology
  tooltip: "Evaluate how systematically your organisation manages and optimises business processes, including documentation, automation and continuous improvement.",
  criteria: [{
    id: "bpm",
    label: "Business process management",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Evaluate how systematically your organisation manages and optimises business processes, including documentation, automation and continuous improvement.",
    question: "How well does your organisation manage and optimise its business processes?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Awareness of the need to formalize processes, but they are not documented.", "No formal tools or methods to identify or document processes.", "Processes are executed differently by each person, with no standard procedure; outcomes depend on individual experience and often vary in quality."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Key processes are identified and documented for specific departments.", "Simple process analysis techniques are used.", "Less than half of the documented processes are up to date; partial documentation leaves staff without clear instructions."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Enterprise-wide processes are defined (steps, tasks, responsibilities).", "Processes are documented with work instructions or process maps.", "KPIs are used to monitor processes."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Processes are continuously assessed, monitored and improved.", "Bottlenecks are analyzed; redesign/simulation is applied.", "Models are aligned/integrated and actively used across the value chain."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Social and sustainability impact of processes is monitored and improved.", "Processes are innovated with partners and customers; benchmarked as best practice.", "Process performance data is analysed with advanced analytics and automation tools to continually optimise procedures and eliminate inefficiencies."]
    }]
  }, {
    id: "is_support",
    label: "Processes supported with information systems",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the extent to which information systems support business processes and provide data and infrastructure suited for analytics and automation.",
    question: "To what extent do your information systems support business processes and provide data for analysis and automation?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Data capture and process information are mainly non-digital (paper/spreadsheets).", "Fragmented data management.", "Separate systems do not share data; employees manually re‑enter or transfer information between systems, causing delays and errors."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Individual processes are supported by department-level software systems.", "Software is implemented for key departments.", "Because systems are not integrated, staff repeatedly enter the same data into multiple systems, leading to redundancy and wasted effort."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Enterprise information systems (e.g., ERP/service bus) support processes across the company.", "Most business processes are supported by the systems.", "A few low‑volume processes remain outside the core system and are handled manually or with standalone tools."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["End-to-end business processes (e.g., supply chain) are supported.", "Information systems facilitate cooperation across the supply chain.", "Fully integrated systems provide consistent data flow and dashboards for monitoring process performance across departments."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Process-based systems reliably support digital improvements/changes.", "Systems help define shared vision/policies across partners.", "Integrated systems use advanced analytics and automation to identify bottlenecks and continuously improve process execution."]
    }]
  }, {
    id: "planning",
    label: "Planning and control",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess how data and analytics are used in planning, monitoring and controlling business processes, shifting from reactive to proactive and adaptive management.",
    question: "How effectively are data and analytics used to plan, monitor and control business processes?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Little planning; most processes are ad hoc.", "Reactive problem solving dominates.", "No performance indicators or monitoring mechanisms exist; processes are not measured or tracked."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Individual processes are planned and monitored separately.", "Standardization and integration are somewhat measured.", "Planning is limited to short‑term tasks and does not align with longer‑term strategic objectives."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Standards and tools bring consistency in how work is performed.", "Processes are aligned and integrated; proactive management emerges.", "Key performance indicators (KPIs) are defined and used to measure process performance."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Integrated planning and control across the supply chain.", "Standard processes enable consistent performance.", "Plans include forecasting and scenario analysis to anticipate future conditions and guide decisions."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Continuous monitoring and optimization using techniques such as process mining.", "Strong integration of planning across the supply chain network and departments.", "Planning processes are adaptive, allowing rapid adjustments to market or environmental changes based on real‑time data."]
    }]
  }]
};

// Additional maturity models for other dimensions
const PEOPLE_MODEL = {
  id: "people_culture",
  label: "People and culture",
  // Tooltip describing this dimension without AI terminology
  tooltip: "Assess how your organisational culture enables digital adoption through collaboration, digital mindset and continuous learning among farm workers and agribusiness employees.",
  criteria: [{
    id: "collaboration",
    label: "Collaboration",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the level of cooperation and knowledge sharing among teams and partners to drive innovation in agribusiness.",
    question: "How would you evaluate the level of collaboration within your organisation?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Cooperation is mostly internal with limited structured interactions.", "There is little coordination between departments.", "Collaboration is informal and relationship‑driven; there are no defined processes or platforms to coordinate work."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Cooperation is largely internal with some cross‑department collaboration.", "Opportunities for coordination are recognised but not systematic.", "Some structured mechanisms (e.g., regular meetings) exist for collaboration, but they are applied inconsistently across teams."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Cooperation extends across departments and some supply‑chain partners.", "Collaboration is structured and supported by digital tools.", "Shared goals and documented processes align collaboration across departments and some supply‑chain partners."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Cooperation includes partners across the supply chain.", "Collaboration is actively monitored and continuously improved.", "Structured feedback loops and learning mechanisms are in place, and collaboration performance is monitored and improved regularly."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Collaboration with customers and partners drives innovation.", "The organisation is a benchmark for cooperation in the industry.", "A strong collaborative culture encourages experimentation and co‑creation with customers and partners, leading to joint innovation."]
    }]
  }, {
    id: "digital_culture",
    label: "Digital mindset and culture",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Evaluate how deeply digital technologies are embedded in the organisational culture to foster innovation and openness to change.",
    question: "How well does your organisation foster a digital mindset and culture of innovation?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Digital awareness exists but usage is limited to isolated efforts.", "There are no tools or methods for digital innovation.", "Employees resist digital change due to lack of understanding and support; there is no structured programme to build a digital mindset."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Digital innovation is recognised and explored in some departments.", "Early adopters exist but practices are not widely shared.", "Limited training and support restrict wider adoption of digital practices; digital innovation is driven by a few enthusiasts."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Digital innovation is encouraged across the organisation.", "Metrics are used to monitor innovation initiatives.", "Documented best practices are shared across the organisation and used to scale digital innovation."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Digital innovation is embedded in business processes.", "The organisation collaborates with partners on innovation.", "Continuous improvement cycles encourage systematic experimentation with digital innovations and measurement of results."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["The organisation champions digital innovation in the industry.", "Best practices are shared and co‑created with partners.", "A culture of learning and adaptability is embedded at all levels of the organisation; staff are encouraged to experiment and learn from failures."]
    }]
  }, {
    id: "knowledge_skills",
    label: "Knowledge and skills",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the digital literacy and competency of employees, including training, cross-skilling and empowerment to develop and use digital technologies.",
    question: "How do you assess the digital knowledge and skill level of people in your organisation?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Employees have basic skills but limited digital and data knowledge.", "Training in digital skills is ad hoc or absent.", "Lack of digital literacy reduces productivity and hinders innovation; many employees cannot use basic digital tools effectively."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Employees have sufficient knowledge for their roles but gaps remain.", "Digital training programmes exist but are not comprehensive.", "Digital skills training is optional and not embedded in job roles or career paths; participation is ad hoc and limited."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Employees have sufficient knowledge and skills across departments.", "Digital skills development is part of standard procedures.", "Cross‑training and mentoring programmes promote knowledge sharing, and employees develop new digital competencies beyond their primary roles."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Employees have advanced knowledge and digital literacy.", "Digital training programmes are integrated and continuously improved.", "Structured learning paths are available to support career development and foster digital innovation capabilities."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Employees are ambassadors for digital innovation.", "Knowledge sharing and continuous learning are core to the culture.", "Employees actively contribute to industry forums and communities, sharing digital expertise and adopting emerging best practices."]
    }]
  }]
};
const STRATEGY_MODEL = {
  id: "strategy",
  label: "Strategy",
  // Tooltip describing this dimension without AI terminology
  tooltip: "Assess how your organisation’s strategy aligns digital transformation and technology adoption with business objectives to enhance decision-making and competitive advantage.",
  criteria: [{
    id: "digital_strategy",
    label: "Embedding digital transformation in strategy and planning",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess how digital transformation and technology adoption are integrated into your organisation’s strategic vision, objectives and resource planning.",
    question: "How well is digital transformation integrated into your organisation’s strategic vision and planning?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["No formal digital transformation strategy exists.", "Digital initiatives are ad hoc and reactive.", "Digital activities are disconnected from business goals; there is no coordinated plan for digital initiatives."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Digital strategy is discussed but not formalised.", "There is awareness but limited implementation.", "Digital initiatives rely on individual enthusiasm rather than planned investments or structured programmes."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["A digital transformation strategy exists and is integrated with the business strategy.", "Goals and milestones are defined for key processes.", "Specific resources and responsibilities are assigned to implement the digital strategy and track progress."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["The strategy includes clear objectives and is aligned with the supply chain.", "Digital transformation is proactively managed and measured.", "Strategic digital initiatives are reviewed regularly; performance metrics are used to adjust them."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Digital transformation is fully integrated into corporate strategy.", "The strategy is continuously innovated in collaboration with partners.", "Strategic planning is continuously informed by emerging technologies and industry trends, ensuring the strategy remains relevant."]
    }]
  }, {
    id: "is_integration_strategy",
    label: "Information systems integrated into strategy",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the strategic planning for integrating information systems into business processes and partnerships across the value chain.",
    question: "How well does your organisation plan strategically for integrating information systems into business processes and partnerships across the value chain?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["No formal plans for integrating information systems.", "Systems are implemented in isolation.", "Technology investments are uncoordinated and lack strategic justification; systems are procured without considering integration."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Basic plans exist for some departments.", "Integration is limited and reactive.", "Information system decisions address immediate departmental needs and do not support a long‑term integration vision."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Enterprise‑wide integration of information systems such as ERP or service bus.", "Information systems support most business processes.", "Governance processes ensure technology investments align with business priorities and integration plans."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Systems integration is aligned and integrated with supply chain partners.", "Data is shared seamlessly across the value chain.", "Collaborative platforms support joint planning and execution with supply chain partners, enabling shared information and coordinated actions."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["The organisation invests in and co‑creates digital ecosystems.", "Information systems enable open collaboration and innovation.", "Strategic partnerships leverage technology to co‑create new business models and digital ecosystems."]
    }]
  }]
};
const DGOV_MODEL = {
  id: "digital_governance",
  label: "Digital governance",
  // Tooltip describing this dimension without AI terminology
  tooltip: "Evaluate how your organisation governs data and digital technologies, ensuring compliance, security, ethics and responsible use.",
  criteria: [{
    id: "data_management",
    label: "Data management",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the maturity of data governance and management practices, ensuring data quality, stewardship and readiness for technology initiatives.",
    question: "To what extent does your organisation have a structured approach to data governance and management?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["No formal roles or structures for data management; data quality issues are addressed reactively.", "Data governance is absent or fragmented.", "Data ownership and responsibilities are unclear; no one is accountable for data quality or governance."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Basic roles or naming conventions exist but data management remains departmental and reactive.", "Data governance lacks organisation‑wide scope.", "Data quality metrics and controls exist but are applied inconsistently across departments."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Data management roles and policies are defined; stewardship and quality management are in place.", "Data governance processes are integrated within the organisation.", "Standard data definitions support consistency and interoperability across systems."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Integrated data governance across the organisation with standardised metrics.", "Data processes are aligned with business objectives and monitored.", "Continuous improvement processes are used to refine data management practices based on performance metrics."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Data governance extends across partners and the supply chain.", "The organisation pioneers innovative data practices and analytics.", "Data initiatives contribute to shaping industry‑wide standards and policies."]
    }]
  }, {
    id: "compliance",
    label: "Compliance with data regulation",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess how effectively your organisation ensures its data practices meet regulatory standards and accountability requirements.",
    question: "How do you rate your organisation’s level of compliance with data standards and regulation?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Compliance is ad hoc and not enforced organisation‑wide.", "There is little awareness of data regulation.", "Compliance activities are seldom documented or monitored; there is no audit trail to demonstrate adherence."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Limited policies and processes for compliance; compliance is addressed reactively.", "Awareness of regulations is emerging but inconsistent.", "Training and communication on compliance are sporadic and informal, leading to inconsistent awareness."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Compliance and data stewardship roles are defined; compliance is integrated with internal processes.", "Guidelines and procedures are followed organisation‑wide.", "Regular audits and assessments are conducted to ensure adherence to regulatory requirements."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Compliance is actively monitored and adjusted; internal and external regulations are addressed.", "Risk management and compliance reporting are routine.", "Continuous training keeps staff informed about regulatory changes."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Compliance processes are proactively updated and guide industry standards.", "The organisation is a reference for compliance and data governance.", "Regulatory expertise is shared with partners and stakeholders to encourage best practices."]
    }]
  }, {
    id: "ethics",
    label: "Ethics of data and systems",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Evaluate how your organisation manages ethical considerations of data and digital systems, including bias, privacy and responsible use.",
    question: "How effectively does your organisation address ethical considerations in the development and use of digital systems?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Little awareness of ethical aspects of data and digital systems.", "Risks and issues are not considered.", "No formal policies or guidelines address ethical concerns related to data and systems."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Leadership is aware of ethical implications; guidelines are discussed but not implemented.", "Ethics training and risk assessment are limited.", "Projects do not embed ethical considerations during planning or implementation."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Ethical risks are assessed and guidelines implemented; staff receive some training.", "Ethics is considered in decision‑making.", "Clear mechanisms exist for employees and partners to report ethical issues, and these are used when concerns arise."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Ethical guidelines are embedded in processes and reported regularly.", "Training and stakeholder involvement occur systematically.", "Ethics reviews are integrated into project lifecycles and governance processes."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["The organisation champions ethical digital practices and co‑develops guidelines with partners.", "Continuous improvement and proactive risk management are ensured.", "The organisation’s ethics leadership influences industry standards and policy‑making, driving broader adoption of ethical practices."]
    }]
  }]
};
const TECH_MODEL = {
  id: "technology",
  label: "Technology",
  // Tooltip describing this dimension without AI terminology
  tooltip: "Assess the maturity of your technology infrastructure, integration and interoperability, architecture and cybersecurity to support digital solutions.",
  criteria: [{
    id: "it_infrastructure",
    label: "IT infrastructure",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess whether your IT infrastructure provides the resources, scalability and reliability needed to deploy and manage digital solutions.",
    question: "How suitable is your IT infrastructure to support modern applications?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Outdated and siloed systems; limited digital infrastructure and oversight.", "Little coordination of infrastructure or networks.", "Maintenance and system upgrades are sporadic and unplanned, often performed only in response to failures."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Basic network and integrated systems exist but integration remains limited and departmental.", "Oversight of infrastructure is reactive and localised.", "Infrastructure plans do not address scalability or resilience, limiting capacity to handle growth or disruptions."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Core infrastructure and integrated systems are formalised and centralised across the company.", "Infrastructure supports most business processes.", "Standardization improves infrastructure reliability and simplifies management."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Infrastructure integrates processes across partners and the supply chain.", "Data is shared in near real time and monitored.", "Service levels are defined and monitored proactively."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Advanced technologies (IoT, AI, robotics) support fully integrated infrastructure across partners.", "Infrastructure enables continuous digital innovation and collaboration.", "Infrastructure is agile and scalable to support emerging technologies and new business models."]
    }]
  }, {
    id: "integration",
    label: "Application integration and interoperability",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the integration of applications and data systems to support workflows and real-time data exchange.",
    question: "How well are your applications integrated to support workflows and real-time data exchange?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Data and systems are siloed; integration is manual and inconsistent.", "Legacy systems hinder connectivity.", "Because systems are not integrated, duplicate data entry and reconciliation errors are common."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Basic software architecture documentation exists; some integration within departments.", "Integration remains point‑to‑point and limited.", "Custom-built system interfaces are brittle and difficult to maintain, leading to integration issues."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Standardised architecture and enterprise integration exist; applications communicate via defined interfaces.", "Integration covers most internal functions.", "Integration governance ensures consistent practices and standards across the organization."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Architecture supports integration with partners and across the supply chain; data exchange is standardised.", "Systems interoperability extends beyond the organisation.", "Integration strategies align with business objectives and supply chain partner requirements."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Open, modular architectures (e.g., microservices, APIs) enable seamless interoperability across the ecosystem.", "Integration capabilities are continuously evolved and co‑developed with partners.", "Real‑time integration capabilities support dynamic business models and innovation."]
    }]
  }, {
    id: "architecture",
    label: "Technical software architecture",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Evaluate how your software architecture facilitates services, modularity and future scalability for new technologies.",
    question: "How effective is your software architecture in facilitating modular services and scalability?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Ad hoc architecture without documentation; systems are monolithic and isolated.", "There is no clear strategy for evolution.", "Accumulated technical debt hinders architectural changes and slows innovation."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Some documentation exists; architecture is modular in parts but lacks clear guidelines.", "Integration is limited and custom.", "Architecture decisions are reactive and not guided by a long‑term roadmap, resulting in inconsistent design."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["A generalised and shared architecture exists; services are modular and support integration.", "Architecture is aligned with business needs.", "Governance processes guide architectural evolution and alignment with business needs."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Architecture supports enterprise and supply chain integration; it is well standardised and documented.", "Digital platforms enable scalable solutions.", "Architecture is reviewed regularly and updated to incorporate best practices."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Architecture is forward‑looking, scalable and built on emerging technologies.", "It facilitates digital ecosystems and continuous innovation.", "Architectural design enables rapid experimentation and deployment of new solutions."]
    }]
  }, {
    id: "cybersecurity",
    label: "Cybersecurity",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess the maturity of cybersecurity practices to protect systems, data and models against threats and ensure resilience.",
    question: "How robust are your cybersecurity practices for protecting systems and data?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["No formal cybersecurity policies or controls; incidents are handled reactively.", "There is limited security awareness or training.", "Systems lack basic security protections and monitoring, exposing them to vulnerabilities."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Some cybersecurity documentation exists; monitoring is ad hoc and training is limited.", "Risk assessments and backups are informal.", "Security measures are inconsistent across departments and are not reviewed regularly, leaving gaps in protection."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Cybersecurity policies, backups and incident response are defined; staff receive security awareness training.", "Monitoring and vulnerability scanning are systematic.", "Security processes are integrated into the development lifecycle and operational routines."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Advanced cybersecurity measures, continuous monitoring and improvement are in place.", "Policies are well standardised and integrated across the organisation.", "Threat intelligence sharing and incident response are coordinated with partners."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Cybersecurity is embedded in the ecosystem; AI‑based defences and proactive improvement are employed.", "Security is integrated with partners and across the supply chain.", "Security innovation sets industry best practices and promotes collaborative frameworks."]
    }]
  }]
};

// Special model for summarising assessment results across all dimensions.
// This has no criteria; it acts as a tab to display a summary of maturity scores
// for each dimension once the assessment has begun.
const RESULTS_MODEL = {
  id: "assessment_results",
  label: "Assessment Results",
  criteria: []
};

// Data and analysis maturity model (new dimension)
// This dimension assesses how the organisation manages data from various sources, uses data analysis tools
// and techniques, and leverages data for decision‑making. Each criterion includes five maturity levels
// with descriptive bullet points derived from the provided assessment framework. These descriptions are
// approximate interpretations of the source material to fit within the single‑page application.
const DATA_MODEL = {
  id: "data_analysis",
  label: "Data and analysis",
  // Tooltip describing this dimension without AI terminology
  tooltip: "Assess how your organisation collects, manages, analyses and uses data to improve decision-making and performance.",
  criteria: [{
    id: "data_management",
    label: "Data management",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess how effectively your organisation acquires, stores and manages data, ensuring quality and integration across sources.",
    question: "How effectively does your organisation acquire, store and manage data for analysis and smart farming?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Data are not formally collected and are mostly available through meetings, paper and spreadsheets.", "Integration from different sources is done manually and on an ad‑hoc basis.", "Data access is limited and inconsistent across the organisation; users often cannot obtain the data they need."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Data are largely obtained from standalone or individual systems with limited connectivity.", "Point‑to‑point data exchange exists between a few department‑specific systems, facilitated by a single subsystem.", "Data quality and consistency problems arise because data comes from disparate sources, leading to conflicting reports."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Enterprise‑wide data management is organised and standardised.", "Quality data from major sources is routinely and promptly available through integrated systems.", "Data governance ensures that data is consistent and accurate across systems."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Large data sets are integrated from structured data sources inside and outside the enterprise in near‑real time.", "Standard data exchange requirements govern data integration across the organisation.", "Data architecture supports scalability and interoperability across platforms."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Large and diverse data sets from multiple sectors and unstructured sources (social media, sensors, UAVs, weather data, cameras, satellites, robots, IoT, etc.) are highly integrated.", "Data is managed through platforms and ecosystems enabling advanced analytics and cross‑sector collaboration.", "Innovative data governance fosters open data collaboration and creates opportunities for data monetisation."]
    }]
  }, {
    id: "analysis_tools",
    label: "Data analysis tools",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Evaluate the sophistication of your data analytics tools and how they are applied.",
    question: "What data analysis tools and techniques does your organisation use?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Data analysis relies on unstructured and simple tools such as paper systems, spreadsheets or MS Access.", "There is little use of dedicated analytical software.", "Reporting provides minimal insights and is generated manually, offering limited value for decision‑makers."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Basic tools are used for analysis, such as spreadsheets and statistical packages.", "Data are stored in relational databases, but analytics are limited.", "Analyses are primarily descriptive, offering limited diagnostic or predictive capabilities."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Advanced analytical tools are routinely used (e.g., Power BI, Tableau, R, data mining, machine learning algorithms).", "Data is stored in relational databases to support analysis.", "Analytical capabilities are gradually advancing towards predictive and prescriptive insights, but adoption is uneven."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["Analytics include more advanced techniques such as AI, deep learning and big data analytics to generate insights.", "Tools and techniques are continuously updated and improved, and data is stored in relational databases.", "Analytics results are used to inform both operational and strategic decisions."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Tools are integrated with data platforms for dissemination and analysis (dashboards, portals, visualisation tools, soil and robot data, sensor data, weather data).", "New data analysis techniques are explored and introduced; analytics practices are continuously developed in accordance with leading practices.", "Self‑service analytics platforms empower employees across the organisation."]
    }]
  }, {
    id: "decision_making",
    label: "Data analysis for decision‑making",
    // Tooltip describing this criterion without AI terminology
    tooltip: "Assess how effectively data insights are used to inform decision-making in your organisation.",
    question: "How effectively are data insights used to inform decision-making in your organisation?",
    options: [{
      value: 1,
      title: "Level 1: Ad hoc",
      bullets: ["Information from spreadsheets occasionally supports decision‑making, but this is limited.", "Decisions are primarily based on meetings and intuition rather than on historical data.", "Data is seldom used systematically to guide decisions; decisions rely on intuition rather than evidence."]
    }, {
      value: 2,
      title: "Level 2: Managed",
      bullets: ["Information is used to make decisions about individual processes but not at the corporate level.", "Reporting is single‑purpose and descriptive, based on past data sets to reveal trends.", "Decision‑making remains reactive and confined to individual processes without cross‑departmental coordination."]
    }, {
      value: 3,
      title: "Level 3: Integrated",
      bullets: ["Information supports company‑wide decisions across all business processes through enterprise‑wide reporting.", "Decisions are predictive and can forecast outcomes and recommend actions based on historical data.", "Data‑driven insights begin to influence strategic planning and resource allocation."]
    }, {
      value: 4,
      title: "Level 4: Predictable",
      bullets: ["The enterprise is data‑driven; decisions across the organisation are made based on near real‑time data and insights.", "Data analytics informs operational and strategic decisions proactively.", "Decision processes include simulations and scenario analyses to anticipate outcomes."]
    }, {
      value: 5,
      title: "Level 5: Innovative",
      bullets: ["Performance data is available for benchmarking and continuous improvement.", "Dynamic management and monitoring use effective dashboards based on high‑quality data to respond to changes.", "Real‑time insights enable proactive, automated decision‑making across the ecosystem."]
    }]
  }]
};

// === Definition-driven assessment (v2) ============================================
// The maturity assessment is now driven by "Assessment Definitions" ("cases").
// Scoring logic is intentionally unchanged; only the content varies per definition.
const DMA_STATE_KEY_V2 = 'dma_state_v2';

// Build a per-case storage key while preserving legacy keys for the default case.
function getCaseStorageKey(baseKey, definitionId, legacyKey) {
  const legacy = legacyKey || baseKey;
  if (!definitionId || definitionId === 'default') return legacy;
  return `${baseKey}__${definitionId}`;
}

// Default definition is a lossless wrapper around the current hardcoded model objects.
// IMPORTANT: Do not edit the model content here; keep it identical to the existing models.

// Results tab: three radar plots (organisational criteria, technical criteria, six dimension scores).
function ResultsRadar({ title, items, max = 5 }) {
  const n = items.length, c = 170, R = 105;
  if (n < 3) return null;
  const pt = (i, v) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return [c + Math.cos(a) * R * v / max, c + Math.sin(a) * R * v / max]; };
  const poly = f => items.map((_, i) => pt(i, f(i)).join(",")).join(" ");
  const h = React.createElement;
  return h("figure", { className: "rounded-md border border-border p-3" },
    h("figcaption", { className: "text-center text-sm font-semibold mb-1" }, title),
    h("svg", { viewBox: "0 0 340 340", className: "mx-auto w-full max-w-sm", role: "img", "aria-label": title },
      [1, 2, 3, 4, 5].map(l => h("polygon", { key: l, points: poly(() => l), fill: "none", stroke: "#d6ddd8" })),
      items.map((_, i) => { const [x, y] = pt(i, max); return h("line", { key: "l" + i, x1: c, y1: c, x2: x, y2: y, stroke: "#d6ddd8" }); }),
      h("polygon", { points: poly(i => items[i].score || 0), fill: "rgba(26,107,64,0.25)", stroke: "#1a6b40", strokeWidth: 2 }),
      items.map((it, i) => { const [x, y] = pt(i, max * 1.32); const words = String(it.name).split(" "); const lines = []; words.forEach(w => { const last = lines[lines.length - 1]; if (last && (last + " " + w).length <= 16) lines[lines.length - 1] = last + " " + w; else lines.push(w); });
        return h("text", { key: "t" + i, x, y: y - (lines.length - 1) * 5, textAnchor: "middle", fontSize: 9, fill: "#1f2a24" }, lines.map((ln, k) => h("tspan", { key: k, x, dy: k ? 10 : 0 }, ln))); })));
}
function ResultsRadars({ dimensions, resp, t }) {
  const dims = (dimensions || []).filter(d => d && d.id !== 'assessment_results' && d.id !== 'results' && Array.isArray(d.criteria) && d.criteria.length > 0).slice(0, 6);
  const val = (d, c) => { const v = resp?.[d.id]?.[c.id]?.value; return typeof v === 'number' && v > 0 ? v : 0; };
  const crit = ds => ds.flatMap(d => d.criteria.map(c => ({ name: t(c.label), score: val(d, c) })));
  const dimScores = dims.map(d => { const vs = d.criteria.map(c => val(d, c)).filter(v => v > 0); return { name: t(d.label), score: vs.length ? Math.min(...vs) : 0 }; });
  return React.createElement("div", { className: "grid gap-3 md:grid-cols-3" },
    React.createElement(ResultsRadar, { title: t('Organisational maturity (criteria)'), items: crit(dims.slice(0, 3)) }),
    React.createElement(ResultsRadar, { title: t('Technical maturity (criteria)'), items: crit(dims.slice(3, 6)) }),
    React.createElement(ResultsRadar, { title: t('Dimension scores'), items: dimScores }));
}

// Built-in models (oldest to newest), served by getBuiltinModels after sign-in.
const BUILTIN_MODELS = (typeof window !== "undefined" && Array.isArray(window.__DMA_BUILTIN_MODELS__) ? window.__DMA_BUILTIN_MODELS__ : []).filter(m => m && m.definition && m.definition.id);
const LATEST_BUILTIN_ID = BUILTIN_MODELS.length ? BUILTIN_MODELS[BUILTIN_MODELS.length - 1].definition.id : null;
// True when the working copy of a model has been started or has answers.
function isWorkingDraftStarted(definitionId) {
  try {
    const raw = localStorage.getItem(getCaseStorageKey('assessment_all_v1', definitionId, 'assessment_all_v1'));
    const r = raw ? JSON.parse(raw) : {};
    return Boolean(r && r._meta && r._meta.startedAt) || Object.keys(r || {}).some(k => k !== '_meta' && r[k] && Object.values(r[k] || {}).some(v => v && v.value));
  } catch {
    return false;
  }
}
const DEFAULT_DEFINITION = {
  id: 'default',
  label: 'Default',
  version: '1.0.0',
  resultsDimensionId: RESULTS_MODEL.id,
  dimensions: [BP_MODEL, PEOPLE_MODEL, STRATEGY_MODEL, DGOV_MODEL, DATA_MODEL, TECH_MODEL, RESULTS_MODEL]
};

// Lightweight validation to avoid corrupting persisted state when importing definitions.
function isValidDefinition(def) {
  try {
    if (!def || typeof def !== 'object') return false;
    if (!def.id || typeof def.id !== 'string') return false;
    if (!Array.isArray(def.dimensions) || def.dimensions.length === 0) return false;
    // Require stable ids for dimensions/criteria so answers can be stored reliably.
    for (const dim of def.dimensions) {
      if (!dim || typeof dim !== 'object' || !dim.id || !dim.label) return false;
      if (!Array.isArray(dim.criteria)) return false;
      for (const c of dim.criteria) {
        if (!c || typeof c !== 'object' || !c.id || !c.label) return false;
        if (!Array.isArray(c.options)) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}
function loadDmaStateV2() {
  try {
    const raw = localStorage.getItem(DMA_STATE_KEY_V2);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function saveDmaStateV2(state) {
  try {
    localStorage.setItem(DMA_STATE_KEY_V2, JSON.stringify(state));
  } catch {}
}
function buildInitialDmaStateV2() {
  return {
    version: 2,
    activeDefinitionId: 'default',
    definitionsById: {
      default: DEFAULT_DEFINITION
    },
    definitionMetaById: {
      default: {
        id: 'default',
        label: 'Default',
        version: '1.0.0',
        updatedAt: new Date().toISOString()
      }
    },
    // Per-definition user data buckets (scoped by activeDefinitionId)
    assessmentsByDefinitionId: {
      default: []
    },
    systemsByDefinitionId: {
      default: []
    }
  };
}

// === Case-scoped company assessment helpers (v2) ===============================
// All saved company assessments are stored in dma_state_v2.assessmentsByDefinitionId[definitionId].
// These helpers keep all CRUD strictly scoped to the active definition bucket.
function getAssessmentsForActiveDefinition(state, definitionId) {
  try {
    var _state$assessmentsByD;
    const id = definitionId || (state === null || state === void 0 ? void 0 : state.activeDefinitionId) || 'default';
    const bucket = state === null || state === void 0 || (_state$assessmentsByD = state.assessmentsByDefinitionId) === null || _state$assessmentsByD === void 0 ? void 0 : _state$assessmentsByD[id];
    return Array.isArray(bucket) ? bucket : [];
  } catch {
    return [];
  }
}
function setAssessmentsForActiveDefinition(state, definitionId, nextList) {
  const id = definitionId || (state === null || state === void 0 ? void 0 : state.activeDefinitionId) || 'default';
  const safeList = Array.isArray(nextList) ? nextList : [];
  return {
    ...(state || {}),
    assessmentsByDefinitionId: {
      ...(state && state.assessmentsByDefinitionId ? state.assessmentsByDefinitionId : {}),
      [id]: safeList
    }
  };
}
// Remove answers that no longer exist in the current definition (ignore orphan criterionIds).
function filterRespToDefinition(resp, definition) {
  try {
    const src = resp && typeof resp === 'object' ? resp : {};
    const def = definition || DEFAULT_DEFINITION;
    const allowedDims = new Set();
    const allowedCritByDim = new Map();
    const resultsDimId = (def === null || def === void 0 ? void 0 : def.resultsDimensionId) || 'results';
    ((def === null || def === void 0 ? void 0 : def.dimensions) || []).forEach(d => {
      if (!(d !== null && d !== void 0 && d.id) || d.id === resultsDimId) return;
      allowedDims.add(d.id);
      const set = new Set();
      (d.criteria || []).forEach(c => {
        if (c !== null && c !== void 0 && c.id) set.add(c.id);
      });
      allowedCritByDim.set(d.id, set);
    });
    const out = {};
    if (src._meta) out._meta = JSON.parse(JSON.stringify(src._meta));
    Object.keys(src).forEach(dimId => {
      if (dimId === '_meta') return;
      if (!allowedDims.has(dimId)) return;
      const dimObj = src[dimId];
      if (!dimObj || typeof dimObj !== 'object') return;
      const allowed = allowedCritByDim.get(dimId) || new Set();
      const nextDim = {};
      Object.keys(dimObj).forEach(critId => {
        if (!allowed.has(critId)) return;
        const v = dimObj[critId];
        if (v && typeof v === 'object') nextDim[critId] = JSON.parse(JSON.stringify(v));
      });
      out[dimId] = nextDim;
    });
    return out;
  } catch {
    return resp && typeof resp === 'object' ? resp : {};
  }
}

// Expose a tiny API for power-users / testers (optional).
// window.dmaV2.importDefinition(jsonOrObj), window.dmaV2.exportDefinition(id)
try {
  window.dmaV2 = window.dmaV2 || {};
  window.dmaV2.exportDefinition = id => {
    var _s$definitionsById;
    const s = loadDmaStateV2() || buildInitialDmaStateV2();
    return ((_s$definitionsById = s.definitionsById) === null || _s$definitionsById === void 0 ? void 0 : _s$definitionsById[id || s.activeDefinitionId]) || null;
  };
  window.dmaV2.importDefinition = jsonOrObj => {
    try {
      const obj = typeof jsonOrObj === 'string' ? JSON.parse(jsonOrObj) : jsonOrObj;
      if (!isValidDefinition(obj)) {
        alert('Invalid definition JSON.');
        return false;
      }
      const s = loadDmaStateV2() || buildInitialDmaStateV2();
      const next = {
        ...s
      };
      next.definitionsById = {
        ...(s.definitionsById || {}),
        [obj.id]: obj
      };
      next.definitionMetaById = {
        ...(s.definitionMetaById || {}),
        [obj.id]: {
          id: obj.id,
          label: obj.label || obj.id,
          version: obj.version || '1.0.0',
          updatedAt: new Date().toISOString()
        }
      };
      // If there's no active definition yet, activate the imported one.
      if (!next.activeDefinitionId) next.activeDefinitionId = obj.id;
      saveDmaStateV2(next);
      return true;
    } catch (e) {
      alert('Failed to import definition JSON.');
      return false;
    }
  };
} catch {}
// === End definition-driven assessment (v2) ========================================

// Updated Likert component to support checkbox-based statement selection per level.
// A level is achieved when at least half its statements are checked and all
// statements from every previous level are checked.
const Likert = ({
  value,
  onChange,
  options,
  checkedMap = {},
  onCheckedChange,
  criterionId
}) => {
  const statuses = levelStatuses(options, checkedMap);
  const achievedIdx = achievedLevelIndex(options, checkedMap);
  const [showHelp, setShowHelp] = React.useState(false);
  const toggleHelp = () => {
    setShowHelp(v => { try { localStorage.setItem('dma-score-help-seen', '1'); } catch {} return !v; });
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-2 text-sm"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-medium"
  }, `${t('Achieved level')}: `, achievedIdx >= 0 ? t(options[achievedIdx].title) : t('none yet')), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: toggleHelp,
    className: "rounded-full border border-border px-2 py-0.5 text-xs hover:bg-accent",
    "aria-expanded": showHelp
  }, "? ", t('How scoring works'))), showHelp && /*#__PURE__*/React.createElement("div", {
    className: "rounded-lg border border-border bg-muted/50 p-3 text-sm space-y-1"
  }, /*#__PURE__*/React.createElement("div", { className: "font-semibold" }, t('How scoring works')), /*#__PURE__*/React.createElement("p", null, t('Each statement is a capability [C] or a barrier [B].')), /*#__PURE__*/React.createElement("p", null, t('A level is achieved when at least half of all its statements (capabilities and barriers) are checked.')), /*#__PURE__*/React.createElement("p", { className: "text-muted-foreground" }, t('A higher level only counts when all capabilities [C] of every previous level are checked. Barriers do not need to be checked.'))), /*#__PURE__*/React.createElement("div", { className: "grid gap-3 sm:grid-cols-2 items-start" }, options.map((opt, optionIndex) => {
    const status = statuses[optionIndex];
    const levelChecks = checkedMap[opt.value] || [];
    const selectedCount = Array.isArray(levelChecks) ? levelChecks.filter(Boolean).length : 0;
    const isActive = selectedCount > 0;
    const isValid = status.achieved;
    const cardClasses = cn("relative block rounded-lg border px-3 py-3 transition bg-background hover:bg-accent hover:border-border", isActive && !isValid && "ring-2 ring-offset-2 ring-[hsl(var(--ring))] border-[hsl(var(--ring))]", isValid && "ring-2 ring-offset-2 ring-primary border-primary");
    const statusText = isValid ? t('Achieved') : status.locked ? `🔒 ${t('Only counts once all capabilities are checked of')}: ${t(status.blockingLevel.title)}` : t('Not yet achieved');
    return /*#__PURE__*/React.createElement("div", {
      key: opt.value,
      className: cardClasses
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start justify-between gap-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-sm font-medium pr-7"
    }, t(opt.title)), /*#__PURE__*/React.createElement("div", {
      className: cn("text-xs mt-0.5", isValid ? "text-primary font-medium" : "text-muted-foreground")
    }, statusText), /*#__PURE__*/React.createElement("div", {
      className: "absolute right-3 top-3",
      title: t('Select all statements in this level')
    }, /*#__PURE__*/React.createElement(Checkbox, {
      label: `${t('Select all statements in this level')}: ${t(opt.title)}`,
      checked: (opt.bullets || []).length > 0 && (opt.bullets || []).every((_, i) => !!levelChecks[i]),
      mixed: selectedCount > 0 && selectedCount < (opt.bullets || []).length,
      onCheckedChange: selected => onCheckedChange?.(opt.value, null, selected)
    })), opt.bullets && /*#__PURE__*/React.createElement("ul", {
      className: "mt-2 space-y-1"
    }, opt.bullets.map((b, i) => {
      var _checkedMap$opt$value;
      const checked = !!((_checkedMap$opt$value = checkedMap[opt.value]) !== null && _checkedMap$opt$value !== void 0 && _checkedMap$opt$value[i]);
      return /*#__PURE__*/React.createElement("li", {
        key: i,
        className: "flex items-start gap-2 text-sm text-muted-foreground cursor-pointer rounded-sm hover:bg-accent",
        onClick: () => onCheckedChange?.(opt.value, i, !checked)
      }, /*#__PURE__*/React.createElement(Checkbox, {
        id: `crit-${criterionId}-${opt.value}-item-${i}`,
        label: t(b),
        checked: checked,
        onCheckedChange: newVal => {
          onCheckedChange === null || onCheckedChange === void 0 || onCheckedChange(opt.value, i, newVal);
        }
      }), /*#__PURE__*/React.createElement("span", {
        className: "select-none"
      }, t(b), " ", /*#__PURE__*/React.createElement("span", {
        className: cn("ml-1 inline-flex items-center justify-center rounded px-1 text-[10px] font-bold leading-4 align-middle", bulletType(opt, i) === 'B' ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"),
        title: bulletType(opt, i) === 'B' ? t('Barrier') : t('Capability'),
        "aria-label": bulletType(opt, i) === 'B' ? t('Barrier') : t('Capability')
      }, bulletType(opt, i))));
    })))));
  })));
};
const AssessmentCard = ({
  criterion,
  value,
  onChange,
  note,
  onNoteChange,
  uncertain,
  onUncertainChange,
  assessmentMode = 'full',
  checkedMap = {},
  onCheckedChange
}) => {
  return /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl border border-border bg-card p-4 shadow-sm"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm font-semibold",
    title: t(criterion.tooltip || criterion.question)
  }, t(criterion.label)), /*#__PURE__*/React.createElement("div", {
    className: "text-[15px] text-muted-foreground"
  }, t(criterion.question))), /*#__PURE__*/React.createElement(Likert, {
    value: value,
    criterionId: criterion.id,
    onChange: onChange,
    options: criterion.options.map(option => { const types = (option.bullets || []).map((_, i) => bulletType(option, i)); return { ...option, bulletTypes: assessmentMode === 'light' ? types.slice(0, 2) : types, bullets: assessmentMode === 'light' ? (option.bullets || []).slice(0, 2) : option.bullets }; }),
    checkedMap: checkedMap,
    onCheckedChange: onCheckedChange
  }), /*#__PURE__*/React.createElement("label", {
    className: "mt-3 flex items-center gap-2 text-sm font-medium text-muted-foreground"
  }, /*#__PURE__*/React.createElement(Checkbox, {
    checked: !!uncertain,
    onCheckedChange: onUncertainChange
  }), t('Mark as uncertain for expert review')), /*#__PURE__*/React.createElement("details", {
    className: "mt-3"
  }, /*#__PURE__*/React.createElement("summary", {
    className: "cursor-pointer text-sm text-muted-foreground hover:text-foreground"
  }, t('Add notes (optional)')), /*#__PURE__*/React.createElement(TextArea, {
    rows: 3,
    value: note || "",
    onChange: e => onNoteChange(e.target.value),
    className: "mt-2",
    placeholder: t('Evidence, examples, links…')
  })));
};
const AssessmentScreen = ({
  setScreen,
  setFilters,
  companies,
  setCompanies,
  companyEditingId = null,
  setCompanyEditingId = () => {},
  activeDefinition,
  activeDefinitionId,
  models = [],
  onModelChange = () => {},
  onNewAssessment = () => {}
}) => {
  var _resp$_meta, _resp$_meta2, _resp$_meta3, _resp$_meta4, _resp$_meta5, _resp$_meta6, _resp$_meta7;
  const [showSystemsDrawer, setShowSystemsDrawer] = React.useState(false);

  // === Systems Inventory + Drawer ==================================================
  const SystemsInventory = ({
    onCountChange,
    activeDefinitionId
  }) => {
    // Initialise the list of systems for the currently active definition from the
    // definition-driven state stored in localStorage.  Since this component is
    // declared at the top level (outside of the App() function), it cannot
    // capture the dmaState or activeDefinitionId variables defined within App().
    // Instead, load the persisted state from localStorage using the helper
    // function loadDmaStateV2 and derive the items from there.  Fall back to
    // an empty array if anything goes wrong or the bucket is missing.
    const [items, setItems] = React.useState(() => {
      try {
        const s = typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {};
        const id = activeDefinitionId || s.activeDefinitionId || 'default';
        const bucket = s.systemsByDefinitionId && s.systemsByDefinitionId[id] ? s.systemsByDefinitionId[id] : [];
        return Array.isArray(bucket) ? bucket : [];
      } catch {
        return [];
      }
    });
    // Only capture the fields we need: system name, purpose and integrations
    const [draft, setDraft] = React.useState({
      name: "",
      purpose: "",
      integrations: ""
    });
    const [editing, setEditing] = React.useState(null);
    // control whether the add/edit form is visible
    const [showForm, setShowForm] = React.useState(false);

    // Persist systems inventory scoped per active definition.  When the list of
    // systems changes or when the active case identifier changes, merge the
    // updated bucket back into the saved state and write it via saveDmaStateV2().
    // Because this component does not have access to setDmaState from App(),
    // directly reading and writing the state object ensures that other parts
    // of the application can pick up changes via loadDmaStateV2().
    React.useEffect(() => {
      try {
        const s = typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {};
        const id = activeDefinitionId || s.activeDefinitionId || 'default';
        const next = {
          ...s,
          systemsByDefinitionId: {
            ...(s.systemsByDefinitionId || {}),
            [id]: Array.isArray(items) ? items : []
          }
        };
        typeof saveDmaStateV2 === 'function' && saveDmaStateV2(next);
      } catch {
        /* no-op */
      }
      // Notify parent about the current count of systems so that the badge
      // displayed in the UI stays in sync.
      onCountChange === null || onCountChange === void 0 || onCountChange(items.length);
    }, [items, activeDefinitionId]);

    // Reload systems when switching definition (case).  Because dmaState is not
    // available in this lexical scope, load the state from localStorage and
    // extract the relevant bucket.  Watching the activeDefinitionId prop will
    // refresh the items whenever the case changes.
    React.useEffect(() => {
      try {
        const s = typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {};
        const id = activeDefinitionId || s.activeDefinitionId || 'default';
        const bucket = s.systemsByDefinitionId && s.systemsByDefinitionId[id] ? s.systemsByDefinitionId[id] : [];
        setItems(Array.isArray(bucket) ? bucket : []);
      } catch {
        setItems([]);
      }
    }, [activeDefinitionId]);
    const reset = () => setDraft({
      name: "",
      purpose: "",
      integrations: ""
    });
    const addOrUpdate = () => {
      if (!draft.name.trim()) return;
      const next = [...items];
      if (editing != null) next[editing] = draft;else next.push(draft);
      setItems(next);
      setEditing(null);
      reset();
      // hide the form after adding or updating
      setShowForm(false);
    };
    const del = i => setItems(items.filter((_, idx) => idx !== i));
    const edit = i => {
      const s = items[i] || {};
      setDraft({
        name: s.name || "",
        purpose: s.purpose || "",
        integrations: s.integrations || ""
      });
      setEditing(i);
      setShowForm(true);
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "space-y-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-semibold"
    }, t('Available systems')), /*#__PURE__*/React.createElement("span", {
      className: "text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground"
    }, items.length, " ", t('documented'))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    })), !showForm && editing == null && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("button", {
      className: "px-3 py-1.5 bg-sky-600 text-white rounded-md hover:bg-sky-700",
      onClick: () => {
        setShowForm(true);
        setEditing(null);
        reset();
      }
    }, t('Add system'))), (showForm || editing != null) &&
    /*#__PURE__*/
    /* Container uses theme tokens so it contrasts correctly in dark mode */
    React.createElement("div", {
      className: "space-y-2 border border-border rounded-md p-3 bg-card"
    }, /*#__PURE__*/React.createElement("input", {
      className: "border border-border rounded-md px-2 py-1 w-full bg-background text-foreground",
      placeholder: t('System name'),
      value: draft.name,
      onChange: e => setDraft({
        ...draft,
        name: e.target.value
      })
    }), /*#__PURE__*/React.createElement("input", {
      className: "border border-border rounded-md px-2 py-1 w-full bg-background text-foreground",
      placeholder: t('Purpose'),
      value: draft.purpose,
      onChange: e => setDraft({
        ...draft,
        purpose: e.target.value
      })
    }), /*#__PURE__*/React.createElement("input", {
      className: "border border-border rounded-md px-2 py-1 w-full bg-background text-foreground",
      placeholder: t('Integrations'),
      value: draft.integrations,
      onChange: e => setDraft({
        ...draft,
        integrations: e.target.value
      })
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("button", {
      className: "px-3 py-1.5 bg-sky-600 text-white rounded-md hover:bg-sky-700",
      onClick: addOrUpdate
    }, editing != null ? t('Update') : t('Save')), /*#__PURE__*/React.createElement("button", {
      className: "ml-2 px-3 py-1.5 rounded-md bg-muted text-muted-foreground hover:bg-muted",
      onClick: () => {
        setEditing(null);
        reset();
        setShowForm(false);
      }
    }, t('Cancel')))), /*#__PURE__*/React.createElement("div", {
      className: "overflow-x-auto"
    }, /*#__PURE__*/React.createElement("table", {
      className: "min-w-full text-sm"
    }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
      className: "border-b border-border"
    }, ["System", "Purpose", "Integrations", ""].map(h => /*#__PURE__*/React.createElement("th", {
      key: h,
      className: "text-left py-2 pr-4 font-medium text-foreground"
    }, h ? translate(h, window.currentLang || 'en') : "")))), /*#__PURE__*/React.createElement("tbody", null, items.length === 0 && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
      className: "py-3 text-muted-foreground",
      colSpan: 4
    }, t('No systems yet. Add the first one above.'))), items.map((s, i) => /*#__PURE__*/React.createElement("tr", {
      key: i,
      className: "border-b border-border last:border-0"
    }, /*#__PURE__*/React.createElement("td", {
      className: "py-2 pr-4 text-foreground"
    }, s.name), /*#__PURE__*/React.createElement("td", {
      className: "py-2 pr-4 text-foreground"
    }, s.purpose), /*#__PURE__*/React.createElement("td", {
      className: "py-2 pr-4 text-foreground"
    }, s.integrations), /*#__PURE__*/React.createElement("td", {
      className: "py-2 pr-4 whitespace-nowrap"
    }, /*#__PURE__*/React.createElement("button", {
      className: "p-1.5 mr-2 rounded-md border border-border bg-card hover:bg-muted",
      onClick: () => edit(i)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "pencil",
      className: "h-4 w-4"
    })), /*#__PURE__*/React.createElement("button", {
      className: "p-1.5 rounded-md border border-border bg-card hover:bg-muted",
      onClick: () => del(i)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "trash",
      className: "h-4 w-4"
    })))))))));
  };
  const SystemsDrawer = ({
    open,
    onClose
  }) => {
    // Track both the count of systems and the currently active definition.  When
    // the drawer is opened, refresh these values by reading the persisted
    // definition-driven state.  This avoids referencing dmaState and
    // activeDefinitionId variables declared in App() which are not visible in
    // this scope.
    const [count, setCount] = React.useState(0);
    const [activeId, setActiveId] = React.useState(() => {
      try {
        const s = typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {};
        return s.activeDefinitionId || 'default';
      } catch {
        return 'default';
      }
    });
    React.useEffect(() => {
      try {
        const s = typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {};
        const id = s.activeDefinitionId || 'default';
        setActiveId(id);
        const bucket = s.systemsByDefinitionId && s.systemsByDefinitionId[id] ? s.systemsByDefinitionId[id] : [];
        setCount((Array.isArray(bucket) ? bucket : []).length);
      } catch {
        setActiveId('default');
        setCount(0);
      }
    }, [open]);
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-50 " + (open ? "" : "pointer-events-none"),
      "aria-hidden": !open
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 bg-black/40 transition-opacity " + (open ? "opacity-100" : "opacity-0"),
      onClick: onClose
    }), /*#__PURE__*/React.createElement("aside", {
      className: "absolute right-0 top-0 h-full w-full sm:w-[540px] bg-white shadow-2xl transition-transform " + (open ? "translate-x-0" : "translate-x-full"),
      role: "dialog",
      "aria-modal": "true"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between px-4 py-3 border-b"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-semibold"
    }, translate('Document systems', window.currentLang || 'en')), /*#__PURE__*/React.createElement("button", {
      onClick: onClose,
      className: "rounded-full p-2 hover:bg-slate-100",
      "aria-label": t("Close")
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      className: "p-4"
    }, /*#__PURE__*/React.createElement(SystemsInventory, {
      onCountChange: setCount,
      activeDefinitionId: activeId
    }))));
  };

  // Helper to answer chatbot queries based on stored data
  function getBotResponse(question) {
    try {
      const text = (question || '').toLowerCase();
      // Check if the user is asking about the purpose of a system.  This should
      // be handled before the general systems listing.  If a system name is
      // mentioned in the question, return its purpose.  If no specific name is
      // mentioned, either return the sole system's purpose or ask the user to
      // clarify.
      if (text.includes('purpose')) {
        let systems = [];
        try {
          var _systemsByDefinitionI;
          systems = ((_systemsByDefinitionI = (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).systemsByDefinitionId) === null || _systemsByDefinitionI === void 0 ? void 0 : _systemsByDefinitionI[(typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default']) || [];
        } catch {}
        if (!systems || systems.length === 0) {
          return 'You have not documented any information systems yet.';
        }
        // Find any systems mentioned in the question
        const matched = systems.filter(s => {
          const n = (s.name || '').toLowerCase();
          return n && text.includes(n);
        });
        if (matched.length > 0) {
          return matched.map(s => {
            const name = s.name || 'Unnamed system';
            const purpose = s.purpose || 'No purpose specified';
            return `${name}: ${purpose}`;
          }).join('\n');
        }
        // If no explicit system names found and only one system exists, return its purpose
        if (systems.length === 1) {
          const s = systems[0];
          const name = s.name || 'Unnamed system';
          const purpose = s.purpose || 'No purpose specified';
          return `${name}: ${purpose}`;
        }
        // Otherwise ask the user to clarify
        const namesList = systems.map(s => s.name || '').filter(Boolean).map(n => '- ' + n).join('\n');
        return 'Please specify which system you want the purpose for. Available systems:\n' + namesList;
      }
      // 1) Available systems
      // Accept synonyms like "system", "systems" as well as "information system(s)".
      if (text.includes('information system') || text.includes('information systems') || text.includes('systems') || text.includes('system')) {
        let items = [];
        try {
          var _systemsByDefinitionI2;
          items = ((_systemsByDefinitionI2 = (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).systemsByDefinitionId) === null || _systemsByDefinitionI2 === void 0 ? void 0 : _systemsByDefinitionI2[(typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default']) || [];
        } catch {}
        if (!items || items.length === 0) {
          return 'You have not documented any information systems yet.';
        }
        const names = items.map(s => s.name || '').filter(Boolean);
        if (names.length === 0) {
          return 'You have not documented any information systems yet.';
        }
        return 'Available systems:\n' + names.map(n => '- ' + n).join('\n');
      }
      // 2) Maturity level queries
      if (text.includes('maturity level') || text.includes('estimated maturity')) {
        const dimMap = {
          'business process': 'Business process',
          'people and culture': 'People and culture',
          'people': 'People and culture',
          'strategy': 'Strategy',
          'digital governance': 'Digital governance',
          'technology': 'Technology',
          'data and analysis': 'Data and analysis',
          'data': 'Data and analysis'
        };
        let target = null;
        Object.keys(dimMap).forEach(key => {
          if (text.includes(key)) target = dimMap[key];
        });
        if (!target) {
          return 'Please specify a dimension (e.g., Business process, Strategy, Technology) in your maturity question.';
        }
        const results = getAssessmentResults();
        if (!results || results.length === 0) {
          return 'No assessment results found. Please answer some assessment questions first.';
        }
        const found = results.find(r => r.label.toLowerCase() === target.toLowerCase());
        if (!found) {
          return `No results found for ${target}.`;
        }
        // Average score and level
        const avgLevel = Math.round(found.score || 0);
        const avg = (found.score || 0).toFixed(2);
        // Lowest (minimum) score and level, if available
        let lowestPart = '';
        if (typeof found.minScore === 'number') {
          const minLevel = Math.round(found.minScore);
          const min = found.minScore.toFixed(2);
          lowestPart = ` Lowest maturity: Level ${minLevel} (min score ${min}).`;
        }
        return `${target} maturity level: Level ${avgLevel} (average score ${avg}).${lowestPart}`;
      }
      // 3) Intervention queries
      if (text.includes('intervention') || text.includes('moving')) {
        const dimMap2 = {
          'business process': 'Business process',
          'people and culture': 'People and culture',
          'strategy': 'Strategy',
          'digital governance': 'Digital governance',
          'technology': 'Technology',
          'data and analysis': 'Data and analysis',
          'data': 'Data and analysis'
        };
        let foundDim = null;
        Object.keys(dimMap2).forEach(key => {
          if (text.includes(key)) foundDim = dimMap2[key];
        });
        if (!foundDim) {
          return 'Please specify a dimension (e.g., Business process, Strategy) for interventions.';
        }
        const match = text.match(/level\s*(\d)\s*(?:to|-|–)\s*(\d)/);
        if (!match) {
          return 'Please specify the transition levels, for example "level 1 to 2".';
        }
        const trans = 'Level ' + match[1] + ' to ' + match[2];
        let rowsData = [];
        try {
          const saved = JSON.parse(localStorage.getItem(getCaseStorageKey('roadmap_rows_v2', (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default', 'roadmap_rows_v2')) || '[]');
          rowsData = saved && saved.length ? saved : DATA;
        } catch {
          rowsData = DATA;
        }
        const matches = rowsData.filter(r => {
          return (r.dimension || '').toLowerCase() === foundDim.toLowerCase() && (r.transition || '') === trans;
        });
        if (!matches || matches.length === 0) {
          return `No interventions found for ${foundDim} transition ${trans}.`;
        }
        const interventions = [];
        matches.forEach(r => {
          (r.interventions || []).forEach(i => {
            if (!interventions.includes(i)) interventions.push(i);
          });
        });
        if (interventions.length === 0) {
          return `No interventions found for ${foundDim} transition ${trans}.`;
        }
        return `Recommended interventions for ${foundDim} (${trans}):\n` + interventions.map(i => '- ' + i).join('\n');
      }
      // 4) Roadmap queries
      if (text.includes('show roadmap')) {
        const dimMap3 = {
          'business process': 'Business process',
          'people and culture': 'People and culture',
          'strategy': 'Strategy',
          'digital governance': 'Digital governance',
          'technology': 'Technology',
          'data and analysis': 'Data and analysis',
          'data': 'Data and analysis'
        };
        let foundDim2 = null;
        Object.keys(dimMap3).forEach(key => {
          if (text.includes(key)) foundDim2 = dimMap3[key];
        });
        if (!foundDim2) {
          return "Please specify a dimension for the roadmap (e.g., 'roadmap for strategy').";
        }
        let rowsData2 = [];
        try {
          const saved = JSON.parse(localStorage.getItem(getCaseStorageKey('roadmap_rows_v2', (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default', 'roadmap_rows_v2')) || '[]');
          rowsData2 = saved && saved.length ? saved : DATA;
        } catch {
          rowsData2 = DATA;
        }
        const matches2 = rowsData2.filter(r => (r.dimension || '').toLowerCase() === foundDim2.toLowerCase());
        if (!matches2 || matches2.length === 0) {
          return `No roadmap entries found for ${foundDim2}.`;
        }
        matches2.sort((a, b) => {
          const idx = t => {
            const i = TRANSITIONS.indexOf(t);
            return i === -1 ? 99 : i;
          };
          return idx(a.transition) - idx(b.transition);
        });
        const lines = matches2.map(r => r.transition + ': ' + r.objective);
        return `${foundDim2} roadmap:\n` + lines.map(l => '- ' + l).join('\n');
      }
      // default response
      // As a last resort, perform a global keyword search across your stored data (systems and roadmap).
      try {
        // Split the query into lowercase tokens and filter out short common words.
        const stopwords = ['what', 'who', 'why', 'how', 'is', 'are', 'the', 'and', 'for', 'with', 'about', 'into', 'could', 'would', 'should', 'have', 'has', 'had', 'you', 'me', 'my', 'your', 'this', 'that', 'these', 'those', 'which', 'their', 'our', 'tell', 'please'];
        const tokens = text.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !stopwords.includes(w));
        // Only attempt search if there are meaningful tokens.
        if (tokens.length > 0) {
          // Helper to test if any token appears in a candidate string
          const hasToken = str => {
            if (!str) return false;
            const low = ('' + str).toLowerCase();
            return tokens.some(tok => low.includes(tok));
          };
          // Collect matches from systems (name, purpose, integrations)
          let systemsRes = [];
          try {
            var _systemsByDefinitionI3;
            const systems = ((_systemsByDefinitionI3 = (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).systemsByDefinitionId) === null || _systemsByDefinitionI3 === void 0 ? void 0 : _systemsByDefinitionI3[(typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default']) || [];
            systems.forEach(sys => {
              const fields = [];
              if (hasToken(sys.name)) fields.push('name');
              if (hasToken(sys.purpose)) fields.push('purpose');
              if (hasToken(sys.integrations)) fields.push('integrations');
              if (fields.length > 0) {
                systemsRes.push(`${sys.name || 'Unnamed system'} (${fields.join(', ')})`);
              }
            });
          } catch {}
          // Collect matches from roadmap rows (objective, interventions, roles, practices, practiceAreas, metrics)
          let rowsData3 = [];
          try {
            const saved = JSON.parse(localStorage.getItem(getCaseStorageKey('roadmap_rows_v2', (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default', 'roadmap_rows_v2')) || '[]');
            rowsData3 = saved && saved.length ? saved : DATA;
          } catch {
            rowsData3 = DATA;
          }
          let roadmapRes = [];
          rowsData3.forEach(r => {
            let fields = [];
            if (hasToken(r.objective)) fields.push('objective');
            // Note: r.interventions, r.roles, r.practices, r.practiceAreas, r.metrics are arrays; join them for search
            const joinArr = arr => Array.isArray(arr) ? arr.join(' | ') : arr || '';
            if (hasToken(joinArr(r.interventions))) fields.push('interventions');
            if (hasToken(joinArr(r.roles))) fields.push('roles');
            if (hasToken(joinArr(r.practices))) fields.push('practices');
            if (hasToken(joinArr(r.practiceAreas))) fields.push('practice areas');
            if (hasToken(joinArr(r.metrics))) fields.push('metrics');
            if (fields.length > 0) {
              roadmapRes.push(`${r.dimension} (${r.transition}): ${r.objective} [${fields.join(', ')}]`);
            }
          });
          // Compose a response if any matches found
          if (systemsRes.length > 0 || roadmapRes.length > 0) {
            let respParts = [];
            if (systemsRes.length > 0) {
              // Use a real newline escape ("\n") so that the assistant displays results on separate lines
              respParts.push('Matching systems:\n' + systemsRes.map(s => '- ' + s).join('\n'));
            }
            if (roadmapRes.length > 0) {
              // Limit to the first 5 matches for brevity
              const displayed = roadmapRes.slice(0, 5);
              const more = roadmapRes.length - displayed.length;
              // Use a real newline escape for roadmap entries as well
              respParts.push('Matching roadmap entries:\n' + displayed.map(s => '- ' + s).join('\n') + (more > 0 ? '\n...and ' + more + ' more' : ''));
            }
            return respParts.join('\n\n');
          }
        }
      } catch (e) {
        // If something goes wrong, fall through to the default answer
      }
      return "I'm sorry, I can answer questions about your information systems, maturity levels, roadmap, and interventions. Please try asking in that scope.";
    } catch (err) {
      console.error(err);
      return 'Sorry, something went wrong while processing your request.';
    }
  }

  // === Assistant (CMM-SF Agent) Drawer ==================================================
  // A chat assistant that lets users query their stored assessment and roadmap data.
  // It slides in from the right similar to the systems drawer and adapts to light/dark themes.
  function AssistantDrawer({
    open,
    onClose
  }) {
    const [messages, setMessages] = React.useState(() => [{
      role: 'bot',
      text: t('Hello! You can ask me about your systems, maturity levels, roadmap and interventions.')
    }]);
    const [input, setInput] = React.useState('');
    const containerRef = React.useRef(null);
    // Reference to a hidden file input used for attachments
    const fileInputRef = React.useRef(null);

    /**
     * Handle selected attachments.  Each selected file will produce a user message
     * showing the file name and a simple bot acknowledgement.  Files are not
     * uploaded anywhere; this feature is purely cosmetic and serves as a note
     * that attachments have been shared.
     */
    const handleFileChange = e => {
      try {
        const files = Array.from(e.target.files || []);
        if (!files || files.length === 0) return;
        setMessages(prev => {
          const msgs = [...prev];
          files.forEach(file => {
            const name = file && file.name ? file.name : t('unnamed file');
            msgs.push({
              role: 'user',
              text: t('Attachment') + ': ' + name
            });
            msgs.push({
              role: 'bot',
              text: 'Received attachment "' + name + '". I cannot open files, but I\'ve noted it.'
            });
          });
          return msgs;
        });
        // reset the file input so the same file can be chosen again
        if (e.target) e.target.value = '';
      } catch {
        // ignore errors silently
      }
    };

    /**
     * Start capturing voice using the Web Speech API.  If the API is unavailable
     * the assistant politely informs the user.  On successful transcription the
     * recognised text is inserted into the input box; users can edit the text
     * before sending as usual.
     */
    const startVoiceInput = () => {
      try {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
          setMessages(prev => [...prev, {
            role: 'bot',
            text: t('Voice input is not supported in this browser.')
          }]);
          return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = event => {
          try {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
          } catch {}
        };
        recognition.onerror = event => {
          setMessages(prev => [...prev, {
            role: 'bot',
            text: 'Voice input error: ' + (event && event.error ? event.error : 'unknown error')
          }]);
        };
        recognition.start();
      } catch {
        setMessages(prev => [...prev, {
          role: 'bot',
          text: t('Voice input failed to start.')
        }]);
      }
    };
    // Scroll to bottom when messages change
    React.useEffect(() => {
      try {
        const el = containerRef.current;
        if (el) {
          el.scrollTop = el.scrollHeight;
        }
      } catch {}
    }, [messages]);
    const sendMessage = async () => {
      const q = input.trim();
      if (!q) return;
      const userMsg = {
        role: 'user',
        text: q
      };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      try {
        const state = localStorage.getItem('dma_state_v2') || '{}';
        const answer = await generateDmaText({ data: { mode: 'chat', language: window.currentLang === 'nl' ? 'nl' : 'en', question: q, context: state } });
        setMessages(prev => [...prev, { role: 'bot', text: answer.text }]);
      } catch {
        setMessages(prev => [...prev, { role: 'bot', text: getBotResponse(q) }]);
      }
    };
    const onKey = e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    };
    // Detect whether the app is in dark mode by checking for the `dark` class on the root element.
    // When the user toggles themes the state will update via a re-render of the parent component,
    // so recomputing here is sufficient for responsive theming.
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    // Precompute class strings for the assistant panel, header, message container and bottom input bar.
    const panelClasses = 'absolute right-0 top-0 h-full w-full sm:w-[480px] flex flex-col shadow-2xl transition-transform ' + (isDark ? 'bg-gray-900 text-gray-100 border-gray-700' : 'bg-white text-gray-900 border-gray-200') + ' ' + (open ? 'translate-x-0' : 'translate-x-full');
    const headerClasses = 'flex items-center justify-between px-4 py-3 border-b ' + (isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white');
    const containerClasses = 'flex-1 overflow-y-auto p-4 space-y-2 ' + (isDark ? 'bg-gray-900' : 'bg-white');
    const bottomClasses = 'p-4 border-t flex items-center gap-2 ' + (isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-white');
    const userBubbleCls = isDark ? 'bg-blue-500 text-white' : 'bg-blue-600 text-white';
    const botBubbleCls = isDark ? 'bg-gray-800 text-gray-200' : 'bg-gray-100 text-gray-900';
    return /*#__PURE__*/React.createElement("div", {
      className: 'fixed inset-0 z-50 ' + (open ? '' : 'pointer-events-none'),
      "aria-hidden": !open
    }, /*#__PURE__*/React.createElement("div", {
      className: 'absolute inset-0 bg-black/40 transition-opacity ' + (open ? 'opacity-100' : 'opacity-0'),
      onClick: onClose
    }), /*#__PURE__*/React.createElement("aside", {
      className: panelClasses,
      role: "dialog",
      "aria-modal": "true"
    }, /*#__PURE__*/React.createElement("div", {
      className: headerClasses
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-semibold"
    }, "CMM-SF Agent"), /*#__PURE__*/React.createElement("button", {
      onClick: onClose,
      className: 'rounded-full p-2 ' + (isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'),
      "aria-label": t("Close")
    }, "✕")), /*#__PURE__*/React.createElement("div", {
      ref: containerRef,
      className: containerClasses
    }, messages.map((m, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: m.role === 'user' ? 'self-end flex max-w-[80%] justify-end' : 'self-start flex max-w-[80%]'
    }, /*#__PURE__*/React.createElement("div", {
      className: (m.role === 'user' ? userBubbleCls : botBubbleCls) + ' rounded-xl px-3 py-2 whitespace-pre-line'
    }, m.text)))), /*#__PURE__*/React.createElement("div", {
      className: bottomClasses
    }, /*#__PURE__*/React.createElement("input", {
      type: "file",
      ref: fileInputRef,
      multiple: true,
      onChange: handleFileChange,
      className: "hidden"
    }), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        try {
          fileInputRef.current && fileInputRef.current.click();
        } catch {}
      },
      className: "p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800",
      "aria-label": t("Attach file")
    }, /*#__PURE__*/React.createElement("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      fill: "none",
      viewBox: "0 0 24 24",
      strokeWidth: "1.5",
      stroke: "currentColor",
      className: "w-5 h-5"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M18.75 2.25a4.5 4.5 0 00-6.364 0L3.75 10.886a4.5 4.5 0 106.364 6.364l9-9a3 3 0 10-4.243-4.243l-8.25 8.25"
    }))), /*#__PURE__*/React.createElement("button", {
      onClick: startVoiceInput,
      className: "p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800",
      "aria-label": t("Voice input")
    }, /*#__PURE__*/React.createElement("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      fill: "none",
      viewBox: "0 0 24 24",
      strokeWidth: "1.5",
      stroke: "currentColor",
      className: "w-5 h-5"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M12 1.5a3 3 0 013 3v6a3 3 0 11-6 0v-6a3 3 0 013-3z"
    }), /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M19.5 10.5a7.5 7.5 0 01-15 0"
    }), /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M12 21v-3"
    }), /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M8.25 21h7.5"
    }))), /*#__PURE__*/React.createElement("textarea", {
      className: "flex-1 resize-none border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 h-9",
      rows: 1,
      placeholder: t('Type your question...'),
      value: input,
      onChange: e => setInput(e.target.value),
      onKeyDown: onKey
    }), /*#__PURE__*/React.createElement("button", {
      onClick: sendMessage,
      className: "px-3 py-1.5 rounded-md bg-blue-600 dark:bg-blue-500 text-white hover:bg-blue-700 dark:hover:bg-blue-600"
    }, t('Send')))));
  }
  // Expose the assistant drawer globally so that it can be referenced across modules.
  try {
    window.AssistantDrawer = AssistantDrawer;
  } catch (e) {
    // Safe-guard for environments without a global window (SSR etc.)
  }
  // === End Assistant Drawer ===========================================================
  // === End Systems Inventory =======================================================

  const orgRef = React.useRef(null);
  const assessorRef = React.useRef(null);
  const [metaError, setMetaError] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState('');
  const [reportLoading, setReportLoading] = React.useState(false);
  const firstCardRef = React.useRef(null);
  const startAssessment = () => {
    const meta = resp && resp._meta ? resp._meta : {};
    if (!meta.org || !meta.org.trim() || !meta.assessor || !meta.assessor.trim()) {
      setMetaError(true);
      notify(t('Organisation and Assessor are required to start the assessment.'));
      try {
        if (!meta.org || !meta.org.trim()) {
          var _orgRef$current;
          (_orgRef$current = orgRef.current) === null || _orgRef$current === void 0 || _orgRef$current.focus();
        } else {
          var _assessorRef$current;
          (_assessorRef$current = assessorRef.current) === null || _assessorRef$current === void 0 || _assessorRef$current.focus();
        }
      } catch {}
      return;
    }
    // Mark the assessment as started and set the active dimension
    const startedAt = meta.startedAt || new Date().toISOString();
    const nextResp = { ...resp, _meta: { ...meta, startedAt } };
    setResp(nextResp);
    if (companyEditingId === null || companyEditingId === undefined) {
      const id = Date.now();
      setCompanyEditingId(id);
      setCompanies(prev => [...prev, { id, savedAt: id, status: 'draft', meta: nextResp._meta, resp: nextResp }]);
    }
    setAssessmentStarted(true);
    // set to the first dimension defined in the list
    setActiveDim(dimensions[0].id);
    try {
      const el = firstCardRef.current;
      if (el) {
        el.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
        el.focus({
          preventScroll: true
        });
      }
    } catch {}
  };
  // Define all assessment dimensions for the active definition and always append
  // a dedicated, non-assessment "Assessment Results" tab at the end.
  // Imported definitions normally do not carry a results dimension, so never treat
  // the last real dimension as the results tab.
  const assessmentDimensions = useMemo(() => {
    const source = activeDefinition && Array.isArray(activeDefinition.dimensions) ? activeDefinition.dimensions : DEFAULT_DEFINITION.dimensions;
    return source.filter(d => d && d.id !== 'assessment_results' && d.id !== 'results');
  }, [activeDefinition]);
  // Shadow RESULTS_MODEL inside this component so the rest of the code remains unchanged.
  const RESULTS_MODEL = useMemo(() => ({
    id: 'assessment_results',
    label: 'Assessment Results',
    criteria: []
  }), []);
  const dimensions = useMemo(() => [...assessmentDimensions, RESULTS_MODEL], [assessmentDimensions, RESULTS_MODEL]);
  const key = getCaseStorageKey('assessment_all_v1', activeDefinitionId, 'assessment_all_v1');
  const [resp, setResp] = React.useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? JSON.parse(s) : {};
    } catch {
      return {};
    }
  });
  const [definitionUpdatedNotice, setDefinitionUpdatedNotice] = React.useState(false);
  const reportText = resp._meta?.reportText || '';
  const setReportText = text => setResp(previous => ({ ...previous, _meta: { ...(previous._meta || {}), reportText: text } }));
  React.useEffect(() => {
    try {
      const filtered = filterRespToDefinition(resp, activeDefinition);
      setDefinitionUpdatedNotice(JSON.stringify(filtered) !== JSON.stringify(resp));
    } catch {
      setDefinitionUpdatedNotice(false);
    }
  }, [activeDefinitionId, activeDefinition, resp]);

  // Persist assessment responses
  React.useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(resp));
      setSaveStatus(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch {}
    ;
  }, [resp]);

  const exportRawAnswers = format => {
    const rows = [];
    assessmentDimensions.forEach(d => (d.criteria || []).forEach(c => (c.options || []).forEach(option => (option.bullets || []).forEach((statement, index) => {
      const answer = resp[d.id] && resp[d.id][c.id] || {};
      rows.push({ [t('Dimension')]: t(d.label), [t('Criterion')]: t(c.label), [t('Level')]: option.value, [t('Statement')]: t(statement), [t('Checked')]: answer.checks && answer.checks[option.value] && answer.checks[option.value][index] ? t('Yes') : t('No'), [t('Uncertain')]: answer.uncertain ? t('Yes') : t('No'), [t('Note')]: answer.note || '' });
    }))));
    const sheet = window.XLSX.utils.json_to_sheet(rows);
    if (format === 'csv') return downloadBlob('assessment-antwoorden.csv', 'text/csv;charset=utf-8', window.XLSX.utils.sheet_to_csv(sheet));
    const workbook = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(workbook, sheet, t('Raw answers'));
    window.XLSX.writeFile(workbook, 'assessment-antwoorden.xlsx');
  };
  const generateReport = async () => {
    setReportLoading(true);
    try {
      const lang = window.currentLang === 'nl' ? 'nl' : 'en';
      const { model } = buildAssessmentReport(resp._meta || {}, { companyId: companyEditingId, response: resp, reportText: '' }, activeDefinition, activeDefinitionId);
      const context = reportContextForAI(model, 59000);
      const result = await generateDmaText({ data: { mode: 'report', language: lang, context } });
      setReportText(result.sections ? sectionsToText(result.sections, model, lang === 'nl') : (result.text || ''));
    } catch (err) {
      console.error('Report generation failed', err);
      notify(t('Unable to generate the report. Please try again.'));
    } finally {
      setReportLoading(false);
    }
  };

  // Track which dimension's sub-dimension results dialog is open. When null, no dialog is shown.
  const [viewDim, setViewDim] = React.useState(null);

  // Track which dimension tab is active
  const [activeDim, setActiveDim] = React.useState(() => {
    try {
      // if there are stored responses, pick the first dimension with data, else default to first
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        for (const d of dimensions) {
          if (parsed[d.id] && Object.values(parsed[d.id] || {}).some(v => v && v.value)) {
            return d.id;
          }
        }
      }
    } catch {}
    return dimensions[0].id;
  });

  // Determine if the assessment has started by checking for any answered criteria across dimensions
  const [assessmentStarted, setAssessmentStarted] = React.useState(() => {
    try {
      return Boolean(resp && resp._meta && resp._meta.startedAt) || Object.keys(resp || {}).some(k => k !== '_meta' && resp[k] && Object.values(resp[k] || {}).some(v => v && v.value));
    } catch {
      return false;
    }
  });

  // Derive active dimension object
  const activeDimension = dimensions.find(d => d.id === activeDim) || dimensions[0];
  // Compute answered, total and score for active dimension
  const answered = activeDimension.criteria.filter(c => {
    var _resp$activeDimension;
    return (_resp$activeDimension = resp[activeDimension.id]) === null || _resp$activeDimension === void 0 || (_resp$activeDimension = _resp$activeDimension[c.id]) === null || _resp$activeDimension === void 0 ? void 0 : _resp$activeDimension.value;
  }).length;
  const total = activeDimension.criteria.length;
  const score = answered ? (() => {
    const vals = activeDimension.criteria.map(c => {
      var _resp$activeDimension2;
      return (_resp$activeDimension2 = resp[activeDimension.id]) === null || _resp$activeDimension2 === void 0 || (_resp$activeDimension2 = _resp$activeDimension2[c.id]) === null || _resp$activeDimension2 === void 0 ? void 0 : _resp$activeDimension2.value;
    }).filter(v => typeof v === 'number' && v > 0);
    return vals.length ? Math.min(...vals) : 0;
  })() : 0;

  // Determine if any criteria across all dimensions have been answered
  const anyAnswered = useMemo(() => {
    try {
      return dimensions.some(d => d.criteria.some(c => {
        var _resp$d$id;
        return (_resp$d$id = resp[d.id]) === null || _resp$d$id === void 0 || (_resp$d$id = _resp$d$id[c.id]) === null || _resp$d$id === void 0 ? void 0 : _resp$d$id.value;
      }));
    } catch {
      return false;
    }
  }, [resp]);

  // Build a summary of answered criteria and maturity score per dimension (excluding the results tab)
  const summaries = useMemo(() => {
    return dimensions.filter(d => d.criteria && d.criteria.length > 0).map(d => {
      const ans = d.criteria.filter(c => {
        var _resp$d$id2;
        return (_resp$d$id2 = resp[d.id]) === null || _resp$d$id2 === void 0 || (_resp$d$id2 = _resp$d$id2[c.id]) === null || _resp$d$id2 === void 0 ? void 0 : _resp$d$id2.value;
      }).length;
      const tot = d.criteria.length;
      const sc = ans ? (() => {
        const vals = d.criteria.map(c => {
          var _resp$d$id3;
          return (_resp$d$id3 = resp[d.id]) === null || _resp$d$id3 === void 0 || (_resp$d$id3 = _resp$d$id3[c.id]) === null || _resp$d$id3 === void 0 ? void 0 : _resp$d$id3.value;
        }).filter(v => typeof v === 'number' && v > 0);
        return vals.length ? Math.min(...vals) : 0;
      })() : 0;
      return {
        id: d.id,
        label: d.label,
        answered: ans,
        total: tot,
        score: sc
      };
    });
  }, [resp]);
  // Compute overall average maturity across all answered criteria
  const overallStats = useMemo(() => {
    let minVal = Infinity;
    let sumAnswered = 0;
    dimensions.forEach(d => {
      var _d$criteria;
      return (_d$criteria = d.criteria) === null || _d$criteria === void 0 ? void 0 : _d$criteria.forEach(c => {
        var _resp$d$id4;
        const v = (_resp$d$id4 = resp[d.id]) === null || _resp$d$id4 === void 0 || (_resp$d$id4 = _resp$d$id4[c.id]) === null || _resp$d$id4 === void 0 ? void 0 : _resp$d$id4.value;
        if (typeof v === 'number' && v > 0) {
          sumAnswered++;
          if (v < minVal) minVal = v;
        }
      });
    });
    const scoreMin = isFinite(minVal) ? minVal : 0;
    return {
      score: scoreMin,
      answered: sumAnswered
    };
  }, [resp]);

  // Compute overall progress (proportion of answered criteria across all dimensions except the results tab).
  // We sum the number of criteria across all dimension models (excluding RESULTS_MODEL) to get
  // the total count, then count how many have been answered with a numeric value > 0.  This
  // metric drives the thin progress bar shown at the top of the assessment page and is
  // independent of maturity levels.
  const totalCriteriaCount = useMemo(() => {
    return dimensions.filter(d => d.id !== RESULTS_MODEL.id).reduce((sum, d) => sum + (d.criteria ? d.criteria.length : 0), 0);
  }, [dimensions, RESULTS_MODEL.id]);
  const answeredCountOverall = useMemo(() => {
    return dimensions.filter(d => d.id !== RESULTS_MODEL.id).reduce((sum, d) => {
      return sum + (d.criteria ? d.criteria.filter(c => {
        var _resp$d$id5;
        return (_resp$d$id5 = resp[d.id]) === null || _resp$d$id5 === void 0 || (_resp$d$id5 = _resp$d$id5[c.id]) === null || _resp$d$id5 === void 0 ? void 0 : _resp$d$id5.value;
      }).length : 0);
    }, 0);
  }, [resp, dimensions, RESULTS_MODEL.id]);
  const overallProgress = totalCriteriaCount > 0 ? answeredCountOverall / totalCriteriaCount : 0;

  // Keep every started assessment resumable. The browser copy is only a cache;
  // setCompanies persists the same draft in the signed-in user's private state.
  React.useEffect(() => {
    if (!assessmentStarted || companyEditingId === null || companyEditingId === undefined) return;
    const timestamp = Date.now();
    setCompanies(prev => prev.map(company => company.id === companyEditingId ? {
      ...company,
      savedAt: timestamp,
      status: overallProgress >= 1 ? 'completed' : 'draft',
      meta: { ...(resp._meta || {}) },
      resp: JSON.parse(JSON.stringify(resp))
    } : company));
  }, [resp, assessmentStarted, companyEditingId, overallProgress, setCompanies]);

  // The dimension currently being viewed in the sub‑dimension results dialog.  When
  // viewDim is null there is no dialog displayed.  UseMemo here ensures
  // the lookup only occurs when viewDim changes.
  const viewDimension = useMemo(() => {
    return dimensions.find(d => d.id === viewDim) || null;
  }, [viewDim]);

  // Save the current assessment results as a company entry.  This will push
  // an object containing the meta data and responses into the global
  // companies list maintained by the App component.  Requires that at
  // minimum the Organisation and Assessor fields are filled in.
  const saveCompany = () => {
    const meta = resp && resp._meta || {};
    if (!meta.org || !meta.org.trim() || !meta.assessor || !meta.assessor.trim()) {
      notify(t('Organisation and Assessor are required to save.'));
      setMetaError(true);
      return;
    }
    try {
      const timestamp = Date.now();
      const clonedResp = JSON.parse(JSON.stringify(resp));
      // If companyEditingId is set, update the existing company entry.  Otherwise
      // append a new entry.  When updating we also update the savedAt
      // timestamp to reflect the most recent save time.
      const confirmSaved = () => setTimeout(() => {
        const raw = localStorage.getItem(DMA_STATE_KEY_V2);
        if (!raw) return;
        persistStateValue(DMA_STATE_KEY_V2, raw).catch(() => notify(t('Saving to your account failed. Check your connection and try again.')));
      }, 50);
      if (companyEditingId !== null && companyEditingId !== undefined) {
        const updated = companies.some(c => c && c.id === companyEditingId);
        setCompanies(prev => prev.map(c => {
          if (c.id === companyEditingId) {
            return {
              ...c,
              meta: {
                ...meta
              },
              resp: clonedResp,
              savedAt: timestamp
            };
          }
          return c;
        }));
        confirmSaved();
        if (updated) {
          notify(t('Company updated'));
        } else {
          // Fall back to saving a new company if the id was not found
          const newCompany = {
            id: timestamp,
            savedAt: timestamp,
            meta: {
              ...meta
            },
            resp: clonedResp
          };
          setCompanies(prev => [...prev, newCompany]);
          notify(t('Company saved'));
          // Update the company editing id to the newly created entry
          setCompanyEditingId(newCompany.id);
        }
      } else {
        // No company is currently being edited – create a new company entry
        const newCompany = {
          id: timestamp,
          savedAt: timestamp,
          meta: {
            ...meta
          },
          resp: clonedResp
        };
        setCompanies(prev => [...prev, newCompany]);
        confirmSaved();
        notify(t('Company saved'));
        // Assign the newly created id so that subsequent saves update
        setCompanyEditingId(newCompany.id);
      }
    } catch {
      notify(t('Failed to save company'));
    }
  };

  // Predefine the meta card and assessment card to improve readability and avoid JSX nesting issues
  const metaCard = /*#__PURE__*/React.createElement("section", {
    className: "dma-setup-panel"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement("h2", { className: "text-2xl font-bold" }, t('Assessment setup')), /*#__PURE__*/React.createElement("p", { className: "mt-2 text-sm text-muted-foreground" }, t('Enter the organisation and assessor details once. You can change them by starting a new assessment.'))), /*#__PURE__*/React.createElement("div", {
    className: "mb-5 flex flex-wrap items-center justify-between gap-3"
  }, null, saveStatus && /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-semibold text-muted-foreground",
    role: "status"
  }, `${t('Saved at')} ${saveStatus}`)), /*#__PURE__*/React.createElement("div", { className: "mb-5 max-w-md" }, /*#__PURE__*/React.createElement("p", { className: "text-sm text-muted-foreground" }, `${t('Assessment model')}: `, /*#__PURE__*/React.createElement("strong", null, (models.find(m => m.id === activeDefinitionId) || {}).name || activeDefinitionId), !assessmentStarted && !anyAnswered && models.length > 1 ? /*#__PURE__*/React.createElement("span", { className: "block text-xs mt-1" }, t('Another model can be chosen under Settings.')) : null)), /*#__PURE__*/React.createElement("div", {
    className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Organisation'), " ", /*#__PURE__*/React.createElement("span", {
    className: "text-destructive"
  }, "*")), /*#__PURE__*/React.createElement(Input, {
    placeholder: t('e.g., an agrifood company or growers’ cooperative'),
    "aria-label": t('Organisation'),
    ref: orgRef,
    value: ((_resp$_meta = resp._meta) === null || _resp$_meta === void 0 ? void 0 : _resp$_meta.org) || "",
    onChange: e => {
      setMetaError(false);
      setResp(prev => ({
        ...prev,
        _meta: {
          ...(prev._meta || {}),
          org: e.target.value
        }
      }));
    },
    className: cn(metaError && (!((_resp$_meta2 = resp._meta) !== null && _resp$_meta2 !== void 0 && _resp$_meta2.org) || !((_resp$_meta3 = resp._meta) !== null && _resp$_meta3 !== void 0 && _resp$_meta3.org.trim())) && "ring-2 ring-offset-2 ring-red-500")
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Assessor'), " ", /*#__PURE__*/React.createElement("span", {
    className: "text-destructive"
  }, "*")), /*#__PURE__*/React.createElement(Input, {
    placeholder: t('e.g., Joep Tummers'),
    "aria-label": t('Assessor'),
    ref: assessorRef,
    value: ((_resp$_meta4 = resp._meta) === null || _resp$_meta4 === void 0 ? void 0 : _resp$_meta4.assessor) || "",
    onChange: e => {
      setMetaError(false);
      setResp(prev => ({
        ...prev,
        _meta: {
          ...(prev._meta || {}),
          assessor: e.target.value
        }
      }));
    },
    className: cn(metaError && (!((_resp$_meta5 = resp._meta) !== null && _resp$_meta5 !== void 0 && _resp$_meta5.assessor) || !((_resp$_meta6 = resp._meta) !== null && _resp$_meta6 !== void 0 && _resp$_meta6.assessor.trim())) && "ring-2 ring-offset-2 ring-red-500")
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Assessor role / position')), /*#__PURE__*/React.createElement(Input, {
    placeholder: t('e.g., Researcher or digitalisation advisor'),
    "aria-label": t('Assessor role / position'),
    value: ((_resp$_meta7 = resp._meta) === null || _resp$_meta7 === void 0 ? void 0 : _resp$_meta7.role) || "",
    onChange: e => {
      setMetaError(false);
      setResp(prev => ({
        ...prev,
        _meta: {
          ...(prev._meta || {}),
          role: e.target.value
        }
      }));
    }
  }))), !anyAnswered && !assessmentStarted && /*#__PURE__*/React.createElement("div", {
    className: "mt-6 flex justify-end"
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "sky",
    onClick: startAssessment
  }, t('Start Assessment'))));
  const assessCard = /*#__PURE__*/React.createElement("section", {
    className: "rounded-2xl bg-card text-card-foreground p-6 shadow border border-border w-full mt-8"
  }, activeDimension.id === RESULTS_MODEL.id ? /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-3 mb-4"
  }, /*#__PURE__*/React.createElement(Badge, {
    className: "bg-secondary"
  }, translate(activeDimension.label, typeof window !== 'undefined' && window.currentLang || 'en')), overallStats.answered > 0 && /*#__PURE__*/React.createElement("div", {
    className: "ml-auto text-sm"
  }, t('Estimated maturity'), ": ", /*#__PURE__*/React.createElement("span", {
    className: "font-semibold"
  }, t('Level'), " ", overallStats.score.toFixed(1)))) : /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-3 mb-4"
  }, /*#__PURE__*/React.createElement(Badge, {
    className: "bg-secondary"
  }, translate(activeDimension.label, typeof window !== 'undefined' && window.currentLang || 'en')), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-muted-foreground"
  }, answered, "/", total, " ", translate('criteria answered', typeof window !== 'undefined' && window.currentLang || 'en')), answered > 0 && /*#__PURE__*/React.createElement("div", {
    className: "ml-auto text-sm"
  }, t('Estimated maturity'), ": ", /*#__PURE__*/React.createElement("span", {
    className: "font-semibold"
  }, t('Level'), " ", score.toFixed(1)))), activeDimension.id !== RESULTS_MODEL.id && /*#__PURE__*/React.createElement("div", {
    className: "mb-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full bg-muted rounded-full h-[2px]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-emerald-600 h-[2px] rounded-full transition-all",
    style: {
      width: `${Math.min(100, Math.round((total > 0 ? answered / total : 0) * 100))}%`
    }
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-muted-foreground"
  }, Math.round((total > 0 ? answered / total : 0) * 100), "%"))), /*#__PURE__*/React.createElement("div", {
    className: "flex mb-4 border-b border-border overflow-x-auto"
  }, dimensions.map(d => {
    const dAnswered = d.criteria.filter(c => {
      var _resp$d$id6;
      return (_resp$d$id6 = resp[d.id]) === null || _resp$d$id6 === void 0 || (_resp$d$id6 = _resp$d$id6[c.id]) === null || _resp$d$id6 === void 0 ? void 0 : _resp$d$id6.value;
    }).length;
    const dTotal = d.criteria.length;
    const isResultsTab = d.id === RESULTS_MODEL.id;
    // Determine classes for the tab: highlight the Assessment Results tab with green text
    const baseClasses = "px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap";
    let tabClasses;
    if (activeDim === d.id) {
      // Active tab
      tabClasses = isResultsTab ? 'border-b-2 border-primary text-green-600' : 'border-b-2 border-primary text-foreground';
    } else {
      // Inactive tab
      tabClasses = isResultsTab ? 'text-green-600 hover:text-green-500' : 'text-muted-foreground hover:text-foreground';
    }
    return /*#__PURE__*/React.createElement("button", {
      key: d.id,
      onClick: () => setActiveDim(d.id),
      className: cn(baseClasses, tabClasses)
    }, /*#__PURE__*/React.createElement("span", {
      title: d.tooltip ? t(d.tooltip) : d.criteria && d.criteria.length ? d.criteria.map(c => c.tooltip || c.question).join(' ') : ''
    }, t(d.label)), /*#__PURE__*/React.createElement("span", {
      className: "ml-2 text-xs text-muted-foreground"
    }, isResultsTab ? summaries.reduce((a, s) => a + s.answered, 0) : dAnswered, "/", isResultsTab ? summaries.reduce((a, s) => a + s.total, 0) : dTotal));
  })), activeDimension.id === RESULTS_MODEL.id ? /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end mb-2"
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "sky",
    onClick: saveCompany
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    className: "h-4 w-4"
  }), " ", t('Save company')), /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => exportRawAnswers('xlsx')
  }, "Excel"), /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => exportRawAnswers('csv')
  }, "CSV"), /*#__PURE__*/React.createElement(Button, {
    onClick: generateReport,
    disabled: reportLoading
  }, reportLoading ? t('Generating…') : t('Generate report')), /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => exportToPDF(resp._meta || {}, [], { companyId: companyEditingId, response: resp, reportText }, activeDefinition, activeDefinitionId)
  }, /*#__PURE__*/React.createElement(Icon, { name: "download", className: "h-4 w-4" }), " PDF"), /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => exportToWord(resp._meta || {}, [], { companyId: companyEditingId, response: resp, reportText }, activeDefinition, activeDefinitionId)
  }, /*#__PURE__*/React.createElement(Icon, { name: "download", className: "h-4 w-4" }), " Word")), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-muted-foreground"
  }, t('The report always contains the scores and radar charts. Generate report adds AI-written text, which you can edit below before downloading.')), reportText && /*#__PURE__*/React.createElement("div", {
    className: "rounded-lg border border-border bg-muted/30 p-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-2 font-semibold"
  }, t('Editable AI report')), /*#__PURE__*/React.createElement("p", {
    className: "mb-2 text-xs text-muted-foreground"
  }, t('Keep the lines starting with ## and ###: they place each text in the right section of the report.')), /*#__PURE__*/React.createElement(TextArea, {
    rows: 18,
    value: reportText,
    onChange: e => setReportText(e.target.value)
  })), /*#__PURE__*/React.createElement(ResultsRadars, { dimensions, resp, t }), summaries.map(item => /*#__PURE__*/React.createElement("div", {
    key: item.id,
    className: "p-3 border border-border rounded-md"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-medium"
  }, t(item.label)), /*#__PURE__*/React.createElement("div", {
    className: "ml-auto flex flex-col items-center gap-1"
  }, /*#__PURE__*/React.createElement("button", {
    className: "inline-flex items-center justify-center rounded-md p-2 hover:bg-accent focus-ring",
    title: t('View dimension roadmap overview'),
    "aria-label": t('View dimension roadmap overview'),
    onClick: () => {
      if (!item || item.answered < item.total) {
        alert(t('Not all criteria are assessed'));
        return;
      }
      // Map assessment labels to roadmap data labels
      const dimensionMap = {
        'People and culture': 'People and culture',
        'Data and analysis': 'Data and analysis',
        'Business process': 'Business process',
        'Digital Governance': 'Digital governance',
        'Technology': 'Technology',
        'Strategy': 'Strategy'
      };
      const dimension = dimensionMap[item.label] || item.label;

      // Dimension overview: keep the selected dimension, but clear sub-dimension,
      // maturity level and transition filters so all roadmap rows for the dimension are shown.
      setFilters({
        dimension,
        subDimension: "",
        level: "",
        transition: "",
        practiceAreas: []
      });

      // Navigate to roadmap
      setScreen("roadmap");

      // Trigger auto-search after navigation
      setTimeout(() => {
        localStorage.setItem('autoSearchFromAssessment', 'true');
      }, 100);
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chart",
    className: "h-5 w-5 text-sky-600"
  })), /*#__PURE__*/React.createElement("button", {
    className: "inline-flex items-center justify-center rounded-md p-2 hover:bg-accent focus-ring",
    title: t('View sub-dimension results'),
    onClick: () => {
      // Set the dimension ID to show the sub-dimension results dialog
      setViewDim(item.id);
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "eye",
    className: "h-5 w-5 text-sky-600"
  })))), /*#__PURE__*/React.createElement("div", {
    className: "mt-1 text-sm"
  }, t('Estimated maturity'), ": ", /*#__PURE__*/React.createElement("span", {
    className: "font-semibold"
  }, t('Level'), " ", item.score.toFixed(1)))))) : /*#__PURE__*/React.createElement("div", {
    className: "grid gap-4"
  }, activeDimension.criteria.map((c, idx) => {
    var _resp$activeDimension3, _resp$activeDimension4, _resp$activeDimension5;
    return /*#__PURE__*/React.createElement("div", {
      key: c.id,
      ref: idx === 0 ? firstCardRef : null,
      tabIndex: -1,
      className: "outline-none"
    }, /*#__PURE__*/React.createElement(AssessmentCard, {
      criterion: c,
      value: ((_resp$activeDimension3 = resp[activeDimension.id]) === null || _resp$activeDimension3 === void 0 || (_resp$activeDimension3 = _resp$activeDimension3[c.id]) === null || _resp$activeDimension3 === void 0 ? void 0 : _resp$activeDimension3.value) || 0
      /* onChange retained for compatibility; value is updated via onCheckedChange */,
      onChange: v => setResp(prev => {
        var _prev$activeDimension;
        return {
          ...prev,
          [activeDimension.id]: {
            ...(prev[activeDimension.id] || {}),
            [c.id]: {
              ...(((_prev$activeDimension = prev[activeDimension.id]) === null || _prev$activeDimension === void 0 ? void 0 : _prev$activeDimension[c.id]) || {}),
              value: v
            }
          }
        };
      }),
      checkedMap: ((_resp$activeDimension4 = resp[activeDimension.id]) === null || _resp$activeDimension4 === void 0 || (_resp$activeDimension4 = _resp$activeDimension4[c.id]) === null || _resp$activeDimension4 === void 0 ? void 0 : _resp$activeDimension4.checks) || {},
      assessmentMode: 'full',
      uncertain: ((_resp$activeDimension5 = resp[activeDimension.id]) === null || _resp$activeDimension5 === void 0 || (_resp$activeDimension5 = _resp$activeDimension5[c.id]) === null || _resp$activeDimension5 === void 0 ? void 0 : _resp$activeDimension5.uncertain) || false,
      onUncertainChange: uncertain => setResp(prev => ({ ...prev, [activeDimension.id]: { ...(prev[activeDimension.id] || {}), [c.id]: { ...((prev[activeDimension.id] && prev[activeDimension.id][c.id]) || {}), uncertain } } })),
      onCheckedChange: (levelValue, idx, checked) => {
        // Toggle this level only; retain all prior levels for cumulative AT-04 scoring.
        setResp(prev => {
          var _c$options$find;
          const dimId = activeDimension.id;
          const critId = c.id;
          const critRes = prev[dimId] && prev[dimId][critId] || {};
          const existingChecks = critRes.checks || {};

          // Keep all levels: higher levels depend on complete previous levels.
          let nextChecks = { ...existingChecks };

          // Determine current array for this level; ensure it matches
          // the number of bullets for this level. Compare values as
          // strings so definition option values work whether they were
          // authored as numbers or strings.
          const optionForLevel = c.options.find(o => String(o.value) === String(levelValue));
          const numBullets = ((_c$options$find = optionForLevel) === null || _c$options$find === void 0 || (_c$options$find = _c$options$find.bullets) === null || _c$options$find === void 0 ? void 0 : _c$options$find.length) || 0;
          const currentArr = Array.from({
            length: numBullets
          }, (_, i) => {
            return existingChecks[levelValue] ? !!existingChecks[levelValue][i] : false;
          });
          if (idx === null) currentArr.fill(checked);
          else currentArr[idx] = checked;
          nextChecks[levelValue] = currentArr;

          // Remove any level that now has no selected statements.
          Object.keys(nextChecks).forEach(lv => {
            if (!Array.isArray(nextChecks[lv]) || !nextChecks[lv].some(Boolean)) {
              delete nextChecks[lv];
            }
          });

          const sortedOptions = [...c.options].sort((a, b) => Number(a.value) - Number(b.value));
          const achieved = achievedLevelIndex(sortedOptions, nextChecks);
          const newVal = achieved >= 0 ? Number(sortedOptions[achieved].value) || 0 : 0;

          return {
            ...prev,
            [dimId]: {
              ...(prev[dimId] || {}),
              [critId]: {
                ...(critRes || {}),
                checks: nextChecks,
                value: newVal
              }
            }
          };
        });
      },
      note: ((_resp$activeDimension5 = resp[activeDimension.id]) === null || _resp$activeDimension5 === void 0 || (_resp$activeDimension5 = _resp$activeDimension5[c.id]) === null || _resp$activeDimension5 === void 0 ? void 0 : _resp$activeDimension5.note) || "",
      onNoteChange: t => setResp(prev => {
        var _prev$activeDimension2;
        return {
          ...prev,
          [activeDimension.id]: {
            ...(prev[activeDimension.id] || {}),
            [c.id]: {
              ...(((_prev$activeDimension2 = prev[activeDimension.id]) === null || _prev$activeDimension2 === void 0 ? void 0 : _prev$activeDimension2[c.id]) || {}),
              note: t
            }
          }
        };
      })
    }));
  })), /*#__PURE__*/React.createElement("div", {
    className: "mt-6 flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-muted-foreground"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, activeDimension.id !== dimensions[0].id && /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => setActiveDim(dimensions[Math.max(0, dimensions.findIndex(d => d.id === activeDimension.id) - 1)].id)
  }, t('Previous')), dimensions.findIndex(d => d.id === activeDimension.id) < dimensions.length - 2 && /*#__PURE__*/React.createElement(Button, {
    variant: "sky",
    onClick: () => { setActiveDim(dimensions[Math.min(dimensions.length - 1, dimensions.findIndex(d => d.id === activeDimension.id) + 1)].id); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {} }
  }, t('Next')), dimensions.findIndex(d => d.id === activeDimension.id) === dimensions.length - 2 && /*#__PURE__*/React.createElement(Button, {
    variant: "sky",
    onClick: () => { setActiveDim(RESULTS_MODEL.id); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {} }
  }, t('Review')))));
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "px-4 md:px-6 lg:px-8 pt-6 flex flex-wrap justify-end gap-2"
  }, assessmentStarted && /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: onNewAssessment
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "plus",
    className: "h-4 w-4"
  }), " ", t('New assessment')), /*#__PURE__*/React.createElement("button", {
    className: "inline-flex items-center gap-2 rounded-md bg-sky-600 text-white px-3 py-1.5 hover:bg-sky-700",
    onClick: () => setShowSystemsDrawer(true)
  }, translate('Document systems', typeof window !== 'undefined' && window.currentLang || 'en'), /*#__PURE__*/React.createElement("span", {
    className: "ml-2 text-xs bg-white text-sky-700 rounded-full px-2 py-0.5"
  }, (JSON.parse(localStorage.getItem(getCaseStorageKey('systemsInventory_v1', (typeof loadDmaStateV2 === 'function' && loadDmaStateV2() || {}).activeDefinitionId || 'default', 'systemsInventory_v1')) || '[]') || []).length))), definitionUpdatedNotice && /*#__PURE__*/React.createElement("div", {
    className: "px-4 md:px-6 lg:px-8 mt-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
  }, /*#__PURE__*/React.createElement("span", {
    className: "font-medium"
  }, t("Definition updated.")), " ", t("Some saved answers no longer match the current model and are not shown."))), /*#__PURE__*/React.createElement("main", {
    className: "px-4 md:px-6 lg:px-8 py-8 w-full max-w-none"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-medium text-foreground"
  }, t('Overall Progress')), overallProgress >= 1 && /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-emerald-600 flex items-center gap-1"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    className: "h-4 w-4"
  }), " ", t('Assessment complete'))), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full bg-muted rounded-full h-[2px]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-emerald-600 h-[2px] rounded-full transition-all",
    style: {
      width: `${Math.min(100, Math.round(overallProgress * 100))}%`
    }
  })), /*#__PURE__*/React.createElement("span", {
    className: "text-sm text-muted-foreground"
  }, Math.round(overallProgress * 100), "%"))), assessmentStarted ? assessCard : metaCard), viewDimension && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 bg-black/40",
    onClick: () => setViewDim(null)
  }), /*#__PURE__*/React.createElement("div", {
    className: "relative bg-card text-card-foreground rounded-lg shadow-lg w-full max-w-lg mx-4 sm:mx-auto p-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between mb-4"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-lg font-semibold"
  }, viewDimension.label), /*#__PURE__*/React.createElement("button", {
    onClick: () => setViewDim(null),
    className: "rounded-full p-2 hover:bg-muted focus-ring",
    "aria-label": "Close dialog"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "h-5 w-5"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3 max-h-[60vh] overflow-y-auto pr-1"
  }, viewDimension.criteria && viewDimension.criteria.map(c => {
    var _resp$viewDimension$i;
    const levelVal = resp === null || resp === void 0 || (_resp$viewDimension$i = resp[viewDimension.id]) === null || _resp$viewDimension$i === void 0 || (_resp$viewDimension$i = _resp$viewDimension$i[c.id]) === null || _resp$viewDimension$i === void 0 ? void 0 : _resp$viewDimension$i.value;
    const isSubDimensionAnswered = typeof levelVal === 'number' && levelVal > 0;
    const levelText = isSubDimensionAnswered ? `Level ${levelVal}` : 'Not answered';
    return /*#__PURE__*/React.createElement("div", {
      key: c.id,
      className: "flex items-center justify-between gap-3"
    }, /*#__PURE__*/React.createElement("span", {
      className: "font-medium flex-1"
    }, translate(c.label, typeof window !== 'undefined' && window.currentLang || 'en')), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-sm text-muted-foreground whitespace-nowrap"
    }, levelText), isSubDimensionAnswered && /*#__PURE__*/React.createElement("button", {
      className: "inline-flex items-center justify-center rounded-md p-2 hover:bg-accent focus-ring",
      title: t('Open roadmap for this sub-dimension'),
      "aria-label": t('Open roadmap for this sub-dimension'),
      onClick: () => {
        const dimensionMap = {
          'Business process': 'Business process',
          'People and culture': 'People and culture',
          'Strategy': 'Strategy',
          'Digital governance': 'Digital governance',
          'Technology': 'Technology',
          'Data and analysis': 'Data and analysis'
        };
        const dimension = dimensionMap[viewDimension.label] || viewDimension.label;
        const roundedLevel = typeof levelVal === 'number' && levelVal > 0 ? Math.max(1, Math.min(5, Math.round(levelVal))) : null;
        const level = roundedLevel ? `Level ${roundedLevel}` : "";
        const transition = level ? LEVEL_TO_TRANSITION[level] || "" : "";
        setFilters({
          dimension,
          subDimension: c.label,
          level,
          transition,
          practiceAreas: []
        });
        setViewDim(null);
        setScreen("roadmap");
        setTimeout(() => {
          localStorage.setItem('autoSearchFromAssessment', 'true');
        }, 100);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "chart",
      className: "h-5 w-5 text-sky-600"
    }))));
  })))), /*#__PURE__*/React.createElement(SystemsDrawer, {
    open: showSystemsDrawer,
    onClose: () => setShowSystemsDrawer(false)
  }));
};

// === Excel (SheetJS) Definition Import/Export =====================================
// Template sheets: Meta, Levels, Dimensions, Criteria, Bullets
const _readFileAsArrayBuffer = file => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error || new Error("Failed to read file"));
  r.readAsArrayBuffer(file);
});
const _normStr = v => (v == null ? "" : String(v)).trim();
const _toNum = v => {
  const n = Number(String(v).trim());
  return Number.isFinite(n) ? n : null;
};
const _requireSheets = (wb, names) => {
  const missing = names.filter(n => !wb.Sheets[n]);
  if (missing.length) throw new Error(`Missing sheet(s): ${missing.join(", ")}`);
};
const _sheetRows = (wb, name) => {
  const ws = wb.Sheets[name];
  return XLSX.utils.sheet_to_json(ws, {
    defval: "",
    raw: false
  });
};
const _parseMetaSheet = rows => {
  // Support either {Key,Value} style or single-row columns.
  const meta = {};
  if (!rows || !rows.length) return meta;
  const keys = Object.keys(rows[0] || {});
  const hasKeyValue = keys.some(k => k.toLowerCase() === "key") && keys.some(k => k.toLowerCase() === "value");
  const hasFieldValue = keys.some(k => k.toLowerCase() === "field") && keys.some(k => k.toLowerCase() === "value");
  if (hasKeyValue || hasFieldValue) {
    rows.forEach(r => {
      var _ref, _ref2, _r$Key, _r$Value;
      const k = _normStr((_ref = (_ref2 = (_r$Key = r.Key) !== null && _r$Key !== void 0 ? _r$Key : r.key) !== null && _ref2 !== void 0 ? _ref2 : r.Field) !== null && _ref !== void 0 ? _ref : r.field);
      const v = _normStr((_r$Value = r.Value) !== null && _r$Value !== void 0 ? _r$Value : r.value);
      if (k) meta[k] = v;
    });
    return meta;
  }

  // Single-row format
  const r0 = rows[0];
  Object.keys(r0).forEach(k => {
    const v = _normStr(r0[k]);
    if (v !== "") meta[k] = v;
  });
  return meta;
};
const parseDefinitionWorkbook = async file => {
  var _ref23, _ref24, _meta$id, _ref25, _ref26, _ref27, _meta$name, _meta$purpose;
  if (!window.XLSX) throw new Error("SheetJS (XLSX) not loaded. Check CDN access.");
  const buf = await _readFileAsArrayBuffer(file);
  const wb = XLSX.read(buf, {
    type: "array"
  });
  _requireSheets(wb, ["Meta", "Levels", "Dimensions", "Criteria", "Bullets"]);
  const metaRows = _sheetRows(wb, "Meta");
  const levelsRows = _sheetRows(wb, "Levels");
  const dimRows = _sheetRows(wb, "Dimensions");
  const critRows = _sheetRows(wb, "Criteria");
  const bulletRows = _sheetRows(wb, "Bullets");
  const meta = _parseMetaSheet(metaRows);

  // Levels
  const levels = levelsRows.map(r => {
    var _ref3, _ref4, _ref5, _ref6, _r$value, _ref7, _ref8, _r$title;
    return {
      value: _toNum((_ref3 = (_ref4 = (_ref5 = (_ref6 = (_r$value = r.value) !== null && _r$value !== void 0 ? _r$value : r.Value) !== null && _ref6 !== void 0 ? _ref6 : r.levelValue) !== null && _ref5 !== void 0 ? _ref5 : r.LevelValue) !== null && _ref4 !== void 0 ? _ref4 : r.level) !== null && _ref3 !== void 0 ? _ref3 : r.Level),
      title: _normStr((_ref7 = (_ref8 = (_r$title = r.title) !== null && _r$title !== void 0 ? _r$title : r.Title) !== null && _ref8 !== void 0 ? _ref8 : r.label) !== null && _ref7 !== void 0 ? _ref7 : r.Label)
    };
  }).filter(l => l.value != null);
  if (!levels.length) throw new Error("Levels sheet must include at least one row with a numeric value.");
  levels.sort((a, b) => a.value - b.value);

  // Dimensions
  const dimensions = dimRows.map((r, idx) => {
    var _ref9, _ref0, _r$dimensionId, _ref1, _ref10, _r$name, _r$tooltip, _toNum2, _r$order;
    return {
      id: _normStr((_ref9 = (_ref0 = (_r$dimensionId = r.dimensionId) !== null && _r$dimensionId !== void 0 ? _r$dimensionId : r.DimensionId) !== null && _ref0 !== void 0 ? _ref0 : r.id) !== null && _ref9 !== void 0 ? _ref9 : r.Id),
      label: _normStr((_ref1 = (_ref10 = (_r$name = r.name) !== null && _r$name !== void 0 ? _r$name : r.Name) !== null && _ref10 !== void 0 ? _ref10 : r.label) !== null && _ref1 !== void 0 ? _ref1 : r.Label),
      tooltip: _normStr((_r$tooltip = r.tooltip) !== null && _r$tooltip !== void 0 ? _r$tooltip : r.Tooltip),
      order: (_toNum2 = _toNum((_r$order = r.order) !== null && _r$order !== void 0 ? _r$order : r.Order)) !== null && _toNum2 !== void 0 ? _toNum2 : idx,
      criteria: []
    };
  }).filter(d => d.id && d.label);
  if (!dimensions.length) throw new Error("Dimensions sheet must include rows with dimensionId/id and name/label.");
  dimensions.sort((a, b) => {
    var _a$order, _b$order;
    return ((_a$order = a.order) !== null && _a$order !== void 0 ? _a$order : 0) - ((_b$order = b.order) !== null && _b$order !== void 0 ? _b$order : 0);
  });
  const dimById = Object.fromEntries(dimensions.map(d => [d.id, d]));

  // Criteria
  const seenCrit = new Set();
  const criteria = critRows.map((r, idx) => {
    var _ref11, _ref12, _r$criterionId, _r$dimensionId2, _ref13, _ref14, _r$name2, _r$question, _r$tooltip2, _toNum3, _r$order2;
    const id = _normStr((_ref11 = (_ref12 = (_r$criterionId = r.criterionId) !== null && _r$criterionId !== void 0 ? _r$criterionId : r.CriterionId) !== null && _ref12 !== void 0 ? _ref12 : r.id) !== null && _ref11 !== void 0 ? _ref11 : r.Id);
    const dimensionId = _normStr((_r$dimensionId2 = r.dimensionId) !== null && _r$dimensionId2 !== void 0 ? _r$dimensionId2 : r.DimensionId);
    const label = _normStr((_ref13 = (_ref14 = (_r$name2 = r.name) !== null && _r$name2 !== void 0 ? _r$name2 : r.Name) !== null && _ref14 !== void 0 ? _ref14 : r.label) !== null && _ref13 !== void 0 ? _ref13 : r.Label);
    const question = _normStr((_r$question = r.question) !== null && _r$question !== void 0 ? _r$question : r.Question);
    const tooltip = _normStr((_r$tooltip2 = r.tooltip) !== null && _r$tooltip2 !== void 0 ? _r$tooltip2 : r.Tooltip);
    const order = (_toNum3 = _toNum((_r$order2 = r.order) !== null && _r$order2 !== void 0 ? _r$order2 : r.Order)) !== null && _toNum3 !== void 0 ? _toNum3 : idx;
    if (!id || !dimensionId || !label) return null;
    if (seenCrit.has(id)) throw new Error(`Duplicate criterionId found: ${id}`);
    seenCrit.add(id);
    if (!dimById[dimensionId]) throw new Error(`Criteria references unknown dimensionId: ${dimensionId} (criterionId: ${id})`);
    const options = levels.map(lv => ({
      value: lv.value,
      title: lv.title,
      bullets: []
    }));
    return {
      id,
      dimensionId,
      label,
      question,
      tooltip,
      order,
      options
    };
  }).filter(Boolean);
  if (!criteria.length) throw new Error("Criteria sheet must include rows with criterionId, dimensionId, and name/label.");

  // Attach criteria to dimensions
  criteria.sort((a, b) => {
    var _a$order2, _b$order2;
    return ((_a$order2 = a.order) !== null && _a$order2 !== void 0 ? _a$order2 : 0) - ((_b$order2 = b.order) !== null && _b$order2 !== void 0 ? _b$order2 : 0);
  });
  const critById = Object.fromEntries(criteria.map(c => [c.id, c]));
  criteria.forEach(c => {
    dimById[c.dimensionId].criteria.push({
      id: c.id,
      label: c.label,
      question: c.question,
      tooltip: c.tooltip,
      options: c.options
    });
  });

  // Bullets
  bulletRows.forEach((r, idx) => {
    var _ref15, _ref16, _r$criterionId2, _ref17, _ref18, _ref19, _ref20, _r$levelValue, _ref21, _ref22, _r$bullet;
    const criterionId = _normStr((_ref15 = (_ref16 = (_r$criterionId2 = r.criterionId) !== null && _r$criterionId2 !== void 0 ? _r$criterionId2 : r.CriterionId) !== null && _ref16 !== void 0 ? _ref16 : r.id) !== null && _ref15 !== void 0 ? _ref15 : r.Id);
    const lv = _toNum((_ref17 = (_ref18 = (_ref19 = (_ref20 = (_r$levelValue = r.levelValue) !== null && _r$levelValue !== void 0 ? _r$levelValue : r.LevelValue) !== null && _ref20 !== void 0 ? _ref20 : r.value) !== null && _ref19 !== void 0 ? _ref19 : r.Value) !== null && _ref18 !== void 0 ? _ref18 : r.level) !== null && _ref17 !== void 0 ? _ref17 : r.Level);
    const bullet = _normStr((_ref21 = (_ref22 = (_r$bullet = r.bullet) !== null && _r$bullet !== void 0 ? _r$bullet : r.Bullet) !== null && _ref22 !== void 0 ? _ref22 : r.text) !== null && _ref21 !== void 0 ? _ref21 : r.Text);
    if (!criterionId || lv == null || !bullet) return;
    const crit = critById[criterionId];
    if (!crit) throw new Error(`Bullets references unknown criterionId: ${criterionId}`);
    const opt = crit.options.find(o => o.value === lv);
    if (!opt) throw new Error(`Bullets references unknown levelValue ${lv} for criterionId ${criterionId}`);
    opt.bullets.push(bullet);
    const typeRaw = _normStr(r.type ?? r.Type ?? r.TYPE ?? r.kind ?? '');
    if (typeRaw) {
      opt.bulletTypes = opt.bulletTypes || [];
      opt.bulletTypes[opt.bullets.length - 1] = /^b/i.test(typeRaw) ? 'B' : 'C';
    }
  });

  // Definition id / name / purpose
  const defId = _normStr((_ref23 = (_ref24 = (_meta$id = meta.id) !== null && _meta$id !== void 0 ? _meta$id : meta.definitionId) !== null && _ref24 !== void 0 ? _ref24 : meta.DefinitionId) !== null && _ref23 !== void 0 ? _ref23 : meta.ID) || null;
  const defName = _normStr((_ref25 = (_ref26 = (_ref27 = (_meta$name = meta.name) !== null && _meta$name !== void 0 ? _meta$name : meta.displayName) !== null && _ref27 !== void 0 ? _ref27 : meta.DefinitionName) !== null && _ref26 !== void 0 ? _ref26 : meta["Definition name"]) !== null && _ref25 !== void 0 ? _ref25 : meta["Definition Name"]);
  const defPurpose = _normStr((_meta$purpose = meta.purpose) !== null && _meta$purpose !== void 0 ? _meta$purpose : meta.Purpose);
  const definition = {
    id: defId || "imported_definition",
    dimensions
  };
  const metaOut = {
    displayName: defName || "",
    purpose: defPurpose || "",
    updatedAt: meta.updatedAt || meta.date || new Date().toISOString()
  };
  return {
    definition,
    meta: metaOut
  };
};
const definitionToWorkbook = (definition, meta = {}) => {
  if (!window.XLSX) throw new Error("SheetJS (XLSX) not loaded. Check CDN access.");
  // Export the question set in the language the app is currently showing
  // (Dutch by default). The JSON export stays untranslated for round-trips.
  const exportLang = typeof window !== 'undefined' && window.currentLang || 'nl';
  const tr = s => (typeof s === 'string' ? translate(s, exportLang) : s);
  const wb = XLSX.utils.book_new();
  const displayName = meta.displayName || meta.label || "";
  const purpose = meta.purpose || "";
  const updatedAt = meta.updatedAt || new Date().toISOString();

  // Levels: take from first criterion options (assumes universal)
  let levels = [];
  try {
    var _definition$dimension, _firstCrit$options;
    const firstCrit = definition === null || definition === void 0 || (_definition$dimension = definition.dimensions) === null || _definition$dimension === void 0 || (_definition$dimension = _definition$dimension[0]) === null || _definition$dimension === void 0 || (_definition$dimension = _definition$dimension.criteria) === null || _definition$dimension === void 0 ? void 0 : _definition$dimension[0];
    if (firstCrit !== null && firstCrit !== void 0 && (_firstCrit$options = firstCrit.options) !== null && _firstCrit$options !== void 0 && _firstCrit$options.length) {
      levels = firstCrit.options.map(o => ({
        value: o.value,
        title: o.title
      }));
    }
  } catch {}
  if (!levels.length) levels = [{
    value: 1,
    title: "Level 1"
  }];
  const metaRows = [{
    id: definition.id,
    name: displayName,
    purpose,
    updatedAt
  }];
  const levelsRows = levels.map(l => ({
    value: l.value,
    title: tr(l.title)
  }));
  const dimRows = [];
  const critRows = [];
  const bulletRows = [];
  (definition.dimensions || []).forEach((d, dIdx) => {
    var _d$label, _d$tooltip;
    dimRows.push({
      dimensionId: d.id,
      name: tr((_d$label = d.label) !== null && _d$label !== void 0 ? _d$label : ""),
      tooltip: tr((_d$tooltip = d.tooltip) !== null && _d$tooltip !== void 0 ? _d$tooltip : ""),
      order: dIdx
    });
    (d.criteria || []).forEach((c, cIdx) => {
      var _c$label, _c$question, _c$tooltip;
      critRows.push({
        criterionId: c.id,
        dimensionId: d.id,
        name: tr((_c$label = c.label) !== null && _c$label !== void 0 ? _c$label : ""),
        question: tr((_c$question = c.question) !== null && _c$question !== void 0 ? _c$question : ""),
        tooltip: tr((_c$tooltip = c.tooltip) !== null && _c$tooltip !== void 0 ? _c$tooltip : ""),
        order: cIdx
      });
      (c.options || []).forEach(o => {
        (o.bullets || []).forEach((b, bIdx) => {
          bulletRows.push({
            criterionId: c.id,
            levelValue: o.value,
            bullet: tr(b),
            type: bulletType(o, bIdx),
            order: bIdx
          });
        });
      });
    });
  });
  const addSheet = (name, rows) => {
    const ws = XLSX.utils.json_to_sheet(rows || []);
    XLSX.utils.book_append_sheet(wb, ws, name);
  };
  addSheet("Meta", metaRows);
  addSheet("Levels", levelsRows);
  addSheet("Dimensions", dimRows);
  addSheet("Criteria", critRows);
  addSheet("Bullets", bulletRows);
  return wb;
};
const downloadDefinitionWorkbook = (definition, meta, filenameBase) => {
  const wb = definitionToWorkbook(definition, meta);
  const safe = (filenameBase || definition.id || "definition").replace(/[^\w\-]+/g, "_");
  XLSX.writeFile(wb, `${safe}.xlsx`);
};

// === Admin: Definition Management Drawer =========================================
const AdminDrawer = ({
  open,
  onClose,
  dmaState,
  setDmaState
}) => {
  const t = k => translate(k, window.currentLang || 'en');
  const [mode, setMode] = React.useState(null); // 'add' | 'edit' | null
  const [editingId, setEditingId] = React.useState(null);
  const [name, setName] = React.useState("");
  const [purpose, setPurpose] = React.useState("");
  const [file, setFile] = React.useState(null);
  const [fileKind, setFileKind] = React.useState(null); // 'json' | 'excel'
  const [pendingImported, setPendingImported] = React.useState(null); // parsed definition
  const [importBusy, setImportBusy] = React.useState(false);
  const [importMessage, setImportMessage] = React.useState('');
  const [warnDiff, setWarnDiff] = React.useState(null); // {id, summary, applyFn}

  const jsonInputRef = React.useRef(null);
  const xlsxInputRef = React.useRef(null);
  const roadmapJsonInputRef = React.useRef(null);
  const roadmapXlsxInputRef = React.useRef(null);
  const [roadmapFile, setRoadmapFile] = React.useState(null);
  const [roadmapFileKind, setRoadmapFileKind] = React.useState(null); // 'json' | 'excel'
  const [pendingRoadmapRows, setPendingRoadmapRows] = React.useState(null);
  const [pendingRoadmapStatus, setPendingRoadmapStatus] = React.useState(null);
  const [roadmapUploadTargetId, setRoadmapUploadTargetId] = React.useState(null);
  const [roadmapVersion, setRoadmapVersion] = React.useState(0);
  const defs = React.useMemo(() => {
    const meta = (dmaState === null || dmaState === void 0 ? void 0 : dmaState.definitionMetaById) || {};
    const ids = Object.keys(meta);
    // Ensure default appears first
    ids.sort((a, b) => {
      var _meta$b, _meta$a;
      return a === 'default' ? -1 : b === 'default' ? 1 : new Date(((_meta$b = meta[b]) === null || _meta$b === void 0 ? void 0 : _meta$b.updatedAt) || 0) - new Date(((_meta$a = meta[a]) === null || _meta$a === void 0 ? void 0 : _meta$a.updatedAt) || 0);
    });
    return ids.map(id => {
      var _dmaState$definitions;
      return {
        id,
        meta: meta[id] || {
          id,
          label: id
        },
        def: (dmaState === null || dmaState === void 0 || (_dmaState$definitions = dmaState.definitionsById) === null || _dmaState$definitions === void 0 ? void 0 : _dmaState$definitions[id]) || null
      };
    }).filter(x => x.def);
  }, [dmaState]);
  const resetForm = () => {
    setName("");
    setPurpose("");
    setFile(null);
    setFileKind(null);
    setPendingImported(null);
    setEditingId(null);
    setMode(null);
    setWarnDiff(null);
    setPendingRoadmapRows(null);
    setPendingRoadmapStatus(null);
    setRoadmapFile(null);
    setRoadmapFileKind(null);
    setRoadmapUploadTargetId(null);
    try {
      if (jsonInputRef.current) jsonInputRef.current.value = "";
    } catch {}
    try {
      if (xlsxInputRef.current) xlsxInputRef.current.value = "";
    } catch {}
    try {
      if (roadmapJsonInputRef.current) roadmapJsonInputRef.current.value = "";
    } catch {}
    try {
      if (roadmapXlsxInputRef.current) roadmapXlsxInputRef.current.value = "";
    } catch {}
  };
  React.useEffect(() => {
    if (!open) resetForm();
  }, [open]);
  const getDisplayName = id => {
    var _dmaState$definitionM;
    const m = dmaState === null || dmaState === void 0 || (_dmaState$definitionM = dmaState.definitionMetaById) === null || _dmaState$definitionM === void 0 ? void 0 : _dmaState$definitionM[id];
    return (m === null || m === void 0 ? void 0 : m.displayName) || (m === null || m === void 0 ? void 0 : m.label) || id;
  };
  const normalizeImported = obj => {
    // Accept either raw definition or {definition, meta}
    if (obj && obj.definition && obj.definition.dimensions) {
      return {
        definition: obj.definition,
        meta: obj.meta || null
      };
    }
    return {
      definition: obj,
      meta: null
    };
  };
  const readJsonFile = async f => {
    const text = await f.text();
    const obj = JSON.parse(text);
    const {
      definition,
      meta
    } = normalizeImported(obj);
    if (!isValidDefinition(definition)) throw new Error("Invalid definition JSON.");
    return {
      definition,
      meta
    };
  };
  const handlePickJson = () => {
    var _jsonInputRef$current;
    (_jsonInputRef$current = jsonInputRef.current) === null || _jsonInputRef$current === void 0 || _jsonInputRef$current.click();
  };
  const handlePickXlsx = () => {
    var _xlsxInputRef$current;
    (_xlsxInputRef$current = xlsxInputRef.current) === null || _xlsxInputRef$current === void 0 || _xlsxInputRef$current.click();
  };
  const onJsonSelected = async e => {
    var _e$target$files;
    const f = (_e$target$files = e.target.files) === null || _e$target$files === void 0 ? void 0 : _e$target$files[0];
    if (!f) return;
    setFile(f);
    setFileKind('json');
    setImportBusy(true);
    setImportMessage('');
    try {
      const parsed = await readJsonFile(f);
      setPendingImported(parsed);
      if (!name && parsed.meta?.displayName) setName(parsed.meta.displayName);
      if (!purpose && parsed.meta?.purpose) setPurpose(parsed.meta.purpose);
    } catch (err) {
      console.error(err);
      alert((err === null || err === void 0 ? void 0 : err.message) || "Failed to read JSON.");
      setFile(null);
      setFileKind(null);
      setPendingImported(null);
    } finally {
      setImportBusy(false);
    }
  };
  const onXlsxSelected = async e => {
    var _e$target$files2;
    const f = (_e$target$files2 = e.target.files) === null || _e$target$files2 === void 0 ? void 0 : _e$target$files2[0];
    if (!f) return;
    setFile(f);
    setFileKind('excel');
    setImportBusy(true);
    setImportMessage('');
    try {
      var _parsed$meta, _parsed$meta2;
      const parsed = await parseDefinitionWorkbook(f);
      setPendingImported(parsed);
      // Prefer values from workbook meta when fields are empty
      if (!name && parsed !== null && parsed !== void 0 && (_parsed$meta = parsed.meta) !== null && _parsed$meta !== void 0 && _parsed$meta.displayName) setName(parsed.meta.displayName);
      if (!purpose && parsed !== null && parsed !== void 0 && (_parsed$meta2 = parsed.meta) !== null && _parsed$meta2 !== void 0 && _parsed$meta2.purpose) setPurpose(parsed.meta.purpose);
    } catch (err) {
      console.error(err);
      alert(err && err.message ? err.message : String(err));
      setFile(null);
      setFileKind(null);
      setPendingImported(null);
    } finally {
      setImportBusy(false);
      try {
        if (xlsxInputRef.current) xlsxInputRef.current.value = "";
      } catch {}
      try {
        e.target.value = "";
      } catch {}
    }
  };
  const buildIndex = def => {
    const dimIds = new Set();
    const critToDim = new Map();
    ((def === null || def === void 0 ? void 0 : def.dimensions) || []).forEach(d => {
      if (!(d !== null && d !== void 0 && d.id)) return;
      dimIds.add(d.id);
      (d.criteria || []).forEach(c => {
        if (c !== null && c !== void 0 && c.id) critToDim.set(c.id, d.id);
      });
    });
    return {
      dimIds,
      critToDim
    };
  };
  const diffDefinitions = (oldDef, newDef) => {
    const a = buildIndex(oldDef);
    const b = buildIndex(newDef);
    const removedDimensions = [...a.dimIds].filter(x => !b.dimIds.has(x));
    const oldCritIds = new Set([...a.critToDim.keys()]);
    const newCritIds = new Set([...b.critToDim.keys()]);
    const removedCriteria = [...oldCritIds].filter(x => !newCritIds.has(x));
    const movedCriteria = [...oldCritIds].filter(id => newCritIds.has(id) && a.critToDim.get(id) !== b.critToDim.get(id)).map(id => ({
      criterionId: id,
      fromDimensionId: a.critToDim.get(id),
      toDimensionId: b.critToDim.get(id)
    }));
    return {
      removedDimensions,
      removedCriteria,
      movedCriteria
    };
  };
  const hasSavedDataFor = defId => {
    var _dmaState$assessments, _dmaState$systemsByDe;
    const a = dmaState === null || dmaState === void 0 || (_dmaState$assessments = dmaState.assessmentsByDefinitionId) === null || _dmaState$assessments === void 0 ? void 0 : _dmaState$assessments[defId];
    const s = dmaState === null || dmaState === void 0 || (_dmaState$systemsByDe = dmaState.systemsByDefinitionId) === null || _dmaState$systemsByDe === void 0 ? void 0 : _dmaState$systemsByDe[defId];
    return Array.isArray(a) && a.length > 0 || Array.isArray(s) && s.length > 0;
  };
  const applyAdd = async (definition, metaFromFile) => {
    const meta = { ...(metaFromFile || {}), displayName: name.trim(), purpose: purpose.trim(), updatedAt: new Date().toISOString() };
    const next = addDefinition(dmaState || {}, definition, meta);
    const createdId = Object.keys(next.definitionsById).find(id => !dmaState?.definitionsById?.[id]);
    await persistStateValue(DMA_STATE_KEY_V2, JSON.stringify(next));
    setDmaState(prev => addDefinition(prev || {}, definition, meta));
    return createdId;
  };
  const applyEdit = (defId, newDefOrNull, metaPatch) => {
    setDmaState(prev => {
      const p = prev || {};
      const defsById = p.definitionsById || {};
      const metaById = p.definitionMetaById || {};
      const now = new Date().toISOString();
      const existingMeta = metaById[defId] || {
        id: defId
      };
      const nextMeta = {
        ...existingMeta,
        ...metaPatch,
        id: defId,
        updatedAt: now
      };
      const next = {
        ...p,
        definitionMetaById: {
          ...metaById,
          [defId]: nextMeta
        }
      };
      if (newDefOrNull) {
        next.definitionsById = {
          ...defsById,
          [defId]: {
            ...newDefOrNull,
            id: defId
          }
        };
      }
      return next;
    });
  };
  const doSave = async () => {
    if (importBusy) return;
    const isAdd = mode === 'add';
    const isEdit = mode === 'edit';
    if (!name.trim()) {
      alert("Definition name is required.");
      return;
    }
    if (!purpose.trim()) {
      alert("Purpose is required.");
      return;
    }

    // For add, file required; for edit, file optional (meta-only edits allowed), but UI encourages file.
    if (isAdd && !file) {
      alert("Please import a JSON definition file.");
      return;
    }
    let imported = pendingImported || null;
    if (file && fileKind === 'json') {
      try {
        imported = await readJsonFile(file);
      } catch (err) {
        alert((err === null || err === void 0 ? void 0 : err.message) || "Invalid JSON.");
        return;
      }
    } else if (file && fileKind === 'excel') {
      imported = pendingImported;
    }
    if (file && !imported) {
      alert("The selected file could not be parsed. Please check the JSON/Excel definition template.");
      return;
    }
    if (isAdd) {
      var _imported, _imported2;
      const def = (_imported = imported) === null || _imported === void 0 ? void 0 : _imported.definition;
      const metaFromFile = (_imported2 = imported) === null || _imported2 === void 0 ? void 0 : _imported2.meta;
      setImportBusy(true);
      setImportMessage('');
      try {
        const createdId = await applyAdd(def, metaFromFile);
        if (pendingRoadmapRows && pendingRoadmapRows.length) saveRoadmapRows(createdId, pendingRoadmapRows);
        resetForm();
        setImportMessage(window.currentLang === 'nl' ? 'Beoordelingsmodel opgeslagen. Je kunt het nu kiezen in de linkerbalk.' : 'Assessment model saved. You can now select it in the sidebar.');
      } catch (error) {
        setImportMessage(window.currentLang === 'nl' ? 'Opslaan is niet gelukt. Je upload is behouden; probeer opnieuw.' : 'Could not save. Your upload is retained; please try again.');
      } finally {
        setImportBusy(false);
      }
      return;
    }
    if (isEdit) {
      var _imported3, _dmaState$definitions2;
      const defId = editingId;
      if (!defId) return;

      // Meta can be updated regardless of file.
      const metaPatch = {
        displayName: name,
        purpose
      };
      if (!((_imported3 = imported) !== null && _imported3 !== void 0 && _imported3.definition)) {
        applyEdit(defId, null, metaPatch);
        if (pendingRoadmapRows && pendingRoadmapRows.length) saveRoadmapRows(defId, pendingRoadmapRows);
        resetForm();
        return;
      }

      // Diff check before applying
      const oldDef = dmaState === null || dmaState === void 0 || (_dmaState$definitions2 = dmaState.definitionsById) === null || _dmaState$definitions2 === void 0 ? void 0 : _dmaState$definitions2[defId];
      const newDef = imported.definition;
      const diff = diffDefinitions(oldDef, newDef);
      const dangerous = diff.removedDimensions.length > 0 || diff.removedCriteria.length > 0 || diff.movedCriteria.length > 0;
      const hasData = hasSavedDataFor(defId);
      const applyFn = () => {
        // Apply definition + meta
        applyEdit(defId, newDef, metaPatch);
        if (pendingRoadmapRows && pendingRoadmapRows.length) saveRoadmapRows(defId, pendingRoadmapRows);
        // Mark that this definition was updated (for notice)
        try {
          setDmaState(prev => {
            const p = prev || {};
            const metaById = p.definitionMetaById || {};
            const m = metaById[defId] || {
              id: defId
            };
            return {
              ...p,
              definitionMetaById: {
                ...metaById,
                [defId]: {
                  ...m,
                  lastUpdatedWarningAt: new Date().toISOString()
                }
              }
            };
          });
        } catch {}
        resetForm();
      };
      if (hasData && dangerous) {
        setWarnDiff({
          id: defId,
          diff,
          summary: `This update removes/moves model elements while saved data exists for this case.`,
          applyFn
        });
        return;
      }
      applyFn();
      return;
    }
  };
  const startEdit = id => {
    var _dmaState$definitionM2;
    const m = (dmaState === null || dmaState === void 0 || (_dmaState$definitionM2 = dmaState.definitionMetaById) === null || _dmaState$definitionM2 === void 0 ? void 0 : _dmaState$definitionM2[id]) || {};
    setMode('edit');
    setEditingId(id);
    setName(m.displayName || m.label || id);
    setPurpose(m.purpose || "");
    setFile(null);
    setFileKind(null);
    setPendingImported(null);
  };
  const doDelete = id => {
    if (id === 'default') {
      alert("Default definition cannot be deleted.");
      return;
    }
    if (!confirm(`Delete "${getDisplayName(id)}"? This will also delete its saved assessments and systems documentation.`)) return;
    setDmaState(prev => {
      const p = prev || {};
      const defsById = {
        ...(p.definitionsById || {})
      };
      const metaById = {
        ...(p.definitionMetaById || {})
      };
      const assessments = {
        ...(p.assessmentsByDefinitionId || {})
      };
      const systems = {
        ...(p.systemsByDefinitionId || {})
      };
      delete defsById[id];
      delete metaById[id];
      delete assessments[id];
      delete systems[id];
      try { localStorage.removeItem(getRoadmapStorageKey(id)); } catch {}
      const nextActive = p.activeDefinitionId === id ? 'default' : p.activeDefinitionId;
      return {
        ...p,
        definitionsById: defsById,
        definitionMetaById: metaById,
        assessmentsByDefinitionId: assessments,
        systemsByDefinitionId: systems,
        activeDefinitionId: nextActive
      };
    });
  };
  const doExport = id => {
    var _dmaState$definitions3, _dmaState$definitionM3;
    const def = dmaState === null || dmaState === void 0 || (_dmaState$definitions3 = dmaState.definitionsById) === null || _dmaState$definitions3 === void 0 ? void 0 : _dmaState$definitions3[id];
    const meta = (dmaState === null || dmaState === void 0 || (_dmaState$definitionM3 = dmaState.definitionMetaById) === null || _dmaState$definitionM3 === void 0 ? void 0 : _dmaState$definitionM3[id]) || {};
    if (!def) return;

    // Use literal \n to embed newlines within the confirmation prompt. Without
    // escaping, line breaks inside the string literal would terminate the
    // string prematurely and cause a syntax error.
    const asExcel = window.confirm(t('Export as Excel (.xlsx)?') + "\n\n" + t('OK = Excel, Cancel = JSON'));
    if (asExcel) {
      try {
        downloadDefinitionWorkbook(def, {
          ...meta,
          id
        }, `${id}_${(typeof window !== 'undefined' && window.currentLang || 'nl') === 'nl' ? 'vragenset' : 'definition'}`);
      } catch (err) {
        console.error(err);
        alert(err && err.message ? err.message : String(err));
      }
      return;
    }
    const payload = {
      definition: def,
      meta: {
        ...meta,
        id
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${id}_definition.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  
  // === Roadmap attachment helpers ===========================================
  const getRoadmapStorageKey = defId => getCaseStorageKey('roadmap_rows_v2', defId, 'roadmap_rows_v2');
  const getRoadmapRowsForDefinition = defId => {
    roadmapVersion;
    try {
      const raw = localStorage.getItem(getRoadmapStorageKey(defId));
      const rows = raw ? JSON.parse(raw) : [];
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  };
  const toArray = value => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') return value.split(/\r?\n|;/).map(x => x.trim()).filter(Boolean);
    return [];
  };
  const pickField = (obj, names, fallback = "") => {
    for (const n of names) {
      if (obj && obj[n] !== undefined && obj[n] !== null && String(obj[n]).trim() !== "") return obj[n];
    }
    return fallback;
  };
  const normalizeRoadmapRow = (raw, idx) => {
    const objective = pickField(raw, ["objective", "Objective", "title", "Title", "action", "Action", "description", "Description"]);
    const dimension = pickField(raw, ["dimension", "Dimension", "dimensionName", "Dimension name", "dimensionId", "Dimension ID"]);
    const transition = pickField(raw, ["transition", "Transition", "levelTransition", "Level transition"]);
    const level = pickField(raw, ["level", "Level", "fromLevel", "From level", "maturityLevel", "Maturity level"]);
    return {
      id: String(pickField(raw, ["id", "ID", "roadmapId", "Roadmap ID"], `rm-${Date.now()}-${idx}`)),
      dimension: String(dimension || "").trim(),
      transition: String(transition || "").trim(),
      level: String(level || "").trim(),
      objective: String(objective || "").trim(),
      interventions: toArray(pickField(raw, ["interventions", "Interventions", "actions", "Actions", "steps", "Steps"])),
      practices: toArray(pickField(raw, ["practices", "Practices", "evidence", "Evidence", "deliverables", "Deliverables"])),
      roles: toArray(pickField(raw, ["roles", "Roles", "ownerRole", "Owner role", "owners", "Owners"])),
      practiceAreas: toArray(pickField(raw, ["practiceAreas", "Practice areas", "practiceArea", "Practice area", "subDimension", "Sub-dimension", "subDimensionId", "Sub-dimension ID"])),
      metrics: toArray(pickField(raw, ["metrics", "Metrics", "kpis", "KPIs", "successMeasures", "Success measures"])),
      subDimension: String(pickField(raw, ["subDimension", "Sub-dimension", "subDimensionName", "Sub-dimension name", "subDimensionId", "Sub-dimension ID"], "")).trim()
    };
  };
  const extractRoadmapArray = obj => Array.isArray(obj) ? obj : obj && Array.isArray(obj.roadmap) ? obj.roadmap : obj && Array.isArray(obj.rows) ? obj.rows : obj && Array.isArray(obj.roadmapRows) ? obj.roadmapRows : [];
  const flattenDefinitionDimensions = def => {
    const out = [];
    const walk = d => {
      if (!d) return;
      out.push(d);
      (d.children || d.subDimensions || d.practiceAreas || []).forEach(walk);
    };
    ((def && def.dimensions) || []).forEach(walk);
    return out;
  };
  const validateRoadmapRows = (rows, defId) => {
    const definition = dmaState && dmaState.definitionsById ? dmaState.definitionsById[defId] : null;
    const dims = flattenDefinitionDimensions(definition);
    const dimNames = new Set(dims.flatMap(d => [d.id, d.label, d.name, d.title]).filter(Boolean).map(x => String(x).toLowerCase()));
    const issues = [];
    rows.forEach((r, idx) => {
      if (!r.objective) issues.push(`Row ${idx + 1}: missing objective/title.`);
      if (!r.dimension) issues.push(`Row ${idx + 1}: missing dimension.`);
      if (r.dimension && dimNames.size && !dimNames.has(String(r.dimension).toLowerCase())) issues.push(`Row ${idx + 1}: dimension "${r.dimension}" was not found in this definition.`);
    });
    return issues;
  };
  const parseRoadmapJsonFile = async f => {
    const obj = JSON.parse(await f.text());
    const rows = extractRoadmapArray(obj).map(normalizeRoadmapRow).filter(r => r.objective || r.dimension);
    if (!rows.length) throw new Error("No roadmap rows found. Expected an array, { roadmap: [...] }, { rows: [...] }, or { roadmapRows: [...] }.");
    return rows;
  };
  const parseRoadmapExcelFile = async f => {
    if (typeof XLSX === 'undefined') throw new Error("Excel support is not available in this build.");
    const data = await f.arrayBuffer();
    const wb = XLSX.read(data, { type: 'array' });
    const sheetName = wb.SheetNames.find(n => String(n).toLowerCase() === 'roadmap') || wb.SheetNames[0];
    if (!sheetName) throw new Error("The workbook does not contain any sheets.");
    const rawRows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: "" });
    const rows = rawRows.map(normalizeRoadmapRow).filter(r => r.objective || r.dimension);
    if (!rows.length) throw new Error("No roadmap rows found in the workbook.");
    return rows;
  };
  const importRoadmapFile = async (f, kind, targetId) => {
    const rows = kind === 'json' ? await parseRoadmapJsonFile(f) : await parseRoadmapExcelFile(f);
    const issues = validateRoadmapRows(rows, targetId || editingId || 'default');
    return { rows, issues };
  };
  const saveRoadmapRows = (defId, rows) => {
    if (!defId || !Array.isArray(rows) || rows.length === 0) return;
    try {
      localStorage.setItem(getRoadmapStorageKey(defId), JSON.stringify(rows));
      setRoadmapVersion(v => v + 1);
      try { window.dispatchEvent(new CustomEvent('dma-roadmap-updated', { detail: { definitionId: defId, count: rows.length } })); } catch {}
    } catch (err) {
      console.error(err);
      alert("Roadmap could not be saved to local storage.");
    }
  };
  const removeRoadmapRows = defId => {
    if (!defId) return;
    try {
      localStorage.removeItem(getRoadmapStorageKey(defId));
      setRoadmapVersion(v => v + 1);
      try { window.dispatchEvent(new CustomEvent('dma-roadmap-updated', { detail: { definitionId: defId, removed: true } })); } catch {}
    } catch (err) {
      console.error(err);
      alert("Roadmap could not be removed from local storage.");
    }
  };
  const confirmRemoveRoadmap = defId => {
    const count = getRoadmapRowsForDefinition(defId).length;
    if (!count) return;
    if (confirm(`Remove roadmap for "${getDisplayName(defId)}"?\n\nThis removes only ${count} roadmap action${count === 1 ? "" : "s"}. The assessment definition and saved assessments remain.`)) removeRoadmapRows(defId);
  };
  const handlePickRoadmapJson = targetId => {
    setRoadmapUploadTargetId(targetId || null);
    roadmapJsonInputRef.current && roadmapJsonInputRef.current.click();
  };
  const handlePickRoadmapXlsx = targetId => {
    setRoadmapUploadTargetId(targetId || null);
    roadmapXlsxInputRef.current && roadmapXlsxInputRef.current.click();
  };
  const onRoadmapFileSelected = async (e, kind) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setRoadmapFile(f);
    setRoadmapFileKind(kind);
    try {
      const targetId = roadmapUploadTargetId || editingId;
      const result = await importRoadmapFile(f, kind, targetId);
      setPendingRoadmapRows(result.rows);
      setPendingRoadmapStatus({ type: result.issues.length ? 'warning' : 'success', message: `${result.rows.length} roadmap item${result.rows.length === 1 ? "" : "s"} found.${result.issues.length ? ` ${result.issues.length} validation issue${result.issues.length === 1 ? "" : "s"} found.` : " All checked fields look valid."}`, issues: result.issues });
      if (roadmapUploadTargetId) {
        const proceed = result.issues.length ? confirm(`Roadmap has ${result.issues.length} validation issue(s). Save it anyway?\n\n${result.issues.slice(0, 6).join("\n")}${result.issues.length > 6 ? "\n…" : ""}`) : true;
        if (proceed) {
          saveRoadmapRows(roadmapUploadTargetId, result.rows);
          alert(`Roadmap saved for ${getDisplayName(roadmapUploadTargetId)}.`);
          setPendingRoadmapRows(null);
          setRoadmapFile(null);
          setRoadmapFileKind(null);
          setPendingRoadmapStatus(null);
          setRoadmapUploadTargetId(null);
        }
      }
    } catch (err) {
      setPendingRoadmapRows(null);
      setPendingRoadmapStatus({ type: 'error', message: err && err.message ? err.message : String(err), issues: [] });
    } finally {
      try { e.target.value = ""; } catch {}
    }
  };
  const exportDefinitionPackage = id => {
    const def = dmaState && dmaState.definitionsById ? dmaState.definitionsById[id] : null;
    const meta = dmaState && dmaState.definitionMetaById ? dmaState.definitionMetaById[id] || {} : {};
    if (!def) return;
    const roadmap = getRoadmapRowsForDefinition(id);
    const payload = { definition: def, meta: { ...meta, id }, roadmap };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    try { downloadBlob(blob, `${id}_definition_package.json`); } catch {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${id}_definition_package.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };
return /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 z-50 " + (open ? "" : "pointer-events-none"),
    "aria-hidden": !open
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-0 bg-black/40 transition-opacity " + (open ? "opacity-100" : "opacity-0"),
    onClick: onClose
  }), /*#__PURE__*/React.createElement("aside", {
    className: "absolute right-0 top-0 h-full w-full sm:w-[780px] bg-white shadow-2xl transition-transform " + (open ? "translate-x-0" : "translate-x-full"),
    role: "dialog",
    "aria-modal": "true"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start justify-between px-4 py-4 border-b"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-semibold text-lg"
  }, t('Assessment Definitions')), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground mt-0.5"
  }, t('Manage assessment models and their associated roadmaps.')), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground mt-1"
  }, t('Available definitions:'), " ", defs.length)), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    className: "rounded-md p-2 hover:bg-slate-100 focus-ring",
    "aria-label": t("Close")
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "h-5 w-5"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "p-4 space-y-4 overflow-y-auto h-[calc(100%-73px)]"
  }, importMessage && /*#__PURE__*/React.createElement("p", { role: "status", className: "text-sm text-foreground" }, importMessage), /*#__PURE__*/React.createElement("input", {
    ref: jsonInputRef,
    type: "file",
    accept: ".json,application/json",
    className: "hidden",
    onChange: onJsonSelected
  }), /*#__PURE__*/React.createElement("input", {
    ref: xlsxInputRef,
    type: "file",
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    className: "hidden",
    onChange: onXlsxSelected
  }), /*#__PURE__*/React.createElement("input", {
    ref: roadmapJsonInputRef,
    type: "file",
    accept: ".json,application/json",
    className: "hidden",
    onChange: e => onRoadmapFileSelected(e, 'json')
  }), /*#__PURE__*/React.createElement("input", {
    ref: roadmapXlsxInputRef,
    type: "file",
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    className: "hidden",
    onChange: e => onRoadmapFileSelected(e, 'excel')
  }), /*#__PURE__*/React.createElement("div", {
    className: "rounded-xl border bg-slate-50 p-4 space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-between gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-semibold"
  }, mode === 'edit' ? `${t('Edit definition')}: ${getDisplayName(editingId)}` : t('Add or update definition')), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground mt-0.5"
  }, mode === 'edit' ? t('Update the assessment model and optionally add, replace or remove the linked roadmap.') : t('Definition is required. Roadmap is optional and can be attached now or later.'))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, mode && /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: resetForm,
    type: "button"
  }, t('Cancel')), /*#__PURE__*/React.createElement(Button, {
    disabled: importBusy,
    onClick: () => {
      if (!mode) setMode('add');
      else doSave();
    },
    type: "button"
  }, importBusy ? (window.currentLang === 'nl' ? 'Verwerken…' : 'Processing…') : mode === 'edit' ? t('Update definition') : mode === 'add' ? t('Save definition') : t('Add definition')))), mode && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium"
  }, t('Definition name')), /*#__PURE__*/React.createElement("input", {
    className: "mt-1 w-full rounded-lg border px-3 py-2 bg-white",
    value: name,
    onChange: e => setName(e.target.value),
    placeholder: t('e.g., Digital maturity in agrifood')
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-medium"
  }, t('Purpose')), /*#__PURE__*/React.createElement("input", {
    className: "mt-1 w-full rounded-lg border px-3 py-2 bg-white",
    value: purpose,
    onChange: e => setPurpose(e.target.value),
    placeholder: t('e.g., Baseline assessment for NXTGEN Hightech Agrifood')
  }))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 lg:grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-lg border bg-white p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-medium text-sm"
  }, t('Assessment model')), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-muted-foreground mt-1"
  }, mode === 'edit' ? "Current model: Available. Upload a file only when you want to replace the assessment model." : "Upload the dimensions, levels, criteria and bullets."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2 mt-3"
  }, /*#__PURE__*/React.createElement("button", {
    className: "rounded-md border px-3 py-2 hover:bg-slate-50 flex items-center gap-2 " + (fileKind === 'json' ? "border-primary" : ""),
    onClick: handlePickJson,
    type: "button",
    title: mode === 'edit' ? "Replace assessment model JSON" : "Import definition JSON"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    className: "h-4 w-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, mode === 'edit' ? "Replace model JSON" : "Import definition JSON")), /*#__PURE__*/React.createElement("button", {
    className: "rounded-md border px-3 py-2 hover:bg-slate-50 flex items-center gap-2 " + (fileKind === 'excel' ? "border-primary" : ""),
    onClick: handlePickXlsx,
    type: "button",
    title: mode === 'edit' ? "Replace assessment model Excel" : "Import definition Excel"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chart",
    className: "h-4 w-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, mode === 'edit' ? "Replace model Excel" : "Import definition Excel"))), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground mt-2"
  }, file ? `Selected: ${file.name}` : mode === 'add' ? "Select a JSON or Excel definition file." : "Leave empty for name/purpose-only update.")), /*#__PURE__*/React.createElement("div", {
    className: "rounded-lg border bg-white p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-medium text-sm"
  }, t('Roadmap')), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-muted-foreground mt-1"
  }, mode === 'edit' ? `Current roadmap: ${getRoadmapRowsForDefinition(editingId).length ? `${getRoadmapRowsForDefinition(editingId).length} action${getRoadmapRowsForDefinition(editingId).length === 1 ? "" : "s"}` : "Not added"}.` : "Upload recommended improvement actions for this model. You can also add this later from the table."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center gap-2 mt-3"
  }, /*#__PURE__*/React.createElement("button", {
    className: "rounded-md border px-3 py-2 hover:bg-slate-50 flex items-center gap-2 " + (roadmapFileKind === 'json' && !roadmapUploadTargetId ? "border-primary" : ""),
    onClick: () => handlePickRoadmapJson(null),
    type: "button"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    className: "h-4 w-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, mode === 'edit' && getRoadmapRowsForDefinition(editingId).length ? "Replace roadmap JSON" : "Add roadmap JSON")), /*#__PURE__*/React.createElement("button", {
    className: "rounded-md border px-3 py-2 hover:bg-slate-50 flex items-center gap-2 " + (roadmapFileKind === 'excel' && !roadmapUploadTargetId ? "border-primary" : ""),
    onClick: () => handlePickRoadmapXlsx(null),
    type: "button"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "chart",
    className: "h-4 w-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, mode === 'edit' && getRoadmapRowsForDefinition(editingId).length ? "Replace roadmap Excel" : "Add roadmap Excel")), mode === 'edit' && getRoadmapRowsForDefinition(editingId).length > 0 && /*#__PURE__*/React.createElement("button", {
    className: "rounded-md border px-3 py-2 hover:bg-red-50 text-red-700 flex items-center gap-2",
    onClick: () => confirmRemoveRoadmap(editingId),
    type: "button",
    title: "Remove roadmap only"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "x",
    className: "h-4 w-4"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-sm"
  }, "Remove roadmap"))), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground mt-2"
  }, roadmapFile ? `Selected: ${roadmapFile.name}` : "Roadmap is optional and linked to this definition only."), pendingRoadmapStatus && /*#__PURE__*/React.createElement("div", {
    className: "mt-2 rounded-md border p-2 text-xs " + (pendingRoadmapStatus.type === 'error' ? "border-red-200 bg-red-50 text-red-800" : pendingRoadmapStatus.type === 'warning' ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-800")
  }, /*#__PURE__*/React.createElement("div", null, pendingRoadmapStatus.message), pendingRoadmapStatus.issues && pendingRoadmapStatus.issues.length > 0 && /*#__PURE__*/React.createElement("ul", {
    className: "list-disc pl-5 mt-1 space-y-0.5"
  }, pendingRoadmapStatus.issues.slice(0, 5).map((issue, i) => /*#__PURE__*/React.createElement("li", {
    key: i
  }, issue)), pendingRoadmapStatus.issues.length > 5 && /*#__PURE__*/React.createElement("li", null, "…"))))), mode === 'edit' && hasSavedDataFor(editingId) && /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground"
  }, "Note: This case has saved data. If your update removes/moves criteria, you will be warned before applying."))), warnDiff && /*#__PURE__*/React.createElement("div", {
    className: "border border-amber-300 bg-amber-50 rounded-lg p-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-medium text-sm text-amber-900"
  }, "Warning: definition update may affect saved data"), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-amber-900 mt-1"
  }, warnDiff.summary), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end gap-2 mt-3"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: () => setWarnDiff(null)
  }, "Cancel"), /*#__PURE__*/React.createElement("button", {
    className: "px-3 py-1.5 bg-sky-600 text-white rounded-md hover:bg-sky-700",
    onClick: () => {
      const fn = warnDiff.applyFn;
      setWarnDiff(null);
      fn === null || fn === void 0 || fn();
    }
  }, "Proceed"))), /*#__PURE__*/React.createElement("div", {
    className: "border rounded-lg overflow-hidden bg-white"
  }, /*#__PURE__*/React.createElement("div", {
    className: "px-3 py-2 border-b bg-slate-50 flex items-center justify-between"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-semibold text-sm"
  }, t('Existing definitions')), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground"
  }, t('Remove = roadmap only. Delete = definition and linked data.'))), /*#__PURE__*/React.createElement("table", {
    className: "w-full text-sm"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-slate-100"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "text-left px-3 py-2"
  }, t('Definition')), /*#__PURE__*/React.createElement("th", {
    className: "text-left px-3 py-2"
  }, t('Purpose')), /*#__PURE__*/React.createElement("th", {
    className: "text-left px-3 py-2"
  }, t('Date')), /*#__PURE__*/React.createElement("th", {
    className: "text-left px-3 py-2"
  }, t('Roadmap')), /*#__PURE__*/React.createElement("th", {
    className: "text-right px-3 py-2"
  }, t('Actions')))), /*#__PURE__*/React.createElement("tbody", null, defs.map(({
    id,
    meta
  }) => {
    const roadmapRows = getRoadmapRowsForDefinition(id);
    const hasRoadmap = roadmapRows.length > 0;
    const canDeleteDefinition = id !== 'default';
    return /*#__PURE__*/React.createElement("tr", {
      key: id,
      className: "border-t"
    }, /*#__PURE__*/React.createElement("td", {
      className: "px-3 py-3 font-medium align-top"
    }, getDisplayName(id)), /*#__PURE__*/React.createElement("td", {
      className: "px-3 py-3 text-muted-foreground align-top max-w-[190px] truncate",
      title: meta.purpose || ""
    }, meta.purpose || "—"), /*#__PURE__*/React.createElement("td", {
      className: "px-3 py-3 text-muted-foreground align-top whitespace-nowrap"
    }, meta.updatedAt ? new Date(meta.updatedAt).toLocaleDateString() : "—"), /*#__PURE__*/React.createElement("td", {
      className: "px-3 py-3 align-top"
    }, /*#__PURE__*/React.createElement("span", {
      className: "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium " + (hasRoadmap ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-600 border border-slate-200")
    }, hasRoadmap ? `${roadmapRows.length} action${roadmapRows.length === 1 ? "" : "s"}` : "No roadmap")), /*#__PURE__*/React.createElement("td", {
      className: "px-3 py-2 text-right align-top"
    }, /*#__PURE__*/React.createElement("div", {
      className: "inline-flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("button", {
      className: "rounded-md p-2 hover:bg-slate-100",
      title: "Edit definition",
      "aria-label": `Edit definition ${getDisplayName(id)}`,
      onClick: () => startEdit(id)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "pencil",
      className: "h-4 w-4"
    })), /*#__PURE__*/React.createElement("button", {
      className: "rounded-md px-2 py-2 hover:bg-slate-100 text-xs border",
      title: hasRoadmap ? "Replace roadmap" : "Add roadmap",
      "aria-label": `${hasRoadmap ? "Replace roadmap for" : "Add roadmap for"} ${getDisplayName(id)}`,
      onClick: () => {
        const asExcel = window.confirm("Upload roadmap as Excel (.xlsx)?\n\nOK = Excel\nCancel = JSON");
        asExcel ? handlePickRoadmapXlsx(id) : handlePickRoadmapJson(id);
      }
    }, hasRoadmap ? t('Edit roadmap') : t('Add roadmap')), /*#__PURE__*/React.createElement("button", {
      className: "rounded-md p-2 hover:bg-slate-100",
      title: t('Export definition JSON/Excel'),
      "aria-label": `${t('Export definition')} ${getDisplayName(id)}`,
      onClick: () => doExport(id)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "download",
      className: "h-4 w-4"
    })), /*#__PURE__*/React.createElement("button", {
      className: "rounded-md p-2 hover:bg-slate-100",
      title: t('Export definition + roadmap package'),
      "aria-label": `${t('Export definition and roadmap package')} ${getDisplayName(id)}`,
      onClick: () => exportDefinitionPackage(id)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "grid",
      className: "h-4 w-4"
    })), /*#__PURE__*/React.createElement("button", {
      className: "rounded-md p-2 " + (hasRoadmap ? "hover:bg-red-50 text-red-700" : "opacity-40 cursor-not-allowed"),
      title: hasRoadmap ? "Remove roadmap only" : "No roadmap to remove",
      "aria-label": `Remove roadmap for ${getDisplayName(id)}`,
      disabled: !hasRoadmap,
      onClick: () => hasRoadmap && confirmRemoveRoadmap(id)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "x",
      className: "h-4 w-4"
    })), /*#__PURE__*/React.createElement("button", {
      className: "rounded-md p-2 " + (canDeleteDefinition ? "hover:bg-red-50 text-red-800" : "opacity-40 cursor-not-allowed"),
      title: canDeleteDefinition ? "Delete definition and linked data" : "Default definition cannot be deleted",
      "aria-label": `Delete definition ${getDisplayName(id)}`,
      onClick: () => canDeleteDefinition ? doDelete(id) : alert("Default definition cannot be deleted.")
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "trash",
      className: "h-4 w-4"
    })))));
  })))), /*#__PURE__*/React.createElement("div", {
    className: "text-xs text-muted-foreground"
  }, t('Tip: use the X Remove action for roadmap-only removal. Use the trash Delete action for deleting a whole definition and its linked data.')))));
};

function App() {
  var _filters$practiceArea;
  const [filters, setFilters] = useState({
    practiceAreas: []
  });
  const [showAdminDrawer, setShowAdminDrawer] = useState(false);
  // ----------------------------------------------------------------------
  // Definition-driven state (v2)
  const [dmaState, setDmaState] = useState(() => {
    let s = typeof loadDmaStateV2 === 'function' ? loadDmaStateV2() : null;

    // If v2 state is missing or corrupt, bootstrap.
    if (!s || !s.definitionsById || !s.definitionsById.default) {
      s = (typeof buildInitialDmaStateV2 === 'function' ? buildInitialDmaStateV2() : null) || {
        version: 2,
        activeDefinitionId: 'default',
        definitionsById: {
          default: DEFAULT_DEFINITION
        },
        definitionMetaById: {
          default: {
            id: 'default',
            label: 'Default',
            version: '1.0.0',
            updatedAt: new Date().toISOString()
          }
        },
        assessmentsByDefinitionId: {
          default: []
        },
        systemsByDefinitionId: {
          default: []
        }
      };
    }

    // Ensure per-definition buckets exist (older v2 states may not have them yet).
    s.assessmentsByDefinitionId = s.assessmentsByDefinitionId || {
      default: []
    };
    s.systemsByDefinitionId = s.systemsByDefinitionId || {
      default: []
    };
    if (!Array.isArray(s.assessmentsByDefinitionId.default)) s.assessmentsByDefinitionId.default = [];
    if (!Array.isArray(s.systemsByDefinitionId.default)) s.systemsByDefinitionId.default = [];
    // Built-in models: add new ones and refresh stored copies when the bundled version is newer.
    s = installBuiltinModels(s, BUILTIN_MODELS);
    // Open the model for new assessments (newest built-in unless another is chosen in Settings),
    // unless the working copy of the current model is an assessment that has already started.
    const newModelId = newAssessmentDefinitionId(s, LATEST_BUILTIN_ID);
    if (s.activeDefinitionId !== newModelId && !isWorkingDraftStarted(s.activeDefinitionId || 'default')) {
      // Carry typed-but-not-started setup details (organisation, assessor) over.
      try {
        const fromKey = getCaseStorageKey('assessment_all_v1', s.activeDefinitionId || 'default', 'assessment_all_v1');
        const toKey = getCaseStorageKey('assessment_all_v1', newModelId, 'assessment_all_v1');
        const typed = (JSON.parse(localStorage.getItem(fromKey) || '{}') || {})._meta;
        const target = JSON.parse(localStorage.getItem(toKey) || '{}') || {};
        if (typed && Object.keys(typed).length && !(target._meta && (target._meta.org || target._meta.assessor))) {
          localStorage.setItem(toKey, JSON.stringify({ ...target, _meta: { ...(target._meta || {}), ...typed } }));
        }
      } catch {}
      s.activeDefinitionId = newModelId;
    }

    // Migration (one-time): if old global assessments/systems exist, move them into the default definition bucket.
    // Legacy keys: companies_v1, systemsInventory_v1
    try {
      const legacyCompaniesRaw = localStorage.getItem('companies_v1');
      if (legacyCompaniesRaw) {
        const legacyCompanies = JSON.parse(legacyCompaniesRaw) || [];
        if (Array.isArray(legacyCompanies) && legacyCompanies.length && (!s.assessmentsByDefinitionId.default || s.assessmentsByDefinitionId.default.length === 0)) {
          s.assessmentsByDefinitionId.default = legacyCompanies;
          // remove legacy after successful migration to avoid leaking across cases
          localStorage.removeItem('companies_v1');
        }
      }
    } catch {}
    try {
      const legacySystemsRaw = localStorage.getItem('systemsInventory_v1');
      if (legacySystemsRaw) {
        const legacySystems = JSON.parse(legacySystemsRaw) || [];
        if (Array.isArray(legacySystems) && legacySystems.length && (!s.systemsByDefinitionId.default || s.systemsByDefinitionId.default.length === 0)) {
          s.systemsByDefinitionId.default = legacySystems;
          localStorage.removeItem('systemsInventory_v1');
        }
      }
    } catch {}
    try {
      saveDmaStateV2(s);
    } catch {}
    return s;
  });
  const definitionsById = (dmaState === null || dmaState === void 0 ? void 0 : dmaState.definitionsById) || {
    default: DEFAULT_DEFINITION
  };
  const definitionMetaById = (dmaState === null || dmaState === void 0 ? void 0 : dmaState.definitionMetaById) || {
    default: {
      id: 'default',
      label: 'Default',
      version: '1.0.0'
    }
  };
  const activeDefinitionId = definitionsById[dmaState.activeDefinitionId] ? dmaState.activeDefinitionId : 'default';
  const activeDefinition = definitionsById[activeDefinitionId] || DEFAULT_DEFINITION;

  // Model-scoped responses and drafts must survive switching in either direction.
  const handleDefinitionSwitch = nextId => {
    if (!definitionsById[nextId] || nextId === activeDefinitionId) return;
    localStorage.removeItem('autoResultsTab');
    setCompanyEditingId(null);
    setDmaState(prev => switchDefinition(prev, nextId));
  };

  useEffect(() => {
    saveDmaStateV2(dmaState);
  }, [dmaState]);

  // Case-aware storage keys (default case keeps legacy keys for compatibility)
  const ROADMAP_KEY = getCaseStorageKey('roadmap_rows_v2', activeDefinitionId, 'roadmap_rows_v2');

  const [live, setLive] = useState(false);
  const [hasSearchedOnce, setHasSearchedOnce] = useState(false);
  const [loading, setLoading] = useState(false);
  // Always start on the login screen.  Previously the app defaulted to the
  // assessment view, but for proper authentication flow we want to land on
  // the login screen first.  If you need to restore a different landing
  // page in future you can re-enable a localStorage override here.
  const getInitialScreen = () => 'assessment';
  const [screen, setScreen] = useState(getInitialScreen());
  const [assessmentSession, setAssessmentSession] = useState(0);

  // ROADMAP_KEY is case-aware (definition-driven). Increment the suffix when changing structure/default data.
  const [rows, setRows] = useState(() => {
    try {
      const s = localStorage.getItem(ROADMAP_KEY);
      return s ? mergeDefaultRoadmapRows(JSON.parse(s)) : DATA;
    } catch {
      return DATA;
    }
  });
  // Reload roadmap rows when switching assessment definition (case)
  useEffect(() => {
    try {
      const s = localStorage.getItem(ROADMAP_KEY);
      setRows(s ? mergeDefaultRoadmapRows(JSON.parse(s)) : DATA);
    } catch {
      setRows(DATA);
    }
  }, [ROADMAP_KEY]);
  useEffect(() => {
    try {
      localStorage.setItem(ROADMAP_KEY, JSON.stringify(rows));
    } catch {}
  }, [rows]);

  // ----------------------------------------------------------------------
  // ----------------------------------------------------------------------
  // Multi‑company state (case-scoped, v2)
  // Source of truth: dma_state_v2.assessmentsByDefinitionId[activeDefinitionId]
  const companies = React.useMemo(() => {
    return getAssessmentsForActiveDefinition(dmaState, activeDefinitionId);
  }, [dmaState, activeDefinitionId]);

  // Case-scoped setter compatible with existing call sites (supports functional updates).
  const setCompanies = React.useCallback(updater => {
    setDmaState(prev => {
      const current = getAssessmentsForActiveDefinition(prev, activeDefinitionId);
      const nextList = typeof updater === 'function' ? updater(current) : updater;
      const nextState = setAssessmentsForActiveDefinition(prev, activeDefinitionId, Array.isArray(nextList) ? nextList : []);
      try {
        saveDmaStateV2(nextState);
      } catch {}
      return nextState;
    });
  }, [activeDefinitionId, setDmaState]);


  // When switching definitions, clear any stale edit pointer so we never reference an ID from another case.
  const pendingEditIdRef = React.useRef(null);
  useEffect(() => {
    setCompanyEditingId(pendingEditIdRef.current);
    pendingEditIdRef.current = null;
  }, [activeDefinitionId]);
  const modelOptions = Object.keys(definitionsById).map(id => ({ id, name: definitionMetaById[id]?.displayName || definitionMetaById[id]?.label || id }));
  // The model is chosen per assessment on the setup page; carry the typed details over.
  const handleSetupModelChange = (nextId, meta) => {
    if (!definitionsById[nextId] || nextId === activeDefinitionId) return;
    try { localStorage.setItem(getCaseStorageKey('assessment_all_v1', nextId, 'assessment_all_v1'), JSON.stringify({ _meta: { ...(meta || {}) } })); } catch {}
    handleDefinitionSwitch(nextId);
  };
  // Settings: model for new assessments (null = newest built-in model). A new
  // assessment that has not started yet switches along, keeping the typed details.
  const handleNewAssessmentModelChange = chosenId => {
    const nextState = setNewAssessmentModel(dmaState, chosenId);
    setDmaState(nextState);
    const nextId = newAssessmentDefinitionId(nextState, LATEST_BUILTIN_ID);
    if ((companyEditingId === null || companyEditingId === undefined) && nextId !== activeDefinitionId && !isWorkingDraftStarted(activeDefinitionId)) {
      let meta = {};
      try { meta = (JSON.parse(localStorage.getItem(getCaseStorageKey('assessment_all_v1', activeDefinitionId, 'assessment_all_v1')) || '{}') || {})._meta || {}; } catch {}
      handleSetupModelChange(nextId, meta);
    }
  };
  const startNewAssessment = () => {
    const nextId = newAssessmentDefinitionId(dmaState, LATEST_BUILTIN_ID);
    try {
      localStorage.removeItem(getCaseStorageKey('assessment_all_v1', nextId, 'assessment_all_v1'));
      localStorage.removeItem('autoResultsTab');
    } catch {}
    pendingEditIdRef.current = null;
    setCompanyEditingId(null);
    setAssessmentSession(value => value + 1);
    if (nextId !== activeDefinitionId) setDmaState(previous => switchDefinition(previous, nextId));
    setScreen('assessment');
  };

  // ----------------------------------------------------------------------
  // Load a saved company assessment.  This helper writes the selected
  // company's responses into localStorage under the same key used by the
  // assessment screen and sets a flag so that the results tab is shown
  // immediately upon navigating back to the assessment.  If an error
  // occurs while saving to localStorage the user is notified.
  const loadCompany = (comp, defId) => {
    if (defId && defId !== activeDefinitionId && definitionsById[defId]) {
      try {
        localStorage.setItem(getCaseStorageKey('assessment_all_v1', defId, 'assessment_all_v1'), JSON.stringify(filterRespToDefinition(comp.resp || {}, definitionsById[defId])));
        localStorage.removeItem('autoResultsTab');
      } catch {}
      pendingEditIdRef.current = comp.id;
      setScreen('assessment');
      setDmaState(prev => switchDefinition(prev, defId));
      return;
    }
    try {
      // Persist the responses for the selected company so that the
      // AssessmentScreen can initialise its state from them.  Clone to
      // avoid mutation of the original object.
      localStorage.setItem(getCaseStorageKey('assessment_all_v1', activeDefinitionId, 'assessment_all_v1'), JSON.stringify(filterRespToDefinition(comp.resp || {}, activeDefinition)));
      // Navigate back to the assessment screen
      setScreen('assessment');
      // Remember which company is being edited so that saving updates
      // this entry rather than creating a new one.  We set
      // editingId here on the App component via closure.  When
      // assessment is completed and saved the id will be used to
      // locate the existing entry.
      try {
        setCompanyEditingId(comp.id);
      } catch {}
    } catch (e) {
      try {
        notify('Failed to load company');
      } catch {}
    }
  };

  // Auto-search logic when coming from assessment results
  useEffect(() => {
    if (screen === 'roadmap') {
      const shouldAutoSearch = localStorage.getItem('autoSearchFromAssessment');
      if (shouldAutoSearch === 'true') {
        // Clear the flag
        localStorage.removeItem('autoSearchFromAssessment');

        // Auto-trigger search and show results immediately
        if (filters.dimension) {
          setHasSearchedOnce(true);
          setLoading(true);

          // Simulate the actual search process
          setTimeout(() => {
            setLoading(false);
          }, 300);
        }
      }
    }
  }, [screen, filters.dimension, filters.subDimension, filters.practiceAreas]);

  // Track which saved company is currently being edited.  When
  // loading a company from the Companies screen the selected
  // company's id is stored here so that the assessment screen can
  // update that entry instead of creating a new one.  When starting
  // a fresh assessment this is reset to null.  This is separate
  // from the generic editingId used for roadmap rows to avoid
  // interfering with those edits.
  const [companyEditingId, setCompanyEditingId] = useState(null);

  // Generic editing state for roadmap rows.  See functions below for
  // roadmap editing.  We keep this separate from company editing to
  // avoid confusion.
  const [editingId, setEditingId] = useState(null);
  // Draft state for roadmap row editing.
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    const base = "SF Maturity Suite";
    if (screen === 'assessment') {
      // Set a concise page title that matches the navbar label
      document.title = "Maturity Assessment — " + base;
    } else if (screen === 'roadmap') {
      // Likewise update the roadmap title
      document.title = "Maturity Roadmap — " + base;
    } else if (screen === 'companies') {
      document.title = "Companies — " + base;
    } else {
      // Login screen title
      document.title = "Login — " + base;
    }
  }, [screen]);

  // Language state and persistence
  const getInitialLang = () => {
    try {
      const stored = localStorage.getItem('lang');
      if (stored) return stored;
    } catch {}
    return 'nl';
  };
  const [lang, setLang] = useState(getInitialLang());
  useEffect(() => {
    // Persist the language selection
    try {
      localStorage.setItem('lang', lang);
    } catch {}
    // Expose current language on the global window for components outside App
    if (typeof window !== 'undefined') {
      window.currentLang = lang;
    }
    // No DOM manipulation here; translation happens via translate() calls in JSX
  }, [lang]);

  // Local translator helper.  Wraps the global translate() with the
  // current language so that JSX can call t('Text') directly.
  const t = s => translate(s, lang);

  // ----------------------------------------------------------------------
  // Companies view component.  Displays a list of saved company assessments
  // with their maturity scores per dimension.  Provides a button to start a
  // new assessment (returns to the assessment screen).
  const CompaniesScreen = ({
    companies,
    setCompanies,
    activeDefinition,
    activeDefinitionId,
    onNewAssessment,
    heading = null,
    showNew = true
  }) => {
    // Compute summaries for each saved company
    // Use the currently active definition's dimensions (excluding the results tab)
    // so that the Companies table always reflects the active case.
    const dimsList = React.useMemo(() => {
      const def = activeDefinition || DEFAULT_DEFINITION;
      const rid = (def === null || def === void 0 ? void 0 : def.resultsDimensionId) || 'results';
      const dims = Array.isArray(def === null || def === void 0 ? void 0 : def.dimensions) ? def.dimensions : [];
      return dims.filter(d => d && d.criteria && d.criteria.length > 0 && d.id !== rid);
    }, [activeDefinition]);
    // Determine the total number of criteria across all dimensions.  This
    // remains constant for the lifetime of the component.
    const totalCriteria = React.useMemo(() => {
      return dimsList.reduce((sum, d) => sum + d.criteria.length, 0);
    }, []);
    const companiesWithDims = React.useMemo(() => {
      return companies.map(c => {
        // Compute per‑dimension scores and the number of answered criteria
        let answeredCount = 0;
        const dims = dimsList.map(d => {
          const ans = d.criteria.filter(crit => {
            var _c$resp;
            return (_c$resp = c.resp) === null || _c$resp === void 0 || (_c$resp = _c$resp[d.id]) === null || _c$resp === void 0 || (_c$resp = _c$resp[crit.id]) === null || _c$resp === void 0 ? void 0 : _c$resp.value;
          }).length;
          answeredCount += ans;
          const sc = ans ? (() => {
            const vals = d.criteria.map(crit => {
              var _c$resp2;
              return (_c$resp2 = c.resp) === null || _c$resp2 === void 0 || (_c$resp2 = _c$resp2[d.id]) === null || _c$resp2 === void 0 || (_c$resp2 = _c$resp2[crit.id]) === null || _c$resp2 === void 0 ? void 0 : _c$resp2.value;
            }).filter(v => typeof v === 'number' && v > 0);
            return vals.length ? Math.min(...vals) : 0;
          })() : 0;
          return {
            id: d.id,
            label: d.label,
            score: sc
          };
        });
        // Derive a human readable saved date string.  Use savedAt if available
        // (added when saving the company), otherwise fall back to the id which
        // also stores a timestamp.  Format using the locale to show date and
        // time.
        const timestamp = c.savedAt || c.id;
        const dateObj = new Date(timestamp);
        const dateStr = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        });
        return {
          ...c,
          dims,
          answeredCount,
          dateStr
        };
      });
    }, [companies, dimsList]);
    return /*#__PURE__*/React.createElement("main", {
      className: "px-4 md:px-6 lg:px-8 py-6 w-full max-w-none"
    }, /*#__PURE__*/React.createElement("section", {
      className: "rounded-2xl bg-card text-card-foreground p-6 shadow border border-border w-full space-y-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-lg font-semibold"
    }, heading || t('Companies')), showNew && /*#__PURE__*/React.createElement("button", {
      onClick: onNewAssessment,
      className: "inline-flex items-center gap-2 rounded-md bg-sky-600 text-white hover:bg-sky-700 px-4 py-2 text-sm font-medium"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "plus",
      className: "h-4 w-4"
    }), " ", t('New assessment'))), companiesWithDims.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "text-muted-foreground"
    }, t('No companies saved yet.')) : /*#__PURE__*/React.createElement("div", {
      className: "overflow-x-auto"
    }, /*#__PURE__*/React.createElement("table", {
      className: "min-w-full text-sm"
    }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
      className: "border-b border-border"
    }, /*#__PURE__*/React.createElement("th", {
      className: "text-left py-2 pr-4 font-medium"
    }, t('Company')), dimsList.map(d => /*#__PURE__*/React.createElement("th", {
      key: d.id,
      className: "text-left py-2 pr-4 font-medium"
    }, t(d.label))), /*#__PURE__*/React.createElement("th", {
      className: "text-left py-2 pr-4 font-medium"
    }, t('Actions')))), /*#__PURE__*/React.createElement("tbody", null, companiesWithDims.map(comp => {
      var _comp$meta;
      return /*#__PURE__*/React.createElement("tr", {
        key: comp.id,
        className: "border-b border-border"
      }, /*#__PURE__*/React.createElement("td", {
        className: "py-2 pr-4"
      }, /*#__PURE__*/React.createElement("div", {
        className: "font-medium"
      }, ((_comp$meta = comp.meta) === null || _comp$meta === void 0 ? void 0 : _comp$meta.org) || t('Unnamed')), /*#__PURE__*/React.createElement("div", {
        className: "text-xs text-muted-foreground"
      }, t('Saved on'), " ", comp.dateStr), /*#__PURE__*/React.createElement("div", {
        className: "text-xs text-muted-foreground"
      }, comp.answeredCount, "/", totalCriteria, " ", t('criteria answered'))), comp.dims.map(dd => /*#__PURE__*/React.createElement("td", {
        key: dd.id,
        className: "py-2 pr-4"
      }, dd.score ? `${t('Level')} ${dd.score}` : '-')), /*#__PURE__*/React.createElement("td", {
        className: "py-2 pr-4"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: () => loadCompany(comp, activeDefinitionId),
        className: "inline-flex items-center justify-center rounded-md p-2 hover:bg-accent",
        title: t('View assessment')
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "assessment",
        className: "h-4 w-4"
      })), /*#__PURE__*/React.createElement("button", {
        onClick: () => {
          try {
            const compResp = comp.resp || {};
            const meta = comp.meta || compResp && compResp._meta || {};
            exportToPDF({
              org: meta.org || '',
              assessor: meta.assessor || '',
              role: meta.role || ''
            }, [], {
              companyId: comp.id, response: compResp
            }, activeDefinition, activeDefinitionId);
          } catch (err) {
            console.error(err);
          }
        },
        className: "inline-flex items-center justify-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-accent ml-1",
        title: t('Download PDF report'),
        "aria-label": t('Download PDF report')
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "download",
        className: "h-3.5 w-3.5"
      }), "PDF"), /*#__PURE__*/React.createElement("button", {
        onClick: () => {
          try {
            const compResp = comp.resp || {};
            const meta = comp.meta || compResp && compResp._meta || {};
            exportToWord({
              org: meta.org || '',
              assessor: meta.assessor || '',
              role: meta.role || ''
            }, [], {
              companyId: comp.id,
              response: compResp
            }, activeDefinition, activeDefinitionId);
          } catch (err) {
            console.error(err);
          }
        },
        className: "inline-flex items-center justify-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-accent ml-1",
        title: t('Download Word report'),
        "aria-label": t('Download Word report')
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "download",
        className: "h-3.5 w-3.5"
      }), "Word"), /*#__PURE__*/React.createElement("button", {
        onClick: () => {
          // Ask for confirmation before deleting.  If the
          // user cancels the deletion simply return.
          const ok = window.confirm(t('Are you sure you want to delete this company?'));
          if (!ok) return;
          setCompanies(prev => prev.filter(c0 => c0.id !== comp.id));
          try {
            notify(t('Company deleted'));
          } catch {}
        },
        className: "inline-flex items-center justify-center rounded-md p-2 hover:bg-accent ml-1",
        title: t('Delete')
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "trash",
        className: "h-4 w-4"
      }))));
    }))))));
  };
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-chatgpt', 'theme-cursor', 'theme-nightblue');
    try {
      localStorage.setItem('theme', 'light');
      localStorage.removeItem('theme_variant');
    } catch {}
  }, []);

  // Removed early return for non-roadmap screens. The assessment screen will be rendered conditionally in the main return.

  const normalized = useMemo(() => {
    const f = {
      ...filters
    };
    if (f.level) f.transition = LEVEL_TO_TRANSITION[f.level];else if (f.transition) f.level = f.transition === "No forward transition" ? "Level 5" : TRANSITION_TO_LEVEL[f.transition];
    return f;
  }, [filters]);
  const activeRoadmapSortOrder = useMemo(() => {
    const dimensionOrder = new Map();
    const subDimensionOrderByDimension = new Map();
    const definitionDimensions = (activeDefinition && Array.isArray(activeDefinition.dimensions) ? activeDefinition.dimensions : DEFAULT_DEFINITION.dimensions).filter(d => d && d.id !== 'assessment_results' && d.id !== 'results' && Array.isArray(d.criteria) && d.criteria.length > 0);
    const addAlias = (map, key, index) => {
      if (key && !map.has(key)) map.set(key, index);
    };
    const getDimensionLabels = dim => [dim && dim.label, dim && dim.name, dim && dim.title, dim && dim.id].filter(Boolean);
    const getSubDimensionLabels = item => {
      if (typeof item === 'string') return [item];
      return [item && item.subDimension, item && item.label, item && item.name, item && item.title, item && item.id].filter(Boolean);
    };
    definitionDimensions.forEach((dim, dimIndex) => {
      const dimLabels = getDimensionLabels(dim);
      dimLabels.forEach(label => addAlias(dimensionOrder, label, dimIndex));
      const primaryDimLabel = dimLabels[0] || '';
      const subMap = new Map();
      const rawItems = Array.isArray(dim && dim.criteria) ? dim.criteria : Array.isArray(dim && dim.subDimensions) ? dim.subDimensions : Array.isArray(dim && dim.sub_dimensions) ? dim.sub_dimensions : [];
      rawItems.forEach(item => {
        const labels = getSubDimensionLabels(item);
        const currentIndex = subMap.size;
        labels.forEach(label => addAlias(subMap, label, currentIndex));
      });
      dimLabels.forEach(label => subDimensionOrderByDimension.set(label, subMap));
      if (primaryDimLabel && (SUB_DIMENSIONS[primaryDimLabel] || []).length && subMap.size === 0) {
        const fallbackMap = new Map();
        SUB_DIMENSIONS[primaryDimLabel].forEach((sd, idx) => fallbackMap.set(sd, idx));
        dimLabels.forEach(label => subDimensionOrderByDimension.set(label, fallbackMap));
      }
    });
    return { dimensionOrder, subDimensionOrderByDimension };
  }, [activeDefinition]);

  const filteredRows = useMemo(() => {
    var _f$practiceAreas;
    const f = normalized;
    const hasPA = false;
    return rows.filter(r => {
      if (!hasPA && !f.dimension) return false;
      if (f.dimension && r.dimension !== f.dimension) return false;
      if (f.subDimension) {
        const rowSubDims = Array.isArray(r.subDimension) ? r.subDimension : r.subDimension ? [r.subDimension] : [];
        const rowPracticeAreas = Array.isArray(r.practiceAreas) ? r.practiceAreas : [];
        const aliasPracticeAreas = SUB_DIMENSION_PRACTICE_AREA_ALIASES[`${f.dimension || ''}||${f.subDimension}`] || [];
        const acceptedSubDimensionValues = [f.subDimension, ...aliasPracticeAreas];
        if (![...rowSubDims, ...rowPracticeAreas].some(v => acceptedSubDimensionValues.includes(v))) return false;
      }
      if (f.level && r.level !== f.level) return false;
      if (f.transition && f.transition !== "No forward transition" && r.transition !== f.transition) return false;
      if (hasPA) {
        const hasAny = r.practiceAreas.some(pa => f.practiceAreas.includes(pa));
        if (!hasAny) return false;
      }
      return true;
    }).sort((a, b) => {
      const transitionIdx = t => {
        if (t === "No forward transition") return 99;
        const idx = TRANSITIONS.indexOf(t);
        return idx === -1 ? 98 : idx;
      };
      const dimensionIdx = r => {
        const dim = r.dimension || f.dimension || "";
        const activeIdx = activeRoadmapSortOrder.dimensionOrder.get(dim);
        if (typeof activeIdx === 'number') return activeIdx;
        const fallbackIdx = DIMENSIONS.indexOf(dim);
        return fallbackIdx === -1 ? 999 : fallbackIdx;
      };
      const subDimensionIdx = r => {
        const dim = r.dimension || f.dimension || "";
        const sd = inferRoadmapSubDimension(r) || (Array.isArray(r.subDimension) ? r.subDimension[0] : r.subDimension) || "";
        const activeMap = activeRoadmapSortOrder.subDimensionOrderByDimension.get(dim);
        if (activeMap && typeof activeMap.get(sd) === 'number') return activeMap.get(sd);
        const fallbackList = SUB_DIMENSIONS[dim] || [];
        const fallbackIdx = fallbackList.indexOf(sd);
        return fallbackIdx === -1 ? 999 : fallbackIdx;
      };
      return dimensionIdx(a) - dimensionIdx(b) || subDimensionIdx(a) - subDimensionIdx(b) || transitionIdx(a.transition) - transitionIdx(b.transition);
    });
  }, [rows, normalized, activeRoadmapSortOrder]);

  const roadmapDimensionItems = useMemo(() => {
    // Dimension dropdown must be scoped to the active assessment definition only.
    // Do not mix in default dimensions or dimensions from roadmap rows belonging to other definitions.
    const definitionDimensions = (activeDefinition && Array.isArray(activeDefinition.dimensions) ? activeDefinition.dimensions : DEFAULT_DEFINITION.dimensions).filter(d => d && d.id !== 'assessment_results' && d.id !== 'results' && Array.isArray(d.criteria) && d.criteria.length > 0);
    const vals = definitionDimensions.map(d => d && (d.label || d.name || d.title || d.id)).filter(Boolean);
    // Safe fallback only for a corrupt/missing definition object; normal default and imported definitions are definition-driven.
    return vals.length ? Array.from(new Set(vals)) : Array.from(new Set(DIMENSIONS.filter(Boolean)));
  }, [activeDefinition]);
  React.useEffect(() => {
    // If the active definition changes while the roadmap is open, remove stale filters from the previous definition.
    if (filters.dimension && roadmapDimensionItems.length && !roadmapDimensionItems.includes(filters.dimension)) {
      setFilters(f => ({
        ...f,
        dimension: "",
        subDimension: "",
        practiceAreas: []
      }));
      setHasSearchedOnce(false);
      setLive(false);
    }
  }, [activeDefinitionId, roadmapDimensionItems, filters.dimension]);
  const roadmapSubDimensionItems = useMemo(() => {
    // Keep Roadmap sub-dimensions aligned with the Assessment screen.
    // Do not add sub-dimensions inferred from roadmap rows; those can include
    // legacy or generic roadmap labels that are not available as assessment tabs/cards.
    const definitionDimensions = (activeDefinition && Array.isArray(activeDefinition.dimensions) ? activeDefinition.dimensions : DEFAULT_DEFINITION.dimensions).filter(d => d && d.id !== 'assessment_results' && d.id !== 'results' && Array.isArray(d.criteria) && d.criteria.length > 0);
    const getDimensionLabels = dim => [dim && dim.label, dim && dim.name, dim && dim.title, dim && dim.id].filter(Boolean);
    const selectedDim = definitionDimensions.find(dim => getDimensionLabels(dim).includes(filters.dimension));
    if (!selectedDim) return [];
    const getItemDisplayLabel = item => {
      if (typeof item === 'string') return item;
      return item && (item.label || item.name || item.title || item.subDimension || item.id);
    };
    const rawItems = Array.isArray(selectedDim.criteria) ? selectedDim.criteria : Array.isArray(selectedDim.subDimensions) ? selectedDim.subDimensions : Array.isArray(selectedDim.sub_dimensions) ? selectedDim.sub_dimensions : [];
    const vals = rawItems.map(getItemDisplayLabel).filter(Boolean);
    // Only fall back to the legacy static list if a malformed definition has no
    // assessment criteria/sub-dimensions. Normal default/imported definitions are definition-driven.
    if (!vals.length) (SUB_DIMENSIONS[filters.dimension || ""] || []).forEach(sd => vals.push(sd));
    return Array.from(new Set(vals));
  }, [activeDefinition, filters.dimension]);
  React.useEffect(() => {
    // If the selected Dimension changes, or the active definition changes, clear
    // any sub-dimension that is not present in the Assessment screen list.
    if (filters.subDimension && !roadmapSubDimensionItems.includes(filters.subDimension)) {
      setFilters(f => ({
        ...f,
        subDimension: "",
        practiceAreas: []
      }));
      setHasSearchedOnce(false);
      setLive(false);
    }
  }, [activeDefinitionId, roadmapSubDimensionItems, filters.subDimension]);
  const showResults = live || hasSearchedOnce || ((filters.dimension || (filters.practiceAreas || []).length > 0) && !loading);
  function onExport() {
    if (!showResults || loading) {
      alert("Nothing to export");
      return;
    }
    const html = buildExcelHtml(filteredRows);
    downloadBlob("roadmap_export.xls", "application/vnd.ms-excel;charset=utf-8", html);
  }
  const startEdit = r => {
    const seeded = {
      ...JSON.parse(JSON.stringify(r)),
      _tx_interventions: (r.interventions || []).join(", "),
      _tx_practices: (r.practices || []).join(", "),
      _tx_roles: (r.roles || []).join(", "),
      _tx_metrics: (r.metrics || []).join(", ")
    };
    setEditingId(r.id);
    setDraft(seeded);
  };
  const saveRow = () => {
    var _draft$_tx_interventi, _draft$_tx_practices, _draft$_tx_roles, _draft$_tx_metrics;
    if (!draft) return;
    // Build a clean record by parsing freeform strings into arrays
    const toSave = JSON.parse(JSON.stringify(draft));
    toSave.interventions = parseListMultiline((_draft$_tx_interventi = draft._tx_interventions) !== null && _draft$_tx_interventi !== void 0 ? _draft$_tx_interventi : (draft.interventions || []).join(", "));
    toSave.practices = parseListMultiline((_draft$_tx_practices = draft._tx_practices) !== null && _draft$_tx_practices !== void 0 ? _draft$_tx_practices : (draft.practices || []).join(", "));
    toSave.roles = parseListMultiline((_draft$_tx_roles = draft._tx_roles) !== null && _draft$_tx_roles !== void 0 ? _draft$_tx_roles : (draft.roles || []).join(", "));
    toSave.metrics = parseListMultiline((_draft$_tx_metrics = draft._tx_metrics) !== null && _draft$_tx_metrics !== void 0 ? _draft$_tx_metrics : (draft.metrics || []).join(", "));
    delete toSave._tx_interventions;
    delete toSave._tx_practices;
    delete toSave._tx_roles;
    delete toSave._tx_metrics;
    setRows(prev => prev.map(r => r.id === editingId ? toSave : r));
    setEditingId(null);
    setDraft(null);
    notify("Row saved");
  };
  const deleteRow = id => {
    if (!confirm("Delete this row?")) return;
    setRows(prev => prev.filter(r => r.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setDraft(null);
    }
    notify("Row deleted");
  };
  const addRow = () => {
    const dim = filters.dimension || DIMENSIONS[0];
    const trans = filters.transition || "Level 1 to 2";
    const lvl = trans === "No forward transition" ? "Level 5" : TRANSITION_TO_LEVEL[trans];
    const id = "new-" + Date.now();
    const newRow = {
      id,
      dimension: dim,
      transition: trans,
      level: lvl,
      objective: "",
      interventions: [],
      practices: [],
      roles: [],
      practiceAreas: [],
      metrics: []
    };
    setRows(prev => [newRow, ...prev]);
    setEditingId(id);
    setDraft({
      ...newRow,
      _tx_interventions: "",
      _tx_practices: "",
      _tx_roles: "",
      _tx_metrics: ""
    });
  };
  const activeCompany = companies.find(company => company && company.id === companyEditingId);
  const activeOrganisation = activeCompany && activeCompany.meta && activeCompany.meta.org || activeCompany && activeCompany.resp && activeCompany.resp._meta && activeCompany.resp._meta.org || '';
  const allCompanies = Object.entries(dmaState.assessmentsByDefinitionId || {}).flatMap(([defId, list]) => definitionsById[defId] && Array.isArray(list) ? list.filter(Boolean).map(company => ({ company, defId })) : []);
  const getCompanyProgress = (company, defId) => getAssessmentProgress(company, definitionsById[defId] || DEFAULT_DEFINITION);
  return /*#__PURE__*/React.createElement("div", {
    className: "w-full dma-workspace" + (sidebarCollapsed ? " dma-workspace-collapsed" : "")
  }, /*#__PURE__*/React.createElement("header", {
    className: "sticky top-0 z-10 text-white shadow"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center px-4 md:px-6 lg:px-8 py-3 w-full"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-base font-semibold"
  }, screen === 'assessment' ? activeOrganisation || t('Assessment workspace') : screen === 'roadmap' ? activeOrganisation || t('Maturity Roadmap') : t('Companies'))), /*#__PURE__*/React.createElement("aside", {
    className: "dma-sidebar" + (sidebarCollapsed ? " is-collapsed" : ""),
    "aria-label": t('Main navigation')
  }, /*#__PURE__*/React.createElement("div", {
    className: "dma-sidebar-brand"
  }, /*#__PURE__*/React.createElement(DmaBrand, { compact: true }), /*#__PURE__*/React.createElement(Button, {
    variant: "ghost", size: "icon", className: "dma-sidebar-toggle",
    title: t(sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'),
    "aria-label": t(sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'),
    onClick: () => setSidebarCollapsed(value => !value)
  }, /*#__PURE__*/React.createElement("span", { "aria-hidden": "true", className: "text-lg leading-none" }, "•••"))), [['assessment', 'Maturity Assessment', 'chart'], ['roadmap', 'Maturity Roadmap', 'grid'], ['companies', 'Companies', 'briefcase']].map(item => /*#__PURE__*/React.createElement(React.Fragment, { key: item[0] }, /*#__PURE__*/React.createElement(Button, {
    variant: screen === item[0] ? "default" : "ghost", className: "dma-sidebar-link", title: t(item[1]), onClick: () => setScreen(item[0])
  }, /*#__PURE__*/React.createElement(Icon, { name: item[2], className: "h-5 w-5" }), /*#__PURE__*/React.createElement("span", null, t(item[1]))), item[0] === 'assessment' && allCompanies.length > 0 && /*#__PURE__*/React.createElement("div", { className: "dma-sidebar-projects" }, allCompanies.map(({ company, defId }) => {
    const organisation = company.meta && company.meta.org || company.resp && company.resp._meta && company.resp._meta.org || t('Unnamed');
    const progress = getCompanyProgress(company, defId);
    return /*#__PURE__*/React.createElement("button", { key: `${defId}-${company.id}`, className: "dma-sidebar-project" + (company.id === companyEditingId && defId === activeDefinitionId ? " is-active" : ""), title: `${t('Continue assessment')}: ${organisation}`, onClick: () => loadCompany(company, defId) }, /*#__PURE__*/React.createElement("span", null, organisation), /*#__PURE__*/React.createElement("small", null, (progress.completed ? t('Completed') : `${progress.percentage}% · ${t('In progress')}`) + (modelOptions.length > 1 ? ` · ${(modelOptions.find(m => m.id === defId) || {}).name || defId}` : '')));
  })))), /*#__PURE__*/React.createElement("div", { className: "dma-sidebar-footer" }, /*#__PURE__*/React.createElement("div", { className: "dma-language", "aria-label": t('Language') }, ['nl', 'en'].map(code => /*#__PURE__*/React.createElement(Button, { key: code, size: "sm", variant: lang === code ? "default" : "ghost", onClick: () => { if (typeof window !== 'undefined') window.currentLang = code; setLang(code); } }, code.toUpperCase()))), /*#__PURE__*/React.createElement(DmaSettings, { language: lang, collapsed: sidebarCollapsed, models: modelOptions, latestId: LATEST_BUILTIN_ID, value: dmaState.newAssessmentModelId && definitionsById[dmaState.newAssessmentModelId] ? dmaState.newAssessmentModelId : null, onChange: handleNewAssessmentModelChange }), /*#__PURE__*/React.createElement(SelfAssessmentPanel, { language: lang, collapsed: sidebarCollapsed }), /*#__PURE__*/React.createElement(DmaAccess, { language: lang, collapsed: sidebarCollapsed, onOpenAdmin: () => setShowAdminDrawer(true) }), /*#__PURE__*/React.createElement("img", { src: nxtgenLogo, alt: "empowered by NXTGEN hightech", className: "dma-nxtgen" }), /*#__PURE__*/React.createElement(Button, { variant: "ghost", className: "dma-sidebar-link", onClick: () => supabase.auth.signOut().finally(() => { window.location.href = '/auth'; }) }, /*#__PURE__*/React.createElement(Icon, { name: "logout", className: "h-5 w-5" }), /*#__PURE__*/React.createElement("span", null, t('Log out')))))), screen === 'roadmap' ? /*#__PURE__*/React.createElement("main", {
    className: "px-4 md:px-6 lg:px-8 py-6 w-full max-w-none"
  }, /*#__PURE__*/React.createElement("section", {
    className: "rounded-2xl bg-card text-card-foreground p-4 shadow border border-border w-full"
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Dimension'), " ", /*#__PURE__*/React.createElement("span", {
    className: "text-destructive"
  }, "*")), /*#__PURE__*/React.createElement(Select, {
    value: filters.dimension || "",
    onValueChange: v => setFilters(f => {
      const nextDimension = v || "";
      return {
        ...f,
        dimension: nextDimension,
        // Preserve dimension-overview behaviour: do not silently narrow the
        // results to the first sub-dimension when the dimension changes.
        subDimension: "",
        level: "",
        transition: ""
      };
    }),
    placeholder: t('Select dimension'),
    items: ["", ...roadmapDimensionItems].filter(Boolean)
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Sub-dimension')), /*#__PURE__*/React.createElement(Select, {
    value: filters.subDimension || "",
    onValueChange: v => setFilters(f => ({
      ...f,
      subDimension: v || "",
      level: "",
      transition: ""
    })),
    placeholder: t('Select sub-dimension'),
    items: ["", ...roadmapSubDimensionItems].filter(Boolean)
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Maturity')), /*#__PURE__*/React.createElement(Select, {
    value: filters.level || "",
    onValueChange: v => setFilters(f => ({
      ...f,
      level: v || "",
      transition: v ? LEVEL_TO_TRANSITION[v] : ""
    })),
    placeholder: t('Any level'),
    items: ["", ...LEVELS].filter(Boolean)
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Label, null, t('Maturity transition level')), /*#__PURE__*/React.createElement(Select, {
    value: filters.transition || "",
    onValueChange: v => setFilters(f => ({
      ...f,
      transition: v || "",
      level: v ? v === "No forward transition" ? "Level 5" : TRANSITION_TO_LEVEL[v] : ""
    })),
    placeholder: t('Select transition'),
    items: ["", ...TRANSITIONS, ...(filters.level === "Level 5" ? ["No forward transition"] : [])].filter(Boolean)
  }))), /*#__PURE__*/React.createElement("div", {
    className: "mt-4 flex flex-wrap items-center gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ml-auto flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => {
      if (!showResults || loading) {
        notify(t("No results to export. Please select roadmap filters first."));
        return;
      }
      const assessmentData = getAssessmentData();
      exportToPDF(assessmentData, filteredRows, {
        ...(filters || {}),
        companyId: typeof companyEditingId !== 'undefined' ? companyEditingId : null
      }, activeDefinition, activeDefinitionId);
    },
    className: "inline-flex items-center gap-2 bg-white border-gray-300 hover:bg-gray-50"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    className: "h-4 w-4 text-gray-700"
  }), " PDF"), /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: () => {
      if (!showResults || loading) {
        notify(t("No results to export. Please select roadmap filters first."));
        return;
      }
      const assessmentData = getAssessmentData();
      exportToWord(assessmentData, filteredRows, {
        ...(filters || {}),
        companyId: typeof companyEditingId !== 'undefined' ? companyEditingId : null
      }, activeDefinition, activeDefinitionId);
    },
    className: "inline-flex items-center gap-2 bg-white border-gray-300 hover:bg-gray-50"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download",
    className: "h-4 w-4 text-gray-700"
  }), " Word"), /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: onExport
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "download"
  }), " Excel")))), loading ? /*#__PURE__*/React.createElement("div", {
    className: "mt-4 flex items-center gap-2 text-muted-foreground"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "loader2",
    className: "h-4 w-4 animate-spin"
  }), /*#__PURE__*/React.createElement("span", null, t("Loading…"))) : null, !showResults && !loading ? /*#__PURE__*/React.createElement("div", {
    className: "mt-6 text-muted-foreground"
  }, t("Select roadmap filters to view results.")) : null, showResults && !loading ? /*#__PURE__*/React.createElement("section", {
    className: "mt-4 overflow-hidden rounded-2xl bg-card text-card-foreground shadow border border-border w-full"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap items-center justify-between border-b border-border px-5 py-5 gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-muted-foreground"
  }, filteredRows.length, " ", t("result(s)")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2"
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "outline",
    onClick: addRow
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "plus"
  }), " ", t('Add row')))), /*#__PURE__*/React.createElement("div", {
    className: "overflow-x-auto"
  }, /*#__PURE__*/React.createElement("table", {
    className: "w-full table-fixed min-w-[820px]"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-muted/40"
  }, /*#__PURE__*/React.createElement("tr", {
    className: "text-left"
  }, /*#__PURE__*/React.createElement("th", {
    className: "px-5 py-5 text-left text-[13.5px] font-semibold tracking-wide w-[34%]"
  }, t('Transition Objective')), /*#__PURE__*/React.createElement("th", {
    className: "px-5 py-5 text-left text-[13.5px] font-semibold tracking-wide w-[31%]"
  }, t('Interventions')), /*#__PURE__*/React.createElement("th", {
    className: "px-5 py-5 text-left text-[13.5px] font-semibold tracking-wide w-[35%]"
  }, t('Practices')), /*#__PURE__*/React.createElement("th", {
    className: "px-5 py-5 text-left text-[13.5px] font-semibold tracking-wide w-[84px] text-center"
  }))), /*#__PURE__*/React.createElement("tbody", null, filteredRows.flatMap(r => {
    const isEditing = editingId === r.id;
    const view = isEditing && draft ? draft : r;
    if (isEditing) {
      var _view$_tx_interventio, _view$_tx_practices;
      // In edit mode, render a single row without row spans for Maturity/Transition
      return /*#__PURE__*/React.createElement("tr", {
        key: r.id,
        className: "odd:bg-muted/20 hover:bg-muted/30 transition-colors align-top border-t border-border"
      }, /*#__PURE__*/React.createElement("td", {
        className: "px-5 py-5"
      }, /*#__PURE__*/React.createElement(Input, {
        value: view.objective || "",
        onChange: e => setDraft(d => ({
          ...d,
          objective: e.target.value
        }))
      }), /*#__PURE__*/React.createElement("div", {
        className: "mt-1 text-xs text-muted-foreground"
      }, view.subDimension || view.dimension, " • ", view.transition)), /*#__PURE__*/React.createElement("td", {
        className: "px-5 py-5"
      }, /*#__PURE__*/React.createElement(TextArea, {
        rows: 3,
        value: (_view$_tx_interventio = view._tx_interventions) !== null && _view$_tx_interventio !== void 0 ? _view$_tx_interventio : listToString(view.interventions),
        onChange: e => setDraft(d => ({
          ...d,
          _tx_interventions: e.target.value
        }))
      })), /*#__PURE__*/React.createElement("td", {
        className: "px-5 py-5"
      }, /*#__PURE__*/React.createElement(TextArea, {
        rows: 3,
        value: (_view$_tx_practices = view._tx_practices) !== null && _view$_tx_practices !== void 0 ? _view$_tx_practices : listToString(view.practices),
        onChange: e => setDraft(d => ({
          ...d,
          _tx_practices: e.target.value
        }))
      })), /*#__PURE__*/React.createElement("td", {
        className: "px-2 py-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex justify-center gap-1"
      }, /*#__PURE__*/React.createElement(Button, {
        variant: "ghost",
        className: "p-2",
        onClick: saveRow,
        title: `${t('Save')} row`
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "check"
      })), /*#__PURE__*/React.createElement(Button, {
        variant: "ghost",
        className: "p-2",
        onClick: () => deleteRow(r.id),
        title: `${t('Delete')} row`
      }, /*#__PURE__*/React.createElement(Icon, {
        name: "x"
      })))));
    }
    // Not editing: produce multiple rows with row spans only for objective and actions
    const count = view.interventions && view.interventions.length || 1;
    return view.interventions.map((_, idx) => /*#__PURE__*/React.createElement("tr", {
      key: `${r.id}-${idx}`,
      className: "odd:bg-muted/20 hover:bg-muted/30 transition-colors align-top border-t border-border"
    }, idx === 0 && /*#__PURE__*/React.createElement("td", {
      className: "px-5 py-5",
      rowSpan: count
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-medium"
    }, view.objective || "(no objective)"), /*#__PURE__*/React.createElement("div", {
      className: "mt-1 text-xs text-muted-foreground"
    }, view.subDimension || view.dimension, " • ", view.transition)), /*#__PURE__*/React.createElement("td", {
      className: "px-5 py-5"
    }, view.interventions[idx] || ""), /*#__PURE__*/React.createElement("td", {
      className: "px-5 py-5"
    }, view.practices && idx < view.practices.length ? view.practices[idx] : ""), idx === 0 && /*#__PURE__*/React.createElement("td", {
      className: "px-2 py-3",
      rowSpan: count
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-center gap-1"
    }, /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      className: "p-2",
      onClick: () => startEdit(r),
      title: `${t('Edit')} row`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "pencil"
    })), /*#__PURE__*/React.createElement(Button, {
      variant: "ghost",
      className: "p-2",
      onClick: () => deleteRow(r.id),
      title: `${t('Delete')} row`
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "x"
    }))))));
  }))))) : null) : screen === 'companies' ? (() => {
    // One table per model that has saved assessments (the active model first), so
    // switching models never hides companies assessed with another model.
    const ids = Object.keys(definitionsById).filter(id => id === activeDefinitionId || getAssessmentsForActiveDefinition(dmaState, id).length);
    ids.sort((a, b) => (a === activeDefinitionId ? -1 : b === activeDefinitionId ? 1 : 0));
    const several = ids.length > 1;
    return /*#__PURE__*/React.createElement(React.Fragment, null, ids.map((id, index) => /*#__PURE__*/React.createElement(CompaniesScreen, {
      key: `${id}-${companyEditingId === null || companyEditingId === undefined ? 'new' : companyEditingId}`,
      companies: id === activeDefinitionId ? companies : getAssessmentsForActiveDefinition(dmaState, id),
      setCompanies: id === activeDefinitionId ? setCompanies : updater => setDmaState(prev => {
        const current = getAssessmentsForActiveDefinition(prev, id);
        const nextList = typeof updater === 'function' ? updater(current) : updater;
        const nextState = setAssessmentsForActiveDefinition(prev, id, Array.isArray(nextList) ? nextList : []);
        try { saveDmaStateV2(nextState); } catch {}
        return nextState;
      }),
      activeDefinition: definitionsById[id],
      activeDefinitionId: id,
      onNewAssessment: startNewAssessment,
      heading: several ? `${t('Companies')} · ${(modelOptions.find(m => m.id === id) || {}).name || id}` : null,
      showNew: index === 0
    })));
  })() :
  /*#__PURE__*/
  // Render the full assessment screen when not on the roadmap or companies page
  React.createElement(AssessmentScreen, {
    key: `${activeDefinitionId}-${assessmentSession}`,
    setScreen: setScreen,
    setFilters: setFilters,
    companies: companies,
    setCompanies: setCompanies,
    activeDefinition: activeDefinition,
    activeDefinitionId: activeDefinitionId,
    companyEditingId: companyEditingId,
    setCompanyEditingId: setCompanyEditingId,
    models: modelOptions,
    onModelChange: handleSetupModelChange,
    onNewAssessment: startNewAssessment
  }), /*#__PURE__*/React.createElement(AdminDrawer, {
    open: showAdminDrawer,
    onClose: () => setShowAdminDrawer(false),
    dmaState: dmaState,
    setDmaState: setDmaState
  }));
}


export { App, ErrorBoundary };
