const form = document.querySelector("#chat-form");
const input = document.querySelector("#message");
const send = document.querySelector("#send");
const log = document.querySelector("#chat-log");
const status = document.querySelector("#status");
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
const greeting = log.firstElementChild.cloneNode(true);
let token;
let busy = false;

function controls() {
  [input, send, reset, confirm, discard, ...suggestions].forEach(control => { control.disabled = busy; });
}

function append(text, speaker) {
  const bubble = document.createElement("p");
  bubble.className = "labs-bubble";
  bubble.dataset.speaker = speaker;
  const label = document.createElement("span");
  label.className = "labs-speaker";
  label.textContent = speaker === "you" ? "You: " : "Atlas: ";
  bubble.append(label, document.createTextNode(text));
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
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
  if (!record) return;
  showDetails(caseDetails, [["Case", record.id], ["Status", record.status || "Draft"], ["Order", record.orderId],
    ["Item", record.item], ["Ordered", record.ordered], ["Received", record.received], ["Missing", record.missing],
    ...(supportCase ? [["Priority", record.priority]] : [])]);
  description.textContent = record.description;
}

async function turn(action, message, label) {
  if (busy) return;
  busy = true;
  controls();
  append(label || message, "you");
  status.textContent = "Running the n8n workflow…";
  try {
    const response = await fetch("/api/atlas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, message, token }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (result.reset) {
        token = undefined;
        renderRecords();
      }
      throw new Error(result.error || "The demo is temporarily unavailable.");
    }
    if (typeof result.reply !== "string" || !result.token) throw new Error("The demo is temporarily unavailable.");
    token = result.token;
    append(result.reply, "atlas");
    renderRecords(result.order, result.draft, result.supportCase);
    status.textContent = result.interpretedByAI ? "AI interpreted the request. n8n ran the workflow." : "";
  } catch (error) {
    append(error.message, "error");
    status.textContent = "";
  } finally {
    busy = false;
    controls();
    if (action === "message") input.focus();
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
  log.replaceChildren(greeting.cloneNode(true));
  renderRecords();
  status.textContent = "";
  input.value = "";
  input.focus();
});

controls();
