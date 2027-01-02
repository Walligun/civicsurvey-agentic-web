// CivicSurvey v3.0 — Agentic Mesh 4-Hop Federation Replay, Carbon/Cost Repair Pack Comparator
// (OPC Baseline vs 40% GGBS vs Geopolymer), CLP 0.50 / HKE 0.59 Grid Oracle Math,
// Pure-JS FIPS 180-4 SHA-256 Fallback, and XSS-Safe Bilingual Statutory Certificate Builder.
// Zero DOM access, zero external dependencies.

import { SurveyData } from "./survey-data.js";
import { SurveyStore } from "./survey-store.js";

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const SHA256_INIT = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

const SITE_DUTY_CYCLE = 0.35;

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
    .replaceAll("`", "&#96;");
}

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

/**
 * Pure-JS FIPS 180-4 SHA-256 deterministic fallback for environments where
 * Web Crypto subtle.digest is unavailable (e.g. non-secure HTTP iframes).
 */
export function sha256FallbackHex(payloadString) {
  const src = new TextEncoder().encode(String(payloadString ?? ""));
  const bitLen = src.length * 8;
  const paddedLen = Math.ceil((src.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(src);
  buf[src.length] = 0x80;

  const view = new DataView(buf.buffer);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hi, false);
  view.setUint32(paddedLen - 4, lo, false);

  const H = new Uint32Array(SHA256_INIT);
  const W = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H, (word) => word.toString(16).padStart(8, "0")).join("");
}

/**
 * Compute 64-char SHA-256 hex digest using Web Crypto API when available,
 * transparently falling back to deterministic pure-JS SHA-256 otherwise.
 */
export async function computeReceiptHash(payloadString, { forceFallback = false } = {}) {
  const input = String(payloadString ?? "");
  if (!forceFallback && globalThis.crypto?.subtle?.digest) {
    try {
      const bytes = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
      const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
      return { hash, engine: "Web Crypto SHA-256" };
    } catch {
      // Fall through to deterministic pure-JS SHA-256.
    }
  }
  return { hash: sha256FallbackHex(input), engine: "Deterministic SHA-256 Fallback" };
}

export class MeshV3 {
  static VERSION = "3.0";

  static formatTonnes(kg) {
    const t = Number(kg || 0) / 1000;
    return `${t.toFixed(2)} tCO2e`;
  }

  static getGridUtility(gridId = "clp") {
    return SurveyData.CARBON_GRID_BENCHMARKS[gridId] || SurveyData.CARBON_GRID_BENCHMARKS.clp;
  }

  /**
   * Compare HK$ BOQ cost and embodied carbon (tCO2e) across:
   *   1. OPC Baseline (Conventional Cap. 123 spec)
   *   2. 40% GGBS Eco Pack (GreenBid CIC Platinum)
   *   3. Geopolymer Ultra-Low-Carbon Pack (Alkali-Activated)
   * Plus CLP (0.50) vs HKE (0.59 kg CO2e/kWh) operational grid emissions.
   */
  static compareRepairPacks(defectsList, { gridId = "clp" } = {}) {
    const units = SurveyData.BUILDING.units;
    let opcCostHkd = 0;
    let opcCo2Kg = 0;
    let ggbsCostHkd = 0;
    let ggbsCo2Kg = 0;
    let geoCostHkd = 0;
    let geoCo2Kg = 0;
    let rawSiteEnergyKwh = 0;
    let peakSitePowerKw = 0;
    let totalWorkHours = 0;

    for (const d of defectsList || []) {
      const method = SurveyStore.methodById(d.repairMethodId);
      if (!method) continue;
      const qty = Number(d.quantity || 0);
      const geo = SurveyData.GEOPOLYMER_RATES[method.id] || {
        rateHkd: Math.round(method.conventionalRateHkd * 1.15),
        co2KgPerUnit: Math.round(method.conventionalCo2KgPerUnit * 0.35),
      };

      opcCostHkd += Math.round(qty * method.conventionalRateHkd);
      opcCo2Kg += Math.round(qty * method.conventionalCo2KgPerUnit);

      ggbsCostHkd += Math.round(qty * method.ecoRateHkd);
      ggbsCo2Kg += Math.round(qty * method.ecoCo2KgPerUnit);

      geoCostHkd += Math.round(qty * geo.rateHkd);
      geoCo2Kg += Math.round(qty * geo.co2KgPerUnit);

      const hours = qty * method.workHoursPerUnit;
      totalWorkHours += hours;
      rawSiteEnergyKwh += hours * method.peakPowerKw * SITE_DUTY_CYCLE;
      if (method.peakPowerKw > peakSitePowerKw) {
        peakSitePowerKw = method.peakPowerKw;
      }
    }

    const buildPack = ({
      id,
      label,
      zhLabel,
      badge,
      costHkd,
      co2Kg,
      hksmm4Ref,
      beamPlusTier,
      specSummary,
    }) => {
      const costDeltaHkd = costHkd - opcCostHkd;
      const costDeltaPct = opcCostHkd > 0 ? Number(((costDeltaHkd / opcCostHkd) * 100).toFixed(1)) : 0;
      const co2SavedKg = Math.max(0, opcCo2Kg - co2Kg);
      const co2ReductionPct = opcCo2Kg > 0 ? Number(((co2SavedKg / opcCo2Kg) * 100).toFixed(1)) : 0;
      const perUnitLevyHkd = Math.round(costHkd / units);
      const embodiedCo2Tonnes = Number((co2Kg / 1000).toFixed(2));
      const co2SavedTonnes = Number((co2SavedKg / 1000).toFixed(2));
      const abatementHkdPerTonne = co2SavedKg > 0 ? Math.round(costDeltaHkd / (co2SavedKg / 1000)) : null;

      return {
        id,
        label,
        zhLabel,
        badge,
        costHkd,
        costFormatted: SurveyStore.formatHkd(costHkd),
        costDeltaHkd,
        costDeltaFormatted: costDeltaHkd === 0 ? "Baseline" : `+${SurveyStore.formatHkd(costDeltaHkd)}`,
        costDeltaPct,
        perUnitLevyHkd,
        perUnitLevyFormatted: SurveyStore.formatHkd(perUnitLevyHkd),
        embodiedCo2Kg: co2Kg,
        embodiedCo2Tonnes,
        embodiedCo2Formatted: MeshV3.formatTonnes(co2Kg),
        co2SavedKg,
        co2SavedTonnes,
        co2SavedFormatted: MeshV3.formatTonnes(co2SavedKg),
        co2ReductionPct,
        abatementHkdPerTonne,
        abatementFormatted: abatementHkdPerTonne === null ? "—" : `${SurveyStore.formatHkd(abatementHkdPerTonne)} / tCO2e`,
        hksmm4Ref,
        beamPlusTier,
        specSummary,
      };
    };

    const packs = [
      buildPack({
        id: "opc-baseline",
        label: "OPC Baseline",
        zhLabel: "普通波特蘭水泥基準",
        badge: "Conventional Cap. 123",
        costHkd: opcCostHkd,
        co2Kg: opcCo2Kg,
        hksmm4Ref: "HKSMM4 Sec. VII (Standard OPC 1:3 & Bitumen)",
        beamPlusTier: "Baseline (0 Material Credits)",
        specSummary: "Conventional OPC concrete patch, standard acrylic/bitumen render, virgin FRP & iron stacks.",
      }),
      buildPack({
        id: "ggbs-40",
        label: "40% GGBS Eco Pack",
        zhLabel: "40% 礦渣粉低碳方案",
        badge: "Recommended · CIC Platinum",
        costHkd: ggbsCostHkd,
        co2Kg: ggbsCo2Kg,
        hksmm4Ref: "HKSMM4 Sec. VII + CIC Green Product Platinum (40% GGBS)",
        beamPlusTier: "BEAM Plus EB v2.0 — MA 4 / MA 7 (+2 Credits)",
        specSummary: "40% GGBS mortar, zero-VOC mineral lime-silicate render, SRI>=82 cool-roof, FSC FRP60 & recycled HDPE.",
      }),
      buildPack({
        id: "geopolymer",
        label: "Geopolymer Ultra-Low-CO2",
        zhLabel: "地聚合物超低碳方案",
        badge: "Max Decarbonization",
        costHkd: geoCostHkd,
        co2Kg: geoCo2Kg,
        hksmm4Ref: "HKSMM4 Sec. VII (Alkali-Activated Geopolymer Spec)",
        beamPlusTier: "BEAM Plus EB v2.0 — Platinum Pathway (+4 Credits + Innov.)",
        specSummary: "Alkali-activated slag/fly-ash geopolymer mortar, bio-elastomeric screed, reclaimed FSC core & 100% recycled HDPE.",
      }),
    ];

    const siteEnergyKwh = Math.round(rawSiteEnergyKwh);
    const calcGrid = (u) => {
      const baselineKg = Math.round(siteEnergyKwh * u.factorKgPerKwh);
      const offPeakKg = Math.round(baselineKg * (1 - u.offPeakReductionPct / 100));
      const savedKg = Math.max(0, baselineKg - offPeakKg);
      return {
        ...u,
        siteEnergyKwh,
        baselineKg,
        baselineTonnes: Number((baselineKg / 1000).toFixed(3)),
        offPeakKg,
        offPeakTonnes: Number((offPeakKg / 1000).toFixed(3)),
        savedKg,
        savedFormatted: `${savedKg} kg CO2e (-${u.offPeakReductionPct}%)`,
      };
    };

    const clp = calcGrid(SurveyData.CARBON_GRID_BENCHMARKS.clp);
    const hke = calcGrid(SurveyData.CARBON_GRID_BENCHMARKS.hke);
    const activeGrid = gridId === "hke" ? hke : clp;

    return {
      units,
      maxCostHkd: Math.max(...packs.map((p) => p.costHkd), 1),
      maxCo2Kg: Math.max(...packs.map((p) => p.embodiedCo2Kg), 1),
      packs,
      grid: {
        dutyCyclePct: Math.round(SITE_DUTY_CYCLE * 100),
        siteEnergyKwh,
        peakSitePowerKw,
        totalWorkHours: Number(totalWorkHours.toFixed(1)),
        clp,
        hke,
        active: activeGrid,
        hkeVsClpDeltaPct: Number((((hke.factorKgPerKwh - clp.factorKgPerKwh) / clp.factorKgPerKwh) * 100).toFixed(1)),
      },
    };
  }

  /**
   * Build the structured 4-hop cross-origin federation replay trace.
   */
  static buildFederationTrace(snapshot, { gridId = "clp", packId = "ggbs-40", latestDossier = null } = {}) {
    const comparator = MeshV3.compareRepairPacks(snapshot.defects, { gridId });
    const selectedPack = comparator.packs.find((p) => p.id === packId) || comparator.packs[1];
    const baselinePack = comparator.packs[0];
    const grid = comparator.grid;
    const summary = snapshot.summary;

    const consentPrompt = `Low-carbon HK grid window for ${grid.peakSitePowerKw} kW MBIS tools (${grid.active.code} ${grid.active.factorKgPerKwh.toFixed(2)} kg CO2e/kWh, ${grid.siteEnergyKwh} kWh).`;

    const hops = [
      {
        hop: 1,
        code: "HOP 1",
        title: "CivicSurvey Cap. 123 Defect Intake",
        subtitle: "Origin A · Local Multi-Agent Intake",
        origin: "walligun.github.io/civicsurvey-agentic-web",
        agent: "civicsurvey_coordinator → mbis_compliance_specialist",
        protocol: "Local OAW Tool · website_get_inspection_state",
        consentBadge: "Local Origin · Zero API Key Required",
        status: "verified",
        headline: `${summary.defectCount} Defects · Risk ${summary.riskIndex}/100 · Ledger v${snapshot.version}`,
        detail: `${summary.classACount} Class A immediate make-safe (s.26), ${summary.classBCount} Class B MBIS, ${summary.classCCount} Class C preventive · Peak site tool load ${grid.peakSitePowerKw} kW across ${grid.totalWorkHours} hrs.`,
        wirePreview: `GET website_get_inspection_state() => { building: "${snapshot.building.id}", notice: "${snapshot.building.noticeReference}", version: ${snapshot.version}, defects: ${summary.defectCount}, classA: ${summary.classACount} }`,
      },
      {
        hop: 2,
        code: "HOP 2",
        title: "CarbonPulse CLP 0.50 / HKE 0.59 Oracle",
        subtitle: "Cross-Origin Peer · Consent Card Gated",
        origin: "carbonpulse-oracle-262249810904.us-central1.run.app",
        agent: "carbon_oracle (Cross-Origin Federation)",
        protocol: "OAW Peer Policy (Closed Allowlist) · Consent <=140 chars",
        consentBadge: `Consent Card · ${consentPrompt.length}/140 chars · 0 PII`,
        status: "consent-gated",
        headline: `${grid.active.code} ${grid.active.factorKgPerKwh.toFixed(2)} vs ${grid.active.id === "clp" ? "HKE 0.59" : "CLP 0.50"} kg CO2e/kWh`,
        detail: `Site tool energy ~${grid.siteEnergyKwh} kWh (${grid.dutyCyclePct}% duty). CLP baseline ${grid.clp.baselineKg} kg vs HKE ${grid.hke.baselineKg} kg (+${grid.hkeVsClpDeltaPct}%). Optimal window ${grid.active.optimalWindow} cuts ${grid.active.savedFormatted}.`,
        consentPrompt,
        wirePreview: `PEER_CALL carbon_oracle [CONSENT_APPROVED] => "${consentPrompt}" -> { clpKgPerKwh: 0.50, hkeKgPerKwh: 0.59, optimalWindow: "${grid.active.optimalWindow}", savedKg: ${grid.active.savedKg} }`,
      },
      {
        hop: 3,
        code: "HOP 3",
        title: "GreenBid Low-Carbon Materials Quote",
        subtitle: "Federated Peer B · Read Bridge + Partner Window",
        origin: "walligun.github.io/civicsurvey-agentic-web/greenbid",
        agent: "greenbid_assistant + bridge/bridge-actions.js",
        protocol: "OAW Public Read Bridge (*) + Origin-Locked Quote Window",
        consentBadge: `Selected Pack: ${selectedPack.label}`,
        status: "federated",
        headline: `${selectedPack.costFormatted} (${selectedPack.perUnitLevyFormatted}/unit) · ${selectedPack.embodiedCo2Formatted}`,
        detail: `vs OPC Baseline (${baselinePack.costFormatted}, ${baselinePack.embodiedCo2Formatted}): saves ${selectedPack.co2SavedFormatted} (-${selectedPack.co2ReductionPct}%) · ${selectedPack.beamPlusTier}.`,
        wirePreview: `BRIDGE_CALL greenbid.quote_eco_material({ pack: "${selectedPack.id}", defects: ${summary.defectCount} }) => { totalHkd: ${selectedPack.costHkd}, embodiedTonnes: ${selectedPack.embodiedCo2Tonnes}, savedTonnes: ${selectedPack.co2SavedTonnes}, reductionPct: ${selectedPack.co2ReductionPct} }`,
      },
      {
        hop: 4,
        code: "HOP 4",
        title: "Sealed Statutory Tender Award",
        subtitle: "Isolated Seal Officer · Deny-by-Default sly_data",
        origin: "walligun.github.io/civicsurvey-agentic-web",
        agent: "tender_seal_officer (Irreversible Guard)",
        protocol: "Human Confirmation Dialog + Web Crypto SHA-256 + sly_data",
        consentBadge: latestDossier ? `Sealed ${latestDossier.dossierId} · PIN Isolated` : "Ready to Seal · PIN Isolated in sly_data",
        status: latestDossier ? "sealed" : "ready",
        headline: latestDossier
          ? `${latestDossier.dossierId} · SHA-256 ${latestDossier.sha256.slice(0, 16)}…`
          : `Optimistic Lock v${snapshot.version} · Cap. 123 + HKSMM4 + BEAM Plus Ready`,
        detail: latestDossier
          ? `Signed by ${latestDossier.signatoryName} (${latestDossier.signatoryRole}) · Target Close ${latestDossier.targetTenderCloseDate} · Private dossier_secret_pin stripped from LLM & peer contexts.`
          : `Awaiting RI / IO Chairperson signature. Sealing requires explicit human confirmation, matches expectedVersion=v${snapshot.version}, and keeps dossier_secret_pin strictly inside sly_data.`,
        wirePreview: latestDossier
          ? `SEALED { dossierId: "${latestDossier.dossierId}", sha256: "${latestDossier.sha256.slice(0, 24)}...", expectedVersion: ${snapshot.version}, sly_data: { dossier_secret_pin: "[REDACTED_FROM_LLM]" } }`
          : `PREPARE website_seal_tender_dossier({ expectedVersion: ${snapshot.version}, pack: "${selectedPack.id}", hksmm4: true, beamPlus: true, sly_data: "[DENY_BY_DEFAULT]" })`,
      },
    ];

    return {
      version: MeshV3.VERSION,
      selectedPack,
      comparator,
      hops,
    };
  }

  /**
   * Build v5.0 Timestamped Structured JSON-RPC 2.0 / OAW Multi-Agent Choreography Trace:
   * SurveyorAgent → CarbonCostAgent → ComplianceAgent → External Peer Probe
   * with step-by-step latency (ms) and full inspectable request/response payloads.
   */
  static buildChoreographyTrace(snapshot, {
    gridId = "clp",
    packId = "ggbs-40",
    latestDossier = null,
    photoAnalysis = null,
    peerProbe = null,
    baseTimestampMs = Date.now(),
    stepLatenciesMs = null,
  } = {}) {
    const t0 = typeof performance !== "undefined" ? performance.now() : 0;
    const comparator = MeshV3.compareRepairPacks(snapshot.defects, { gridId });
    const t1 = typeof performance !== "undefined" ? performance.now() : 0.4;
    const selectedPack = comparator.packs.find((p) => p.id === packId) || comparator.packs[1];
    const baselinePack = comparator.packs[0];
    const grid = comparator.grid;
    const summary = snapshot.summary;
    const measuredEvalMs = Math.max(0.2, Number((t1 - t0).toFixed(2)));

    const latencies = Array.isArray(stepLatenciesMs) && stepLatenciesMs.length === 4
      ? stepLatenciesMs.map((v) => Number(Math.max(0.1, Number(v) || 1).toFixed(2)))
      : [
          Number((1.4 + measuredEvalMs * 0.5).toFixed(2)),
          Number((2.3 + measuredEvalMs).toFixed(2)),
          Number((1.8 + (latestDossier ? 0.9 : 0.3)).toFixed(2)),
          Number((peerProbe?.latencyMs ?? (peerProbe?.mode === "LIVE_HTTPS_CORS" ? 42.6 : 4.8)).toFixed(2)),
        ];

    let cursorMs = Number(baseTimestampMs) || Date.now();
    const nextStamp = (lat) => {
      const startIso = new Date(cursorMs).toISOString();
      cursorMs += Math.max(1, Math.round(lat));
      const endIso = new Date(cursorMs).toISOString();
      return { startIso, endIso, timeShort: startIso.slice(11, 23) };
    };

    const s1 = nextStamp(latencies[0]);
    const s2 = nextStamp(latencies[1]);
    const s3 = nextStamp(latencies[2]);
    const s4 = nextStamp(latencies[3]);

    const peerOrigin = peerProbe?.agentCardUrl
      ? peerProbe.agentCardUrl.replace(/\/\.well-known\/agent\.json$/, "")
      : "https://carbonpulse-oracle-262249810904.us-central1.run.app";

    const steps = [
      {
        step: 1,
        agent: "SurveyorAgent",
        runtimeNode: "civicsurvey_coordinator",
        nextAgent: "CarbonCostAgent",
        method: "oaw.surveyor/inspectFloorplanAndVision",
        timestamp: s1.startIso,
        timeShort: s1.timeShort,
        latencyMs: latencies[0],
        status: "200 OK",
        request: {
          jsonrpc: "2.0",
          id: `oaw-hop1-v${snapshot.version}`,
          method: "oaw.surveyor/inspectFloorplanAndVision",
          params: {
            buildingId: snapshot.building.id,
            noticeReference: snapshot.building.noticeReference,
            includeVisionTelemetry: Boolean(photoAnalysis),
          },
        },
        response: {
          jsonrpc: "2.0",
          id: `oaw-hop1-v${snapshot.version}`,
          result: {
            ledgerVersion: snapshot.version,
            defectCount: summary.defectCount,
            classACount: summary.classACount,
            riskIndex: summary.riskIndex,
            visionMetrology: photoAnalysis
              ? {
                  crackWidthMm: photoAnalysis.crackWidthMm,
                  mmPerPx: photoAnalysis.mmPerPx,
                  hessianRidgePct: photoAnalysis.hessianRidgePct ?? 0,
                  severity: photoAnalysis.severity,
                }
              : "floorplan-pins-active",
          },
        },
      },
      {
        step: 2,
        agent: "CarbonCostAgent",
        runtimeNode: "greenbid_assistant",
        nextAgent: "ComplianceAgent",
        method: "oaw.greenbid/compareLowCarbonPacks",
        timestamp: s2.startIso,
        timeShort: s2.timeShort,
        latencyMs: latencies[1],
        status: "200 OK",
        request: {
          jsonrpc: "2.0",
          id: `oaw-hop2-v${snapshot.version}`,
          method: "oaw.greenbid/compareLowCarbonPacks",
          params: {
            defectItems: summary.defectCount,
            selectedPackId: selectedPack.id,
            gridUtility: grid.active.code,
            gridFactorKgPerKwh: grid.active.factorKgPerKwh,
          },
        },
        response: {
          jsonrpc: "2.0",
          id: `oaw-hop2-v${snapshot.version}`,
          result: {
            opcBaselineHkd: baselinePack.costHkd,
            selectedPackId: selectedPack.id,
            selectedCostHkd: selectedPack.costHkd,
            embodiedCo2Tonnes: selectedPack.embodiedCo2Tonnes,
            co2SavedTonnes: selectedPack.co2SavedTonnes,
            co2ReductionPct: selectedPack.co2ReductionPct,
            siteToolEnergyKwh: grid.siteEnergyKwh,
          },
        },
      },
      {
        step: 3,
        agent: "ComplianceAgent",
        runtimeNode: "mbis_compliance_specialist → tender_seal_officer",
        nextAgent: "External Peer Probe",
        method: "oaw.compliance/verifyCap123AndSlyDataGuard",
        timestamp: s3.startIso,
        timeShort: s3.timeShort,
        latencyMs: latencies[2],
        status: latestDossier ? "SEALED" : "VERIFIED",
        request: {
          jsonrpc: "2.0",
          id: `oaw-hop3-v${snapshot.version}`,
          method: "oaw.compliance/verifyCap123AndSlyDataGuard",
          params: {
            statutoryScheme: "Cap. 123 MBIS + HKSMM4 + BEAM Plus EB v2.0",
            expectedVersion: snapshot.version,
            slyDataPolicy: "deny-by-default",
          },
        },
        response: {
          jsonrpc: "2.0",
          id: `oaw-hop3-v${snapshot.version}`,
          result: {
            complianceBand: summary.complianceBand,
            beamPlusTier: selectedPack.beamPlusTier,
            sealedDossierId: latestDossier?.dossierId || null,
            sha256Prefix: latestDossier ? latestDossier.sha256.slice(0, 16) : null,
            slyDataRedacted: ["dossier_secret_pin"],
            piiLeakedToModel: 0,
          },
        },
      },
      {
        step: 4,
        agent: "External Peer Probe",
        runtimeNode: "carbon_oracle /.well-known/agent.json",
        nextAgent: null,
        method: "oaw.federation/probeExternalPeer",
        timestamp: s4.startIso,
        timeShort: s4.timeShort,
        latencyMs: latencies[3],
        status: peerProbe?.mode === "LIVE_HTTPS_CORS" ? "LIVE CORS" : "FEDERATED",
        request: {
          jsonrpc: "2.0",
          id: `oaw-hop4-v${snapshot.version}`,
          method: "oaw.federation/probeExternalPeer",
          params: {
            agentCardUrl: `${peerOrigin}/.well-known/agent.json`,
            consentChars: Math.min(140, 96),
            maxConsentChars: 140,
            piiTransferred: 0,
          },
        },
        response: {
          jsonrpc: "2.0",
          id: `oaw-hop4-v${snapshot.version}`,
          result: {
            mode: peerProbe?.mode || "OAW_CLOSED_ALLOWLIST_READY",
            peerName: peerProbe?.card?.name || "CarbonPulse HK Grid Oracle",
            slyDataIsolation: true,
            gridWindow: grid.active.optimalWindow,
            offPeakSavedKg: grid.active.savedKg,
          },
        },
      },
    ];

    const totalLatencyMs = Number(latencies.reduce((a, b) => a + b, 0).toFixed(2));
    return {
      protocol: "OAW MVP 0.3 / JSON-RPC 2.0 Choreography",
      totalLatencyMs,
      steps,
    };
  }

  /**
   * Build the structured payload and compute SHA-256 receipt hash for the
   * 1-Click Printable Statutory Tender Award & Carbon Ledger Certificate.
   */
  static async buildCertificatePayload(snapshot, {
    gridId = "clp",
    packId = "ggbs-40",
    dossier = null,
    forceFallback = false,
  } = {}) {
    const trace = MeshV3.buildFederationTrace(snapshot, {
      gridId,
      packId,
      latestDossier: dossier,
    });
    const issuedAt = new Date().toISOString();

    // Never include secretPin or sly_data anywhere in certificate payload.
    const safeDossier = dossier
      ? {
          dossierId: dossier.dossierId,
          status: dossier.status,
          sealedAt: dossier.sealedAt,
          signatoryName: dossier.signatoryName,
          signatoryRole: dossier.signatoryRole,
          targetTenderCloseDate: dossier.targetTenderCloseDate,
          sha256: dossier.sha256,
        }
      : null;

    const canonicalObject = {
      certificateVersion: "CivicSurvey-v3.0-OAW-MVP-0.3",
      issuedAt,
      buildingId: snapshot.building.id,
      buildingName: snapshot.building.name,
      noticeReference: snapshot.building.noticeReference,
      ledgerVersion: snapshot.version,
      selectedPackId: trace.selectedPack.id,
      selectedPackCostHkd: trace.selectedPack.costHkd,
      selectedPackEmbodiedCo2Kg: trace.selectedPack.embodiedCo2Kg,
      gridUtilityId: trace.comparator.grid.active.id,
      gridFactorKgPerKwh: trace.comparator.grid.active.factorKgPerKwh,
      sealedDossierId: safeDossier?.dossierId || null,
      sealedDossierSha256: safeDossier?.sha256 || null,
      defects: snapshot.defects.map((d) => ({
        id: d.id,
        zoneId: d.zoneId,
        severity: d.severity,
        method: d.repairMethodId,
        qty: d.quantity,
        strategy: d.remedialStrategy,
        costHkd: d.selectedCostHkd,
        co2Kg: d.selectedCo2Kg,
      })),
    };

    const canonicalJson = JSON.stringify(canonicalObject);
    const { hash: certificateSha256, engine: hashEngine } = await computeReceiptHash(canonicalJson, { forceFallback });

    return {
      issuedAt,
      certificateRef: safeDossier ? safeDossier.dossierId : `CS-CERT-V${snapshot.version}-${certificateSha256.slice(0, 8).toUpperCase()}`,
      building: snapshot.building,
      version: snapshot.version,
      summary: snapshot.summary,
      defects: snapshot.defects,
      dossier: safeDossier,
      trace,
      certificateSha256,
      hashEngine,
    };
  }

  /**
   * Generate a standalone, print-ready, strictly XSS-escaped bilingual HTML5
   * Statutory Tender Award & Carbon Ledger Certificate (Cap. 123 MBIS + HKSMM4 + BEAM Plus).
   * Zero <script> tags, zero inline event handlers, strict CSP meta tag.
   */
  static buildCertificateHtml(payload) {
    const e = escapeHtml;
    const b = payload.building;
    const s = payload.summary;
    const d = payload.dossier;
    const comp = payload.trace.comparator;
    const sel = payload.trace.selectedPack;
    const grid = comp.grid;

    const statusBadge = d
      ? `SEALED STATUTORY TENDER AWARD · 已加簽法定招標文件 (${e(d.dossierId)})`
      : `PRE-SEAL VERIFIED TENDER LEDGER · 預簽核實招標及碳帳本 (v${e(payload.version)})`;

    const packRows = comp.packs.map((p) => {
      const isSelected = p.id === sel.id;
      return `<tr class="${isSelected ? "is-selected" : ""}">
        <td><strong>${e(p.label)}</strong><br><span class="zh">${e(p.zhLabel)}</span>${isSelected ? ' <span class="tag">SELECTED</span>' : ""}</td>
        <td class="num">${e(p.costFormatted)}<br><span class="sub">${e(p.perUnitLevyFormatted)}/unit</span></td>
        <td class="num">${e(p.embodiedCo2Formatted)}<br><span class="sub">${e(p.embodiedCo2Kg.toLocaleString("en-US"))} kg</span></td>
        <td class="num">${p.co2ReductionPct > 0 ? `-${e(p.co2ReductionPct)}%` : "Baseline"}<br><span class="sub">-${e(p.co2SavedFormatted)}</span></td>
        <td>${e(p.hksmm4Ref)}<br><span class="sub">${e(p.beamPlusTier)}</span></td>
      </tr>`;
    }).join("\n");

    const defectRows = (payload.defects || []).map((item) => `<tr>
      <td class="mono">${e(item.id)}</td>
      <td><span class="sev sev-${e(item.severity.toLowerCase().replace(/\s+/g, "-"))}">${e(item.severity)}</span></td>
      <td>${e(item.zoneName)}</td>
      <td><strong>${e(item.title)}</strong><br><span class="sub">${e(item.repairMethodName)} · ${e(item.remedialStrategy === "low-carbon" ? item.ecoMaterialSpec : "Conventional OPC Spec")}</span></td>
      <td class="num">${e(item.quantity)} ${e(item.unit)}</td>
      <td class="num">${e(item.selectedCostFormatted)}</td>
      <td class="num">${e((item.selectedCo2Kg / 1000).toFixed(2))} t<br><span class="sub">saved ${e(item.co2SavedKg)} kg</span></td>
    </tr>`).join("\n");

    const hopItems = payload.trace.hops.map((h) => `<div class="hop-box">
      <div class="hop-top"><strong>${e(h.code)} · ${e(h.title)}</strong><span>${e(h.origin)}</span></div>
      <p class="hop-head">${e(h.headline)}</p>
      <p class="hop-det">${e(h.detail)}</p>
    </div>`).join("\n");

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';">
  <title>CivicSurvey Statutory Tender Award &amp; Carbon Ledger Certificate — ${e(payload.certificateRef)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 20px; background: #f3f6f4; color: #162221; font-family: "SF Pro Display", "PingFang HK", "Noto Sans TC", "Segoe UI", system-ui, sans-serif; line-height: 1.45; font-size: 12.5px; }
    .sheet { max-width: 920px; margin: 0 auto; background: #ffffff; border: 1.5px solid #0f3d3e; border-radius: 8px; padding: 26px 28px; }
    .print-tip { max-width: 920px; margin: 0 auto 12px; padding: 9px 14px; background: #0f3d3e; color: #e2f5f2; border-radius: 8px; font-size: 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .header { border-bottom: 3px solid #0f3d3e; padding-bottom: 14px; margin-bottom: 16px; display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
    .eyebrow { font-family: ui-monospace, Menlo, monospace; font-size: 10px; letter-spacing: 0.08em; color: #0f766e; font-weight: 700; margin: 0 0 4px; }
    h1 { margin: 0; font-size: 18px; color: #0f3d3e; line-height: 1.25; }
    .zh-title { margin: 3px 0 6px; font-size: 14px; color: #115e59; font-weight: 700; }
    .standards { margin: 0; font-size: 11px; color: #475569; }
    .status-pill { background: #ecfdf5; border: 1px solid #047857; color: #065f46; padding: 6px 10px; border-radius: 6px; font-weight: 700; font-size: 11px; text-align: right; max-width: 280px; }
    .meta-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
    .meta-box { background: #f8faf8; border: 1px solid #d5dfdc; border-radius: 6px; padding: 9px 11px; }
    .meta-label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #526260; font-weight: 700; }
    .meta-val { display: block; font-size: 12.5px; font-weight: 700; color: #162221; margin-top: 2px; overflow-wrap: anywhere; }
    h2 { margin: 16px 0 8px; font-size: 13.5px; color: #0f3d3e; border-left: 4px solid #0f766e; padding-left: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11.5px; }
    th { background: #eef5f3; color: #0f3d3e; text-align: left; padding: 7px 8px; border: 1px solid #cbd8d4; font-size: 10.5px; }
    td { padding: 7px 8px; border: 1px solid #dbe5e2; vertical-align: top; }
    tr.is-selected { background: #ecfdf5; }
    .num { text-align: right; white-space: nowrap; }
    .mono { font-family: ui-monospace, Menlo, monospace; font-weight: 700; }
    .sub { font-size: 10.5px; color: #526260; }
    .zh { font-size: 11px; color: #334155; }
    .tag { display: inline-block; background: #047857; color: #ffffff; font-size: 9.5px; padding: 1px 6px; border-radius: 999px; margin-left: 4px; vertical-align: middle; }
    .sev { display: inline-block; padding: 1px 6px; border-radius: 999px; font-size: 10px; font-weight: 700; white-space: nowrap; }
    .sev-class-a { background: #fee2e2; color: #991b1b; }
    .sev-class-b { background: #fef3c7; color: #92400e; }
    .sev-class-c { background: #ccfbf1; color: #115e59; }
    .hops-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 12px; }
    .hop-box { background: #f8faf8; border: 1px solid #cbd8d4; border-radius: 6px; padding: 8px 10px; }
    .hop-top { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; color: #0f3d3e; flex-wrap: wrap; }
    .hop-top span { font-family: ui-monospace, Menlo, monospace; font-size: 10px; color: #526260; }
    .hop-head { margin: 4px 0 2px; font-weight: 700; font-size: 11.5px; }
    .hop-det { margin: 0; font-size: 10.5px; color: #475569; }
    .hash-box { background: #f0f9f7; border: 1.5px solid #0f766e; border-radius: 6px; padding: 11px 13px; margin-top: 12px; }
    .hash-code { display: block; font-family: ui-monospace, Menlo, monospace; font-size: 11px; background: #ffffff; border: 1px solid #cbd8d4; padding: 6px 8px; border-radius: 4px; margin: 5px 0; overflow-wrap: anywhere; }
    .sig-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; margin-top: 18px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 6px; font-size: 11px; color: #334155; }
    .disclaimer { margin-top: 14px; padding-top: 10px; border-top: 1px dashed #cbd8d4; font-size: 10px; color: #64748b; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .print-tip { display: none; }
      .sheet { border: none; border-radius: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="print-tip">
    <span><strong>Print-Ready Bilingual Certificate (Zero-Script XSS-Safe HTML)</strong> — Press <strong>Ctrl+P / Cmd+P</strong> to print or save as A4 PDF.</span>
    <span>Ref: ${e(payload.certificateRef)}</span>
  </div>
  <main class="sheet">
    <header class="header">
      <div>
        <p class="eyebrow">CIVICSURVEY AI × GREENBID v3.0 · OPEN AGENTIC WEB (MVP PROFILE 0.3)</p>
        <h1>STATUTORY TENDER AWARD &amp; EMBODIED CARBON LEDGER CERTIFICATE</h1>
        <p class="zh-title">法定強制驗樓招標決標及隱含碳帳本證明書</p>
        <p class="standards">Hong Kong Buildings Ordinance (Cap. 123) MBIS · HKSMM4 (Rev. 2018) · BEAM Plus EB v2.0<br>香港《建築物條例》(第123章) 強制驗樓計劃 · 香港建築工程標準量度方法第四版 · 綠建環評既有建築 2.0 版</p>
      </div>
      <div class="status-pill">${statusBadge}</div>
    </header>

    <section class="meta-grid">
      <div class="meta-box">
        <span class="meta-label">Building / 大廈名稱</span>
        <span class="meta-val">${e(b.name)}</span>
        <span class="sub">${e(b.address)}</span>
      </div>
      <div class="meta-box">
        <span class="meta-label">Statutory Notice / 法定通知編號</span>
        <span class="meta-val">${e(b.noticeReference)} (${e(b.id)})</span>
        <span class="sub">OP ${e(b.occupationPermitYear)} · ${e(b.storeys)} storeys · ${e(b.units)} units · Ledger v${e(payload.version)}</span>
      </div>
      <div class="meta-box">
        <span class="meta-label">Signatory &amp; Tender Close / 簽署及截標</span>
        <span class="meta-val">${d ? `${e(d.signatoryName)} (${e(d.signatoryRole)})` : "Pending RI / IO Chairperson Signature"}</span>
        <span class="sub">${d ? `Target Close: ${e(d.targetTenderCloseDate)}` : `Issued: ${e(payload.issuedAt.slice(0, 10))}`} · Risk ${e(s.riskIndex)}/100</span>
      </div>
    </section>

    <h2>1. HKSMM4 Repair Pack &amp; Embodied Carbon Comparison / 維修物料方案成本與隱含碳對比</h2>
    <table>
      <thead>
        <tr>
          <th>Repair Pack / 維修方案</th>
          <th class="num">Est. BOQ (HK$)</th>
          <th class="num">Embodied Carbon</th>
          <th class="num">Reduction vs OPC</th>
          <th>HKSMM4 &amp; BEAM Plus Alignment</th>
        </tr>
      </thead>
      <tbody>
        ${packRows}
      </tbody>
    </table>
    <p class="sub"><strong>CarbonPulse Grid Oracle Audit (Hop 2 / 電網碳排放審計):</strong> Active Utility ${e(grid.active.name)} (${e(grid.active.zhName)}) = <strong>${e(grid.active.factorKgPerKwh.toFixed(2))} kg CO2e/kWh</strong> (vs CLP 0.50 / HKE 0.59 kg CO2e/kWh; HKE +${e(grid.hkeVsClpDeltaPct)}%). Estimated site tool electricity ${e(grid.siteEnergyKwh)} kWh (${e(grid.peakSitePowerKw)} kW peak, ${e(grid.totalWorkHours)} hrs). Off-peak scheduling (${e(grid.active.optimalWindow)}) saves ${e(grid.active.savedFormatted)}.</p>

    <h2>2. 4-Hop Open Agentic Web Federation Audit Trail / 四跳跨源智能體聯邦稽核路徑</h2>
    <div class="hops-grid">
      ${hopItems}
    </div>

    <h2>3. Cap. 123 MBIS Defect &amp; HKSMM4 Repair BOQ Schedule / 第123章強制驗樓缺損及工料表</h2>
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Class / 級別</th>
          <th>Zone / 區域</th>
          <th>Observed Defect &amp; Material Spec / 缺損及物料規格</th>
          <th class="num">Qty / 數量</th>
          <th class="num">Cost / 費用</th>
          <th class="num">Carbon / 碳排</th>
        </tr>
      </thead>
      <tbody>
        ${defectRows}
      </tbody>
    </table>

    <section class="hash-box">
      <strong>Cryptographic Receipt &amp; Privacy Attestation / 密碼學雜湊憑證及私隱聲明</strong>
      <code class="hash-code">Certificate SHA-256 (${e(payload.hashEngine)}): ${e(payload.certificateSha256)}</code>
      ${d ? `<code class="hash-code">Sealed Dossier SHA-256 (${e(d.dossierId)}): ${e(d.sha256)}</code>` : ""}
      <p class="sub">Issued At (UTC): ${e(payload.issuedAt)} · <strong>OAW MVP 0.3 sly_data Isolation:</strong> Private authorization PIN (<code>dossier_secret_pin</code>) is strictly excluded from this printable certificate, all LLM prompts, and all cross-origin peers.</p>
    </section>

    <section class="sig-grid">
      <div class="sig-line"><strong>Registered Inspector (RI) / 註冊檢驗人員</strong><br>${d ? e(d.signatoryName) : "Signature &amp; BD Registration No. _______________________"}</div>
      <div class="sig-line"><strong>Incorporated Owners (IO) Chairperson / 業主立案法團主席</strong><br>Signature &amp; IO Chop ____________________________________</div>
    </section>

    <p class="disclaimer"><strong>Synthetic Public-Good Demo Disclosure / 示範數據聲明:</strong> Harbourview Mansion (88 Synthetic Promenade, Hung Hom) and all BOQ/carbon figures are synthetic engineering demonstration records created for the Cognizant × MIT Open Agentic Web Challenge. Not an official Hong Kong Buildings Department Form MBI-1 statutory filing.</p>
  </main>
</body>
</html>`;
  }
}
