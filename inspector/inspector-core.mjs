// Pure ESM Open Agentic Web (MVP Profile 0.3) Conformance & Topology Analyzer.
// Zero dependencies. Runs identically in modern browsers and Node.js 22+.

const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9_-]{20,}/,
  /sk-or-v1-[A-Za-z0-9]{20,}/,
  /otk_[A-Za-z0-9_-]{16,}/,
  /AIza[0-9A-Za-z_-]{35}/,
  /ghp_[A-Za-z0-9]{30,}/,
];

const LOCAL_PATH_RE = /(\/Users\/|\/home\/|[A-Za-z]:\\\\|file:\/\/)/;
const UNRESOLVED_SUBST_RE = /\$\{[A-Za-z0-9_.-]+\}/;

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function normalizeSiteBase(rawUrl) {
  const u = new URL(rawUrl);
  u.hash = "";
  u.search = "";
  if (u.pathname.endsWith("/agent-manifest.json")) {
    u.pathname = u.pathname.slice(0, -("agent-manifest.json".length));
  } else if (u.pathname.endsWith("/index.html")) {
    u.pathname = u.pathname.slice(0, -("index.html".length));
  } else if (!u.pathname.endsWith("/")) {
    u.pathname += "/";
  }
  return u.href;
}

export function analyzeArtifacts({ siteBaseUrl, manifestText, manifest, networkUrl, networkText, network, linksText, links, bridgeStatus }) {
  const checks = [];
  const add = (code, id, status, spec, detail) => {
    checks.push({ code, id, status, spec, detail });
  };

  const baseUrl = new URL(siteBaseUrl);
  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(baseUrl.hostname);
  add(
    "S2",
    "site.https",
    baseUrl.protocol === "https:" ? "pass" : isLoopback ? "warn" : "fail",
    "§3.2, §3.3",
    baseUrl.protocol === "https:"
      ? `Served over HTTPS (${baseUrl.origin}).`
      : isLoopback
        ? `Loopback HTTP (${baseUrl.origin}) — acceptable for local development; use HTTPS in production.`
        : `Insecure HTTP origin (${baseUrl.origin}). Production OAW sites must use HTTPS.`,
  );

  // M1 / M3 / M4 / M5
  const validManifestObj = manifest && typeof manifest === "object" && !Array.isArray(manifest);
  add("M1", "manifest.read", validManifestObj ? "pass" : "fail", "§3.3", validManifestObj ? "agent-manifest.json parsed as a public JSON object." : "agent-manifest.json is missing or not a JSON object.");

  const networks = Array.isArray(manifest?.networks) ? manifest.networks : [];
  const netEntry = networks[0] || null;
  const m3Ok = networks.length >= 1 && networks.length <= 20
    && networks.every((n) => n && typeof n.name === "string" && n.name && typeof n.front_man === "string" && n.front_man && typeof n.hocon === "string" && n.hocon);
  add("M3", "manifest.networks", m3Ok ? "pass" : "fail", "§3.3", m3Ok ? `Declares ${networks.length} network(s): ${networks.map((n) => `${n.name} (front: ${n.front_man})`).join(", ")}.` : "networks array must list 1–20 entries with name, front_man, and hocon.");

  const router = manifest?.llm_router;
  const m4Ok = Boolean(router && (router.base_url || router.byok_router));
  add("M4", "manifest.router", m4Ok ? "pass" : "warn", "§3.3, §4", m4Ok ? `Router configured: base=${router.base_url || "none"}, byok=${router.byok_router || "none"}, publisher_funded=${Boolean(router.publisher_funded)}.` : "No llm_router declared in manifest.");

  const policy = manifest?.peer_policy;
  const m5Status = policy?.mode === "closed" ? "pass" : policy?.mode ? "warn" : "fail";
  add("M5", "manifest.peer_policy", m5Status, "§3.3, §5", policy?.mode ? `peer_policy.mode = "${policy.mode}" · allowed_peers = [${(manifest.allowed_peers || []).join(", ")}].` : "Missing peer_policy declaration.");

  // L1
  if (linksText !== null && linksText !== undefined) {
    add("L1", "links.read", links && typeof links === "object" ? "pass" : "warn", "§3.3", links ? `links.json loaded (version ${links.version ?? "?"}).` : "links.json could not be parsed as JSON.");
  } else {
    add("L1", "links.read", "info", "§3.3", "links.json not published (optional when peers are bound by direct HTTPS URLs).");
  }

  // N3 / N4 / N5 / N6 / N7 / N8 / N9 / N10 / N11
  const validNet = network && typeof network === "object" && Array.isArray(network.tools);
  add("N3", "network.parse", validNet ? "pass" : "fail", "§2, §3.3", validNet ? `Resolved network JSON parsed from ${networkUrl}.` : "Resolved network file is missing or has no tools array.");

  const rawCombined = `${manifestText || ""}\n${networkText || ""}\n${linksText || ""}`;
  const hasUnresolved = UNRESOLVED_SUBST_RE.test(networkText || "");
  const hasLocalPath = LOCAL_PATH_RE.test(networkText || "");
  add(
    "N4",
    "network.data_only",
    hasUnresolved ? "fail" : hasLocalPath ? "warn" : "pass",
    "§2, §2.2",
    hasUnresolved
      ? "Found unresolved ${...} substitution in published network."
      : hasLocalPath
        ? "Found local filesystem path string in network file."
        : "Published network is fully resolved declarative JSON with no substitutions or local paths.",
  );

  // Build topology graph
  const agents = [];
  const toolboxTools = [];
  const codedTools = [];
  const peers = [];
  const edges = [];
  const slyRules = [];

  if (validNet) {
    const names = new Set();
    let duplicateName = null;
    for (const entry of network.tools) {
      if (!entry || typeof entry.name !== "string") continue;
      if (names.has(entry.name)) duplicateName = entry.name;
      names.add(entry.name);
      if (entry.toolbox) toolboxTools.push(entry);
      else if (entry.class) codedTools.push(entry);
      else agents.push(entry);
    }

    add(
      "N5",
      "network.agents",
      duplicateName || agents.length === 0 ? "fail" : "pass",
      "§2.1, §6",
      duplicateName
        ? `Duplicate agent/tool name "${duplicateName}".`
        : `${agents.length} LLM agent(s) (${agents.map((a) => a.name).join(", ")}), ${toolboxTools.length} toolbox tool(s), ${codedTools.length} coded tool(s).`,
    );

    const frontName = netEntry?.front_man;
    const frontAgent = agents.find((a) => a.name === frontName);
    add("N6", "network.front_agent", frontAgent ? "pass" : "fail", "§1.2, §3.1", frontAgent ? `front_man "${frontName}" resolves to a valid LLM agent in the network.` : `front_man "${frontName}" is not an LLM agent in tools[].`);

    const withInstr = agents.filter((a) => typeof a.instructions === "string" && a.instructions.trim().length > 0);
    add("N7", "network.model", withInstr.length > 0 ? "pass" : "fail", "§2.1, §6", `${withInstr.length}/${agents.length} agent(s) define LLM instructions.`);

    // References, peers, grounded capabilities, sly_data
    const dangling = [];
    const badPeers = [];
    const allowedPeers = new Set(manifest?.allowed_peers || []);
    const agentNames = new Set(agents.map((a) => a.name));
    const toolNames = new Set([...toolboxTools.map((t) => t.name), ...codedTools.map((t) => t.name)]);
    const declaredActions = new Set(manifest?.actions?.agentTools || []);
    let groundedCount = 0;

    for (const ag of agents) {
      for (const ref of ag.tools || []) {
        if (typeof ref === "object" && ref && typeof ref.url === "string") {
          groundedCount += 1;
          edges.push({ from: ag.name, to: ref.url, kind: "mcp" });
          continue;
        }
        if (typeof ref !== "string") {
          dangling.push(`${ag.name} -> ${JSON.stringify(ref)}`);
          continue;
        }
        if (agentNames.has(ref)) {
          edges.push({ from: ag.name, to: ref, kind: "agent" });
        } else if (toolNames.has(ref) || (ref.startsWith("website_") && declaredActions.has(ref.slice(8)))) {
          groundedCount += 1;
          edges.push({ from: ag.name, to: ref, kind: "action" });
        } else if (/^https?:\/\//.test(ref)) {
          const peerUrl = new URL(ref);
          const sameOrigin = peerUrl.origin === baseUrl.origin;
          const peerLabel = network.link_labels?.[ref] || peerUrl.pathname.split("/").filter(Boolean).at(-1) || peerUrl.host;
          peers.push({
            url: ref,
            origin: peerUrl.origin,
            label: peerLabel,
            crossOrigin: !sameOrigin,
            inAllowedPeers: allowedPeers.has(peerUrl.origin),
          });
          edges.push({ from: ag.name, to: ref, kind: sameOrigin ? "peer-same-origin" : "peer-cross-origin" });
          if (peerUrl.protocol !== "https:" && !isLoopback) badPeers.push(`${ref} (not HTTPS)`);
          if (ref.endsWith("/") || /\.(json|hocon)$/.test(peerUrl.pathname)) badPeers.push(`${ref} (must end in network name)`);
          if (policy?.mode === "closed" && !allowedPeers.has(peerUrl.origin)) badPeers.push(`${ref} (origin not in allowed_peers)`);
        } else {
          dangling.push(`${ag.name} -> ${ref}`);
        }
      }

      // Inspect sly_data allow rules
      if (ag.allow && typeof ag.allow === "object") {
        for (const dir of ["to_upstream", "to_downstream", "from_downstream"]) {
          const rule = ag.allow[dir]?.sly_data;
          if (rule !== undefined) {
            slyRules.push({ agent: ag.name, direction: dir, rule });
          }
        }
      }
    }

    add("N8", "network.references", dangling.length === 0 ? "pass" : "fail", "§2.1, §3.1", dangling.length === 0 ? "All internal agent, website action, MCP, and peer references resolve cleanly." : `Unresolved references: ${dangling.join("; ")}.`);

    add("N9", "network.peers", badPeers.length === 0 ? "pass" : "warn", "§3.2", peers.length === 0 ? "No outbound peer networks declared (standalone or bridge provider)." : badPeers.length === 0 ? `${peers.length} peer network(s) verified (${peers.filter((p) => p.crossOrigin).length} cross-origin consent-gated, all in allowed_peers).` : `Peer warnings: ${badPeers.join("; ")}.`);

    add("N10", "network.grounded", groundedCount > 0 || declaredActions.size > 0 ? "pass" : "warn", "§6", `Found ${declaredActions.size} declared website action(s) and ${groundedCount} grounded tool edge(s).`);

    // N11 sly_data check
    let badSly = null;
    for (const sr of slyRules) {
      if (sr.rule === true) badSly = `${sr.agent}.allow.${sr.direction}.sly_data is true (must name explicit fields)`;
      if (Array.isArray(sr.rule) && sr.rule.includes("*")) badSly = `${sr.agent}.allow.${sr.direction}.sly_data uses wildcard "*"`;
      if (sr.rule && typeof sr.rule === "object" && !Array.isArray(sr.rule) && Object.hasOwn(sr.rule, "*")) {
        badSly = `${sr.agent}.allow.${sr.direction}.sly_data uses wildcard key "*"`;
      }
    }
    add(
      "N11",
      "network.private_context",
      badSly ? "fail" : "pass",
      "§2.1, §3.2, §5",
      badSly
        ? badSly
        : slyRules.length > 0
          ? `Explicit deny-by-default sly_data allow rules verified (${slyRules.map((s) => `${s.agent} ${s.direction}: [${Array.isArray(s.rule) ? s.rule.join(",") : JSON.stringify(s.rule)}]`).join("; ")}).`
          : "No wildcard sly_data rules (strict deny-by-default across boundaries).",
    );
  }

  // Bridge probe info
  if (bridgeStatus) {
    add("B1", "bridge.available", bridgeStatus.ok ? "pass" : "info", "§7", bridgeStatus.detail);
  }

  // F1 secret scan
  const leaked = SECRET_PATTERNS.some((re) => re.test(rawCombined));
  add("F1", "files.secrets", leaked ? "fail" : "pass", "§4", leaked ? "Potential API key pattern detected in public files!" : "Zero API keys or provider credentials found in published artifacts.");

  const summary = {
    pass: checks.filter((c) => c.status === "pass").length,
    warn: checks.filter((c) => c.status === "warn").length,
    fail: checks.filter((c) => c.status === "fail").length,
    info: checks.filter((c) => c.status === "info").length,
  };

  return {
    siteBaseUrl,
    brand: manifest?.brand || netEntry?.name || baseUrl.host,
    networkName: netEntry?.name || "unknown",
    frontMan: netEntry?.front_man || null,
    verdict: summary.fail === 0 ? "CONFORMING" : "NON-CONFORMING",
    summary,
    checks,
    topology: {
      agents: agents.map((a) => ({
        name: a.name,
        isFront: a.name === netEntry?.front_man,
        description: a.function?.description || "",
        toolCount: (a.tools || []).length,
      })),
      websiteActions: manifest?.actions?.agentTools || [],
      peers,
      slyRules,
      edges,
    },
  };
}

export async function inspectLiveSite(rawUrl, fetchImpl = globalThis.fetch) {
  const siteBaseUrl = normalizeSiteBase(rawUrl);
  const manifestUrl = new URL("agent-manifest.json", siteBaseUrl).href;

  const manifestRes = await fetchImpl(manifestUrl, { credentials: "omit" });
  if (!manifestRes.ok) {
    throw new Error(`Could not fetch ${manifestUrl} (HTTP ${manifestRes.status}). Check URL and CORS Access-Control-Allow-Origin headers.`);
  }
  const manifestText = await manifestRes.text();
  const manifest = JSON.parse(manifestText);
  const manifestHash = await sha256Hex(manifestText);

  const netEntry = manifest.networks?.[0];
  if (!netEntry?.hocon) {
    throw new Error("agent-manifest.json has no networks[0].hocon entry.");
  }
  const networkUrl = new URL(netEntry.hocon.replace(/^\//, ""), siteBaseUrl).href;
  const networkRes = await fetchImpl(networkUrl, { credentials: "omit" });
  if (!networkRes.ok) {
    throw new Error(`Could not fetch network file ${networkUrl} (HTTP ${networkRes.status}).`);
  }
  const networkText = await networkRes.text();
  const network = JSON.parse(networkText);
  const networkHash = await sha256Hex(networkText);

  let linksText = null;
  let links = null;
  try {
    const linksRes = await fetchImpl(new URL("links.json", siteBaseUrl).href, { credentials: "omit" });
    if (linksRes.ok) {
      linksText = await linksRes.text();
      links = JSON.parse(linksText);
    }
  } catch {
    // links.json is optional
  }

  let bridgeStatus = { ok: false, detail: "No action bridge declared in manifest." };
  if (manifest.actions?.bridge) {
    try {
      const bUrl = new URL(manifest.actions.bridge.replace(/^\//, ""), siteBaseUrl).href;
      const bRes = await fetchImpl(bUrl, { credentials: "omit" });
      bridgeStatus = {
        ok: bRes.ok,
        detail: bRes.ok
          ? `Action bridge reachable at ${bUrl} (HTTP ${bRes.status}).`
          : `Action bridge at ${bUrl} returned HTTP ${bRes.status}.`,
      };
    } catch (err) {
      bridgeStatus = { ok: false, detail: `Action bridge probe note: ${err.message}` };
    }
  }

  const report = analyzeArtifacts({
    siteBaseUrl,
    manifestText,
    manifest,
    networkUrl,
    networkText,
    network,
    linksText,
    links,
    bridgeStatus,
  });

  const combinedHash = await sha256Hex(`${manifestHash}:${networkHash}`);
  return {
    ...report,
    inspectedAt: new Date().toISOString(),
    artifacts: {
      manifestUrl,
      manifestSha256: manifestHash,
      networkUrl,
      networkSha256: networkHash,
      bundleFingerprintSha256: combinedHash,
    },
  };
}
