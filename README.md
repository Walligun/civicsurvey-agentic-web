# CivicSurvey AI × GreenBid v3.0 + OAW Mesh Inspector

![CivicSurvey AI × GreenBid v3.0 — Hong Kong Agentic Web Digital Twin](assets/civicsurvey_nb3_2k_hero.jpg)

**Open Agentic Building Safety, 4-Hop Embodied-Carbon Tender Desk & Reusable MVP Profile 0.3 Inspector**

Built for the **Cognizant × MIT Open Agentic Web Challenge** (Cognizant AI Lab × MIT Media Lab NANDA × Mozilla Otari × AWS).

- **Live Flagship Site (Site A — CivicSurvey v3.0):** https://walligun.github.io/civicsurvey-agentic-web/
- **Live Federated Eco-Material Peer (Site B — GreenBid):** https://walligun.github.io/civicsurvey-agentic-web/greenbid/
- **Live Community Open-Source Tool (OAW Mesh Inspector):** https://walligun.github.io/civicsurvey-agentic-web/inspector/
- **Network URL (Site A):** `https://walligun.github.io/civicsurvey-agentic-web/civicsurvey_desk`
- **Network URL (Site B):** `https://walligun.github.io/civicsurvey-agentic-web/greenbid/greenbid_exchange`
- **OAW MVP Profile 0.3 Compliance:** **27/27 OAW Compliant** (34/34 dual-site inspector rules PASS, 0 FAIL, 0 WARN) · **19/19 Automated Tests PASS** · **Zero External npm Dependencies**

---

## What's New in v3.0

1. **4-Hop Cross-Origin Agentic Mesh Negotiation Replay (`#mesh-v3-panel`)**
   - Visually traces and replays the full cross-origin Open Agentic Web federation in real time directly in the browser (zero API key required):
     1. **Hop 1 — CivicSurvey Cap. 123 Defect Intake** (`walligun.github.io`): `civicsurvey_coordinator → mbis_compliance_specialist` reads live architectural floor-plan defects, MBIS Risk Index, and peak site equipment load (`kW` / `hrs`).
     2. **Hop 2 — CarbonPulse CLP 0.50 / HKE 0.59 Oracle** (`carbonpulse-oracle-262249810904.us-central1.run.app`): Cross-origin consent-card-gated (`<=140` chars, zero PII) Hong Kong electricity grid intensity benchmark comparing **CLP Power (`0.50 kg CO₂e/kWh`)** vs **HK Electric (`0.59 kg CO₂e/kWh`, `+18.0%`)** and off-peak low-carbon demolition scheduling windows.
     3. **Hop 3 — GreenBid Low-Carbon Materials Quote** (`walligun.github.io/civicsurvey-agentic-web/greenbid`): Federated read bridge (`callerOrigins: ["*"]`) + origin-locked quote hold window (`confirmsInWindow: true`).
     4. **Hop 4 — Sealed Statutory Tender Award** (`tender_seal_officer`): Human-confirmed irreversible Web Crypto **SHA-256** sealing guarded by optimistic ledger locking (`expectedVersion`) and **deny-by-default `sly_data`** PIN isolation (`dossier_secret_pin` redacted from LLMs, peers, and printed receipts).

2. **Live HK$ vs Embodied Carbon (`tCO₂e`) Repair Pack Comparator**
   - Dynamically recalculates the live building defect ledger across three HKSMM4 / BEAM Plus repair specifications:
     - **OPC Baseline (Conventional Cap. 123):** `HK$298,700` · `7.77 tCO₂e` (Baseline)
     - **40% GGBS Eco Pack (GreenBid CIC Platinum):** `HK$326,460` (`+HK$27,760`, `HK$4,534/unit`) · `4.36 tCO₂e` (**-43.9%**, saving `3.41 tCO₂e`, BEAM Plus EB v2.0 MA 4/MA 7 +2 Credits)
     - **Geopolymer Ultra-Low-CO₂ Pack (Alkali-Activated):** `HK$352,640` (`+HK$53,940`, `HK$4,898/unit`) · `2.73 tCO₂e` (**-64.9%**, saving `5.05 tCO₂e`, BEAM Plus Platinum Pathway +4 Credits + Innovation)

3. **1-Click Printable XSS-Safe Bilingual Statutory Tender Award & Carbon Ledger Certificate**
   - Generates a print-ready A4 bilingual (**English + 繁體中文**) **Cap. 123 MBIS + HKSMM4 + BEAM Plus** certificate with a 64-char **SHA-256 Receipt Hash** computed via Web Crypto API (with a bit-for-bit verified FIPS 180-4 pure-JS deterministic fallback).
   - Hardened with strict `escapeHtml()` across every dynamic field, zero `<script>` tags or inline event handlers, strict `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline';`, and guaranteed redaction of `sly_data` private PINs.

---

## Why CivicSurvey Needs the Open Agentic Web

Hong Kong has ~28,000 aging private buildings subject to the **Mandatory Building Inspection Scheme (MBIS, Cap. 123)**. Volunteer Incorporated Owners (IO) committees must coordinate across **independent organizations** — building surveyors, low-carbon material suppliers, and regional electricity carbon oracles — without surrendering private tender reserves, owner records, or statutory authorization PINs to a centralized SaaS broker.

**CivicSurvey** solves this directly in the browser under **Worldwide Agentic Web MVP Profile 0.3**:

1. **Interactive Zero-Key Surveying Workbench + 3-Agent Neuro SAN Network (`civicsurvey_desk`)**
   - **`civicsurvey_coordinator`** (Front Agent): Reads live floor-plan state and Cap. 123 rules, renders CRUSE tables/choices/forms, delegates reversible floor-plan edits and irreversible sealing to isolated specialists, and federates with external peers.
   - **`mbis_compliance_specialist`** (Specialist 1): Handles reversible floor-plan defect pinning (`website_log_defect_pin`) and remedial strategy optimization (`website_update_remedial_plan`), synchronized live with the interactive architectural SVG floor plan and v3.0 comparator.
   - **`tender_seal_officer`** (Specialist 2 — Isolated Permissions): Sole owner of irreversible actions (`website_seal_tender_dossier`, `website_revoke_tender_dossier`) guarded by optimistic ledger versioning (`expectedVersion`), explicit human confirmation dialogs, Web Crypto **SHA-256** cryptographic seals, and **deny-by-default `sly_data`** private context (`dossier_secret_pin` never reaches any LLM prompt or peer).

2. **Live Cross-Origin & Federated Multi-Site Composition**
   - **Independent Cross-Origin Peer (`CarbonPulse Oracle`)**: `https://carbonpulse-oracle-262249810904.us-central1.run.app/carbon_oracle` — runs locally in the visitor's browser on the visitor's router/key **only after an explicit Visitor Consent Card** to find low-carbon electricity windows for power-intensive site demolition/repair equipment.
   - **Federated Eco-Material Peer (`GreenBid Exchange`)**: Publishes its own 2-agent Neuro SAN network (`greenbid_exchange`), public read-only catalog/quote action bridge (`callerOrigins: ["*"]`), and a secure partner write window (`bridge/quote-window.js`, `confirmsInWindow: true`, restricted to exact caller origins) where visitors enter contact details directly on GreenBid's origin.
   - **Callable by Any Other Site**: CivicSurvey exposes 3 public read-only MBIS actions via `bridge/bridge-actions.js` (`callerOrigins: ["*"]`) with zero visitor drafts or private PINs exposed.

3. **Community Open-Source Bonus Tool (`OAW Mesh Inspector`)**
   - Zero-key, zero-dependency browser conformance auditor at `/inspector/` + MIT Node.js CLI (`node scripts/oaw-inspector.mjs <url>`).
   - Audits any Open Agentic Website over browser CORS against MVP Profile 0.3 checks (`S2`, `M1`–`M5`, `L1`, `N3`–`N11`, `B1`, `F1`), renders an interactive SVG multi-agent & cross-origin topology graph, computes Web Crypto SHA-256 artifact fingerprints, and exports copy-ready Markdown conformance badges + JSON receipts.

---

## Quick Start & Testing Locally

Requires **Node.js 22+**. Zero `npm install` needed.

### 1. Run All Automated Unit & Integration Tests (19/19 PASS)

```bash
node --test tests/*.test.mjs
```

### 2. Run the Community CLI Inspector

```bash
node scripts/oaw-inspector.mjs https://walligun.github.io/civicsurvey-agentic-web/
```

### 3. Serve Locally & Try BYOK Inference

Serve with CORS enabled (for example via `skills/agentify-website/scripts/serve_site.mjs` from `cognizant-ai-labs/agentic-web`):

```bash
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8080 --open-as 127.0.0.1
```

Open `http://127.0.0.1:8080/` — all floor-plan inspection, v3.0 4-hop mesh replay, OPC/GGBS/Geopolymer comparator, bilingual certificate printing, and SHA-256 sealing controls work immediately with **no API key**. To run the 3-agent AI assistant, open **⚙ AI model settings** and connect **Mozilla Otari (US/EU)**, **OpenRouter**, or paste an OpenAI/Gemini/Anthropic key with a low spending limit. After local testing, click **Delete setup** under Advanced settings and close the tab.

### 4. Dual-Origin Local / Custom-Domain Deployment (`CivicSurvey` ↔ `GreenBid`)

To serve `CivicSurvey` and `GreenBid` on two separate origins (`http://127.0.0.1:8080` and `http://localhost:8081`) so both peers display cross-origin consent cards and never share loopback key cookies:

```bash
node scripts/build_dual_origin.mjs ./dist-dual http://127.0.0.1:8080 http://localhost:8081
```

---

## Privacy, Security & Data Disclosure

- **Synthetic Data Only**: *Harbourview Mansion (88 Synthetic Promenade, Hung Hom)* and all defect/supplier entries are synthetic public-good demonstration data.
- **Data Flow**: Messages and page state read by `website_*` tools are sent only to the LLM router selected by the visitor in **⚙ AI model settings**. Visitor API keys stay in browser storage and are **never** sent to peer sites.
- **Private Context (`sly_data`)**: `dossier_secret_pin` is filtered via explicit allowlists (`["dossier_secret_pin"]`) and stripped before any model prompt, peer request, or printable certificate.
- **XSS & Certificate Hardening**: All dynamic certificate fields pass through strict HTML escaping (`escapeHtml`), with zero `<script>` tags, zero inline event handlers, and a strict `Content-Security-Policy` meta tag.
- **Linked Sites**: Every cross-origin call displays a Consent Card showing the partner host and the first 140 characters of the request. **Always allow** covers that host until page reload. Requests never include personal names, emails, or PINs.

---

## Repository Layout

- `index.html`, `styles.css`, `js/` — CivicSurvey v3.0 interactive SVG floor plan, 4-hop mesh negotiation replay & OPC/GGBS/Geopolymer comparator (`js/mesh-v3.js`), bilingual Cap. 123 + HKSMM4 + BEAM Plus printable certificate builder, MBIS risk scorer, BOQ/carbon calculator, and Web Crypto SHA-256 dossier sealer.
- `civicsurvey_desk.hocon` → `civicsurvey_desk.network.json`, `agent-manifest.json`, `agent-mcp.json`, `links.json`, `site.js`, `site-actions.js`, `bridge/`, `runtime/` — Unmodified MVP Profile 0.3 protocol bundle (27/27 OAW compliant).
- `greenbid/` — Standalone federated eco-material peer website with `bridge/bridge-actions.js` and `bridge/quote-window.js`.
- `inspector/` & `scripts/oaw-inspector.mjs` — Reusable community MVP 0.3 conformance & SVG topology inspector.
- `tests/` — 19 automated Node.js unit & integration tests (`civicsurvey.test.mjs`, `greenbid.test.mjs`, `inspector.test.mjs`, `v3-mesh.test.mjs`) using the real runtime and scripted model.

## License

- Original code: **MIT License** (see [LICENSE](./LICENSE)).
- Browser runtime (`runtime/` and `greenbid/runtime/`): **Apache License 2.0** (unmodified copy from `cognizant-ai-labs/agentic-web`, see `runtime/LICENSE.txt`).
