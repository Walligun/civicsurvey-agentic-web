// Automated v3.0 unit & integration tests for CivicSurvey AI × GreenBid.
// Verifies manifest integrity, full dual-site OAW MVP 0.3 inspector compliance (>=27 checks),
// deny-by-default sly_data PIN isolation, GreenBid quote arithmetic, 4-hop federation replay,
// CLP 0.50 / HKE 0.59 CarbonPulse math, OPC vs 40% GGBS vs Geopolymer comparator,
// pure-JS SHA-256 fallback parity, and XSS-safe bilingual Cap. 123 + HKSMM4 + BEAM Plus certificates.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { analyzeArtifacts } from "../inspector/inspector-core.mjs";
import { GreenBidData } from "../greenbid/js/catalog-data.js";
import { GreenBidStore } from "../greenbid/js/greenbid-store.js";
import { SurveyData } from "../js/survey-data.js";
import { SurveyStore } from "../js/survey-store.js";
import { MeshV3, computeReceiptHash, escapeHtml, sha256FallbackHex } from "../js/mesh-v3.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

test("v3.0 Manifest & dual-site OAW protocol artifacts remain intact with zero secrets or TODOs", async () => {
  const files = [
    "../agent-manifest.json",
    "../agent-mcp.json",
    "../links.json",
    "../civicsurvey_desk.network.json",
    "../greenbid/agent-manifest.json",
    "../greenbid/agent-mcp.json",
    "../greenbid/links.json",
    "../greenbid/greenbid_exchange.network.json",
  ];
  const parsed = {};
  for (const rel of files) {
    const raw = await readFile(new URL(rel, import.meta.url), "utf8");
    assert.ok(!raw.includes("TODO"), `Found TODO placeholder in ${rel}`);
    parsed[rel] = JSON.parse(raw);
  }

  const csManifest = parsed["../agent-manifest.json"];
  const gbManifest = parsed["../greenbid/agent-manifest.json"];

  assert.equal(csManifest.peer_policy.mode, "closed");
  assert.equal(gbManifest.peer_policy.mode, "closed");
  assert.equal(csManifest.networks[0].name, "civicsurvey_desk");
  assert.equal(csManifest.networks[0].front_man, "civicsurvey_coordinator");
  assert.equal(gbManifest.networks[0].name, "greenbid_exchange");
  assert.equal(gbManifest.networks[0].front_man, "greenbid_assistant");
  assert.equal(csManifest.actions.agentTools.length, 7);
  assert.equal(gbManifest.actions.agentTools.length, 4);
  assert.equal(parsed["../agent-mcp.json"].network, "civicsurvey_desk");
  assert.equal(parsed["../greenbid/agent-mcp.json"].network, "greenbid_exchange");
});

test("v3.0 Dual-site OAW MVP 0.3 inspector rules pass 34/34 (>=27/27 OAW compliance, 0 FAIL)", async () => {
  const csManifestText = await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8");
  const csNetworkText = await readFile(new URL("../civicsurvey_desk.network.json", import.meta.url), "utf8");
  const csLinksText = await readFile(new URL("../links.json", import.meta.url), "utf8");

  const gbManifestText = await readFile(new URL("../greenbid/agent-manifest.json", import.meta.url), "utf8");
  const gbNetworkText = await readFile(new URL("../greenbid/greenbid_exchange.network.json", import.meta.url), "utf8");
  const gbLinksText = await readFile(new URL("../greenbid/links.json", import.meta.url), "utf8");

  const csReport = analyzeArtifacts({
    siteBaseUrl: "https://walligun.github.io/civicsurvey-agentic-web/",
    manifestText: csManifestText,
    manifest: JSON.parse(csManifestText),
    networkUrl: "https://walligun.github.io/civicsurvey-agentic-web/civicsurvey_desk.network.json",
    networkText: csNetworkText,
    network: JSON.parse(csNetworkText),
    linksText: csLinksText,
    links: JSON.parse(csLinksText),
    bridgeStatus: { ok: true, detail: "CivicSurvey bridge OK" },
  });

  const gbReport = analyzeArtifacts({
    siteBaseUrl: "https://walligun.github.io/civicsurvey-agentic-web/greenbid/",
    manifestText: gbManifestText,
    manifest: JSON.parse(gbManifestText),
    networkUrl: "https://walligun.github.io/civicsurvey-agentic-web/greenbid/greenbid_exchange.network.json",
    networkText: gbNetworkText,
    network: JSON.parse(gbNetworkText),
    linksText: gbLinksText,
    links: JSON.parse(gbLinksText),
    bridgeStatus: { ok: true, detail: "GreenBid bridge OK" },
  });

  assert.equal(csReport.verdict, "CONFORMING");
  assert.equal(gbReport.verdict, "CONFORMING");
  assert.equal(csReport.summary.fail, 0);
  assert.equal(gbReport.summary.fail, 0);
  assert.equal(csReport.summary.warn, 0);
  assert.equal(gbReport.summary.warn, 0);

  const combinedPass = csReport.summary.pass + gbReport.summary.pass;
  assert.ok(combinedPass >= 27, `Expected >=27 passing OAW inspector checks across dual-site mesh, got ${combinedPass}`);
  assert.equal(csReport.checks.find((c) => c.code === "N11")?.status, "pass");
  assert.equal(gbReport.checks.find((c) => c.code === "N11")?.status, "pass");
});

test("v3.0 sly_data deny-by-default PIN isolation holds across seal, wrong-PIN revoke, valid revoke, and certificate export", async () => {
  const store = new SurveyStore();
  const sealed = await store.sealTenderDossier({
    signatoryName: "Wing Sze Lam",
    signatoryRole: "Registered Inspector (RI)",
    targetTenderCloseDate: "2027-03-15",
    expectedVersion: store.version,
  });

  assert.equal(sealed.ok, true);
  const pin = sealed.sly_data.dossier_secret_pin;
  assert.match(pin, /^PIN-[0-9A-F]{8}$/);

  // Public snapshot must never expose PIN
  const pub = store.publicSnapshot();
  assert.ok(!JSON.stringify(pub).includes(pin), "Public snapshot leaked private PIN");

  // Printable certificate must never expose PIN even when passed internal dossier record
  const internalDossier = store.dossiers[0];
  assert.equal(internalDossier.secretPin, pin);
  const certPayload = await MeshV3.buildCertificatePayload(pub, { dossier: internalDossier });
  const certHtml = MeshV3.buildCertificateHtml(certPayload);
  assert.ok(!JSON.stringify(certPayload).includes(pin), "Certificate payload leaked private PIN");
  assert.ok(!certHtml.includes(pin), "Certificate HTML leaked private PIN");

  // Wrong PIN must be rejected without revoking dossier
  const wrongPin = store.revokeTenderDossier(
    { dossierId: sealed.dossierId, revokeReason: "Testing wrong PIN guard" },
    "PIN-00000000",
  );
  assert.equal(wrongPin.ok, false);
  assert.equal(wrongPin.field, "dossier_secret_pin");
  assert.equal(store.dossiers[0].status, "sealed");

  // Matching sly_data PIN revokes cleanly
  const validRevoke = store.revokeTenderDossier(
    { dossierId: sealed.dossierId, revokeReason: "Superseded by revised Geopolymer tender spec" },
    pin,
  );
  assert.equal(validRevoke.ok, true);
  assert.equal(validRevoke.status, "revoked");
});

test("v3.0 GreenBid quote arithmetic verifies all 5 SKUs, volume tier boundaries (0%/3%/6%), and version guards", () => {
  const store = new GreenBidStore();

  for (const item of GreenBidData.MATERIALS) {
    const qMin = store.priceMaterial({ sku: item.sku, quantity: item.minQty });
    assert.equal(qMin.ok, true, `${item.sku} minQty quote failed`);
    assert.equal(qMin.netEcoHkd, item.minQty * item.ecoUnitRateHkd);
    assert.equal(qMin.co2SavedKg, item.minQty * (item.conventionalCo2KgPerUnit - item.embodiedCo2KgPerUnit));
  }

  // Exact tier boundaries: 24 -> 0%, 25 -> 3%, 49 -> 3%, 50 -> 6%
  const q24 = store.priceMaterial({ sku: "GB-COOL-ELASTO", quantity: 24 });
  assert.equal(q24.discountPct, 0);
  assert.equal(q24.netEcoHkd, 24 * 1580);

  const q25 = store.priceMaterial({ sku: "GB-COOL-ELASTO", quantity: 25 });
  assert.equal(q25.discountPct, 3);
  assert.equal(q25.netEcoHkd, Math.round(25 * 1580 * 0.97));

  const q49 = store.priceMaterial({ sku: "GB-COOL-ELASTO", quantity: 49 });
  assert.equal(q49.discountPct, 3);

  const q50 = store.priceMaterial({ sku: "GB-COOL-ELASTO", quantity: 50 });
  assert.equal(q50.discountPct, 6);
  assert.equal(q50.netEcoHkd, Math.round(50 * 1580 * 0.94));

  // Exceeding stock rejected
  const over = store.priceMaterial({ sku: "GB-FSC-FRP60", quantity: 999 });
  assert.equal(over.ok, false);
  assert.equal(over.field, "quantity");

  // Optimistic version guard on reserveQuote
  const stale = store.reserveQuote({
    sku: "GB-GGBS-40",
    quantity: 25,
    contactName: "Pak Wai Cheung",
    contactEmail: "ri@example.com",
    expectedVersion: 99,
  });
  assert.equal(stale.ok, false);
  assert.equal(stale.field, "expectedVersion");

  const reserved = store.reserveQuote({
    sku: "GB-GGBS-40",
    quantity: 25,
    contactName: "Pak Wai Cheung",
    contactEmail: "ri@example.com",
    expectedVersion: 1,
  });
  assert.equal(reserved.ok, true);
  assert.equal(reserved.reference, "GBQ-0001");
  assert.equal(reserved.newVersion, 2);
});

test("v3.0 Repair Pack Comparator reconciles OPC Baseline vs 40% GGBS vs Geopolymer HK$ and tCO2e exact math", () => {
  const store = new SurveyStore();
  const comp = MeshV3.compareRepairPacks(store.defects, { gridId: "clp" });

  assert.equal(comp.packs.length, 3);
  const [opc, ggbs, geo] = comp.packs;

  // Exact initial 6-defect baseline arithmetic
  assert.equal(opc.id, "opc-baseline");
  assert.equal(opc.costHkd, 298700);
  assert.equal(opc.embodiedCo2Kg, 7774);
  assert.equal(opc.embodiedCo2Tonnes, 7.77);
  assert.equal(opc.co2ReductionPct, 0);

  // 40% GGBS must match SurveyStore when all defects are switched to low-carbon
  for (const d of store.defects) {
    if (d.remedialStrategy !== "low-carbon") {
      store.updateRemedialPlan({ defectId: d.id, remedialStrategy: "low-carbon" });
    }
  }
  const allEcoSummary = store.computeSummary();
  assert.equal(ggbs.id, "ggbs-40");
  assert.equal(ggbs.costHkd, allEcoSummary.totalCostHkd);
  assert.equal(ggbs.embodiedCo2Kg, allEcoSummary.totalCo2Kg);
  assert.equal(ggbs.co2SavedKg, allEcoSummary.totalCo2SavedKg);
  assert.equal(ggbs.co2ReductionPct, allEcoSummary.ecoReductionPct);

  // Geopolymer achieves highest decarbonization
  assert.equal(geo.id, "geopolymer");
  assert.equal(geo.costHkd, 352640);
  assert.equal(geo.embodiedCo2Kg, 2728);
  assert.equal(geo.embodiedCo2Tonnes, 2.73);
  assert.ok(opc.embodiedCo2Kg > ggbs.embodiedCo2Kg);
  assert.ok(ggbs.embodiedCo2Kg > geo.embodiedCo2Kg);
  assert.ok(geo.co2ReductionPct > 60);
});

test("v3.0 4-Hop Cross-Origin Federation Replay traces CLP 0.50 vs HKE 0.59 CarbonPulse math with <=140-char consent", () => {
  const store = new SurveyStore();
  const snap = store.publicSnapshot();

  const traceClp = MeshV3.buildFederationTrace(snap, { gridId: "clp", packId: "ggbs-40" });
  const traceHke = MeshV3.buildFederationTrace(snap, { gridId: "hke", packId: "geopolymer" });

  assert.equal(traceClp.hops.length, 4);
  assert.match(traceClp.hops[0].title, /CivicSurvey Cap\. 123 Defect Intake/);
  assert.match(traceClp.hops[1].title, /CarbonPulse CLP 0\.50 \/ HKE 0\.59 Oracle/);
  assert.match(traceClp.hops[2].title, /GreenBid Low-Carbon Materials Quote/);
  assert.match(traceClp.hops[3].title, /Sealed Statutory Tender Award/);

  // Verify CLP 0.50 vs HKE 0.59 grid arithmetic
  assert.equal(traceClp.comparator.grid.clp.factorKgPerKwh, 0.50);
  assert.equal(traceClp.comparator.grid.hke.factorKgPerKwh, 0.59);
  assert.equal(traceClp.comparator.grid.hkeVsClpDeltaPct, 18);
  assert.ok(traceClp.comparator.grid.hke.baselineKg > traceClp.comparator.grid.clp.baselineKg);
  assert.equal(traceHke.comparator.grid.active.id, "hke");
  assert.equal(traceHke.selectedPack.id, "geopolymer");

  // Consent prompt for cross-origin peer must strictly obey <=140 chars & zero PII
  assert.ok(traceClp.hops[1].consentPrompt.length <= 140, `Consent prompt exceeded 140 chars: ${traceClp.hops[1].consentPrompt.length}`);
  assert.ok(traceHke.hops[1].consentPrompt.length <= 140);
  assert.ok(!traceClp.hops[1].consentPrompt.includes("@"));
  assert.ok(!traceClp.hops[1].consentPrompt.includes("PIN-"));
});

test("v3.0 Pure-JS SHA-256 fallback matches Web Crypto SHA-256 bit-for-bit across ASCII, Unicode, and JSON", async () => {
  // Known NIST FIPS 180-4 test vector for "abc"
  assert.equal(
    sha256FallbackHex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );

  const samples = [
    "",
    "CivicSurvey AI x GreenBid v3.0",
    "香港《建築物條例》第123章 強制驗樓計劃 MBIS · HKSMM4 · BEAM Plus 綠建環評",
    JSON.stringify({ buildingId: SurveyData.BUILDING.id, notice: SurveyData.BUILDING.noticeReference, pack: "geopolymer", totalHkd: 352640 }),
  ];

  for (const s of samples) {
    const webCrypto = await computeReceiptHash(s, { forceFallback: false });
    const fallback = await computeReceiptHash(s, { forceFallback: true });
    assert.equal(webCrypto.engine, "Web Crypto SHA-256");
    assert.equal(fallback.engine, "Deterministic SHA-256 Fallback");
    assert.match(webCrypto.hash, /^[0-9a-f]{64}$/);
    assert.equal(fallback.hash, webCrypto.hash, `SHA-256 mismatch for sample: ${s.slice(0, 32)}`);
  }
});

test("v3.0 Printable Bilingual Certificate strictly escapes XSS payloads and stays synced with CivicSurveyPage DOM", async () => {
  // Direct escapeHtml unit checks
  assert.equal(
    escapeHtml(`<script>alert("x"&'y'\`)</script>`),
    "&lt;script&gt;alert(&quot;x&quot;&amp;&#39;y&#39;&#96;)&lt;/script&gt;",
  );

  // Build hostile XSS snapshot
  const store = new SurveyStore();
  const baseSnap = store.publicSnapshot();
  const hostileSnap = {
    ...baseSnap,
    building: {
      ...baseSnap.building,
      name: `Harbourview <script>alert("bldg")</script> Mansion`,
      address: `88 Promenade"><img src=x onerror=alert(1)>`,
    },
    defects: [
      {
        ...baseSnap.defects[0],
        title: `Spalling '"><svg/onload=alert(2)> concrete`,
        zoneName: `West <iframe src="javascript:alert(3)">`,
      },
      ...baseSnap.defects.slice(1),
    ],
  };

  const hostileDossier = {
    dossierId: `CS-MBIS-<script>99</script>`,
    status: "sealed",
    sealedAt: "2026-12-30T10:00:00.000Z",
    signatoryName: `Ir. Chan <img src=x onerror="steal()">`,
    signatoryRole: `" onclick="evil() Registered Inspector`,
    targetTenderCloseDate: "2027-02-28",
    sha256: "a".repeat(64),
    secretPin: "PIN-SECRET99",
  };

  const payload = await MeshV3.buildCertificatePayload(hostileSnap, {
    gridId: "hke",
    packId: "geopolymer",
    dossier: hostileDossier,
  });
  const html = MeshV3.buildCertificateHtml(payload);

  // Strict XSS & CSP assertions (verify zero dangerous tags or event-handler attributes on any real HTML tag)
  assert.ok(html.includes(`content="default-src 'none'; style-src 'unsafe-inline';"`), "Missing strict CSP meta tag");
  assert.ok(!/<script/i.test(html), "Unescaped <script tag detected");
  assert.ok(!/<img/i.test(html), "Unescaped <img tag detected");
  assert.ok(!/<svg/i.test(html), "Unescaped <svg tag detected");
  assert.ok(!/<iframe/i.test(html), "Unescaped <iframe tag detected");
  const htmlTags = html.match(/<[^>]+>/g) || [];
  assert.ok(
    htmlTags.every((tag) => !/\son[a-z]+\s*=/i.test(tag)),
    "Inline event handler attribute detected on an HTML tag",
  );
  assert.ok(!html.includes("PIN-SECRET99"), "Private PIN leaked into certificate HTML");
  assert.ok(html.includes("&lt;script&gt;alert(&quot;bldg&quot;)&lt;/script&gt;"));
  assert.ok(html.includes("&quot; onclick=&quot;evil()"));

  // Bilingual statutory & standards completeness
  assert.ok(html.includes("Cap. 123"));
  assert.ok(html.includes("第123章"));
  assert.ok(html.includes("HKSMM4"));
  assert.ok(html.includes("BEAM Plus"));
  assert.ok(html.includes(payload.certificateSha256));

  // Full CivicSurveyPage DOM sync test using real index.html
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

    assert.equal(document.getElementById("mesh-hops-grid").children.length, 4);
    assert.equal(document.getElementById("comparator-cards").children.length, 3);
    assert.equal(document.getElementById("comparator-table-body").children.length, 3);
    assert.match(document.getElementById("mesh-grid-summary").textContent, /CLP 0\.50/);

    page.setSelectedGrid("hke");
    assert.match(document.getElementById("mesh-grid-summary").textContent, /Active: HKE 0\.59/);

    page.setSelectedPack("geopolymer");
    assert.match(document.getElementById("mesh-trace-log").textContent, /geopolymer/);

    const certResult = await page.openPrintableCertificate();
    assert.match(certResult.payload.certificateSha256, /^[0-9a-f]{64}$/);
    assert.match(document.getElementById("cert-status-msg").textContent, /Certificate CS-CERT-/);
  } finally {
    globalThis.document = prevDoc;
    globalThis.Option = prevOption;
  }
});
