// GreenBid Exchange page controller. Exports GreenBidApp.page for UI, site-actions.js, and site.js.

import { GreenBidData } from "./catalog-data.js";
import { GreenBidStore } from "./greenbid-store.js";

export class GreenBidPage {
  constructor() {
    this.store = new GreenBidStore();
    this.bound = false;
    this.initDom();
  }

  initDom() {
    if (typeof document === "undefined") return;
    const skuSelect = document.getElementById("quote-sku");
    if (skuSelect && skuSelect.options?.length === 0 && typeof Option !== "undefined") {
      for (const m of GreenBidData.MATERIALS) {
        skuSelect.add(new Option(`${m.sku} — ${m.name} (${GreenBidStore.formatHkd(m.ecoUnitRateHkd)}/${m.unit})`, m.sku));
      }
    }
    this.bindEvents();
    this.render();
  }

  bindEvents() {
    if (this.bound) return;
    this.bound = true;

    const form = document.getElementById("quote-form");
    if (form) {
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const res = this.reserveQuote({
          sku: document.getElementById("quote-sku")?.value,
          quantity: Number(document.getElementById("quote-qty")?.value),
          contactName: document.getElementById("quote-name")?.value,
          contactEmail: document.getElementById("quote-email")?.value,
          expectedVersion: this.store.version,
        });
        const msg = document.getElementById("quote-form-msg");
        if (!res.ok) {
          if (msg) {
            msg.textContent = res.reason;
            msg.className = "form-feedback is-error";
          }
          return;
        }
        if (msg) {
          msg.textContent = `Quote hold ${res.reference} locked: ${res.summary}`;
          msg.className = "form-feedback is-ok";
        }
      });
    }
  }

  skuList() {
    return GreenBidData.skuList();
  }

  categoryList() {
    return GreenBidData.categoryList();
  }

  getState() {
    return this.store.publicSnapshot();
  }

  quoteMaterial(args) {
    return this.store.priceMaterial(args);
  }

  checkReserveQuote(args) {
    return this.store.checkReserveQuote(args);
  }

  reserveQuote(args) {
    const msg = document.getElementById("quote-form-msg");
    if (msg) msg.textContent = "";
    const res = this.store.reserveQuote(args);
    if (res.ok) this.render();
    return res;
  }

  render() {
    if (typeof document === "undefined") return;
    const tbody = document.getElementById("catalog-body");
    if (tbody) {
      tbody.replaceChildren();
      for (const m of GreenBidData.MATERIALS) {
        const tr = document.createElement("tr");
        const saving = m.conventionalCo2KgPerUnit - m.embodiedCo2KgPerUnit;
        const cells = [
          m.sku,
          m.name,
          m.supplier,
          m.cicRating,
          `${GreenBidStore.formatHkd(m.ecoUnitRateHkd)}/${m.unit}`,
          `-${saving} kg CO2e/${m.unit}`,
          `${m.leadTimeDays} days`,
        ];
        for (const text of cells) {
          const td = document.createElement("td");
          td.textContent = text;
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
    }

    const holds = document.getElementById("quote-holds-list");
    if (holds) {
      holds.replaceChildren();
      if (!this.store.quotes.length) {
        const p = document.createElement("p");
        p.className = "muted-empty";
        p.textContent = "No active 14-day quote holds yet. Lock a quote below or ask the GreenBid AI agent (requires confirmation).";
        holds.appendChild(p);
      } else {
        for (const q of this.store.quotes) {
          const card = document.createElement("article");
          card.className = "dossier-card";
          const h4 = document.createElement("h4");
          h4.textContent = `${q.reference} — ${q.sku} (${q.quantity} ${q.unit})`;
          const p = document.createElement("p");
          p.textContent = `${q.materialName} · ${q.netEcoFormatted} · Saves ${q.co2SavedKg} kg CO2e · Valid ${q.validDays} days`;
          card.append(h4, p);
          holds.appendChild(card);
        }
      }
    }

    const ver = document.getElementById("gb-version");
    if (ver) ver.textContent = `v${this.store.version}`;
  }
}

export class GreenBidApp {
  static page = new GreenBidPage();
}
