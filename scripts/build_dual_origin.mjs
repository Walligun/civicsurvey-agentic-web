// Optional dual-origin deployment builder for CivicSurvey + GreenBid.
// Rewrites CivicSurvey's GreenBid partner URL and GreenBid's write-window caller origin
// so the two sites can be deployed to two separate domains (or tested locally on
// http://127.0.0.1:8080 and http://localhost:8081) with a live cross-origin consent card.
//
// Usage:
//   node scripts/build_dual_origin.mjs <out-dir> <civicsurvey-origin> <greenbid-origin>
// Example (local dual-origin):
//   node scripts/build_dual_origin.mjs ./dist-dual http://127.0.0.1:8080 http://localhost:8081

import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const [outArg, surveyOrigin, greenbidOrigin] = process.argv.slice(2);
if (!outArg || !surveyOrigin || !greenbidOrigin) {
  console.error("Usage: node scripts/build_dual_origin.mjs <out-dir> <civicsurvey-origin> <greenbid-origin>");
  process.exit(2);
}

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.resolve(outArg);
const surveyDir = path.join(outDir, "civicsurvey");
const greenbidDir = path.join(outDir, "greenbid");

await mkdir(surveyDir, { recursive: true });
await mkdir(greenbidDir, { recursive: true });

const prodSurveyOrigin = "https://walligun.github.io";
const prodGreenbidNet = "https://walligun.github.io/civicsurvey-agentic-web/greenbid/greenbid_exchange";
const prodGreenbidPage = "https://walligun.github.io/civicsurvey-agentic-web/greenbid/";

for (const item of ["index.html", "styles.css", "favicon.svg", "js", "site.js", "site-actions.js", "bridge", "runtime", "links.json", "agent-manifest.json", "civicsurvey_desk.hocon", "civicsurvey_desk.network.json", "inspector"]) {
  await cp(path.join(root, item), path.join(surveyDir, item), { recursive: true });
}

for (const file of ["agent-manifest.json", "civicsurvey_desk.hocon", "civicsurvey_desk.network.json", "js/survey-data.js"]) {
  const full = path.join(surveyDir, file);
  let text = await readFile(full, "utf8");
  text = text
    .replaceAll(prodGreenbidNet, `${greenbidOrigin}/greenbid_exchange`)
    .replaceAll(prodGreenbidPage, `${greenbidOrigin}/`)
    .replaceAll(`"${prodSurveyOrigin}"`, `"${greenbidOrigin}"`);
  await writeFile(full, text, "utf8");
}

await cp(path.join(root, "greenbid"), greenbidDir, { recursive: true });
const quoteWinPath = path.join(greenbidDir, "bridge/quote-window.js");
let qw = await readFile(quoteWinPath, "utf8");
if (!qw.includes(surveyOrigin)) {
  qw = qw.replace("static CALLERS = [", `static CALLERS = [\n    "${surveyOrigin}",`);
  await writeFile(quoteWinPath, qw, "utf8");
}

console.log(`Dual-origin bundle written to ${outDir}`);
console.log(`  Site A (CivicSurvey): ${surveyDir} -> ${surveyOrigin}`);
console.log(`  Site B (GreenBid)   : ${greenbidDir} -> ${greenbidOrigin}`);
