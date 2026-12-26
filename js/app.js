// Main CivicSurvey page controller. Exports App.page so manual UI buttons,
// site-actions.js, and site.js confirmation dialogs share one single source of truth.

import { SurveyData } from "./survey-data.js";
import { SurveyStore } from "./survey-store.js";
import { FloorplanSvg } from "./floorplan-svg.js";

export class CivicSurveyPage {
  constructor() {
    this.store = new SurveyStore();
    this.bound = false;
    this.initDom();
  }

  initDom() {
    if (typeof document === "undefined") {
      return;
    }
    this.populateSelects();
    this.bindEvents();
    this.render();
  }

  populateSelects() {
    const zoneSelect = document.getElementById("defect-zone");
    if (zoneSelect && zoneSelect.options?.length === 0 && typeof Option !== "undefined") {
      for (const z of SurveyData.ZONES) {
        zoneSelect.add(new Option(`${z.shortName} (${z.areaSqm} m²)`, z.id));
      }
    }
    const methodSelect = document.getElementById("defect-method");
    if (methodSelect && methodSelect.options?.length === 0 && typeof Option !== "undefined") {
      for (const m of Object.values(SurveyData.REPAIR_METHODS)) {
        methodSelect.add(new Option(`${m.name} (${SurveyStore.formatHkd(m.ecoRateHkd)}/${m.unit} eco)`, m.id));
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

    const filterGroup = document.getElementById("severity-filters");
    if (filterGroup) {
      filterGroup.addEventListener("click", (ev) => {
        const btn = ev.target?.closest?.("[data-filter]");
        if (!btn) return;
        this.store.activeFilter = btn.getAttribute("data-filter") || "all";
        this.render();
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
          msg.textContent = `Logged ${result.defect.id} on floor plan (Ledger v${result.version}).`;
          msg.className = "form-feedback is-ok";
        }
        const titleEl = document.getElementById("defect-title");
        const noteEl = document.getElementById("defect-note");
        if (titleEl) titleEl.value = "";
        if (noteEl) noteEl.value = "";
      });
    }

    const sealForm = document.getElementById("seal-form");
    if (sealForm) {
      sealForm.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const result = await this.sealTenderDossier({
          signatoryName: document.getElementById("seal-name")?.value,
          signatoryRole: document.getElementById("seal-role")?.value,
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
          msg.textContent = `Sealed ${result.dossierId} · SHA-256 ${result.sha256.slice(0, 16)}… · Private PIN (local only): ${result.sly_data.dossier_secret_pin}`;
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
    const msg = document.getElementById("defect-form-msg");
    const zone = SurveyStore.zoneById(zoneId);
    if (msg && zone) {
      msg.textContent = `Selected zone "${zone.name}" — ready to log a defect pin.`;
      msg.className = "form-feedback";
    }
  }

  // --- DOM rendering ---

  render() {
    if (typeof document === "undefined") {
      return;
    }
    const summary = this.store.computeSummary();
    this.setText("kpi-risk-index", `${summary.riskIndex} / 100`);
    this.setText("kpi-compliance-band", summary.complianceBand);
    this.setText("kpi-class-a", `${summary.classACount} Class A · ${summary.classBCount} Class B · ${summary.classCCount} Class C`);
    this.setText("kpi-total-cost", summary.totalCostFormatted);
    this.setText("kpi-unit-levy", `${summary.perUnitLevyFormatted} / unit (72 units)`);
    this.setText("kpi-co2-saved", summary.totalCo2SavedFormatted);
    this.setText("kpi-co2-pct", `-${summary.ecoReductionPct}% embodied carbon vs. conventional`);
    this.setText("kpi-version", `v${this.store.version}`);
    this.setText("ledger-count-badge", `${summary.defectCount} active defects · Ledger v${this.store.version}`);

    // Risk gauge fill
    const riskFill = document.getElementById("risk-gauge-fill");
    if (riskFill && riskFill.style) {
      riskFill.style.width = `${summary.riskIndex}%`;
      riskFill.style.background = summary.classACount > 0 ? "#b91c1c" : summary.classBCount > 0 ? "#d97706" : "#047857";
    }

    // Filter pill active states
    const filterGroup = document.getElementById("severity-filters");
    if (filterGroup && typeof filterGroup.querySelectorAll === "function") {
      for (const btn of filterGroup.querySelectorAll("button")) {
        const val = btn.getAttribute("data-filter");
        btn.classList?.toggle?.("is-active", val === this.store.activeFilter);
      }
    }

    // Floor plan SVG
    const fpContainer = document.getElementById("floorplan-canvas");
    FloorplanSvg.render(
      fpContainer,
      this.store.defects,
      this.store.selectedDefectId,
      (id) => this.selectDefect(id),
      (zoneId) => this.selectZone(zoneId),
    );

    this.renderSelectedDetail(summary.items);
    this.renderDefectTable(summary.items);
    this.renderDossiers();
  }

  renderSelectedDetail(items) {
    const box = document.getElementById("selected-defect-card");
    if (!box) return;
    const item = items.find((i) => i.id === this.store.selectedDefectId) || items[0];
    if (!item) {
      box.textContent = "No defects logged.";
      return;
    }
    box.replaceChildren();

    const header = document.createElement("div");
    header.className = "detail-head";
    const idTag = document.createElement("span");
    idTag.className = `sev-badge sev-${item.severity.toLowerCase().replace(" ", "-")}`;
    idTag.textContent = `${item.id} · ${item.severity}`;
    const stratTag = document.createElement("span");
    stratTag.className = `strat-badge ${item.remedialStrategy === "low-carbon" ? "is-eco" : "is-std"}`;
    stratTag.textContent = item.remedialStrategy === "low-carbon" ? "Low-Carbon Spec" : "Conventional Spec";
    header.append(idTag, stratTag);

    const title = document.createElement("h3");
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.className = "detail-meta";
    meta.textContent = `${item.zoneName} · Qty ${item.quantity} ${item.unit} · Moisture ${item.moisturePct}% · Crack ${item.crackWidthMm} mm`;

    const note = document.createElement("p");
    note.className = "detail-note";
    note.textContent = item.inspectorNote;

    const spec = document.createElement("p");
    spec.className = "detail-spec";
    spec.textContent = `Eco Spec: ${item.ecoMaterialSpec} · Cost: ${item.selectedCostFormatted} · Embodied Carbon Saved: ${item.co2SavedKg} kg CO2e · Peak Tool Load: ${item.peakPowerKw} kW (${item.estimatedWorkHours} hrs)`;

    const rule = document.createElement("p");
    rule.className = "detail-rule";
    rule.textContent = `MBIS Cap. 123 Rule: ${item.statutoryAction}`;

    const actions = document.createElement("div");
    actions.className = "detail-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn-secondary";
    const nextStrat = item.remedialStrategy === "low-carbon" ? "conventional" : "low-carbon";
    toggleBtn.textContent = nextStrat === "low-carbon" ? "Switch to Low-Carbon Material" : "Switch to Conventional Spec";
    toggleBtn.addEventListener("click", () => {
      this.updateRemedialPlan({ defectId: item.id, remedialStrategy: nextStrat });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-ghost";
    delBtn.textContent = "Remove Pin";
    delBtn.addEventListener("click", () => {
      this.removeDefectPin(item.id);
    });

    actions.append(toggleBtn, delBtn);
    box.append(header, title, meta, note, spec, rule, actions);
  }

  renderDefectTable(items) {
    const tbody = document.getElementById("defect-table-body");
    if (!tbody) return;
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
        item.title,
        `${item.quantity} ${item.unit}`,
        item.remedialStrategy === "low-carbon" ? "Low-Carbon" : "Conventional",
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
    list.replaceChildren();
    if (!this.store.dossiers.length) {
      const empty = document.createElement("p");
      empty.className = "muted-empty";
      empty.textContent = "No sealed MBIS tender dossiers yet. Seal the current ledger below or ask the AI assistant — sealing requires explicit human confirmation and issues a SHA-256 digest plus a private verification PIN (sly_data).";
      list.appendChild(empty);
      return;
    }

    for (const d of this.store.dossiers) {
      const card = document.createElement("article");
      card.className = `dossier-card ${d.status === "revoked" ? "is-revoked" : ""}`;

      const top = document.createElement("div");
      top.className = "dossier-head";
      const h4 = document.createElement("h4");
      h4.textContent = `${d.dossierId} — ${d.status.toUpperCase()}`;
      const ts = document.createElement("span");
      ts.className = "dossier-ts";
      ts.textContent = `Target Close: ${d.targetTenderCloseDate}`;
      top.append(h4, ts);

      const meta = document.createElement("p");
      meta.textContent = `Signatory: ${d.signatoryName} (${d.signatoryRole}) · ${d.defectCount} defects · Total ${d.totalCostFormatted} (${d.perUnitLevyFormatted}/unit) · Saved ${d.totalCo2SavedFormatted} (-${d.ecoReductionPct}%)`;

      const hash = document.createElement("code");
      hash.className = "dossier-hash";
      hash.textContent = `SHA-256: ${d.sha256}`;

      const pinNote = document.createElement("p");
      pinNote.className = "dossier-pin";
      pinNote.textContent = d.status === "revoked"
        ? `Revoked: ${d.revokeReason}`
        : `Private Verification PIN (browser-local / sly_data only): ${d.secretPin}`;

      card.append(top, meta, hash, pinNote);

      if (d.status === "sealed") {
        const actions = document.createElement("div");
        actions.className = "dossier-actions";
        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "btn-secondary";
        dlBtn.textContent = "Download Signed Receipt JSON";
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
        card.appendChild(actions);
      }

      list.appendChild(card);
    }
  }

  setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
}

export class App {
  static page = new CivicSurveyPage();
}
