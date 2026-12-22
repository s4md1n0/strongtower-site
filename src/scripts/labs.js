import { runAtlasSupport } from "../../n8n/atlas-support.mjs";

const form = document.querySelector("#chat-form");
const input = document.querySelector("#message");
const send = document.querySelector("#send");
const log = document.querySelector("#chat-log");
const status = document.querySelector("#status");
const mode = document.querySelector("#mode");
const reset = document.querySelector("#reset");
const confirm = document.querySelector("#confirm");
const discard = document.querySelector("#discard");
const suggestions = [...document.querySelectorAll("[data-message]")];
const orderDetails = document.querySelector("#order");
const orderEmpty = document.querySelector("#order-empty");
const records = document.querySelector("#case-record");
const caseEmpty = document.querySelector("#case-empty");
const caseDetails = document.querySelector("#case-details");
const description = document.querySelector("#case-description");
const caseActions = document.querySelector("#case-actions");
const reviewLink = document.querySelector("#review-link");
const caseState = document.querySelector("#case-state");
const quantityFill = document.querySelector("#quantity-fill");
const quantityLabel = document.querySelector("#quantity-label");
const steps = [...document.querySelectorAll("[data-step]")];
const greeting = log.firstElementChild.cloneNode(true);
const isPreview = location.hostname.endsWith(".vercel.app") || ["localhost", "127.0.0.1"].includes(location.hostname);
const useSample = isPreview && new URLSearchParams(location.search).get("sample") === "1";
const initialMode = useSample ? "Sample mode · local workflow" : "Demo workspace";
mode.textContent = initialMode;
let token;
let sampleState;
let busy = false;

function controls() {
  [input, send, reset, confirm, discard, ...suggestions].forEach(control => { control.disabled = busy; });
}

function append(text, speaker) {
  const entry = document.createElement("div");
  entry.className = "labs-turn";
  entry.dataset.speaker = speaker;
  const label = document.createElement("span");
  label.className = "labs-speaker";
  label.textContent = { you: "You", atlas: "Atlas", error: "Demo status" }[speaker];
  const message = document.createElement("p");
  message.textContent = text;
  entry.append(label, message);
  log.append(entry);
  log.scrollTop = log.scrollHeight;
}

function renderProgress(order, draft, supportCase) {
  const complete = supportCase ? 3 : draft ? 2 : order ? 1 : 0;
  for (const [index, step] of steps.entries()) {
    step.dataset.complete = String(index < complete);
    step.toggleAttribute("data-active", index === complete);
    if (index === complete) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  }
}

function showDetails(target, entries) {
  target.replaceChildren(...entries.map(([name, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = name;
    detail.textContent = value;
    row.append(term, detail);
    return row;
  }));
}

function renderRecords(order, draft, supportCase) {
  renderProgress(order, draft, supportCase);
  if (order) {
    orderEmpty.hidden = true;
    orderDetails.hidden = false;
    showDetails(orderDetails, [["Order", order.id], ["Status", order.status], ["Delivery", order.delivery],
      ["Item", order.item], ["Quantity", order.quantity]]);
  } else {
    orderEmpty.hidden = false;
    orderDetails.hidden = true;
  }

  const record = supportCase || draft;
  records.hidden = !record;
  caseEmpty.hidden = Boolean(record);
  caseActions.hidden = !draft;
  reviewLink.hidden = !draft;
  if (!record) return;
  caseState.textContent = supportCase ? `Open · ${supportCase.id}` : "Draft · awaiting confirmation";
  caseState.dataset.open = String(Boolean(supportCase));
  quantityFill.style.inlineSize = `${record.received / record.ordered * 100}%`;
  quantityLabel.textContent = `${record.received} of ${record.ordered} received · ${record.missing} missing`;
  showDetails(caseDetails, [["Order", record.orderId], ["Item", record.item],
    ...(supportCase ? [["Priority", record.priority]] : [])]);
  description.textContent = record.description;
}

function sampleTurn(action, message) {
  const result = runAtlasSupport({
    action, message, state: sampleState || {}, nextCaseId: `CS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
  });
  sampleState = result.state;
  mode.textContent = "Sample mode · local workflow";
  return { ...result, reply: result.message };
}

async function requestTurn(action, message) {
  if (useSample || sampleState) return sampleTurn(action, message);
  const response = await fetch("/api/atlas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, message, token }),
  }).catch(() => null);
  const result = await response?.json().catch(() => ({}));
  if (isPreview && !token && (!response || [404, 502, 503, 504].includes(response.status))) return sampleTurn(action, message);
  if (!response?.ok) {
    if (result?.reset) {
      token = undefined;
      renderRecords();
    }
    throw new Error(result?.error || "The demo is temporarily unavailable.");
  }
  if (typeof result.reply !== "string" || !result.token) throw new Error("The demo is temporarily unavailable.");
  token = result.token;
  mode.textContent = result.interpretedByAI || mode.textContent === "AI assistant · n8n" ? "AI assistant · n8n" : "n8n workflow";
  return result;
}

async function turn(action, message, label) {
  if (busy) return;
  busy = true;
  controls();
  append(label || message, "you");
  status.textContent = "Working on your request…";
  try {
    const result = await requestTurn(action, message);
    append(result.reply, "atlas");
    renderRecords(result.order, result.draft, result.supportCase);
    status.textContent = result.draft ? "Case draft ready for review." : "";
  } catch (error) {
    append(error.message, "error");
    status.textContent = "";
  } finally {
    busy = false;
    controls();
    if (action === "message") input.focus({ preventScroll: true });
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  turn("message", message);
});

for (const button of suggestions) {
  button.addEventListener("click", () => turn("message", button.dataset.message));
}

confirm.addEventListener("click", () => turn("confirm", "", "Open the simulated case"));
discard.addEventListener("click", () => turn("cancel", "", "Discard the draft"));
reset.addEventListener("click", () => {
  token = undefined;
  sampleState = undefined;
  mode.textContent = initialMode;
  log.replaceChildren(greeting.cloneNode(true));
  renderRecords();
  status.textContent = "";
  input.value = "";
  input.focus();
});

controls();
