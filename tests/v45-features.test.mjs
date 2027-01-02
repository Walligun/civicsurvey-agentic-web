// Automated v4.5 tests for CivicSurvey Defect Photo Sobel Analyzer & OAW Peer Probe Helpers.
import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeDefectImageData,
  normalizePeerAgentUrl,
  buildSimulatedPeerCard,
} from "../js/photo-analyzer.js";

test("v4.5 Sobel defect photo analyzer detects crack edges, rust/spalling & moisture regions", () => {
  const w = 120;
  const h = 80;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      // Neutral concrete background (luminance ~175)
      let r = 175, g = 174, b = 170;
      // Dark vertical crack band (width 6px) down the center
      if (x >= 56 && x <= 62 && y >= 8 && y <= 72) {
        r = 25; g = 25; b = 25;
      }
      // Rust/rebar spalling patch on upper left
      if (x >= 10 && x <= 34 && y >= 10 && y <= 38) {
        r = 165; g = 75; b = 45;
      }
      // Cool dark moisture seepage patch on right
      if (x >= 80 && x <= 108 && y >= 20 && y <= 62) {
        r = 78; g = 82; b = 86;
      }
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
    }
  }

  const res = analyzeDefectImageData(rgba, w, h);
  assert.ok(res.edgeDensityPct > 2, `Expected positive Sobel edge density, got ${res.edgeDensityPct}`);
  assert.ok(res.crackWidthMm >= 0.4 && res.crackWidthMm <= 8.0, `Unexpected crack width: ${res.crackWidthMm}`);
  assert.ok(res.spallingPct > 5, `Expected rust/spalling patch detection, got ${res.spallingPct}`);
  assert.ok(res.moisturePct > 10, `Expected moisture region detection, got ${res.moisturePct}`);
  assert.ok(["Class A", "Class B"].includes(res.severity));
  assert.equal(res.overlayRgba.length, rgba.length);
});

test("v4.5 OAW peer URL normalizer enforces HTTPS & simulated fallback keeps zero PII", () => {
  const badHttp = normalizePeerAgentUrl("http://insecure.example.com");
  assert.equal(badHttp.ok, false);

  const badProto = normalizePeerAgentUrl("javascript:alert(1)");
  assert.equal(badProto.ok, false);

  const good = normalizePeerAgentUrl("https://carbonpulse-oracle-262249810904.us-central1.run.app/some/path");
  assert.equal(good.ok, true);
  assert.equal(
    good.agentCardUrl,
    "https://carbonpulse-oracle-262249810904.us-central1.run.app/.well-known/agent.json",
  );

  const sim = buildSimulatedPeerCard(good.origin, { defectCount: 6 });
  assert.equal(sim.mode, "SIMULATED_CORS_FALLBACK");
  assert.equal(sim.card.capabilities.slyDataIsolation, true);
  assert.equal(sim.card.handshakeSummary.piiTransferred, 0);
  assert.equal(sim.card.handshakeSummary.defectsShared, 6);
});
