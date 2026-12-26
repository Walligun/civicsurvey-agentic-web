// Browser UI & interactive SVG Multi-Agent Topology Renderer for OAW Mesh Inspector.

import { inspectLiveSite } from "./inspector-core.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";
let latestReport = null;

function presetUrl(name) {
  const base = new URL("../", import.meta.url).href;
  if (name === "civicsurvey") return base;
  if (name === "greenbid") return new URL("greenbid/", base).href;
  if (name === "carbonpulse") return "https://carbonpulse-oracle-262249810904.us-central1.run.app/";
  if (name === "repaircafe") return "https://repaircafe.pages.dev/";
  return base;
}

function renderTopologySvg(container, report) {
  container.replaceChildren();
  const { agents, websiteActions, peers, slyRules } = report.topology;
  const height = Math.max(320, 120 + Math.max(agents.length, peers.length, 3) * 74);

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 680 ${height}`);
  svg.setAttribute("class", "topo-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Agent topology graph for ${report.brand}`);

  // Column headers
  const headers = [
    { x: 105, text: "FRONT / AGENTS" },
    { x: 350, text: "LOCAL TOOLS & SLY_DATA" },
    { x: 565, text: "FEDERATED PEERS" },
  ];
  for (const h of headers) {
    const t = document.createElementNS(SVG_NS, "text");
    t.setAttribute("x", String(h.x));
    t.setAttribute("y", "26");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-size", "10");
    t.setAttribute("font-weight", "700");
    t.setAttribute("fill", "#526260");
    t.textContent = h.text;
    svg.appendChild(t);
  }

  const agentCoords = new Map();
  agents.forEach((ag, idx) => {
    const x = 22;
    const y = 48 + idx * 82;
    agentCoords.set(ag.name, { cx: x + 170, cy: y + 28 });

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", "170");
    rect.setAttribute("height", "56");
    rect.setAttribute("rx", "9");
    rect.setAttribute("fill", ag.isFront ? "#0f3d3e" : "#115e59");
    svg.appendChild(rect);

    const nameT = document.createElementNS(SVG_NS, "text");
    nameT.setAttribute("x", String(x + 10));
    nameT.setAttribute("y", String(y + 23));
    nameT.setAttribute("font-size", "11");
    nameT.setAttribute("font-weight", "700");
    nameT.setAttribute("fill", "#ffffff");
    nameT.textContent = ag.name.slice(0, 24);
    svg.appendChild(nameT);

    const subT = document.createElementNS(SVG_NS, "text");
    subT.setAttribute("x", String(x + 10));
    subT.setAttribute("y", String(y + 41));
    subT.setAttribute("font-size", "9.5");
    subT.setAttribute("fill", "#99f6e4");
    subT.textContent = `${ag.isFront ? "FRONT AGENT" : "SPECIALIST"} · ${ag.toolCount} tools`;
    svg.appendChild(subT);
  });

  // Action box in middle column
  const actY = 48;
  const actH = Math.max(96, 36 + Math.min(websiteActions.length, 8) * 18);
  const actRect = document.createElementNS(SVG_NS, "rect");
  actRect.setAttribute("x", "255");
  actRect.setAttribute("y", String(actY));
  actRect.setAttribute("width", "190");
  actRect.setAttribute("height", String(actH));
  actRect.setAttribute("rx", "9");
  actRect.setAttribute("fill", "#ffffff");
  actRect.setAttribute("stroke", "#0f766e");
  actRect.setAttribute("stroke-width", "1.5");
  svg.appendChild(actRect);

  const actTitle = document.createElementNS(SVG_NS, "text");
  actTitle.setAttribute("x", "267");
  actTitle.setAttribute("y", String(actY + 20));
  actTitle.setAttribute("font-size", "10.5");
  actTitle.setAttribute("font-weight", "700");
  actTitle.setAttribute("fill", "#0f3d3e");
  actTitle.textContent = `website_* Actions (${websiteActions.length})`;
  svg.appendChild(actTitle);

  websiteActions.slice(0, 8).forEach((name, i) => {
    const t = document.createElementNS(SVG_NS, "text");
    t.setAttribute("x", "267");
    t.setAttribute("y", String(actY + 38 + i * 17));
    t.setAttribute("font-size", "9.5");
    t.setAttribute("font-family", "monospace");
    t.setAttribute("fill", "#334155");
    t.textContent = `• ${name.slice(0, 26)}`;
    svg.appendChild(t);
  });

  // sly_data box
  const slyY = actY + actH + 16;
  const slyRect = document.createElementNS(SVG_NS, "rect");
  slyRect.setAttribute("x", "255");
  slyRect.setAttribute("y", String(slyY));
  slyRect.setAttribute("width", "190");
  slyRect.setAttribute("height", "64");
  slyRect.setAttribute("rx", "9");
  slyRect.setAttribute("fill", "#f1f5f9");
  slyRect.setAttribute("stroke", "#64748b");
  slyRect.setAttribute("stroke-dasharray", "4 3");
  svg.appendChild(slyRect);

  const slyTitle = document.createElementNS(SVG_NS, "text");
  slyTitle.setAttribute("x", "267");
  slyTitle.setAttribute("y", String(slyY + 21));
  slyTitle.setAttribute("font-size", "10.5");
  slyTitle.setAttribute("font-weight", "700");
  slyTitle.setAttribute("fill", "#1e293b");
  slyTitle.textContent = "sly_data Privacy Firewall";
  svg.appendChild(slyTitle);

  const slySub = document.createElementNS(SVG_NS, "text");
  slySub.setAttribute("x", "267");
  slySub.setAttribute("y", String(slyY + 41));
  slySub.setAttribute("font-size", "9.5");
  slySub.setAttribute("fill", "#475569");
  slySub.textContent = slyRules.length
    ? `${slyRules.length} explicit field allow rule(s)`
    : "Deny-by-default (0 leaked fields)";
  svg.appendChild(slySub);

  // Connect agents -> actions box
  const frontPos = agentCoords.get(report.frontMan) || [...agentCoords.values()][0];
  if (frontPos) {
    const l1 = document.createElementNS(SVG_NS, "line");
    l1.setAttribute("x1", String(frontPos.cx));
    l1.setAttribute("y1", String(frontPos.cy));
    l1.setAttribute("x2", "255");
    l1.setAttribute("y2", String(actY + 34));
    l1.setAttribute("stroke", "#0f766e");
    l1.setAttribute("stroke-width", "1.8");
    svg.appendChild(l1);
  }

  // Right column: federated peers
  if (!peers.length) {
    const pRect = document.createElementNS(SVG_NS, "rect");
    pRect.setAttribute("x", "485");
    pRect.setAttribute("y", "48");
    pRect.setAttribute("width", "172");
    pRect.setAttribute("height", "58");
    pRect.setAttribute("rx", "9");
    pRect.setAttribute("fill", "#f8fafc");
    pRect.setAttribute("stroke", "#cbd5e1");
    pRect.setAttribute("stroke-dasharray", "4 4");
    svg.appendChild(pRect);
    const pt = document.createElementNS(SVG_NS, "text");
    pt.setAttribute("x", "571");
    pt.setAttribute("y", "80");
    pt.setAttribute("text-anchor", "middle");
    pt.setAttribute("font-size", "10");
    pt.setAttribute("fill", "#64748b");
    pt.textContent = "No outbound peer calls";
    svg.appendChild(pt);
  } else {
    peers.forEach((p, idx) => {
      const py = 48 + idx * 84;
      const pRect = document.createElementNS(SVG_NS, "rect");
      pRect.setAttribute("x", "485");
      pRect.setAttribute("y", String(py));
      pRect.setAttribute("width", "174");
      pRect.setAttribute("height", "62");
      pRect.setAttribute("rx", "9");
      pRect.setAttribute("fill", p.crossOrigin ? "#fffbeb" : "#ecfdf5");
      pRect.setAttribute("stroke", p.crossOrigin ? "#d97706" : "#047857");
      pRect.setAttribute("stroke-width", "1.8");
      svg.appendChild(pRect);

      const t1 = document.createElementNS(SVG_NS, "text");
      t1.setAttribute("x", "495");
      t1.setAttribute("y", String(py + 21));
      t1.setAttribute("font-size", "10.5");
      t1.setAttribute("font-weight", "700");
      t1.setAttribute("fill", "#162221");
      t1.textContent = p.label.slice(0, 23);
      svg.appendChild(t1);

      const t2 = document.createElementNS(SVG_NS, "text");
      t2.setAttribute("x", "495");
      t2.setAttribute("y", String(py + 38));
      t2.setAttribute("font-size", "9");
      t2.setAttribute("font-family", "monospace");
      t2.setAttribute("fill", "#526260");
      t2.textContent = new URL(p.origin).host.slice(0, 25);
      svg.appendChild(t2);

      const t3 = document.createElementNS(SVG_NS, "text");
      t3.setAttribute("x", "495");
      t3.setAttribute("y", String(py + 53));
      t3.setAttribute("font-size", "8.5");
      t3.setAttribute("font-weight", "700");
      t3.setAttribute("fill", p.crossOrigin ? "#b45309" : "#047857");
      t3.textContent = p.crossOrigin ? "CONSENT CARD · CROSS-ORIGIN" : "FEDERATED SUBPATH PEER";
      svg.appendChild(t3);

      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", "445");
      line.setAttribute("y1", String(actY + 34));
      line.setAttribute("x2", "485");
      line.setAttribute("y2", String(py + 31));
      line.setAttribute("stroke", p.crossOrigin ? "#d97706" : "#047857");
      line.setAttribute("stroke-width", "1.8");
      if (p.crossOrigin) line.setAttribute("stroke-dasharray", "5 3");
      svg.appendChild(line);
    });
  }

  container.appendChild(svg);
}

async function runAudit(url) {
  const statusEl = document.getElementById("inspect-status");
  const banner = document.getElementById("verdict-banner");
  const checksBody = document.getElementById("checks-body");
  const topo = document.getElementById("topology-canvas");
  const fpBox = document.getElementById("fingerprint-box");

  statusEl.textContent = `Fetching and auditing ${url} via browser CORS…`;
  statusEl.className = "form-feedback";

  try {
    const report = await inspectLiveSite(url);
    latestReport = report;

    statusEl.textContent = `Audit finished at ${report.inspectedAt}.`;
    statusEl.className = "form-feedback is-ok";

    banner.hidden = false;
    banner.className = `verdict-banner ${report.verdict === "CONFORMING" ? "is-pass" : "is-fail"}`;
    document.getElementById("verdict-title").textContent = `${report.verdict}: ${report.brand} (${report.networkName})`;
    document.getElementById("verdict-sub").textContent = `${report.summary.pass} PASS · ${report.summary.warn} WARN · ${report.summary.fail} FAIL · ${report.summary.info} INFO · Bundle SHA-256: ${report.artifacts.bundleFingerprintSha256.slice(0, 16)}…`;

    fpBox.textContent = [
      `Manifest : ${report.artifacts.manifestUrl}`,
      `SHA-256  : ${report.artifacts.manifestSha256}`,
      `Network  : ${report.artifacts.networkUrl}`,
      `SHA-256  : ${report.artifacts.networkSha256}`,
      `Bundle   : ${report.artifacts.bundleFingerprintSha256}`,
    ].join("\n");

    renderTopologySvg(topo, report);

    checksBody.replaceChildren();
    for (const c of report.checks) {
      const tr = document.createElement("tr");
      const tdCode = document.createElement("td");
      tdCode.textContent = `${c.code} (${c.id})`;
      const tdSt = document.createElement("td");
      const chip = document.createElement("span");
      chip.className = `status-chip st-${c.status}`;
      chip.textContent = c.status;
      tdSt.appendChild(chip);
      const tdSpec = document.createElement("td");
      tdSpec.textContent = c.spec;
      const tdDet = document.createElement("td");
      tdDet.textContent = c.detail;
      tr.append(tdCode, tdSt, tdSpec, tdDet);
      checksBody.appendChild(tr);
    }
  } catch (err) {
    statusEl.textContent = `Audit error: ${err.message}`;
    statusEl.className = "form-feedback is-error";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const urlInput = document.getElementById("inspect-url");
  const form = document.getElementById("inspect-form");

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (urlInput.value.trim()) runAudit(urlInput.value.trim());
  });

  for (const btn of document.querySelectorAll("[data-preset]")) {
    btn.addEventListener("click", () => {
      const target = presetUrl(btn.getAttribute("data-preset"));
      urlInput.value = target;
      runAudit(target);
    });
  }

  document.getElementById("btn-copy-badge").addEventListener("click", async () => {
    if (!latestReport) return;
    const badge = `[![Open Agentic Web MVP 0.3: ${latestReport.verdict} (${latestReport.summary.pass} PASS)](https://img.shields.io/badge/OAW_MVP_0.3-${latestReport.verdict}-${latestReport.verdict === "CONFORMING" ? "047857" : "b91c1c"})](${latestReport.siteBaseUrl})`;
    await navigator.clipboard?.writeText(badge);
    document.getElementById("inspect-status").textContent = "Copied Markdown conformance badge to clipboard!";
  });

  document.getElementById("btn-dl-report").addEventListener("click", () => {
    if (!latestReport) return;
    const blob = new Blob([JSON.stringify(latestReport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oaw-inspector-${latestReport.networkName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const params = new URLSearchParams(window.location.search);
  const initialPreset = params.get("preset") || "civicsurvey";
  const initialUrl = params.get("url") || presetUrl(initialPreset);
  urlInput.value = initialUrl;
  runAudit(initialUrl);
});
