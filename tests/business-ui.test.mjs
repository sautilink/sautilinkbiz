import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const interfaceSource = readFileSync(new URL("../assets/business.js", import.meta.url), "utf8");
const formSource = readFileSync(new URL("../assets/business-form.js", import.meta.url), "utf8");
const markup = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const endpoint = "https://rggpyiterdbbugluejcs.supabase.co/functions/v1/sautilink-contact";
const accepted = () => ({ ok: true, json: async () => ({ ok: true, data: { received: true } }) });

class Element {
  constructor(document, attributes = {}, dataset = {}) {
    this.ownerDocument = document;
    this.attributes = new Map(Object.entries(attributes));
    this.dataset = dataset;
    this.listeners = new Map();
    this.queries = new Map();
    this.children = [];
    this.hidden = false;
    this.disabled = false;
    this.tabIndex = 0;
    this.textContent = "";
    this.className = "";
    this.value = "";
    this.classes = new Set();
    this.classList = {
      add: (...names) => names.forEach((name) => this.classes.add(name)),
      toggle: (name, force) => {
        const add = force === undefined ? !this.classes.has(name) : force;
        if (add) this.classes.add(name); else this.classes.delete(name);
        return add;
      },
      contains: (name) => this.classes.has(name),
    };
  }
  addEventListener(type, listener) {
    this.listeners.set(type, [...(this.listeners.get(type) || []), listener]);
  }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  querySelector(selector) { return (this.queries.get(selector) || [])[0] ?? null; }
  querySelectorAll(selector) { return this.queries.get(selector) || []; }
  contains(target) { return target === this || this.children.some((child) => child.contains(target)); }
  focus() { this.ownerDocument.activeElement = this; }
  dispatchEvent(event) { return !this.dispatch(event.type, { bubbles: event.bubbles }).event.defaultPrevented; }
  setCustomValidity(message) { this.validationMessage = message; }
  dispatch(type, properties = {}) {
    const event = { type, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...properties };
    const results = (this.listeners.get(type) || []).map((listener) => listener(event));
    return { event, completed: Promise.all(results) };
  }
}

function setup({ fetchImpl = async () => accepted(), enhanceForm = false, networkAvailable = true } = {}) {
  const document = new Element(null);
  document.ownerDocument = document;
  document.documentElement = new Element(document);
  document.activeElement = null;
  const ids = new Map();
  const create = (id, attributes = {}, dataset = {}) => {
    const node = new Element(document, id ? { id, ...attributes } : attributes, dataset);
    if (id) ids.set(id, node);
    return node;
  };
  document.getElementById = (id) => ids.get(id) || null;
  const window = new Element(document);
  window.innerWidth = 390;
  const navigation = create(null);
  const toggle = create(null, { "aria-expanded": "false" });
  const links = create("business-navigation");
  const navLink = create(null);
  links.queries.set("a", [navLink]);
  links.children.push(navLink);
  navigation.children.push(toggle, links);
  document.queries.set(".local-nav", [navigation]);
  document.queries.set(".nav-toggle", [toggle]);
  const tablist = create(null);
  const formats = ["posts", "images", "video", "spotlight", "events"];
  const panels = formats.map((format) => create(`panel-${format}`));
  const tabs = formats.map((format) => create(`tab-${format}`, { "aria-controls": `panel-${format}` }, { formatTab: format }));
  document.queries.set("[role='tablist']", [tablist]);
  document.queries.set("[data-format-tab]", tabs);
  const objectiveLink = create(null, {}, { openFormat: "events" });
  document.queries.set("[data-open-format]", [objectiveLink]);
  const carousel = create(null);
  const slides = [create(null), create(null)];
  const controls = create(null);
  const previous = create(null, {}, { carouselDirection: "previous" });
  const next = create(null, {}, { carouselDirection: "next" });
  const carouselStatus = create("carousel-status");
  carousel.queries.set("[data-carousel-slide]", slides);
  carousel.queries.set(".carousel-controls", [controls]);
  controls.queries.set("[data-carousel-direction]", [previous, next]);
  document.queries.set(".sample-carousel", [carousel]);

  const form = create("business-form");
  form.action = endpoint;
  form.valid = true;
  form.reportValidity = () => form.valid && !endDate.validationMessage;
  const formatField = create("advertising-format");
  formatField.options = ["", "Promoted Posts", "Image & Carousel Ads", "Video Advertising", "Business Spotlight", "Event & Campaign Promotion"].map((value) => ({ value }));
  const placement = create("ad-placement");
  placement.options = ["", "Home feed", "Short Videos", "Search & Explore", "Profiles & post details", "Business spotlight", "Multiple placements"].map(value => ({ value }));
  const budgetType = create("budget-type");
  budgetType.options = ["", "Daily", "Total campaign", "Custom quote"].map(value => ({ value }));
  const startDate = create("campaign-start");
  const endDate = create("campaign-end");
  const plan = create("selected-plan");
  const budget = create("budget");
  const message = create("message");
  const planSummary = create("selected-plan-summary");
  planSummary.hidden = true;
  const planLabel = create("selected-plan-label");
  const clearPlan = create("clear-plan");
  const selectionStatus = create("inquiry-selection-status");
  const formatLink = create(null, {}, { inquiryFormat: "Image & Carousel Ads" });
  const placementLink = create(null, {}, { inquiryPlacement: "Short Videos" });
  const daily = create(null, {}, { inquiryPlan: "Daily budget", budgetType: "Daily" });
  const total = create(null, {}, { inquiryPlan: "Total budget", budgetType: "Total campaign" });
  const reserved = create(null, {}, { inquiryPlan: "Reserved ads", budgetType: "Custom quote" });
  document.queries.set("[data-inquiry-format]", [formatLink]);
  document.queries.set("[data-inquiry-placement]", [placementLink]);
  document.queries.set("[data-inquiry-plan]", [daily, total, reserved]);
  document.queries.set("[data-current-year]", []);
  const submitButton = create("submit-btn");
  submitButton.textContent = "Submit Advertising Inquiry";
  const formStatus = create("form-status");
  const company = create("company"); company.value = "A real business";
  const name = create("name"); name.value = "Test person";
  const email = create("email"); email.value = "test@example.test";
  const phone = create("phone");
  const trap = create(null);
  form.fields = { company, name, email, phone, budget, message, advertising_format: formatField, selected_plan: plan, ad_placement: placement, budget_type: budgetType, campaign_start: startDate, campaign_end: endDate, _gotcha: trap };
  form.resetCount = 0;
  form.reset = () => {
    form.resetCount += 1;
    form.dispatch("reset");
    Object.values(form.fields).forEach((field) => { field.value = ""; });
  };
  class FormData {
    constructor(sourceForm) {
      this.sourceForm = sourceForm;
      this.values = new Map(Object.entries(sourceForm.fields).map(([key, field]) => [key, field.value]));
    }
    get(name) { return this.values.get(name) ?? null; }
    [Symbol.iterator]() { return this.values.entries(); }
  }
  const requests = [];
  const fetch = (...args) => { requests.push(args); return fetchImpl(...args); };
  if (networkAvailable) {
    window.fetch = fetch;
    window.FormData = FormData;
  }
  const context = vm.createContext({ document, window, fetch: networkAvailable ? fetch : undefined, FormData: networkAvailable ? FormData : undefined, Date, Event: class { constructor(type, options = {}) { this.type = type; this.bubbles = !!options.bubbles; } } });
  vm.runInContext(interfaceSource, context);
  if (enhanceForm) vm.runInContext(formSource, context);
  return { document, window, navigation, toggle, links, navLink, tablist, tabs, panels, objectiveLink, carousel, slides, previous, next, carouselStatus, form, formatField, plan, budget, message, planSummary, planLabel, clearPlan, selectionStatus, formatLink, placementLink, placement, budgetType, startDate, endDate, daily, total, reserved, trap, submitButton, formStatus, requests };
}

test("format tabs expose one panel and support wraparound, Home and End keyboard navigation", () => {
  const { tabs, panels, tablist, document } = setup();
  assert.equal(tablist.hidden, false);
  assert.deepEqual(panels.map((panel) => panel.hidden), [false, true, true, true, true]);
  const next = tabs[0].dispatch("keydown", { key: "ArrowRight" }).event;
  assert.equal(next.defaultPrevented, true);
  assert.equal(document.activeElement, tabs[1]);
  assert.equal(tabs[1].getAttribute("aria-selected"), "true");
  assert.equal(tabs[0].tabIndex, -1);
  assert.deepEqual(panels.map((panel) => panel.hidden), [true, false, true, true, true]);
  tabs[1].dispatch("keydown", { key: "End" });
  assert.equal(document.activeElement, tabs[4]);
  tabs[4].dispatch("keydown", { key: "ArrowRight" });
  assert.equal(document.activeElement, tabs[0]);
  tabs[0].dispatch("keydown", { key: "ArrowLeft" });
  assert.equal(document.activeElement, tabs[4]);
  tabs[4].dispatch("keydown", { key: "Home" });
  assert.equal(document.activeElement, tabs[0]);
  assert.equal(tabs[0].dispatch("keydown", { key: "Tab" }).event.defaultPrevented, false);
});

test("objective and inquiry links select their intended format without changing an existing draft", () => {
  const ui = setup();
  ui.message.value = "My original campaign requirements.";
  ui.budget.value = "350–700";
  ui.objectiveLink.dispatch("click");
  assert.equal(ui.panels[4].hidden, false);
  assert.equal(ui.tabs[4].getAttribute("aria-selected"), "true");
  ui.formatLink.dispatch("click");
  assert.equal(ui.formatField.value, "Image & Carousel Ads");
  assert.equal(ui.message.value, "My original campaign requirements.");
  assert.equal(ui.budget.value, "350–700");
  assert.match(ui.selectionStatus.textContent, /Image & Carousel Ads selected/);
  ui.placementLink.dispatch("click");
  assert.equal(ui.placement.value, "Short Videos");
  assert.equal(ui.formatField.value, "Image & Carousel Ads");
  assert.equal(ui.message.value, "My original campaign requirements.");
  assert.match(ui.selectionStatus.textContent, /Short Videos selected/);
});

test("example carousel changes frames, announces the position and wraps in either direction", () => {
  const ui = setup();
  assert.deepEqual(ui.slides.map((slide) => slide.hidden), [false, true]);
  ui.next.dispatch("click");
  assert.deepEqual(ui.slides.map((slide) => slide.hidden), [true, false]);
  assert.equal(ui.carouselStatus.textContent, "2 of 2");
  ui.next.dispatch("click");
  assert.equal(ui.carouselStatus.textContent, "1 of 2");
  ui.previous.dispatch("click");
  assert.equal(ui.carouselStatus.textContent, "2 of 2");
  const keyboard = ui.carousel.dispatch("keydown", { key: "ArrowRight" }).event;
  assert.equal(keyboard.defaultPrevented, true);
  assert.equal(ui.carouselStatus.textContent, "1 of 2");
});

test("mobile navigation dismisses with Escape, outside interaction, link selection and desktop resize", () => {
  const ui = setup();
  ui.toggle.dispatch("click");
  assert.equal(ui.toggle.getAttribute("aria-expanded"), "true");
  assert.equal(ui.links.classList.contains("is-open"), true);
  ui.document.dispatch("keydown", { key: "Escape" });
  assert.equal(ui.toggle.getAttribute("aria-expanded"), "false");
  assert.equal(ui.document.activeElement, ui.toggle);
  ui.toggle.dispatch("click");
  ui.document.dispatch("click", { target: new Element(ui.document) });
  assert.equal(ui.links.classList.contains("is-open"), false);
  ui.toggle.dispatch("click");
  ui.document.dispatch("focusin", { target: new Element(ui.document) });
  assert.equal(ui.links.classList.contains("is-open"), false);
  ui.toggle.dispatch("click");
  ui.navLink.dispatch("click");
  assert.equal(ui.links.classList.contains("is-open"), false);
  ui.toggle.dispatch("click");
  ui.window.innerWidth = 1000;
  ui.window.dispatch("resize");
  assert.equal(ui.toggle.getAttribute("aria-expanded"), "false");
});

test("budget approaches preserve custom amounts and draft and never invent a price", () => {
  const ui = setup();
  ui.message.value = "Keep this draft exactly as written.";
  ui.daily.dispatch("click");
  assert.equal(ui.budgetType.value, "Daily");
  assert.equal(ui.plan.value, "Daily budget");
  assert.equal(ui.planSummary.hidden, false);
  assert.equal(ui.budget.value, "");
  ui.budget.value = "425";
  ui.total.dispatch("click");
  assert.equal(ui.plan.value, "Total budget");
  assert.equal(ui.budget.value, "425");
  ui.reserved.dispatch("click");
  assert.equal(ui.plan.value, "Reserved ads");
  assert.equal(ui.planLabel.textContent, "Reserved ads · Custom quote");
  assert.equal(ui.budget.value, "425");
  ui.clearPlan.dispatch("click");
  assert.equal(ui.budgetType.value, "");
  assert.equal(ui.plan.value, "");
  assert.equal(ui.planSummary.hidden, true);
  assert.equal(ui.budget.value, "425");
  assert.equal(ui.message.value, "Keep this draft exactly as written.");
  assert.equal(ui.document.activeElement, ui.budgetType);
});

test("manual budget choices update the summary without inventing a budget", () => {
  const ui = setup();
  ui.budgetType.value = "Total campaign";
  ui.budgetType.dispatch("change");
  assert.equal(ui.plan.value, "Total budget");
  assert.equal(ui.planLabel.textContent, "Total budget · USD");
  assert.equal(ui.budget.value, "");
  ui.budgetType.value = "";
  ui.budgetType.dispatch("change");
  assert.equal(ui.planSummary.hidden, true);
  assert.equal(ui.plan.value, "");
});

test("campaign dates reject reversed ranges, accept same-day and reset constraints", async () => {
  const ui = setup({ enhanceForm: true });
  ui.startDate.value = "2027-01-15";
  ui.startDate.dispatch("input");
  assert.equal(ui.endDate.min, "2027-01-15");
  ui.endDate.value = "2027-01-14";
  ui.endDate.dispatch("input");
  assert.match(ui.endDate.validationMessage, /on or after/);
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.requests.length, 0);
  ui.endDate.value = "2027-01-15";
  ui.endDate.dispatch("input");
  assert.equal(ui.endDate.validationMessage, "");
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.form.resetCount, 1);
  assert.equal(ui.endDate.min, "");
  assert.equal(ui.endDate.validationMessage, "");
});

test("successful inquiry sends JSON to the managed API and resets only after receipt", async () => {
  const ui = setup({ enhanceForm: true });
  ui.message.value = "Please discuss my launch campaign.";
  ui.formatLink.dispatch("click");
  ui.placementLink.dispatch("click");
  ui.total.dispatch("click");
  ui.budget.value = "599";
  ui.startDate.value = "2027-01-15";
  ui.endDate.value = "2027-01-20";
  const submitted = ui.form.dispatch("submit");
  assert.equal(submitted.event.defaultPrevented, true);
  assert.equal(ui.submitButton.disabled, true);
  await submitted.completed;
  assert.equal(ui.requests.length, 1);
  const [url, request] = ui.requests[0];
  assert.equal(url, endpoint);
  assert.equal(request.method, "POST");
  assert.equal(request.credentials, "omit");
  assert.equal(request.headers.Accept, "application/json");
  assert.equal(request.headers["Content-Type"], "application/json");
  const payload = JSON.parse(request.body);
  assert.deepEqual(payload, {
    company: "A real business", name: "Test person", email: "test@example.test", phone: "",
    budget: "599", message: "Please discuss my launch campaign.", advertising_format: "Image & Carousel Ads",
    selected_plan: "Total budget", ad_placement: "Short Videos", budget_type: "Total campaign",
    campaign_start: "2027-01-15", campaign_end: "2027-01-20", website: "",
  });
  assert.equal(ui.form.resetCount, 1);
  assert.equal(ui.planSummary.hidden, true);
  assert.equal(ui.plan.value, "");
  assert.equal(ui.formatField.value, "");
  assert.equal(ui.placement.value, "");
  assert.equal(ui.budgetType.value, "");
  assert.equal(ui.formStatus.className, "form-status success");
  assert.match(ui.formStatus.textContent, /has been received/);
  assert.equal(ui.submitButton.disabled, false);
  assert.equal(ui.submitButton.textContent, "Submit Advertising Inquiry");
});

test("server errors retain the inquiry and selection while restoring a usable submit button", async () => {
  const ui = setup({ enhanceForm: true, fetchImpl: async () => ({ ok: false, json: async () => ({ error: { message: "Please use a valid business email." } }) }) });
  ui.message.value = "Do not discard this message.";
  ui.daily.dispatch("click");
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.form.resetCount, 0);
  assert.equal(ui.message.value, "Do not discard this message.");
  assert.equal(ui.plan.value, "Daily budget");
  assert.equal(ui.planSummary.hidden, false);
  assert.equal(ui.formStatus.className, "form-status error");
  assert.equal(ui.formStatus.textContent, "Please use a valid business email.");
  assert.equal(ui.submitButton.disabled, false);
});

test("unconfirmed receipts and malformed responses never report success or clear the draft", async () => {
  for (const response of [
    { ok: true, json: async () => ({ ok: true }) },
    { ok: true, json: async () => ({ ok: true, data: { received: false } }) },
    { ok: true, json: async () => ({ ok: false, data: { received: true } }) },
    { ok: false, json: async () => ({ ok: true, data: { received: true } }) },
    { ok: true, json: async () => { throw new SyntaxError("Invalid JSON"); } },
  ]) {
    const ui = setup({ enhanceForm: true, fetchImpl: async () => response });
    ui.message.value = "Preserve this.";
    await ui.form.dispatch("submit").completed;
    assert.equal(ui.form.resetCount, 0);
    assert.equal(ui.message.value, "Preserve this.");
    assert.equal(ui.formStatus.className, "form-status error");
    assert.equal(ui.submitButton.disabled, false);
  }
});

test("honeypot field is mapped to website for server-side spam handling", async () => {
  const ui = setup({ enhanceForm: true, fetchImpl: async () => ({ ok: false, json: async () => ({ error: { message: "Rejected" } }) }) });
  ui.trap.value = "spam";
  await ui.form.dispatch("submit").completed;
  const payload = JSON.parse(ui.requests[0][1].body);
  assert.equal(payload.website, "spam");
  assert.equal(Object.hasOwn(payload, "_gotcha"), false);
  assert.equal(ui.form.resetCount, 0);
});

test("network failures preserve the draft and allow a retry", async () => {
  let attempts = 0;
  const ui = setup({ enhanceForm: true, fetchImpl: async () => {
    if (++attempts === 1) throw new Error("Connection unavailable.");
    return accepted();
  } });
  ui.message.value = "A message worth keeping.";
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.message.value, "A message worth keeping.");
  assert.equal(ui.formStatus.textContent, "Connection unavailable.");
  assert.equal(ui.formStatus.className, "form-status error");
  assert.equal(ui.submitButton.disabled, false);
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.requests.length, 2);
  assert.equal(ui.form.resetCount, 1);
});

test("a pending request blocks duplicate submission and invalid fields block any request", async () => {
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  const ui = setup({ enhanceForm: true, fetchImpl: () => waiting });
  const first = ui.form.dispatch("submit");
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.form.resetCount, 0);
  release(accepted());
  await first.completed;
  ui.form.valid = false;
  await ui.form.dispatch("submit").completed;
  assert.equal(ui.requests.length, 1);
});

test("unsupported JSON submission never falls back to an incompatible native POST", async () => {
  const ui = setup({ enhanceForm: true, networkAvailable: false });
  ui.message.value = "Keep this draft.";
  const submitted = ui.form.dispatch("submit");
  await submitted.completed;
  assert.equal(submitted.event.defaultPrevented, true);
  assert.equal(ui.requests.length, 0);
  assert.equal(ui.form.resetCount, 0);
  assert.equal(ui.message.value, "Keep this draft.");
  assert.equal(ui.formStatus.className, "form-status error");
  assert.equal(ui.submitButton.disabled, false);
});

test("actual HTML exposes the managed endpoint and new campaign fields", () => {
  assert.match(markup, /<form\b[^>]*id="business-form"[^>]*action="([^"]+)"/);
  assert.equal(markup.match(/<form\b[^>]*id="business-form"[^>]*action="([^"]+)"/)[1], endpoint);
  for (const [id, name] of [["ad-placement", "ad_placement"], ["budget-type", "budget_type"], ["campaign-start", "campaign_start"], ["campaign-end", "campaign_end"]]) {
    assert.ok(markup.includes('id="' + id + '" name="' + name + '"'), "missing field " + id);
  }
  for (const choice of ["Daily", "Total campaign", "Custom quote"]) assert.ok(markup.includes('data-budget-type="' + choice + '"'));
  assert.ok(markup.includes('name="_gotcha"'));
  assert.ok(!markup.includes("formspree.io"));
});
