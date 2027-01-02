// Automated v5.0 unit & integration tests for CivicSurvey AI x GreenBid:
// - Multi-Scale Hessian (sigma=1,2) Dark-Ridge Crack Detector + Zhang-Suen Skeletonizer
// - Interactive Reference Scale Calibration (HK$5 coin 27.0mm, ruler endpoints, mm/px)
// - 1-Click Annotated Cap. 123 Engineering Report Builder (Embedded PNG + 3-Pack BOQ + SHA-256)
// - Live OAW JSON-RPC 2.0 Choreography Trace (Surveyor -> CarbonCost -> Compliance -> Peer)
// - Full CivicSurveyPage DOM Wiring with index.html

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  REFERENCE_SCALE_PRESETS,
  computeScaleCalibration,
  computeMultiScaleHessianField,
  filterCrackComponents,
  skeletonizeBinaryMask,
  analyzeDefectImageData,
  sanitizeImageDataUrl,
  buildAnnotatedEngineeringReportPayload,
  buildAnnotatedEngineeringReportHtml,
} from "../js/photo-analyzer.js";
import { MeshV3 } from "../js/mesh-v3.js";
import { SurveyStore } from "../js/survey-store.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

function makeSyntheticConcreteCrackFrame(w = 160, h = 100, halfWidthPx = 3) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let r = 180, g = 179, b = 175;
      // Dark curved structural crack valley down the middle
      const cx = 80 + Math.round(Math.sin(y * 0.09) * 6);
      if (Math.abs(x - cx) <= halfWidthPx && y >= 8 && y <= h - 9) {
        r = 22; g = 22; b = 24;
      }
      // Rust / rebar oxidation spalling patch on left
      if (x >= 12 && x <= 40 && y >= 14 && y <= 50) {
        r = 168; g = 74; b = 42;
      }
      // Cool dark moisture seepage zone on right
      if (x >= 112 && x <= 146 && y >= 20 && y <= 76) {
        r = 80; g = 84; b = 88;
      }
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
    }
  }
  return rgba;
}

test("v5.0 Multi-Scale Hessian crack detector & Zhang-Suen skeletonizer extract centerline, width & overlay colors", () => {
  const w = 160;
  const h = 100;
  const rgba = makeSyntheticConcreteCrackFrame(w, h, 3);

  // Direct Hessian field sanity on dark valley
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    lum[i] = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
  }
  const field = computeMultiScaleHessianField(lum, w, h, [1, 2]);
  const centerIdx = 50 * w + (80 + Math.round(Math.sin(50 * 0.09) * 6));
  assert.ok(field.response[centerIdx] > 0.25, `Expected strong Hessian valley response, got ${field.response[centerIdx]}`);
  assert.ok([1, 2].includes(field.bestScale[centerIdx]), "Expected winning scale in [1, 2]");

  // Connected-component speckle filter strips isolated 1-pixel speckles
  const noisy = new Uint8Array(40 * 40);
  noisy[5 * 40 + 5] = 1; // isolated speckle
  for (let y = 12; y <= 28; y++) {
    noisy[y * 40 + 20] = 1;
    noisy[y * 40 + 21] = 1;
  }
  const filtered = filterCrackComponents(noisy, 40, 40, 6);
  assert.equal(filtered.cleanMask[5 * 40 + 5], 0, "Isolated speckle must be stripped");
  assert.equal(filtered.validComponents, 1);
  const skel = skeletonizeBinaryMask(filtered.cleanMask, 40, 40);
  let skelCount = 0;
  for (let i = 0; i < skel.length; i++) skelCount += skel[i];
  assert.ok(skelCount >= 12 && skelCount < 28, `Expected thinned 1-px centerline, got ${skelCount} pixels`);

  // Full v5.0 analyzer pipeline
  const res = analyzeDefectImageData(rgba, w, h, { presetId: "hkd-5-coin", referencePx: 108 });
  assert.match(res.engine, /Multi-Scale Hessian/);
  assert.deepEqual(res.scales, [1, 2]);
  assert.ok(res.crackComponents >= 1, "Expected >=1 elongated crack component");
  assert.ok(res.skeletonPixels >= 20, `Expected >=20 skeleton pixels, got ${res.skeletonPixels}`);
  assert.ok(res.hessianRidgePct > 1.0, `Expected positive Hessian ridge %, got ${res.hessianRidgePct}`);
  assert.ok(res.crackWidthPx >= 4.0 && res.crackWidthPx <= 12.0, `Unexpected FWHM crack width px: ${res.crackWidthPx}`);
  assert.ok(res.crackLengthMm > 10, `Expected positive calibrated crack length mm, got ${res.crackLengthMm}`);
  assert.ok(res.spallingPct > 5, `Expected amber spalling detection, got ${res.spallingPct}`);
  assert.ok(res.moisturePct > 10, `Expected blue moisture detection, got ${res.moisturePct}`);
  assert.equal(res.overlayRgba.length, rgba.length);

  // Verify crisp red centerline pixel (#EF2626) exists in overlay where skeletonMask == 1
  let redCenterlineFound = false;
  for (let i = 0; i < w * h; i++) {
    if (res.skeletonMask[i]) {
      const o = i * 4;
      if (res.overlayRgba[o] === 239 && res.overlayRgba[o + 1] === 38 && res.overlayRgba[o + 2] === 38) {
        redCenterlineFound = true;
        break;
      }
    }
  }
  assert.equal(redCenterlineFound, true, "Overlay must render bright red crack centerline on skeleton pixels");
});

test("v5.0 Scale calibration math computes exact mm/px from HK$5 coin, ruler endpoints & scales crack width linearly", () => {
  assert.equal(REFERENCE_SCALE_PRESETS["hkd-5-coin"].mm, 27.0);

  // Preset + pixel span: 27.0 mm / 135 px = 0.20000 mm/px
  const calCoin = computeScaleCalibration({ presetId: "hkd-5-coin", referencePx: 135 });
  assert.equal(calCoin.referenceMm, 27);
  assert.equal(calCoin.spanPx, 135);
  assert.equal(calCoin.mmPerPx, 0.2);
  assert.equal(calCoin.pxPerMm, 5);
  assert.ok(calCoin.scaleBarMm > 0 && calCoin.scaleBarPx >= 12);

  // Interactive draggable ruler endpoints: 3-4-5 triangle -> span = 100 px for 50.0 mm gauge => 0.50 mm/px
  const calRuler = computeScaleCalibration({
    presetId: "ruler-50",
    x1: 10,
    y1: 20,
    x2: 70,
    y2: 100,
  });
  assert.equal(calRuler.spanPx, 100);
  assert.equal(calRuler.mmPerPx, 0.5);
  assert.equal(calRuler.pxPerMm, 2);

  // Changing calibration from 0.20 mm/px to 0.40 mm/px must double calibrated crack width on identical pixels
  const rgba = makeSyntheticConcreteCrackFrame(160, 100, 3);
  const resFine = analyzeDefectImageData(rgba, 160, 100, { presetId: "hkd-5-coin", referencePx: 135 }); // 0.20 mm/px
  const resCoarse = analyzeDefectImageData(rgba, 160, 100, { presetId: "hkd-5-coin", referencePx: 67.5 }); // 0.40 mm/px
  assert.equal(resFine.crackWidthPx, resCoarse.crackWidthPx);
  const ratio = resCoarse.crackWidthExactMm / resFine.crackWidthExactMm;
  assert.ok(Math.abs(ratio - 2.0) < 0.03, `Expected 2.0x calibrated mm ratio, got ${ratio.toFixed(3)}`);
});

test("v5.0 Annotated Cap. 123 Engineering Report embeds verified PNG, escapes XSS, includes 3-pack BOQ & SHA-256 seal", async () => {
  const validPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
  assert.equal(sanitizeImageDataUrl(validPng), validPng);
  assert.equal(sanitizeImageDataUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeImageDataUrl("data:image/svg+xml;base64,PHN2Zy8+"), "");

  const rgba = makeSyntheticConcreteCrackFrame(160, 100, 3);
  const analysis = analyzeDefectImageData(rgba, 160, 100, { presetId: "hkd-5-coin", referencePx: 108 });
  const store = new SurveyStore();
  const snap = store.publicSnapshot();

  const payload = await buildAnnotatedEngineeringReportPayload({
    analysis: { ...analysis, fileName: `crack-<script>alert(1)</script>.png` },
    building: { ...snap.building, name: `Harbourview <img src=x onerror=alert(2)>` },
    defects: snap.defects,
    gridId: "hke",
    packId: "geopolymer",
    annotatedImageDataUrl: validPng,
    signatoryName: `Ir. Wong " onclick="evil()`,
    signatoryRole: "Registered Inspector (RI)",
  });

  assert.match(payload.reportRef, /^CS-CAP123-V5-[0-9A-F]{8}$/);
  assert.match(payload.reportSha256, /^[0-9a-f]{64}$/);
  assert.match(payload.annotatedImageSha256, /^[0-9a-f]{64}$/);
  assert.equal(payload.comparator.packs.length, 3);
  assert.equal(payload.selectedPack.id, "geopolymer");

  const html = buildAnnotatedEngineeringReportHtml(payload);
  assert.ok(html.includes(`content="default-src 'none'; img-src data:; style-src 'unsafe-inline';"`));
  assert.ok(html.includes(`src="${validPng}"`), "Annotated PNG data-URL must be embedded");
  assert.ok(html.includes(payload.reportSha256), "Report SHA-256 tamper seal must be present");
  assert.ok(html.includes(payload.annotatedImageSha256), "Image SHA-256 attestation must be present");
  assert.ok(html.includes("40% GGBS") && html.includes("Geopolymer") && html.includes("OPC Baseline"));
  assert.ok(!/<script/i.test(html), "Must not contain unescaped <script>");
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  const tags = html.match(/<[^>]+>/g) || [];
  assert.ok(tags.every((t) => !/\son[a-z]+\s*=/i.test(t)), "Zero inline event handlers allowed");
});

test("v5.0 Live OAW JSON-RPC 2.0 Choreography Trace sequences 4 agents with timestamps, latencies & zero PII", async () => {
  const store = new SurveyStore();
  const sealed = await store.sealTenderDossier({
    signatoryName: "Pak Wai Cheung",
    signatoryRole: "Registered Inspector (RI)",
    targetTenderCloseDate: "2027-04-01",
    expectedVersion: store.version,
  });
  const pin = sealed.sly_data.dossier_secret_pin;
  const snap = store.publicSnapshot();

  const rgba = makeSyntheticConcreteCrackFrame(120, 80, 3);
  const analysis = analyzeDefectImageData(rgba, 120, 80, { presetId: "hkd-5-coin", referencePx: 120 });

  const choreo = MeshV3.buildChoreographyTrace(snap, {
    gridId: "clp",
    packId: "ggbs-40",
    latestDossier: store.dossiers[0],
    photoAnalysis: analysis,
    peerProbe: {
      mode: "LIVE_HTTPS_CORS",
      latencyMs: 38.5,
      agentCardUrl: "https://carbonpulse-oracle-262249810904.us-central1.run.app/.well-known/agent.json",
      card: { name: "CarbonPulse HK Grid Oracle" },
    },
    baseTimestampMs: Date.UTC(2027, 0, 2, 15, 0, 0),
    stepLatenciesMs: [2.1, 3.4, 2.5, 38.5],
  });

  assert.match(choreo.protocol, /JSON-RPC 2\.0/);
  assert.equal(choreo.steps.length, 4);
  assert.deepEqual(
    choreo.steps.map((s) => s.agent),
    ["SurveyorAgent", "CarbonCostAgent", "ComplianceAgent", "External Peer Probe"],
  );
  assert.equal(choreo.totalLatencyMs, 46.5);

  // Verify JSON-RPC 2.0 envelope, monotonic ISO timestamps & vision/sealed/peer payloads
  for (let i = 0; i < choreo.steps.length; i++) {
    const s = choreo.steps[i];
    assert.equal(s.request.jsonrpc, "2.0");
    assert.equal(s.response.jsonrpc, "2.0");
    assert.equal(s.request.id, s.response.id);
    assert.ok(s.latencyMs > 0);
    if (i > 0) {
      assert.ok(Date.parse(s.timestamp) >= Date.parse(choreo.steps[i - 1].timestamp));
    }
  }
  assert.equal(choreo.steps[0].response.result.visionMetrology.mmPerPx, analysis.mmPerPx);
  assert.equal(choreo.steps[1].response.result.selectedPackId, "ggbs-40");
  assert.equal(choreo.steps[2].status, "SEALED");
  assert.equal(choreo.steps[2].response.result.piiLeakedToModel, 0);
  assert.equal(choreo.steps[3].status, "LIVE CORS");
  assert.ok(!JSON.stringify(choreo).includes(pin), "Choreography trace must NEVER leak sly_data PIN");
});

test("v5.0 CivicSurveyPage DOM wires scale calibration, Hessian analysis, Cap. 123 report & choreography trace", async () => {
  const prevDoc = globalThis.document;
  const prevOption = globalThis.Option;
  try {
    globalThis.document = StubDocument.fromHtml(
      await readFile(new URL("../index.html", import.meta.url), "utf8"),
      "http://127.0.0.1:8080/",
    );
    globalThis.Option = StubOption;

    const { CivicSurveyPage } = await import("../js/app.js");
    const page = new CivicSurveyPage();

    // Live OAW choreography trace renders all 4 hops in drawer on init
    assert.equal(document.getElementById("oaw-choreo-list").children.length, 4);
    assert.match(document.getElementById("oaw-choreo-total-ms").textContent, /ms · 4 hops/);

    // Run Hessian analysis on synthetic concrete crack sample & recalibrate with HK$5 coin
    const initial = page.loadSyntheticCrackSample();
    assert.ok(initial.crackWidthExactMm > 0);
    assert.equal(document.getElementById("photo-analyzer-panel").hidden, false);
    assert.match(document.getElementById("pa-crack-mm").textContent, /mm/);

    const cal = page.setPhotoCalibration({ presetId: "ruler-50", referencePx: 100 });
    assert.equal(cal.mmPerPx, 0.5);
    assert.match(document.getElementById("pa-cal-readout").textContent, /0\.500 mm\/px/);

    // Annotated Cap. 123 report export & v5.0 JSON trace export
    const { payload, html } = await page.openAnnotatedEngineeringReport();
    assert.match(payload.reportRef, /^CS-CAP123-V5-/);
    assert.ok(html.includes(payload.reportSha256));

    const traceReceipt = await page.downloadNegotiationTraceJson();
    assert.equal(traceReceipt.schema, "CivicSurvey-OAW-Trace-v5.0");
    assert.equal(traceReceipt.choreographyTrace.steps.length, 4);
    assert.match(traceReceipt.integrity.sha256, /^[0-9a-f]{64}$/);
  } finally {
    globalThis.document = prevDoc;
    globalThis.Option = prevOption;
  }
});
