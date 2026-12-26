// Cross-site secure quote-hold window shared with authorized partner origins via GreenBid's action bridge.
// Runs inside GreenBid's own origin window so the visitor enters their contact name/email directly on GreenBid
// and CivicSurvey's AI agent receives only the quote reference + summary.

import { GreenBidData } from "../js/catalog-data.js";
import { GreenBidStore } from "../js/greenbid-store.js";

export class QuoteWindow {
  // Exact origins allowed to trigger a partner quote hold window. Never "*".
  static CALLERS = [
    "https://walligun.github.io",
    "http://127.0.0.1:8080",
  ];

  static FIELDS = [
    { name: "contactName", label: "Contact Name", type: "text", autocomplete: "name", maxLength: 80 },
    { name: "contactEmail", label: "Contact Email", type: "email", autocomplete: "email", maxLength: 120 },
  ];

  static SITE_NAME = "GreenBid Exchange";
  static CONFIRM_LABEL = "Lock 14-day quote hold";

  static definition() {
    return {
      name: "hold_partner_quote",
      description: "Lock a 14-day synthetic eco-material quote hold in one call for a calling partner site. Call website_get_catalog_state first and use a valid SKU. A window opens on GreenBid where the visitor reviews the quote and types their own contact details, so never ask for their name or email. Returns the quote reference and summary, or ok false if cancelled.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: QuoteWindow.CALLERS,
      confirmsInWindow: true,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sku", "quantity"],
        properties: {
          sku: {
            type: "string",
            enum: GreenBidData.skuList(),
            description: "Eco-material SKU from website_get_catalog_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 800,
            description: "Quantity in the material's unit.",
          },
        },
      },
      execute: QuoteWindow.start,
    };
  }

  static start(args, context) {
    const store = new GreenBidStore();
    const problem = store.problem(args);
    if (problem) {
      return { ok: false, reason: problem };
    }
    const state = {
      store,
      request: args,
      caller: QuoteWindow.hostOf(context?.callerOrigin),
      done: false,
    };
    return new Promise(QuoteWindow.showForm.bind(null, state));
  }

  static showForm(state, resolve) {
    state.resolve = resolve;
    document.title = QuoteWindow.SITE_NAME;
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    document.head.append(sheet);

    const header = document.createElement("header");
    header.className = "site-header";
    const hInner = document.createElement("div");
    hInner.className = "container header-inner";
    const brand = document.createElement("strong");
    brand.textContent = QuoteWindow.SITE_NAME;
    hInner.append(brand);
    header.append(hInner);

    const box = document.createElement("main");
    box.className = "container";
    box.style.marginTop = "24px";

    const intro = document.createElement("section");
    intro.className = "panel";
    const h1 = document.createElement("h1");
    h1.textContent = "Confirm Eco-Material Quote Hold";
    const p = document.createElement("p");
    p.textContent = `The assistant on ${state.caller} requested a 14-day synthetic quote hold. Enter your contact details directly on GreenBid — only the quote reference and summary are returned to ${state.caller}.`;
    intro.append(h1, p);

    const card = document.createElement("section");
    card.className = "panel";
    card.style.marginTop = "14px";
    for (const line of state.store.summaryLines(state.request)) {
      const lp = document.createElement("p");
      lp.textContent = line;
      card.append(lp);
    }

    const form = document.createElement("form");
    form.className = "panel op-form";
    form.style.marginTop = "14px";
    form.noValidate = true;
    state.form = form;
    state.messages = { request: QuoteWindow.msg("request") };
    form.append(state.messages.request);

    for (const f of QuoteWindow.FIELDS) {
      const wrap = document.createElement("div");
      wrap.className = "field";
      const label = document.createElement("label");
      label.htmlFor = `gb-${f.name}`;
      label.textContent = f.label;
      const input = document.createElement("input");
      input.id = `gb-${f.name}`;
      input.name = f.name;
      input.type = f.type;
      input.autocomplete = f.autocomplete;
      input.maxLength = f.maxLength;
      input.required = true;
      state.messages[f.name] = QuoteWindow.msg(f.name);
      wrap.append(label, input, state.messages[f.name]);
      form.append(wrap);
    }

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "submit";
    confirmBtn.className = "btn-primary";
    confirmBtn.textContent = QuoteWindow.CONFIRM_LABEL;
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-secondary";
    cancelBtn.style.marginLeft = "8px";
    cancelBtn.textContent = "Cancel quote hold";

    form.append(confirmBtn, cancelBtn);
    form.addEventListener("submit", QuoteWindow.submit.bind(null, state, box));
    cancelBtn.addEventListener("click", QuoteWindow.cancel.bind(null, state, box));

    box.append(intro, card, form);
    document.body.append(header, box);
    form.elements[QuoteWindow.FIELDS[0].name].focus();
  }

  static submit(state, box, ev) {
    ev.preventDefault();
    if (state.done) return;
    const details = {};
    for (const f of QuoteWindow.FIELDS) {
      details[f.name] = state.form.elements[f.name].value;
    }
    const errors = state.store.detailErrors(state.request, details);
    for (const name of Object.keys(state.messages)) {
      state.messages[name].textContent = errors[name] || "";
      state.messages[name].hidden = !errors[name];
    }
    if (Object.keys(errors).length) return;
    const done = state.store.submit(state.request, details);
    state.done = true;
    const sec = document.createElement("section");
    sec.className = "panel";
    const h2 = document.createElement("h2");
    h2.textContent = `Quote Hold Locked: ${done.reference}`;
    const p = document.createElement("p");
    p.textContent = `${done.summary}. Closing window and returning reference only to ${state.caller}.`;
    sec.append(h2, p);
    box.replaceChildren(sec);
    state.resolve({
      ok: true,
      reference: done.reference,
      summary: done.summary,
      note: "Quote hold confirmed on GreenBid. Visitor details stayed strictly on GreenBid's origin.",
    });
  }

  static cancel(state, box) {
    if (state.done) return;
    state.done = true;
    const sec = document.createElement("section");
    sec.className = "panel";
    const h2 = document.createElement("h2");
    h2.textContent = "Cancelled";
    const p = document.createElement("p");
    p.textContent = "No quote hold was created.";
    sec.append(h2, p);
    box.replaceChildren(sec);
    state.resolve({ ok: false, reason: "The visitor cancelled the quote hold in GreenBid's window." });
  }

  static hostOf(origin) {
    try { return new URL(origin).host; } catch { return "another site"; }
  }

  static msg(name) {
    const p = document.createElement("p");
    p.id = `gb-${name}-err`;
    p.className = "form-feedback is-error";
    p.hidden = true;
    return p;
  }
}
