// Unit tests for the community Open-Source OAW Mesh Inspector (MVP Profile 0.3).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { analyzeArtifacts } from "../inspector/inspector-core.mjs";

test("OAW Mesh Inspector marks CivicSurvey production artifacts CONFORMING with 0 FAIL", async () => {
  const manifestText = await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8");
  const networkText = await readFile(new URL("../civicsurvey_desk.network.json", import.meta.url), "utf8");
  const linksText = await readFile(new URL("../links.json", import.meta.url), "utf8");

  const report = analyzeArtifacts({
    siteBaseUrl: "https://walligun.github.io/civicsurvey-agentic-web/",
    manifestText,
    manifest: JSON.parse(manifestText),
    networkUrl: "https://walligun.github.io/civicsurvey-agentic-web/civicsurvey_desk.network.json",
    networkText,
    network: JSON.parse(networkText),
    linksText,
    links: JSON.parse(linksText),
    bridgeStatus: { ok: true, detail: "Bridge OK" },
  });

  assert.equal(report.verdict, "CONFORMING");
  assert.equal(report.summary.fail, 0);
  assert.equal(report.topology.agents.length, 3);
  assert.equal(report.topology.peers.length, 2);
  assert.equal(report.topology.peers.filter((p) => p.crossOrigin).length, 1);
});

test("OAW Mesh Inspector catches wildcard sly_data, unresolved substitutions, and leaked API keys", () => {
  const badManifest = {
    networks: [{ name: "bad_net", front_man: "front", hocon: "./bad.network.json" }],
    llm_router: { base_url: "https://api.otari.ai/api/v1" },
    peer_policy: { mode: "closed" },
    allowed_peers: [],
  };
  const badNetwork = {
    tools: [
      {
        name: "front",
        instructions: "Use ${SECRET_ENV} and key sk-proj-1234567890abcdefghijklmnop",
        allow: { to_upstream: { sly_data: ["*"] } },
        tools: ["missing_tool"],
      },
    ],
  };

  const report = analyzeArtifacts({
    siteBaseUrl: "https://example.org/",
    manifestText: JSON.stringify(badManifest),
    manifest: badManifest,
    networkUrl: "https://example.org/bad.network.json",
    networkText: JSON.stringify(badNetwork),
    network: badNetwork,
    linksText: null,
    links: null,
  });

  assert.equal(report.verdict, "NON-CONFORMING");
  const failedIds = report.checks.filter((c) => c.status === "fail").map((c) => c.id);
  assert.ok(failedIds.includes("network.data_only"));
  assert.ok(failedIds.includes("network.references"));
  assert.ok(failedIds.includes("network.private_context"));
  assert.ok(failedIds.includes("files.secrets"));
});
