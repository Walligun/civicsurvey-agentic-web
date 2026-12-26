#!/usr/bin/env node
// Standalone MIT Open Agentic Web (MVP Profile 0.3) CLI Inspector & SHA-256 Fingerprinter.
// Usage: node scripts/oaw-inspector.mjs <site-url> [--json]

import { inspectLiveSite } from "../inspector/inspector-core.mjs";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const target = args.find((a) => !a.startsWith("-"));

if (!target) {
  console.error("Usage: node scripts/oaw-inspector.mjs <https://your-agentic-site/> [--json]");
  process.exit(2);
}

try {
  const report = await inspectLiveSite(target);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\nOAW Mesh Inspector — ${report.brand} (${report.networkName})`);
    console.log(`Site    : ${report.siteBaseUrl}`);
    console.log(`Verdict : ${report.verdict} (${report.summary.pass} PASS, ${report.summary.warn} WARN, ${report.summary.fail} FAIL)`);
    console.log(`SHA-256 : ${report.artifacts.bundleFingerprintSha256}\n`);
    for (const c of report.checks) {
      console.log(`  [${c.status.toUpperCase().padEnd(4)}] ${c.code} ${c.id.padEnd(24)} (${c.spec}) — ${c.detail}`);
    }
    console.log("");
  }
  process.exit(report.verdict === "CONFORMING" ? 0 : 1);
} catch (err) {
  console.error(`OAW Inspector error: ${err.message}`);
  process.exit(1);
}
