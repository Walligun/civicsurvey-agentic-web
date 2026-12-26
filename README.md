# CivicSurvey × GreenBid + OAW Mesh Inspector

**Open Agentic Building Safety, Embodied-Carbon Tender Desk & Reusable MVP Profile 0.3 Inspector**

Built for the **Open Agentic Web Challenge** (Cognizant AI Lab × MIT Media Lab NANDA × Mozilla Otari × AWS).

- **Live Flagship Site (Site A — CivicSurvey):** https://walligun.github.io/civicsurvey-agentic-web/
- **Live Federated Eco-Material Peer (Site B — GreenBid):** https://walligun.github.io/civicsurvey-agentic-web/greenbid/
- **Live Community Open-Source Tool (OAW Mesh Inspector):** https://walligun.github.io/civicsurvey-agentic-web/inspector/
- **Network URL (Site A):** `https://walligun.github.io/civicsurvey-agentic-web/civicsurvey_desk`
- **Network URL (Site B):** `https://walligun.github.io/civicsurvey-agentic-web/greenbid/greenbid_exchange`

---

## Why CivicSurvey Needs the Open Agentic Web

Hong Kong has ~28,000 aging private buildings subject to the **Mandatory Building Inspection Scheme (MBIS, Cap. 123)**. Volunteer Incorporated Owners (IO) committees must coordinate across **independent organizations** — building surveyors, low-carbon material suppliers, and regional electricity carbon oracles — without surrendering private tender reserves, owner records, or statutory authorization PINs to a centralized SaaS broker.

**CivicSurvey** solves this directly in the browser under **Worldwide Agentic Web MVP Profile 0.3**:

1. **Interactive Zero-Key Surveying Workbench + 3-Agent Neuro SAN Network (`civicsurvey_desk`)**
   - **`civicsurvey_coordinator`** (Front Agent): Reads live floor-plan state and Cap. 123 rules, renders CRUSE tables/choices/forms, delegates reversible floor-plan edits and irreversible sealing to isolated specialists, and federates with external peers.
   - **`mbis_compliance_specialist`** (Specialist 1): Handles reversible floor-plan defect pinning (`website_log_defect_pin`) and remedial strategy optimization (`website_update_remedial_plan`), synchronized live with the interactive architectural SVG floor plan.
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

### 1. Run All Automated Unit & Integration Tests

```bash
node --test "tests/*.test.mjs"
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

Open `http://127.0.0.1:8080/` — all floor-plan inspection, BOQ/carbon calculation, and SHA-256 sealing controls work immediately with **no API key**. To run the 3-agent AI assistant, open **⚙ AI model settings** and connect **Mozilla Otari (US/EU)**, **OpenRouter**, or paste an OpenAI/Gemini/Anthropic key with a low spending limit. After local testing, click **Delete setup** under Advanced settings and close the tab.

### 4. Dual-Origin Local / Custom-Domain Deployment (`CivicSurvey` ↔ `GreenBid`)

To serve `CivicSurvey` and `GreenBid` on two separate origins (`http://127.0.0.1:8080` and `http://localhost:8081`) so both peers display cross-origin consent cards and never share loopback key cookies:

```bash
node scripts/build_dual_origin.mjs ./dist-dual http://127.0.0.1:8080 http://localhost:8081
```

---

## Privacy, Security & Data Disclosure

- **Synthetic Data Only**: *Harbourview Mansion (88 Synthetic Promenade, Hung Hom)* and all defect/supplier entries are synthetic public-good demonstration data.
- **Data Flow**: Messages and page state read by `website_*` tools are sent only to the LLM router selected by the visitor in **⚙ AI model settings**. Visitor API keys stay in browser storage and are **never** sent to peer sites.
- **Private Context (`sly_data`)**: `dossier_secret_pin` is filtered via explicit allowlists (`["dossier_secret_pin"]`) and stripped before any model prompt or peer request.
- **Linked Sites**: Every cross-origin call displays a Consent Card showing the partner host and the first 140 characters of the request. **Always allow** covers that host until page reload. Requests never include personal names, emails, or PINs.

---

## Repository Layout

- `index.html`, `styles.css`, `js/` — CivicSurvey interactive SVG floor plan, MBIS risk scorer, BOQ/carbon calculator, and Web Crypto SHA-256 dossier sealer.
- `civicsurvey_desk.hocon` → `civicsurvey_desk.network.json`, `agent-manifest.json`, `links.json`, `site.js`, `site-actions.js`, `bridge/`, `.well-known/`, `runtime/` — MVP Profile 0.3 bundle.
- `greenbid/` — Standalone federated eco-material peer website with `bridge/bridge-actions.js` and `bridge/quote-window.js`.
- `inspector/` & `scripts/oaw-inspector.mjs` — Reusable community MVP 0.3 conformance & SVG topology inspector.
- `tests/` — Automated Node.js integration tests using the real runtime and scripted model.

## License

- Original code: **MIT License** (see [LICENSE](./LICENSE)).
- Browser runtime (`runtime/` and `greenbid/runtime/`): **Apache License 2.0** (unmodified copy from `cognizant-ai-labs/agentic-web`, see `runtime/LICENSE.txt`).
