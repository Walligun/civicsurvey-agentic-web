// Automated integration tests for GreenBid Exchange federated peer site.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { GreenBidStore } from "../greenbid/js/greenbid-store.js";

test("GreenBid network validates cleanly with 2 agents and closed peer policy", async () => {
  const config = JSON.parse(await readFile(new URL("../greenbid/greenbid_exchange.network.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../greenbid/agent-manifest.json", import.meta.url), "utf8"));
  const net = new AgentNetwork(config, "greenbid_exchange");
  assert.deepEqual(validateNetwork(net).errors, []);
  assert.equal(net.findFrontMan(), "greenbid_assistant");
  assert.equal(manifest.peer_policy.mode, "closed");
});

test("GreenBid volume discount tiers and embodied carbon math are exact", () => {
  const store = new GreenBidStore();
  // 10 units -> 0% discount: 10 * 4480 = 44800, CO2 saved = 10 * (86 - 47) = 390
  const q10 = store.priceMaterial({ sku: "GB-GGBS-40", quantity: 10 });
  assert.equal(q10.ok, true);
  assert.equal(q10.discountPct, 0);
  assert.equal(q10.netEcoHkd, 44800);
  assert.equal(q10.co2SavedKg, 390);

  // 25 units -> 3% discount: 25 * 4480 = 112000 -> -3% = 108640
  const q25 = store.priceMaterial({ sku: "GB-GGBS-40", quantity: 25 });
  assert.equal(q25.discountPct, 3);
  assert.equal(q25.netEcoHkd, 108640);

  // 50 units -> 6% discount: 50 * 1960 = 98000 -> -6% = 92120
  const q50 = store.priceMaterial({ sku: "GB-LIME-SIL", quantity: 50 });
  assert.equal(q50.discountPct, 6);
  assert.equal(q50.netEcoHkd, 92120);

  // Below minimum rejected without changing state
  const bad = store.priceMaterial({ sku: "GB-GGBS-40", quantity: 2 });
  assert.equal(bad.ok, false);
});

test("GreenBid bridge shares reads with '*' and restricts partner write window to exact origins", async () => {
  const bridgeMod = await import("../greenbid/bridge/bridge-actions.js");
  const defs = [];
  await bridgeMod.registerActions({ register: (d) => defs.push(d) });
  assert.equal(defs.length, 3);

  const reads = defs.filter((d) => d.effect === "read");
  const writes = defs.filter((d) => d.effect !== "read");
  assert.equal(reads.length, 2);
  assert.equal(writes.length, 1);

  for (const r of reads) {
    assert.deepEqual(r.callerOrigins, ["*"]);
  }
  const w = writes[0];
  assert.equal(w.name, "hold_partner_quote");
  assert.equal(w.confirmsInWindow, true);
  assert.ok(w.callerOrigins.length > 0);
  assert.ok(!w.callerOrigins.includes("*"), "Shared bridge write must never use wildcard '*'");
});
