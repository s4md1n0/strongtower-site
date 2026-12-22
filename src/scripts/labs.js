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
const suggestions = document.querySelector("#suggestions");
const suggestionButtons = [...suggestions.querySelectorAll("[data-message]")];
const lookupPrompts = suggestionButtons.map(button => [button.textContent, button.dataset.message]);
const workflowState = document.querySelector("#workflow-state");
const workflowTrigger = document.querySelector("#workflow-trigger");
const workflowResult = document.querySelector("#workflow-result");
const orderDetails = document.querySelector("#order");
const matchedOrder = document.querySelector("#workflow-order");
const draftRecord = document.querySelector("#case-draft");
const draftDetails = document.querySelector("#draft-details");
const records = document.querySelector("#case-record");
const caseEmpty = document.querySelector("#case-empty");
const caseDetails = document.querySelector("#case-details");
const description = document.querySelector("#case-description");
const reviewLink = document.querySelector("#review-link");
const salesforceTitle = document.querySelector("#salesforce-cases-title");
const caseNumber = document.querySelector("#case-number");
const caseState = document.querySelector("#case-state");
const caseSubject = document.querySelector("#case-subject");
const savedCaseDescription = document.querySelector("#saved-case-description");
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
  [input, send, reset, confirm, discard, ...suggestionButtons].forEach(control => { control.disabled = busy; });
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

function renderProgress(complete) {
  for (const [index, step] of steps.entries()) {
    step.dataset.complete = String(index < complete);
    if (index === complete) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
    step.querySelector(".flow-mark").textContent = index < complete ? "✓" : index + 1;
  }
}

function describeOutcome(action, { order, draft, supportCase, awaiting }) {
  if (action === "confirm" && supportCase) {
    return ["Case confirmed", `Returned case ${supportCase.id} with status ${supportCase.status} to the Salesforce simulation.`, 4];
  }
  if (action === "cancel") {
    return ["Draft discarded", "Cleared the draft. No case was added to Salesforce.", 1];
  }
  if (draft) {
    return ["Draft ready", `Compared ${draft.received} received with ${draft.ordered} ordered. The case draft records ${draft.missing} missing.`, 2];
  }
  if (awaiting === "received" && order) {
    return ["Waiting for quantity", `Matched ${order.id} with ${order.quantity} units ordered. Asked the customer to provide or verify the received quantity.`, 1];
  }
  if (awaiting === "order") {
    return ["Waiting for order", "Asked for an order number to match the shortage to a shipment.", 1];
  }
  if (order) {
    return ["Reply returned", `Returned a chat reply with ${order.id} in context.`, supportCase ? 4 : 1];
  }
  return ["Reply returned", "Returned a chat reply without a matched order.", 1];
}

function renderWorkflow(action, result) {
  if (!action) {
    workflowState.textContent = "Waiting for chat";
    workflowTrigger.textContent = "Receives the message or case confirmation from Atlas Support.";
    workflowResult.textContent = "Matches an order, checks reported quantities, and returns a reply or a case draft.";
    renderProgress(0);
    return;
  }

  workflowTrigger.textContent = {
    confirm: "Received the customer’s confirmation.",
    cancel: "Received the request to discard the draft.",
    message: "Received a customer chat message.",
  }[action];

  const [label, detail, step] = describeOutcome(action, result);
  workflowState.textContent = label;
  workflowResult.textContent = detail;
  renderProgress(step);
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

function renderSuggestions(order, draft, supportCase, awaiting) {
  suggestions.hidden = Boolean(draft || supportCase);
  if (suggestions.hidden) return;

  let prompts = lookupPrompts;
  if (order) {
    const sampleCount = order.quantity - 1;
    const shortagePrompt = awaiting === "received"
      ? [`Say ${sampleCount} units arrived`, `Only ${sampleCount} units arrived.`]
      : ["Report a shortage", `There are items missing from order ${order.id}.`];
    prompts = [shortagePrompt, lookupPrompts.find(([, message]) => !message.includes(order.id))];
  }

  suggestionButtons.forEach((button, index) => {
    const [label, message] = prompts[index];
    button.textContent = label;
    button.dataset.message = message;
  });
}

function renderRecords(order, draft, supportCase, awaiting) {
  renderSuggestions(order, draft, supportCase, awaiting);
  matchedOrder.hidden = !order;
  if (order) {
    showDetails(orderDetails, [["Order", order.id], ["Status", order.status], ["Delivery", order.delivery],
      ["Item", order.item], ["Quantity", order.quantity]]);
  }

  draftRecord.hidden = !draft;
  reviewLink.hidden = !draft;
  if (draft) {
    quantityFill.style.inlineSize = `${draft.received / draft.ordered * 100}%`;
    quantityLabel.textContent = `${draft.received} of ${draft.ordered} received · ${draft.missing} missing`;
    showDetails(draftDetails, [["Subject", draft.subject], ["Order", draft.orderId], ["Item", draft.item]]);
    description.textContent = draft.description;
  }

  if (supportCase) {
    caseEmpty.hidden = true;
    records.hidden = false;
    caseNumber.textContent = supportCase.id;
    caseState.textContent = supportCase.status;
    caseSubject.textContent = supportCase.subject;
    showDetails(caseDetails, [["Order", supportCase.orderId], ["Item", supportCase.item], ["Priority", supportCase.priority]]);
    savedCaseDescription.textContent = supportCase.description;
  }
}

function resetRecords() {
  renderRecords();
  renderWorkflow(null, {});
  records.hidden = true;
  caseEmpty.hidden = false;
}

function sampleTurn(action, message) {
  const result = runAtlasSupport({
    action, message, state: sampleState || {}, nextCaseId: `CS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
  });
  sampleState = result.state;
  mode.textContent = "Sample mode · local workflow";
  return { ...result, reply: result.message, awaiting: result.state.awaiting };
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
      resetRecords();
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
  const previousWorkflowState = workflowState.textContent;
  workflowState.textContent = "Processing";
  try {
    const result = await requestTurn(action, message);
    append(result.reply, "atlas");
    renderRecords(result.order, result.draft, result.supportCase, result.awaiting);
    renderWorkflow(action, result);
    status.textContent = result.draft ? "Case draft ready for review." : "";
    if (action === "confirm" && result.supportCase) salesforceTitle.focus();
  } catch (error) {
    append(error.message, "error");
    status.textContent = "";
    if (workflowState.textContent === "Processing") workflowState.textContent = previousWorkflowState;
  } finally {
    busy = false;
    controls();
    if (action === "message" || (action === "cancel" && draftRecord.hidden)) input.focus({ preventScroll: true });
    else if (!draftRecord.hidden) (action === "confirm" ? confirm : discard).focus({ preventScroll: true });
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  turn("message", message);
});

for (const button of suggestionButtons) {
  button.addEventListener("click", () => turn("message", button.dataset.message));
}

confirm.addEventListener("click", () => turn("confirm", "", "Confirm and create the case"));
discard.addEventListener("click", () => turn("cancel", "", "Discard the draft"));
reset.addEventListener("click", () => {
  token = undefined;
  sampleState = undefined;
  mode.textContent = initialMode;
  log.replaceChildren(greeting.cloneNode(true));
  resetRecords();
  status.textContent = "";
  input.value = "";
  input.focus();
});

controls();
