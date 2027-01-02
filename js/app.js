// Main CivicSurvey v5.0 page controller. Exports App.page so manual UI buttons,
// site-actions.js, and site.js confirmation dialogs share one single source of truth.

import { SurveyData } from "./survey-data.js";
import { SurveyStore } from "./survey-store.js";
import { FloorplanSvg } from "./floorplan-svg.js";
import { MeshV3, computeReceiptHash } from "./mesh-v3.js";
import {
  REFERENCE_SCALE_PRESETS,
  computeScaleCalibration,
  analyzeDefectImageData,
  buildAnnotatedEngineeringReportPayload,
  buildAnnotatedEngineeringReportHtml,
  normalizePeerAgentUrl,
  buildSimulatedPeerCard,
} from "./photo-analyzer.js";

const I18N = {
  zh: {
    buildingChip: "海景大廈 · 72 戶 · 1968",
    kpiRisk: "風險指數",
    kpiCost: "維修總額",
    kpiCo2: "已減隱含碳",
    techDetails: "技術詳情 (OAW)",
    floorplanTitle: "樓宇檢驗平面圖",
    floorplanHint: "點選破損點查看詳情，或點選區域新增記錄",
    filterAll: "全部",
    filterA: "A 級",
    filterB: "B 級",
    filterC: "C 級",
    switchAllEco: "一鍵全轉低碳",
    addDefectBtn: "+ 新增破損點",
    uploadPhotoBtn: "📷 照片分析",
    paTitle: "多尺度 Hessian 裂縫視覺量度",
    paSampleBtn: "示範裂縫圖",
    paRulerBtn: "📏 拖曳量尺",
    paRulerActive: "📏 拖曳中…",
    paLegEdge: "Hessian 裂縫骨架 (σ=1,2)",
    paLegSpall: "剝落／鏽蝕",
    paLegMoist: "滲水濕區",
    paEdgeLbl: "脊線 / 長度",
    paCrackLbl: "校準裂縫闊度",
    paMoistLbl: "濕區 / 剝落",
    paClassLbl: "建議級別",
    paExportReport: "匯出 Cap. 123 報告",
    paLogNegotiate: "加入平面圖並議價",
    paDropHint: "拖放實地破損照片至此進行 Hessian 多尺度裂縫分析",
    choreoTitle: "即時 OAW JSON-RPC 2.0 協同編排追蹤",
    peerProbeTitle: "OAW 聯邦節點即時探測 (Connections Map)",
    probePeerBtn: "探測節點",
    dlTraceBtn: "下載 SHA-256 追蹤 JSON",
    step1Title: "選擇破損區域",
    step2Title: "切換減碳物料方案",
    step3Title: "封存並列印 Cap. 123 證書",
    sealNamePh: "簽署人姓名（如：張伯威）",
    sealMore: "選項",
    sealRoleLbl: "職銜",
    sealDateLbl: "截標日期",
    sealBtn: "封存 SHA-256",
    printCertBtn: "列印雙語證書",
    addDefectTitle: "新增破損點",
    lblZone: "建築區域",
    lblSeverity: "嚴重級別",
    lblDesc: "破損描述",
    descPh: "例如：三樓天花石屎剝落見鏽蝕箍筋",
    lblMethod: "修葺工法",
    lblMaterial: "物料規格",
    lblQty: "數量",
    lblMoisture: "含水率 (%)",
    lblCrack: "裂縫 (mm)",
    lblNote: "現場備註",
    notePh: "選填：熱成像或錘擊測試結果",
    submitDefectBtn: "加入平面圖",
    drawerTitle: "技術詳情 · Agent Inspector",
    tabMesh: "四跳聯邦",
    tabAi: "AI 智能體",
    tabLedger: "工料帳本",
    tabLinks: "協議清單",
    lblGrid: "電網碳排",
    lblPack: "維修方案",
    btnReplay: "▶ 重播四跳聯邦",
    wireTitle: "OAW 通訊追蹤（零私隱 · PIN 隔離）",
    thPack: "方案",
    thCost: "總額",
    thLevy: "每戶",
    thCo2: "隱含碳",
    thSaved: "減碳",
    thAbate: "邊際成本",
    thStd: "標準",
    thClass: "級別",
    thDefect: "破損項目",
    thQty: "數量",
    thSpec: "規格",
    exportJson: "匯出 JSON",
    dossiersTitle: "已封存 SHA-256 標書紀錄",
    linkGbTitle: "GreenBid 低碳物料交易所",
    linkGbSub: "聯邦合作節點 · 40% GGBS / 零 VOC 報價",
    linkInsTitle: "OAW Mesh Inspector 規範檢測器",
    linkInsSub: "MVP Profile 0.3 · 34/34 驗證面板",
    linkCpTitle: "CarbonPulse 電網碳排預言機 ↗",
    linkCpSub: "跨站合作節點 · 中電 0.50 / 港燈 0.59",
    svgTitle: "海景大廈 · 典型平台層平面圖（1:200 · 示範數據）",
    svgNorth: "北 ↑ · 第123章 強制驗樓",
    svgLegend: "點選紅／橙／青圓點檢視詳情 · 點選建築區域快速新增破損點",
  },
  en: {
    buildingChip: "Harbourview · 72 units · 1968",
    kpiRisk: "Risk",
    kpiCost: "Repair BOQ",
    kpiCo2: "CO₂ Saved",
    techDetails: "Inspector (OAW)",
    floorplanTitle: "Building Inspection Plan",
    floorplanHint: "Click any pin to inspect, or click a zone to add a defect",
    filterAll: "All",
    filterA: "Class A",
    filterB: "Class B",
    filterC: "Class C",
    switchAllEco: "All Low-Carbon",
    addDefectBtn: "+ Add Pin",
    uploadPhotoBtn: "📷 Analyze Photo",
    paTitle: "Multi-Scale Hessian Crack Metrology",
    paSampleBtn: "Demo Crack",
    paRulerBtn: "📏 Drag Ruler",
    paRulerActive: "📏 Dragging…",
    paLegEdge: "Hessian Skeleton (σ=1,2)",
    paLegSpall: "Spalling / Rust",
    paLegMoist: "Moisture Zone",
    paEdgeLbl: "Ridge / Length",
    paCrackLbl: "Calibrated Width",
    paMoistLbl: "Moist / Spall",
    paClassLbl: "MBIS Class",
    paExportReport: "Cap. 123 PNG Report",
    paLogNegotiate: "Log Pin & Negotiate",
    paDropHint: "Drop a real defect photo here for Multi-Scale Hessian crack analysis",
    choreoTitle: "Live OAW JSON-RPC 2.0 Choreography Trace",
    peerProbeTitle: "Live OAW Peer Federation Probe (Connections Map)",
    probePeerBtn: "Probe Peer",
    dlTraceBtn: "Download SHA-256 Trace JSON",
    step1Title: "Inspect Defect",
    step2Title: "Low-Carbon Material",
    step3Title: "Seal & Print Cap. 123 Certificate",
    sealNamePh: "Signatory name (e.g. Pak Wai Cheung)",
    sealMore: "More",
    sealRoleLbl: "Role",
    sealDateLbl: "Close Date",
    sealBtn: "Seal SHA-256",
    printCertBtn: "Print Certificate",
    addDefectTitle: "Add Defect Pin",
    lblZone: "Zone",
    lblSeverity: "MBIS Class",
    lblDesc: "Description",
    descPh: "e.g. Spalling concrete soffit exposing stirrups",
    lblMethod: "Repair Method",
    lblMaterial: "Material Spec",
    lblQty: "Qty",
    lblMoisture: "Moisture (%)",
    lblCrack: "Crack (mm)",
    lblNote: "Field Note",
    notePh: "Optional thermography or hammer-tap note",
    submitDefectBtn: "Add to Floor Plan",
    drawerTitle: "Technical Details · Agent Inspector",
    tabMesh: "4-Hop Mesh",
    tabAi: "AI Agent",
    tabLedger: "BOQ Ledger",
    tabLinks: "Protocol",
    lblGrid: "HK Grid",
    lblPack: "Repair Pack",
    btnReplay: "▶ Replay 4-Hop Mesh",
    wireTitle: "Sanitized OAW Wire Trace (Zero PII · PIN Redacted)",
    thPack: "Pack",
    thCost: "BOQ",
    thLevy: "Per Unit",
    thCo2: "Carbon",
    thSaved: "Saved",
    thAbate: "Abatement",
    thStd: "Standard",
    thClass: "Class",
    thDefect: "Defect",
    thQty: "Qty",
    thSpec: "Spec",
    exportJson: "Export JSON",
    dossiersTitle: "Sealed SHA-256 Dossiers",
    linkGbTitle: "GreenBid Eco-Material Exchange",
    linkGbSub: "Federated Peer · 40% GGBS & Zero-VOC Quotes",
    linkInsTitle: "OAW Mesh Inspector",
    linkInsSub: "MVP Profile 0.3 · 34/34 Conformance Audit",
    linkCpTitle: "CarbonPulse Grid Oracle ↗",
    linkCpSub: "Cross-Origin Peer · CLP 0.50 / HKE 0.59",
    svgTitle: "HARBOURVIEW MANSION · TYPICAL PODIUM PLAN (1:200 · DEMO)",
    svgNorth: "N ↑ · CAP. 123 MBIS",
    svgLegend: "Click any pin to inspect cost & carbon · Click a zone to log a new defect",
  },
};

const ZH_ZONES = {
  "facade-west": "西面外牆",
  "podium-deck": "平台層",
  "fire-stair-core": "走火梯間",
  "roof-parapet": "天台女兒牆",
  "corridor-transfer": "三樓走廊",
  "drainage-stack": "排水立管",
};

const ZH_DEFECTS = {
  "DEF-001": "四樓懸臂簷篷底石屎剝落及鋼筋生鏽",
  "DEF-002": "六至九樓外牆紙皮石空鼓及微細裂紋",
  "DEF-003": "平台花槽底防水失效致二樓天花滲水",
  "DEF-004": "五樓及八樓防煙門變形及氣鼓失效",
  "DEF-005": "100mm 生鐵污水管鏽蝕及接駁口滲漏",
  "DEF-006": "東北角天台女兒牆壓頂收縮幼裂",
};

const ZH_METHODS = {
  "spalling-repair": "石屎修補及鋼筋防鏽",
  "mosaic-tile-rendering": "紙皮石剷除及透氣批盪",
  "waterproofing-membrane": "天台／平台防水重鋪",
  "fire-door-upgrade": "一小時耐火防煙門",
  "drainage-stack-repipe": "鏽蝕排水立管更換",
};

const ZH_PACKS = {
  "opc-baseline": "普通水泥 (OPC)",
  "ggbs-40": "40% 礦渣粉 (GGBS)",
  "geopolymer": "地聚合物 (Geopolymer)",
};

export class CivicSurveyPage {
  constructor() {
    this.store = new SurveyStore();
    this.bound = false;
    this.lang = "zh";
    this.selectedGridId = "clp";
    this.selectedPackId = "ggbs-40";
    this.activeHop = 1;
    this.replayTimers = [];
    this.toastTimer = null;
    this.scaleCalibration = computeScaleCalibration({ presetId: "hkd-5-coin", referencePx: 123 });
    this.lastPhotoRaw = null;
    this.lastPhotoAnalysis = null;
    this.lastPeerProbe = null;
    this.lastChoreographyTrace = null;
    this.rulerDragMode = false;
    this.rulerDragStart = null;
    this.rulerDragEnd = null;
    this.initDom();
  }

  initDom() {
    if (typeof document === "undefined") {
      return;
    }
    this.populateSelects();
    this.bindEvents();
    this.applyStaticI18n();
    this.render();
  }

  populateSelects() {
    const zoneSelect = document.getElementById("defect-zone");
    if (zoneSelect && zoneSelect.options?.length === 0 && typeof Option !== "undefined") {
      for (const z of SurveyData.ZONES) {
        const label = this.lang === "zh" ? `${ZH_ZONES[z.id] || z.shortName} (${z.areaSqm} m²)` : `${z.shortName} (${z.areaSqm} m²)`;
        zoneSelect.add(new Option(label, z.id));
      }
    }
    const methodSelect = document.getElementById("defect-method");
    if (methodSelect && methodSelect.options?.length === 0 && typeof Option !== "undefined") {
      for (const m of Object.values(SurveyData.REPAIR_METHODS)) {
        const label = this.lang === "zh"
          ? `${ZH_METHODS[m.id] || m.name} (${SurveyStore.formatHkd(m.ecoRateHkd)}/${m.unit})`
          : `${m.name} (${SurveyStore.formatHkd(m.ecoRateHkd)}/${m.unit})`;
        methodSelect.add(new Option(label, m.id));
      }
    }
    const closeDateInput = document.getElementById("seal-close-date");
    if (closeDateInput && !closeDateInput.value) {
      const target = new Date(Date.now() + 30 * 86400 * 1000);
      closeDateInput.value = target.toISOString().slice(0, 10);
    }
  }

  bindEvents() {
    if (this.bound) {
      return;
    }
    this.bound = true;

    const langZh = document.getElementById("lang-zh");
    const langEn = document.getElementById("lang-en");
    if (langZh) langZh.addEventListener("click", () => this.setLanguage("zh"));
    if (langEn) langEn.addEventListener("click", () => this.setLanguage("en"));

    // Technical Drawer controls
    const openDrawer = document.getElementById("btn-open-drawer");
    const closeDrawer = document.getElementById("btn-close-drawer");
    const drawerBackdrop = document.getElementById("drawer-backdrop");
    if (openDrawer) openDrawer.addEventListener("click", () => this.toggleDrawer(true));
    if (closeDrawer) closeDrawer.addEventListener("click", () => this.toggleDrawer(false));
    if (drawerBackdrop) drawerBackdrop.addEventListener("click", () => this.toggleDrawer(false));

    const drawerTabs = document.getElementById("drawer-tabs");
    if (drawerTabs) {
      drawerTabs.addEventListener("click", (ev) => {
        const btn = ev.target?.closest?.("[data-drawer-tab]");
        if (!btn) return;
        this.switchDrawerTab(btn.getAttribute("data-drawer-tab"));
      });
    }

    // Add Defect Modal controls
    const openAddModal = document.getElementById("btn-open-add-defect");
    const closeAddModal = document.getElementById("btn-close-add-defect");
    const addModal = document.getElementById("add-defect-modal");
    if (openAddModal) openAddModal.addEventListener("click", () => this.toggleAddModal(true));
    if (closeAddModal) closeAddModal.addEventListener("click", () => this.toggleAddModal(false));
    if (addModal) {
      addModal.addEventListener("click", (ev) => {
        if (ev.target === addModal) this.toggleAddModal(false);
      });
    }

    if (typeof window !== "undefined") {
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          this.toggleDrawer(false);
          this.toggleAddModal(false);
        }
      });
    }

    const filterGroup = document.getElementById("severity-filters");
    if (filterGroup) {
      filterGroup.addEventListener("click", (ev) => {
        const btn = ev.target?.closest?.("[data-filter]");
        if (!btn) return;
        this.store.activeFilter = btn.getAttribute("data-filter") || "all";
        this.render();
      });
    }

    const gridPills = document.getElementById("mesh-grid-pills");
    if (gridPills) {
      gridPills.addEventListener("click", (ev) => {
        const btn = ev.target?.closest?.("[data-grid]");
        if (!btn) return;
        this.setSelectedGrid(btn.getAttribute("data-grid"));
      });
    }

    const defectForm = document.getElementById("defect-form");
    if (defectForm) {
      defectForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const result = this.logDefectPin({
          zoneId: document.getElementById("defect-zone")?.value,
          title: document.getElementById("defect-title")?.value,
          severity: document.getElementById("defect-severity")?.value,
          repairMethodId: document.getElementById("defect-method")?.value,
          quantity: Number(document.getElementById("defect-qty")?.value),
          remedialStrategy: document.getElementById("defect-strategy")?.value || "low-carbon",
          moisturePct: Number(document.getElementById("defect-moisture")?.value || 18),
          crackWidthMm: Number(document.getElementById("defect-crack")?.value || 1.0),
          inspectorNote: document.getElementById("defect-note")?.value || "",
        });
        const msg = document.getElementById("defect-form-msg");
        if (!result.ok) {
          if (msg) {
            msg.textContent = result.reason;
            msg.className = "form-feedback is-error";
          }
          return;
        }
        if (msg) {
          msg.textContent = this.lang === "zh"
            ? `已新增 ${result.defect.id} 至平面圖（帳本 v${result.version}）`
            : `Logged ${result.defect.id} on floor plan (Ledger v${result.version}).`;
          msg.className = "form-feedback is-ok";
        }
        const titleEl = document.getElementById("defect-title");
        const noteEl = document.getElementById("defect-note");
        if (titleEl) titleEl.value = "";
        if (noteEl) noteEl.value = "";
        this.toggleAddModal(false);
        this.showToast(this.lang === "zh" ? `已新增破損點 ${result.defect.id}` : `Added pin ${result.defect.id}`);
      });
    }

    const sealForm = document.getElementById("seal-form");
    if (sealForm) {
      sealForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const nameInput = document.getElementById("seal-name");
        const sigName = (nameInput?.value || "").trim() || (this.lang === "zh" ? "張伯威" : "Pak Wai Cheung");
        if (nameInput && !nameInput.value.trim()) nameInput.value = sigName;
        const result = await this.sealTenderDossier({
          signatoryName: sigName,
          signatoryRole: document.getElementById("seal-role")?.value || "Registered Inspector (RI)",
          targetTenderCloseDate: document.getElementById("seal-close-date")?.value,
          expectedVersion: this.store.version,
        });
        const msg = document.getElementById("seal-form-msg");
        if (!result.ok) {
          if (msg) {
            msg.textContent = result.reason;
            msg.className = "form-feedback is-error";
          }
          return;
        }
        if (msg) {
          msg.textContent = this.lang === "zh"
            ? `已封存 ${result.dossierId} · SHA-256 ${result.sha256.slice(0, 12)}… · 本機 PIN: ${result.sly_data.dossier_secret_pin}`
            : `Sealed ${result.dossierId} · SHA-256 ${result.sha256.slice(0, 12)}… · Local PIN: ${result.sly_data.dossier_secret_pin}`;
          msg.className = "form-feedback is-ok";
        }
      });
    }

    const ecoAllBtn = document.getElementById("btn-switch-all-eco");
    if (ecoAllBtn) {
      ecoAllBtn.addEventListener("click", () => {
        for (const d of this.store.defects) {
          if (d.remedialStrategy !== "low-carbon") {
            this.store.updateRemedialPlan({ defectId: d.id, remedialStrategy: "low-carbon" });
          }
        }
        this.render();
        this.showToast(this.lang === "zh" ? "全部項目已轉為低碳物料" : "All defects switched to low-carbon spec");
      });
    }

    const exportBtn = document.getElementById("btn-export-json");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const snapshot = this.getState();
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `civicsurvey-${SurveyData.BUILDING.id}-v${snapshot.version}.json`;
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    const gridSelect = document.getElementById("mesh-grid-select");
    if (gridSelect) {
      gridSelect.addEventListener("change", () => {
        this.setSelectedGrid(gridSelect.value === "hke" ? "hke" : "clp");
      });
    }

    const packSelect = document.getElementById("mesh-pack-select");
    if (packSelect) {
      packSelect.addEventListener("change", () => {
        this.setSelectedPack(packSelect.value);
      });
    }

    const replayBtn = document.getElementById("btn-mesh-replay");
    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        this.replayFederationMesh();
      });
    }

    const printCertBtn = document.getElementById("btn-print-certificate");
    if (printCertBtn) {
      printCertBtn.addEventListener("click", () => {
        this.openPrintableCertificate();
      });
    }

    const meshCertBtn = document.getElementById("btn-mesh-certificate");
    if (meshCertBtn) {
      meshCertBtn.addEventListener("click", () => {
        this.openPrintableCertificate();
      });
    }

    // v5.0 Multi-Scale Hessian Photo Analyzer, Scale Calibration & Annotated Cap. 123 Report
    const uploadPhotoBtn = document.getElementById("btn-upload-photo");
    const photoInput = document.getElementById("defect-photo-input");
    const closePhotoBtn = document.getElementById("btn-close-photo");
    const samplePhotoBtn = document.getElementById("btn-pa-sample");
    const calPresetSel = document.getElementById("pa-cal-preset");
    const calPxInput = document.getElementById("pa-cal-px");
    const rulerDragBtn = document.getElementById("btn-pa-ruler-drag");
    const exportReportBtn = document.getElementById("btn-pa-export-report");
    const logNegBtn = document.getElementById("btn-pa-log-negotiate");
    const fpMount = document.getElementById("floorplan-mount");
    const analysisCanvas = document.getElementById("photo-analysis-canvas");

    if (uploadPhotoBtn && photoInput) {
      uploadPhotoBtn.addEventListener("click", () => photoInput.click());
      photoInput.addEventListener("change", () => {
        const file = photoInput.files?.[0];
        if (file) this.analyzeUploadedDefectPhoto(file);
        photoInput.value = "";
      });
    }
    if (closePhotoBtn) {
      closePhotoBtn.addEventListener("click", () => {
        const p = document.getElementById("photo-analyzer-panel");
        if (p) p.hidden = true;
        this.setRulerDragMode(false);
      });
    }
    if (samplePhotoBtn) {
      samplePhotoBtn.addEventListener("click", () => this.loadSyntheticCrackSample());
    }
    if (calPresetSel) {
      calPresetSel.addEventListener("change", () => {
        const spanPx = Number(calPxInput?.value) || this.scaleCalibration.spanPx;
        this.setPhotoCalibration({ presetId: calPresetSel.value, referencePx: spanPx });
      });
    }
    if (calPxInput) {
      calPxInput.addEventListener("change", () => {
        const spanPx = Number(calPxInput.value);
        if (Number.isFinite(spanPx) && spanPx >= 4) {
          this.setPhotoCalibration({
            presetId: calPresetSel?.value || this.scaleCalibration.presetId,
            referencePx: spanPx,
          });
        }
      });
    }
    if (rulerDragBtn) {
      rulerDragBtn.addEventListener("click", () => this.setRulerDragMode(!this.rulerDragMode));
    }
    if (analysisCanvas && typeof analysisCanvas.addEventListener === "function") {
      const toCanvasPoint = (ev) => {
        const rect = analysisCanvas.getBoundingClientRect?.();
        if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 };
        return {
          x: ((ev.clientX - rect.left) / rect.width) * analysisCanvas.width,
          y: ((ev.clientY - rect.top) / rect.height) * analysisCanvas.height,
        };
      };
      analysisCanvas.addEventListener("pointerdown", (ev) => {
        if (!this.rulerDragMode || !this.lastPhotoRaw) return;
        this.rulerDragStart = toCanvasPoint(ev);
        this.rulerDragEnd = this.rulerDragStart;
        analysisCanvas.setPointerCapture?.(ev.pointerId);
      });
      analysisCanvas.addEventListener("pointermove", (ev) => {
        if (!this.rulerDragMode || !this.rulerDragStart || !this.lastPhotoRaw) return;
        this.rulerDragEnd = toCanvasPoint(ev);
        this.drawPhotoOverlayWithRuler();
      });
      analysisCanvas.addEventListener("pointerup", (ev) => {
        if (!this.rulerDragMode || !this.rulerDragStart || !this.lastPhotoRaw) return;
        this.rulerDragEnd = toCanvasPoint(ev);
        const span = Math.hypot(
          this.rulerDragEnd.x - this.rulerDragStart.x,
          this.rulerDragEnd.y - this.rulerDragStart.y,
        );
        const start = this.rulerDragStart;
        const end = this.rulerDragEnd;
        this.rulerDragStart = null;
        if (span >= 8) {
          this.setPhotoCalibration({
            presetId: calPresetSel?.value || this.scaleCalibration.presetId,
            x1: start.x,
            y1: start.y,
            x2: end.x,
            y2: end.y,
          });
          this.setRulerDragMode(false);
        }
      });
    }
    if (exportReportBtn) {
      exportReportBtn.addEventListener("click", () => this.openAnnotatedEngineeringReport());
    }
    if (logNegBtn) {
      logNegBtn.addEventListener("click", () => this.commitPhotoAnalysisAndNegotiate());
    }
    if (fpMount && typeof fpMount.addEventListener === "function") {
      fpMount.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        const hint = document.getElementById("photo-drop-hint");
        if (hint) hint.hidden = false;
      });
      fpMount.addEventListener("dragleave", () => {
        const hint = document.getElementById("photo-drop-hint");
        if (hint) hint.hidden = true;
      });
      fpMount.addEventListener("drop", (ev) => {
        ev.preventDefault();
        const hint = document.getElementById("photo-drop-hint");
        if (hint) hint.hidden = true;
        const file = ev.dataTransfer?.files?.[0];
        if (file && String(file.type || "").startsWith("image/")) {
          this.analyzeUploadedDefectPhoto(file);
        }
      });
    }

    // v4.5 Live OAW Peer Federation Probe & SHA-256 Trace JSON Export
    const probeBtn = document.getElementById("btn-probe-peer");
    if (probeBtn) {
      probeBtn.addEventListener("click", () => {
        const urlEl = document.getElementById("oaw-peer-url");
        this.probePeerAgent(urlEl?.value || "");
      });
    }
    const dlTraceBtn = document.getElementById("btn-download-trace");
    if (dlTraceBtn) {
      dlTraceBtn.addEventListener("click", () => {
        this.downloadNegotiationTraceJson();
      });
    }
  }

  setLanguage(lang) {
    this.lang = lang === "en" ? "en" : "zh";
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = this.lang === "zh" ? "zh-Hant" : "en";
    }
    const langZh = document.getElementById("lang-zh");
    const langEn = document.getElementById("lang-en");
    if (langZh?.classList) langZh.classList.toggle("is-active", this.lang === "zh");
    if (langEn?.classList) langEn.classList.toggle("is-active", this.lang === "en");
    this.applyStaticI18n();
    this.render();
  }

  applyStaticI18n() {
    if (typeof window === "undefined") return;
    const dict = I18N[this.lang] || I18N.zh;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (dict[key]) el.setAttribute("placeholder", dict[key]);
    });
    const gpClp = document.querySelector('#mesh-grid-pills [data-grid="clp"]');
    const gpHke = document.querySelector('#mesh-grid-pills [data-grid="hke"]');
    if (gpClp) gpClp.textContent = this.lang === "zh" ? "中電 0.50" : "CLP 0.50";
    if (gpHke) gpHke.textContent = this.lang === "zh" ? "港燈 0.59" : "HKE 0.59";
    const calPresetSel = document.getElementById("pa-cal-preset");
    if (calPresetSel && calPresetSel.options) {
      for (const opt of Array.from(calPresetSel.options)) {
        const p = REFERENCE_SCALE_PRESETS[opt.value];
        if (p) opt.textContent = this.lang === "zh" ? p.labelZh : p.labelEn;
      }
    }
    this.syncCalibrationUi();
  }

  toggleDrawer(open) {
    const drawer = document.getElementById("tech-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    if (drawer) drawer.hidden = !open;
    if (backdrop) backdrop.hidden = !open;
  }

  switchDrawerTab(tab) {
    if (typeof window === "undefined") return;
    document.querySelectorAll("#drawer-tabs [data-drawer-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-drawer-tab") === tab);
    });
    ["mesh", "ai", "ledger", "links"].forEach((id) => {
      const pane = document.getElementById(`drawer-pane-${id}`);
      if (pane?.classList) pane.classList.toggle("is-active", id === tab);
    });
  }

  toggleAddModal(open) {
    const modal = document.getElementById("add-defect-modal");
    if (modal) modal.hidden = !open;
  }

  showToast(text) {
    const toast = document.getElementById("canvas-toast");
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  // --- Shared operations used by BOTH manual UI and site-actions.js ---

  zoneIds() {
    return SurveyData.zoneIds();
  }

  repairMethodIds() {
    return SurveyData.repairMethodIds();
  }

  severityLevels() {
    return SurveyData.severityLevels();
  }

  getState() {
    const snap = this.store.publicSnapshot();
    const partnerLinks = { ...SurveyData.BUILDING.partnerLinks };
    const greenbidAnchor = document.getElementById("link-greenbid");
    const carbonAnchor = document.getElementById("link-carbonpulse");
    const inspectorAnchor = document.getElementById("link-inspector");
    if (greenbidAnchor?.href) partnerLinks.greenbid = greenbidAnchor.href;
    if (carbonAnchor?.href) partnerLinks.carbonPulse = carbonAnchor.href;
    if (inspectorAnchor?.href) partnerLinks.inspector = inspectorAnchor.href;
    return {
      ...snap,
      partnerLinks,
      noticeScope: document.getElementById("building-notice-meta")?.textContent?.trim() || SurveyData.BUILDING.statutoryScheme,
    };
  }

  getMbisRules() {
    return {
      scheme: SurveyData.BUILDING.statutoryScheme,
      noticeReference: SurveyData.BUILDING.noticeReference,
      rectificationWindowMonths: SurveyData.BUILDING.statutoryRectificationWindowMonths,
      severityClasses: SurveyData.SEVERITY_RULES,
      repairMethods: Object.values(SurveyData.REPAIR_METHODS),
    };
  }

  computeMbisRisk(args) {
    return this.store.evaluateHypotheticalRisk(args);
  }

  logDefectPin(args) {
    const msg = document.getElementById("defect-form-msg");
    if (msg) msg.textContent = "";
    const result = this.store.logDefectPin(args);
    if (result.ok) {
      this.render();
    }
    return result;
  }

  updateRemedialPlan(args) {
    const result = this.store.updateRemedialPlan(args);
    if (result.ok) {
      this.render();
    }
    return result;
  }

  removeDefectPin(defectId) {
    const result = this.store.removeDefectPin(defectId);
    if (result.ok) {
      this.render();
    }
    return result;
  }

  checkSealDossier(args) {
    return this.store.checkSealDossier(args);
  }

  async sealTenderDossier(args) {
    const msg = document.getElementById("seal-form-msg");
    if (msg) msg.textContent = "";
    const result = await this.store.sealTenderDossier(args);
    if (result.ok) {
      this.render();
    }
    return result;
  }

  checkRevokeDossier(args, privatePin = null) {
    return this.store.checkRevokeDossier(args, privatePin);
  }

  revokeTenderDossier(args, privatePin = null) {
    const result = this.store.revokeTenderDossier(args, privatePin);
    if (result.ok) {
      this.render();
    }
    return result;
  }

  selectDefect(defectId) {
    this.store.selectedDefectId = defectId;
    this.render();
  }

  selectZone(zoneId) {
    const zoneSelect = document.getElementById("defect-zone");
    if (zoneSelect) {
      zoneSelect.value = zoneId;
    }
    const zone = SurveyStore.zoneById(zoneId);
    const zName = zone ? (this.lang === "zh" ? (ZH_ZONES[zone.id] || zone.shortName) : zone.shortName) : zoneId;
    const msg = document.getElementById("defect-form-msg");
    if (msg) {
      msg.textContent = this.lang === "zh"
        ? `已選取區域「${zName}」，可輸入破損詳情。`
        : `Selected zone "${zName}" — ready to log a defect pin.`;
      msg.className = "form-feedback";
    }
    this.toggleAddModal(true);
  }

  // --- DOM rendering ---

  render() {
    if (typeof document === "undefined") {
      return;
    }
    const summary = this.store.computeSummary();
    const isZh = this.lang === "zh";

    this.setText("kpi-risk-index", `${summary.riskIndex}/100`);
    this.setText("kpi-compliance-band", summary.complianceBand);
    this.setText("kpi-class-a", isZh
      ? `A 級 ${summary.classACount} · B 級 ${summary.classBCount} · C 級 ${summary.classCCount}`
      : `${summary.classACount} Class A · ${summary.classBCount} Class B · ${summary.classCCount} Class C`);
    this.setText("kpi-total-cost", summary.totalCostFormatted);
    this.setText("kpi-unit-levy", isZh ? `${summary.perUnitLevyFormatted}/戶` : `${summary.perUnitLevyFormatted}/u`);
    this.setText("kpi-co2-saved", `-${summary.totalCo2SavedFormatted}`);
    this.setText("kpi-co2-pct", `-${summary.ecoReductionPct}%`);
    this.setText("kpi-version", `v${this.store.version}`);
    this.setText("ledger-count-badge", isZh
      ? `${summary.defectCount} 項破損 · 帳本 v${this.store.version}`
      : `${summary.defectCount} defects · Ledger v${this.store.version}`);

    const riskFill = document.getElementById("risk-gauge-fill");
    if (riskFill && riskFill.style) {
      riskFill.style.width = `${summary.riskIndex}%`;
      riskFill.style.background = summary.classACount > 0 ? "#DC2626" : summary.classBCount > 0 ? "#D97706" : "#0F766E";
    }

    const filterGroup = document.getElementById("severity-filters");
    if (filterGroup && typeof filterGroup.querySelectorAll === "function") {
      for (const btn of filterGroup.querySelectorAll("button")) {
        const val = btn.getAttribute("data-filter");
        btn.classList?.toggle?.("is-active", val === this.store.activeFilter);
      }
    }

    const fpContainer = document.getElementById("floorplan-canvas");
    const visibleDefects = this.store.activeFilter === "all"
      ? this.store.defects
      : this.store.defects.filter((d) => d.severity === this.store.activeFilter);

    FloorplanSvg.render(
      fpContainer,
      visibleDefects,
      this.store.selectedDefectId,
      (id) => this.selectDefect(id),
      (zoneId) => this.selectZone(zoneId),
    );
    this.localizeFloorplanSvg(fpContainer);

    this.renderPinStrip(summary.items);
    this.renderSelectedDetail(summary.items);
    this.renderDefectTable(summary.items);
    this.renderDossiers();
    this.renderMeshV3();
  }

  localizeFloorplanSvg(container) {
    if (typeof window === "undefined" || !container) return;
    const dict = I18N[this.lang] || I18N.zh;
    const titleEl = container.querySelector(".fp-title");
    if (titleEl) titleEl.textContent = dict.svgTitle;
    const northEl = container.querySelector(".fp-north");
    if (northEl) northEl.textContent = dict.svgNorth;
    const legendEl = container.querySelector(".fp-legend");
    if (legendEl) legendEl.textContent = dict.svgLegend;

    if (this.lang === "zh") {
      container.querySelectorAll(".fp-zone").forEach((g) => {
        const zid = g.getAttribute("data-zone-id");
        const lbl = g.querySelector(".fp-zone-label");
        const meta = g.querySelector(".fp-zone-meta");
        if (lbl && ZH_ZONES[zid]) lbl.textContent = ZH_ZONES[zid];
        if (meta && meta.textContent) {
          meta.textContent = meta.textContent.replace(/defects?/, "項破損");
        }
      });
      container.querySelectorAll(".fp-pin-sub").forEach((el) => {
        if (el.textContent === "ECO") el.textContent = "低碳";
        if (el.textContent === "STD") el.textContent = "傳統";
      });
    }
  }

  renderPinStrip(items) {
    const strip = document.getElementById("defect-quick-strip");
    if (!strip) return;
    strip.replaceChildren();
    const visible = this.store.activeFilter === "all"
      ? items
      : items.filter((i) => i.severity === this.store.activeFilter);
    for (const item of visible) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pin-pill${item.id === this.store.selectedDefectId ? " is-active" : ""}`;
      const dot = document.createElement("i");
      const sevKey = item.severity === "Class A" ? "a" : item.severity === "Class B" ? "b" : "c";
      dot.className = `sdot sdot-${sevKey}`;
      const label = document.createElement("span");
      label.textContent = item.id.replace("DEF-", "#");
      btn.append(dot, label);
      btn.addEventListener("click", () => this.selectDefect(item.id));
      strip.appendChild(btn);
    }
  }

  setSelectedPack(packId) {
    const valid = ["opc-baseline", "ggbs-40", "geopolymer"];
    this.selectedPackId = valid.includes(packId) ? packId : "ggbs-40";
    const packSelect = document.getElementById("mesh-pack-select");
    if (packSelect) {
      packSelect.value = this.selectedPackId;
    }
    this.activeHop = 3;
    this.renderMeshV3();
  }

  setSelectedGrid(gridId) {
    this.selectedGridId = gridId === "hke" ? "hke" : "clp";
    const gridSelect = document.getElementById("mesh-grid-select");
    if (gridSelect) {
      gridSelect.value = this.selectedGridId;
    }
    if (typeof window !== "undefined") {
      document.querySelectorAll("#mesh-grid-pills [data-grid]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-grid") === this.selectedGridId);
      });
    }
    this.activeHop = 2;
    this.renderMeshV3();
  }

  replayFederationMesh() {
    for (const timer of this.replayTimers) {
      clearTimeout(timer);
    }
    this.replayTimers = [];
    const steps = [1, 2, 3, 4];
    steps.forEach((hop, idx) => {
      const t = setTimeout(() => {
        this.activeHop = hop;
        this.renderMeshV3();
      }, idx * 550);
      this.replayTimers.push(t);
    });
    this.activeHop = 1;
    this.renderMeshV3();
  }

  async generateCertificate(dossier = null) {
    const snapshot = this.getState();
    const activeDossier = dossier || this.store.dossiers.find((d) => d.status === "sealed") || null;
    const payload = await MeshV3.buildCertificatePayload(snapshot, {
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
      dossier: activeDossier,
    });
    const html = MeshV3.buildCertificateHtml(payload);
    return { payload, html };
  }

  async openPrintableCertificate(dossier = null) {
    const { payload, html } = await this.generateCertificate(dossier);
    const statusEl = document.getElementById("cert-status-msg");
    if (statusEl) {
      statusEl.textContent = this.lang === "zh"
        ? `已備妥雙語證書 · Certificate ${payload.certificateRef} (${payload.certificateSha256.slice(0, 12)}…)`
        : `Certificate ${payload.certificateRef} ready · ${payload.hashEngine}: ${payload.certificateSha256.slice(0, 16)}…`;
      statusEl.className = "form-feedback cert-status is-ok";
    }
    if (typeof window === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") {
      return { payload, html };
    }
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (win) {
      win.addEventListener?.("load", () => {
        try {
          win.focus();
          win.print();
        } catch {
          // User can trigger browser print directly from the certificate tab.
        }
      }, { once: true });
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = `civicsurvey-${payload.certificateRef}-certificate.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
    return { payload, html };
  }

  renderMeshV3() {
    const hopsGrid = document.getElementById("mesh-hops-grid");
    const traceLog = document.getElementById("mesh-trace-log");
    const gridSummary = document.getElementById("mesh-grid-summary");
    const cardsBox = document.getElementById("comparator-cards");
    const compBody = document.getElementById("comparator-table-body");
    if (!hopsGrid && !cardsBox && !compBody) return;

    const isZh = this.lang === "zh";
    const latestSealed = this.store.dossiers.find((d) => d.status === "sealed") || null;
    const snapshot = this.getState();
    const trace = MeshV3.buildFederationTrace(snapshot, {
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
      latestDossier: latestSealed,
    });
    const comp = trace.comparator;

    if (gridSummary) {
      gridSummary.textContent = `Active: ${comp.grid.active.code} ${comp.grid.active.factorKgPerKwh.toFixed(2)} kg CO₂e/kWh · CLP 0.50 (${comp.grid.clp.baselineKg} kg) vs HKE 0.59 (${comp.grid.hke.baselineKg} kg)`;
    }

    if (hopsGrid) {
      hopsGrid.replaceChildren();
      for (const hop of trace.hops) {
        const card = document.createElement("article");
        card.className = `mesh-hop-card is-${hop.status}${hop.hop === this.activeHop ? " is-active" : ""}`;
        card.setAttribute("data-hop", String(hop.hop));
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");

        const top = document.createElement("div");
        top.className = "mesh-hop-top";
        const code = document.createElement("span");
        code.className = "mesh-hop-code";
        code.textContent = hop.code;
        const origin = document.createElement("span");
        origin.className = "mesh-hop-origin";
        origin.textContent = hop.origin;
        top.append(code, origin);

        const h3 = document.createElement("h3");
        h3.textContent = hop.title;

        const headline = document.createElement("p");
        headline.className = "mesh-hop-headline";
        headline.textContent = hop.headline;

        const detail = document.createElement("p");
        detail.className = "mesh-hop-detail";
        detail.textContent = hop.detail;

        const badge = document.createElement("span");
        badge.className = "mesh-hop-badge";
        badge.textContent = hop.consentBadge;

        card.append(top, h3, headline, detail, badge);
        card.addEventListener("click", () => {
          this.activeHop = hop.hop;
          this.renderMeshV3();
        });
        card.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this.activeHop = hop.hop;
            this.renderMeshV3();
          }
        });
        hopsGrid.appendChild(card);
      }
    }

    if (traceLog) {
      const lines = trace.hops.map((h) => {
        const marker = h.hop === this.activeHop ? "▶" : "·";
        return `${marker} [${h.code}] ${h.wirePreview}`;
      });
      traceLog.textContent = lines.join("\n");
    }

    // v5.0 Live OAW JSON-RPC 2.0 Choreography Trace (Surveyor → CarbonCost → Compliance → Peer)
    const choreo = MeshV3.buildChoreographyTrace(snapshot, {
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
      latestDossier: latestSealed,
      photoAnalysis: this.lastPhotoAnalysis,
      peerProbe: this.lastPeerProbe,
    });
    this.lastChoreographyTrace = choreo;
    const choreoTotalEl = document.getElementById("oaw-choreo-total-ms");
    if (choreoTotalEl) {
      choreoTotalEl.textContent = `${choreo.totalLatencyMs.toFixed(1)} ms · 4 hops`;
    }
    const choreoList = document.getElementById("oaw-choreo-list");
    if (choreoList) {
      choreoList.replaceChildren();
      for (const s of choreo.steps) {
        const details = document.createElement("details");
        details.className = "choreo-step";
        if (s.step === this.activeHop) details.setAttribute("open", "");

        const sum = document.createElement("summary");
        sum.className = "choreo-step-summary";

        const left = document.createElement("span");
        left.className = "choreo-step-left";
        const agentEl = document.createElement("span");
        agentEl.className = "choreo-agent";
        agentEl.textContent = `${s.step}. ${s.agent}`;
        const methodEl = document.createElement("span");
        methodEl.className = "choreo-method";
        methodEl.textContent = s.method;
        left.append(agentEl, methodEl);

        const right = document.createElement("span");
        right.className = "choreo-step-right";
        const timeEl = document.createElement("span");
        timeEl.className = "choreo-time";
        timeEl.textContent = s.timeShort;
        const msEl = document.createElement("span");
        msEl.className = "choreo-ms";
        msEl.textContent = `${s.latencyMs.toFixed(1)}ms`;
        const stEl = document.createElement("span");
        stEl.className = "choreo-status";
        stEl.textContent = s.status;
        right.append(timeEl, msEl, stEl);

        sum.append(left, right);

        const pre = document.createElement("pre");
        pre.className = "choreo-payload";
        pre.textContent = JSON.stringify({ request: s.request, response: s.response }, null, 2);

        details.append(sum, pre);
        choreoList.appendChild(details);
      }
    }

    // Sleek Visual Comparator Cards (Step ② in Right Action Panel)
    if (cardsBox) {
      cardsBox.replaceChildren();
      for (const pack of comp.packs) {
        const isSelected = pack.id === this.selectedPackId;
        const card = document.createElement("article");
        card.className = `pack-card${isSelected ? " is-selected" : ""}`;
        card.setAttribute("data-pack-id", pack.id);
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");

        const topLine = document.createElement("div");
        topLine.className = "pack-top-line";
        const name = document.createElement("span");
        name.className = "pack-name";
        name.textContent = isZh ? (ZH_PACKS[pack.id] || pack.zhLabel) : pack.label;

        const delta = document.createElement("span");
        delta.className = `pack-delta${pack.co2ReductionPct === 0 ? " is-base" : ""}`;
        delta.textContent = pack.co2ReductionPct > 0
          ? (isZh ? `減碳 ${pack.co2ReductionPct}%` : `-${pack.co2ReductionPct}% CO₂`)
          : (isZh ? "基準線" : "Baseline");
        topLine.append(name, delta);

        const bars = document.createElement("div");
        bars.className = "pack-bars";

        const costPct = Math.round((pack.costHkd / comp.maxCostHkd) * 100);
        const co2Pct = Math.round((pack.embodiedCo2Kg / comp.maxCo2Kg) * 100);

        const costRow = document.createElement("div");
        costRow.className = "pbar-row";
        const cLbl = document.createElement("span");
        cLbl.className = "pbar-lbl";
        cLbl.textContent = isZh ? `${pack.perUnitLevyFormatted}/戶` : `${pack.perUnitLevyFormatted}/u`;
        const cTrack = document.createElement("div");
        cTrack.className = "pbar-track";
        const cFill = document.createElement("div");
        cFill.className = "pbar-fill pbar-fill-cost";
        cFill.style.width = `${costPct}%`;
        cTrack.appendChild(cFill);
        const cVal = document.createElement("span");
        cVal.className = "pbar-val";
        cVal.textContent = pack.costFormatted;
        costRow.append(cLbl, cTrack, cVal);

        const co2Row = document.createElement("div");
        co2Row.className = "pbar-row";
        const eLbl = document.createElement("span");
        eLbl.className = "pbar-lbl";
        eLbl.textContent = isZh ? "隱含碳排" : "Embodied";
        const eTrack = document.createElement("div");
        eTrack.className = "pbar-track";
        const eFill = document.createElement("div");
        eFill.className = `pbar-fill pbar-fill-co2${pack.id === "opc-baseline" ? " is-baseline" : ""}`;
        eFill.style.width = `${co2Pct}%`;
        eTrack.appendChild(eFill);
        const eVal = document.createElement("span");
        eVal.className = "pbar-val";
        eVal.textContent = `${pack.embodiedCo2Tonnes.toFixed(2)} t`;
        co2Row.append(eLbl, eTrack, eVal);

        bars.append(costRow, co2Row);
        card.append(topLine, bars);
        card.addEventListener("click", () => this.setSelectedPack(pack.id));
        card.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this.setSelectedPack(pack.id);
          }
        });
        cardsBox.appendChild(card);
      }
    }

    if (compBody) {
      compBody.replaceChildren();
      for (const pack of comp.packs) {
        const tr = document.createElement("tr");
        if (pack.id === this.selectedPackId) {
          tr.className = "is-selected-row";
        }
        const cells = [
          isZh ? (ZH_PACKS[pack.id] || pack.zhLabel) : pack.label,
          pack.costFormatted,
          pack.perUnitLevyFormatted,
          pack.embodiedCo2Formatted,
          pack.co2ReductionPct > 0 ? `-${pack.co2ReductionPct}%` : "—",
          pack.abatementFormatted,
          pack.beamPlusTier,
        ];
        for (const text of cells) {
          const td = document.createElement("td");
          td.textContent = text;
          tr.appendChild(td);
        }
        tr.addEventListener("click", () => this.setSelectedPack(pack.id));
        compBody.appendChild(tr);
      }
    }
  }

  renderSelectedDetail(items) {
    const box = document.getElementById("selected-defect-card");
    if (!box) return;
    const isZh = this.lang === "zh";
    const item = items.find((i) => i.id === this.store.selectedDefectId) || items[0];
    if (!item) {
      box.textContent = isZh ? "暫無破損記錄" : "No defects logged.";
      return;
    }
    box.replaceChildren();

    const top = document.createElement("div");
    top.className = "detail-top";
    const idGroup = document.createElement("div");
    idGroup.className = "detail-id-group";

    const sevTag = document.createElement("span");
    sevTag.className = `sev-tag sev-${item.severity.toLowerCase().replace(" ", "-")}`;
    const sevText = isZh
      ? (item.severity === "Class A" ? "A 級 · 緊急" : item.severity === "Class B" ? "B 級 · 強制" : "C 級 · 保養")
      : item.severity;
    sevTag.textContent = `${item.id} · ${sevText}`;

    const zoneSpan = document.createElement("span");
    zoneSpan.textContent = isZh ? (ZH_ZONES[item.zoneId] || item.zoneName) : item.zoneName;
    idGroup.append(sevTag, zoneSpan);

    const stratTag = document.createElement("span");
    stratTag.className = `strat-tag ${item.remedialStrategy === "low-carbon" ? "is-eco" : "is-std"}`;
    stratTag.textContent = item.remedialStrategy === "low-carbon"
      ? (isZh ? "低碳物料" : "Low-Carbon")
      : (isZh ? "傳統物料" : "Conventional");

    top.append(idGroup, stratTag);

    const title = document.createElement("h3");
    title.className = "detail-title";
    title.textContent = isZh ? (ZH_DEFECTS[item.id] || item.title) : item.title;

    const metrics = document.createElement("div");
    metrics.className = "detail-metrics";
    const metricDefs = [
      [isZh ? "修葺費用" : "Est. Cost", item.selectedCostFormatted],
      [isZh ? "減碳量" : "CO₂ Saved", `${item.co2SavedKg} kg`],
      [isZh ? "含水 / 裂縫" : "Moist / Crack", `${item.moisturePct}% · ${item.crackWidthMm}mm`],
    ];
    for (const [k, v] of metricDefs) {
      const m = document.createElement("div");
      m.className = "dmetric";
      const s = document.createElement("span");
      s.textContent = k;
      const st = document.createElement("strong");
      st.textContent = v;
      m.append(s, st);
      metrics.appendChild(m);
    }

    const actions = document.createElement("div");
    actions.className = "detail-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn-toggle-spec";
    const nextStrat = item.remedialStrategy === "low-carbon" ? "conventional" : "low-carbon";
    toggleBtn.textContent = nextStrat === "low-carbon"
      ? (isZh ? "切換為低碳環保物料" : "Switch to Low-Carbon")
      : (isZh ? "改回傳統標準物料" : "Switch to Conventional");
    toggleBtn.addEventListener("click", () => {
      this.updateRemedialPlan({ defectId: item.id, remedialStrategy: nextStrat });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-remove-pin";
    delBtn.textContent = isZh ? "移除" : "Remove";
    delBtn.addEventListener("click", () => {
      this.removeDefectPin(item.id);
    });

    actions.append(toggleBtn, delBtn);
    box.append(top, title, metrics, actions);
  }

  renderDefectTable(items) {
    const tbody = document.getElementById("defect-table-body");
    if (!tbody) return;
    const isZh = this.lang === "zh";
    tbody.replaceChildren();
    const visible = this.store.activeFilter === "all"
      ? items
      : items.filter((i) => i.severity === this.store.activeFilter);

    for (const item of visible) {
      const tr = document.createElement("tr");
      if (item.id === this.store.selectedDefectId) {
        tr.className = "is-selected-row";
      }
      const cells = [
        item.id,
        item.severity,
        isZh ? (ZH_DEFECTS[item.id] || item.title) : item.title,
        `${item.quantity} ${item.unit}`,
        item.remedialStrategy === "low-carbon" ? (isZh ? "低碳" : "Eco") : (isZh ? "傳統" : "Std"),
        item.selectedCostFormatted,
        `${item.co2SavedKg} kg`,
      ];
      for (const text of cells) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener("click", () => this.selectDefect(item.id));
      tbody.appendChild(tr);
    }
  }

  renderDossiers() {
    const list = document.getElementById("dossier-list");
    if (!list) return;
    const isZh = this.lang === "zh";
    list.replaceChildren();
    if (!this.store.dossiers.length) {
      const empty = document.createElement("p");
      empty.className = "muted-empty";
      empty.textContent = isZh
        ? "尚未封存標書。在主畫面步驟 3 輸入簽署人並點擊「封存 SHA-256」即可生成密碼學簽章及本機 PIN。"
        : "No sealed dossiers yet. Use Step 3 on the main stage to seal a SHA-256 tender dossier.";
      list.appendChild(empty);
      return;
    }

    for (const d of this.store.dossiers) {
      const card = document.createElement("article");
      card.className = `dossier-card ${d.status === "revoked" ? "is-revoked" : ""}`;

      const top = document.createElement("div");
      top.className = "dossier-head";
      const h4 = document.createElement("h4");
      h4.textContent = `${d.dossierId} · ${d.status.toUpperCase()}`;
      const ts = document.createElement("span");
      ts.className = "dossier-ts";
      ts.textContent = d.targetTenderCloseDate;
      top.append(h4, ts);

      const meta = document.createElement("p");
      meta.textContent = `${d.signatoryName} (${d.signatoryRole}) · ${d.totalCostFormatted} · -${d.ecoReductionPct}% CO₂`;

      const hash = document.createElement("code");
      hash.className = "dossier-hash";
      hash.textContent = `SHA-256: ${d.sha256}`;

      const pinNote = document.createElement("p");
      pinNote.className = "dossier-pin";
      pinNote.textContent = d.status === "revoked"
        ? `Revoked: ${d.revokeReason}`
        : `PIN (sly_data local only): ${d.secretPin}`;

      card.append(top, meta, hash, pinNote);

      if (d.status === "sealed") {
        const actions = document.createElement("div");
        actions.className = "dossier-actions";
        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "pill-action";
        dlBtn.textContent = isZh ? "下載簽章 JSON" : "Download JSON";
        dlBtn.addEventListener("click", () => {
          const receipt = {
            dossierId: d.dossierId,
            status: d.status,
            sealedAt: d.sealedAt,
            sha256: d.sha256,
            canonicalPayload: JSON.parse(d.canonicalPayload),
          };
          const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${d.dossierId}-sha256-receipt.json`;
          a.click();
          URL.revokeObjectURL(url);
        });
        actions.appendChild(dlBtn);

        const certBtn = document.createElement("button");
        certBtn.type = "button";
        certBtn.className = "btn-teal btn-sm";
        certBtn.textContent = isZh ? "列印已封存證書" : "Print Certificate";
        certBtn.addEventListener("click", () => {
          this.openPrintableCertificate(d);
        });
        actions.appendChild(certBtn);
        card.appendChild(actions);
      }

      list.appendChild(card);
    }
  }

  setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // --- v5.0 Multi-Scale Hessian Crack Metrology, Scale Calibration & Cap. 123 Report ---

  setRulerDragMode(active) {
    this.rulerDragMode = Boolean(active);
    this.rulerDragStart = null;
    const btn = document.getElementById("btn-pa-ruler-drag");
    const cv = document.getElementById("photo-analysis-canvas");
    const dict = I18N[this.lang] || I18N.zh;
    if (btn) {
      btn.classList?.toggle?.("is-active", this.rulerDragMode);
      btn.textContent = this.rulerDragMode ? dict.paRulerActive : dict.paRulerBtn;
    }
    if (cv) cv.classList?.toggle?.("is-calibrating", this.rulerDragMode);
  }

  syncCalibrationUi() {
    const cal = this.scaleCalibration;
    const presetSel = document.getElementById("pa-cal-preset");
    const pxInput = document.getElementById("pa-cal-px");
    if (presetSel && REFERENCE_SCALE_PRESETS[cal.presetId]) {
      presetSel.value = cal.presetId;
    }
    if (pxInput) {
      pxInput.value = String(Math.round(cal.spanPx));
    }
    this.setText("pa-cal-readout", `${cal.mmPerPx.toFixed(3)} mm/px · ${cal.scaleBarMm}mm`);
  }

  setPhotoCalibration(opts = {}) {
    this.scaleCalibration = computeScaleCalibration(opts);
    this.syncCalibrationUi();
    if (this.lastPhotoRaw) {
      this.analyzeRawPhotoRgba(
        this.lastPhotoRaw.rgba,
        this.lastPhotoRaw.width,
        this.lastPhotoRaw.height,
        this.lastPhotoRaw.fileName,
      );
    }
    return this.scaleCalibration;
  }

  drawPhotoOverlayWithRuler() {
    const cv = document.getElementById("photo-analysis-canvas");
    const overlay = this.lastPhotoAnalysis?.overlayRgba;
    if (!cv || !overlay || typeof cv.getContext !== "function") return;
    const w = this.lastPhotoAnalysis.width;
    const h = this.lastPhotoAnalysis.height;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const out = ctx.createImageData(w, h);
    out.data.set(overlay);
    ctx.putImageData(out, 0, 0);
    if (this.rulerDragStart && this.rulerDragEnd) {
      ctx.save();
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(this.rulerDragStart.x, this.rulerDragStart.y);
      ctx.lineTo(this.rulerDragEnd.x, this.rulerDragEnd.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  analyzeRawPhotoRgba(rgba, width, height, fileName = "field-defect.png") {
    const cal = this.scaleCalibration;
    const res = analyzeDefectImageData(rgba, width, height, {
      presetId: cal.presetId,
      referenceMm: cal.referenceMm,
      referencePx: cal.spanPx,
    });
    this.scaleCalibration = res.calibration;
    this.lastPhotoRaw = { rgba: new Uint8ClampedArray(rgba), width: res.width, height: res.height, fileName };

    let annotatedImageDataUrl = "";
    const cv = document.getElementById("photo-analysis-canvas");
    if (cv && typeof cv.getContext === "function") {
      cv.width = res.width;
      cv.height = res.height;
      const ctx = cv.getContext("2d");
      if (ctx) {
        const out = ctx.createImageData(res.width, res.height);
        out.data.set(res.overlayRgba);
        ctx.putImageData(out, 0, 0);
        if (typeof cv.toDataURL === "function") {
          annotatedImageDataUrl = cv.toDataURL("image/png");
        }
      }
    }

    this.lastPhotoAnalysis = {
      fileName: String(fileName || "field-defect.png").slice(0, 80),
      analyzedAt: new Date().toISOString(),
      engine: res.engine,
      width: res.width,
      height: res.height,
      mmPerPx: res.mmPerPx,
      calibration: res.calibration,
      edgeDensityPct: res.edgeDensityPct,
      hessianRidgePct: res.hessianRidgePct,
      crackComponents: res.crackComponents,
      skeletonPixels: res.skeletonPixels,
      crackWidthPx: res.crackWidthPx,
      crackWidthMm: res.crackWidthMm,
      crackWidthExactMm: res.crackWidthExactMm,
      maxCrackWidthMm: res.maxCrackWidthMm,
      crackLengthMm: res.crackLengthMm,
      spallingPct: res.spallingPct,
      moisturePct: res.moisturePct,
      severity: res.severity,
      repairMethodId: res.repairMethodId,
      estAreaM2: res.estAreaM2,
      overlayRgba: res.overlayRgba,
      annotatedImageDataUrl,
    };

    this.syncCalibrationUi();
    this.setText("pa-edge-pct", `${res.hessianRidgePct}% · ${res.crackLengthMm}mm`);
    this.setText("pa-crack-mm", `${res.crackWidthExactMm.toFixed(2)} mm`);
    this.setText("pa-region-pct", `${res.moisturePct}% / ${res.spallingPct}%`);
    this.setText("pa-class-rec", res.severity);
    this.setText("pa-negotiation-msg", this.lang === "zh"
      ? `建議：${ZH_METHODS[res.repairMethodId] || res.repairMethodId} · ~${res.estAreaM2} m² (峰值 ${res.maxCrackWidthMm.toFixed(1)}mm)`
      : `Suggested: ${res.repairMethodId} · ~${res.estAreaM2} m² (peak ${res.maxCrackWidthMm.toFixed(1)}mm)`);

    const panel = document.getElementById("photo-analyzer-panel");
    if (panel) panel.hidden = false;
    this.renderMeshV3();
    return this.lastPhotoAnalysis;
  }

  loadSyntheticCrackSample() {
    const w = 240;
    const h = 150;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        const grain = ((x * 17 + y * 31) % 9) - 4;
        let r = 178 + grain, g = 176 + grain, b = 172 + grain;
        const cx = 118 + Math.round(Math.sin(y * 0.08) * 14);
        if (Math.abs(x - cx) <= 3 && y >= 10 && y <= 138) {
          r = 26; g = 26; b = 28;
        }
        if (x >= 26 && x <= 74 && y >= 22 && y <= 76) {
          r = 166; g = 74; b = 42;
        }
        if (x >= 162 && x <= 218 && y >= 42 && y <= 122) {
          r = 82; g = 86; b = 90;
        }
        rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
      }
    }
    const analysis = this.analyzeRawPhotoRgba(rgba, w, h, "harbourview-facade-sample.png");
    this.showToast(this.lang === "zh"
      ? `Hessian 分析完成：裂縫 ${analysis.crackWidthExactMm.toFixed(2)} mm (${analysis.severity})`
      : `Hessian complete: ${analysis.crackWidthExactMm.toFixed(2)} mm (${analysis.severity})`);
    return analysis;
  }

  analyzeUploadedDefectPhoto(file) {
    if (typeof window === "undefined" || typeof FileReader === "undefined" || typeof Image === "undefined") {
      return;
    }
    const panel = document.getElementById("photo-analyzer-panel");
    const cv = document.getElementById("photo-analysis-canvas");
    if (!panel || !cv) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 480;
        const scale = Math.min(1, maxW / Math.max(1, img.width));
        const w = Math.max(32, Math.round(img.width * scale));
        const h = Math.max(32, Math.round(img.height * scale));
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const res = this.analyzeRawPhotoRgba(imgData.data, w, h, String(file.name || "defect.jpg").slice(0, 80));
        this.showToast(this.lang === "zh"
          ? `Hessian 完成：裂縫 ${res.crackWidthExactMm.toFixed(2)} mm (${res.severity})`
          : `Hessian complete: ${res.crackWidthExactMm.toFixed(2)} mm (${res.severity})`);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  async openAnnotatedEngineeringReport() {
    const analysis = this.lastPhotoAnalysis || this.loadSyntheticCrackSample();
    const snap = this.getState();
    const sigName = document.getElementById("seal-name")?.value?.trim() || "Registered Inspector (RI)";
    const sigRole = document.getElementById("seal-role")?.value?.trim() || "Cap. 123 MBIS Inspector";
    const payload = await buildAnnotatedEngineeringReportPayload({
      analysis,
      building: snap.building,
      defects: snap.defects,
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
      annotatedImageDataUrl: analysis.annotatedImageDataUrl || "",
      signatoryName: sigName,
      signatoryRole: sigRole,
    });
    const html = buildAnnotatedEngineeringReportHtml(payload);
    this.setText("pa-negotiation-msg", this.lang === "zh"
      ? `已生成報告 ${payload.reportRef} (SHA-256 ${payload.reportSha256.slice(0, 10)}…)`
      : `Report ${payload.reportRef} ready (SHA-256 ${payload.reportSha256.slice(0, 10)}…)`);

    if (typeof window !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined") {
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (win) {
        win.addEventListener?.("load", () => {
          try { win.focus(); win.print(); } catch { /* manual print */ }
        }, { once: true });
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = `civicsurvey-${payload.reportRef}-cap123-report.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    }
    return { payload, html };
  }

  commitPhotoAnalysisAndNegotiate() {
    const a = this.lastPhotoAnalysis;
    if (!a) return { ok: false, reason: "No analyzed photo yet." };
    const zoneId = a.severity === "Class A" ? "facade-west" : a.moisturePct >= 14 ? "podium-deck" : "corridor-transfer";
    const title = this.lang === "zh"
      ? `實地照片偵測：裂縫 ${a.crackWidthExactMm.toFixed(2)}mm / 剝落 ${a.spallingPct}% (${a.fileName})`
      : `Photo CV defect: ${a.crackWidthExactMm.toFixed(2)}mm crack / ${a.spallingPct}% spall (${a.fileName})`;
    const logged = this.logDefectPin({
      zoneId,
      title: title.slice(0, 120),
      severity: a.severity,
      repairMethodId: a.repairMethodId,
      quantity: a.estAreaM2,
      remedialStrategy: "low-carbon",
      moisturePct: Math.min(99, Math.max(8, a.moisturePct)),
      crackWidthMm: a.crackWidthMm,
      inspectorNote: `Hessian ridge ${a.hessianRidgePct}% · scale ${a.mmPerPx} mm/px · skeleton ${a.crackLengthMm}mm`,
    });
    if (!logged.ok) return logged;
    this.setSelectedPack("ggbs-40");
    this.replayFederationMesh();
    const trace = MeshV3.buildFederationTrace(this.getState(), {
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
    });
    const msg = this.lang === "zh"
      ? `三智能體已協商 ${logged.defect.id} → ${trace.selectedPack.costFormatted} (-${trace.selectedPack.co2ReductionPct}% CO₂)`
      : `3-Agent bid for ${logged.defect.id} → ${trace.selectedPack.costFormatted} (-${trace.selectedPack.co2ReductionPct}% CO₂)`;
    this.setText("pa-negotiation-msg", msg);
    this.showToast(msg);
    return { ok: true, defect: logged.defect, selectedPack: trace.selectedPack };
  }

  // --- v5.0 Live OAW Peer Agent Federation Probe & SHA-256 Trace JSON ---

  async probePeerAgent(rawUrl) {
    const outEl = document.getElementById("peer-probe-result");
    const norm = normalizePeerAgentUrl(rawUrl);
    if (!norm.ok) {
      if (outEl) {
        outEl.hidden = false;
        outEl.textContent = `[ERROR] ${norm.reason}`;
      }
      return { ok: false, reason: norm.reason };
    }
    const snap = this.getState();
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    let result;
    if (typeof fetch === "function") {
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const t = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        const resp = await fetch(norm.agentCardUrl, {
          mode: "cors",
          headers: { Accept: "application/json" },
          signal: ctrl?.signal,
        });
        if (t) clearTimeout(t);
        if (resp.ok) {
          const card = await resp.json();
          result = {
            mode: "LIVE_HTTPS_CORS",
            protocol: "OAW MVP 0.3 / Connections Map Interop",
            agentCardUrl: norm.agentCardUrl,
            fetchedAt: new Date().toISOString(),
            status: resp.status,
            card,
          };
        } else {
          result = {
            ...buildSimulatedPeerCard(norm.origin, snap.summary),
            liveHttpStatus: resp.status,
          };
        }
      } catch (err) {
        result = {
          ...buildSimulatedPeerCard(norm.origin, snap.summary),
          fallbackReason: String(err?.name || err?.message || "CORS / network blocked"),
        };
      }
    } else {
      result = buildSimulatedPeerCard(norm.origin, snap.summary);
    }

    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
    result.latencyMs = Number(Math.max(0.5, elapsed).toFixed(2));
    this.lastPeerProbe = result;
    if (outEl) {
      outEl.hidden = false;
      outEl.textContent = JSON.stringify(result, null, 2);
    }
    this.renderMeshV3();
    return { ok: true, result };
  }

  async downloadNegotiationTraceJson() {
    const snap = this.getState();
    const latestSealed = this.store.dossiers.find((d) => d.status === "sealed") || null;
    const trace = MeshV3.buildFederationTrace(snap, {
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
      latestDossier: latestSealed,
    });
    const choreographyTrace = MeshV3.buildChoreographyTrace(snap, {
      gridId: this.selectedGridId,
      packId: this.selectedPackId,
      latestDossier: latestSealed,
      photoAnalysis: this.lastPhotoAnalysis,
      peerProbe: this.lastPeerProbe,
    });
    const safePhoto = this.lastPhotoAnalysis
      ? { ...this.lastPhotoAnalysis, overlayRgba: undefined, annotatedImageDataUrl: undefined }
      : null;
    const payload = {
      schema: "CivicSurvey-OAW-Trace-v5.0",
      exportedAt: new Date().toISOString(),
      buildingId: snap.building.id,
      ledgerVersion: snap.version,
      selectedGrid: this.selectedGridId,
      selectedPack: trace.selectedPack.id,
      photoAnalysis: safePhoto,
      peerProbe: this.lastPeerProbe,
      hops: trace.hops,
      choreographyTrace,
    };
    const canonical = JSON.stringify(payload);
    const { hash, engine } = await computeReceiptHash(canonical);
    const receipt = { ...payload, integrity: { algorithm: "SHA-256", engine, sha256: hash } };
    if (typeof window !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined") {
      const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `civicsurvey-oaw-trace-${hash.slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
    return receipt;
  }
}

export class App {
  static page = new CivicSurveyPage();
}
