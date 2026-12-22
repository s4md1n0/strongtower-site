const demo = document.querySelector("#quote-to-order");
const discount = demo.querySelector("#quote-discount");
const reset = demo.querySelector("#quote-reset");
const request = demo.querySelector("#quote-request");
const approve = demo.querySelector("#quote-approve");
const accept = demo.querySelector("#quote-accept");
const status = demo.querySelector("#quote-status");
const quoteState = demo.querySelector("#quote-state");
const quoteSavings = demo.querySelector("#quote-savings");
const quoteTotal = demo.querySelector("#quote-total");
const approvalTitle = demo.querySelector("#approval-title");
const approvalRoute = demo.querySelector("#approval-route");
const approvalState = demo.querySelector("#approval-state");
const approvalEmpty = demo.querySelector("#approval-empty");
const approvalRecord = demo.querySelector("#approval-record");
const approvalDiscount = demo.querySelector("#approval-discount");
const approvalTotal = demo.querySelector("#approval-total");
const approvalReceipt = demo.querySelector("#approval-receipt");
const erpTitle = demo.querySelector("#erp-order-title");
const erpState = demo.querySelector("#erp-state");
const erpEmpty = demo.querySelector("#erp-empty");
const erpRecord = demo.querySelector("#erp-record");
const erpSavings = demo.querySelector("#erp-savings");
const erpTotal = demo.querySelector("#erp-total");
const steps = [...demo.querySelector("#quote-progress").children];

const subtotal = Number(demo.dataset.subtotal);
const approvalLimit = Number(demo.dataset.approvalLimit);
const initialDiscount = discount.value;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

let stage = "draft";

function render() {
  const rate = Number(discount.value);
  const requiresApproval = rate > approvalLimit;
  const draft = stage === "draft";
  const pending = stage === "pending";
  const booked = stage === "booked";
  const hasApproval = requiresApproval && !draft;
  const savings = Math.round(subtotal * rate / 100);
  const savingsText = `−${currency.format(savings / 100)} (${rate}%)`;
  const totalText = currency.format((subtotal - savings) / 100);
  const view = {
    draft: {
      label: "Draft",
      message: requiresApproval
        ? `The ${rate}% discount needs approval. Send Q-1043 to the Sales Managers queue in Salesforce.`
        : `The ${rate}% discount is within the sales rep’s limit. Record customer acceptance to send the order to the ERP.`,
      step: requiresApproval ? 0 : 2,
    },
    pending: {
      label: "Pending approval",
      message: "Salesforce routed Q-1043 to the Sales Managers queue. Review the request in the Approval queue panel.",
      step: 1,
    },
    approved: {
      label: "Approved",
      message: "The quote is ready for the customer. Record their acceptance to trigger the ERP integration.",
      step: 2,
    },
    booked: {
      label: "Accepted",
      message: "Customer acceptance recorded in Salesforce.",
      step: 4,
    },
  }[stage];

  discount.disabled = !draft;
  reset.disabled = draft && discount.value === initialDiscount;
  request.hidden = request.disabled = !draft || !requiresApproval;
  approve.hidden = approve.disabled = !pending;
  accept.hidden = accept.disabled = !(stage === "approved" || (draft && !requiresApproval));
  quoteState.textContent = view.label;
  quoteSavings.textContent = savingsText;
  quoteTotal.textContent = totalText;

  approvalRoute.textContent = requiresApproval ? "Sales manager reviews" : "Within discount limit";
  approvalState.textContent = pending ? "Needs review" : hasApproval ? "Approved" : requiresApproval ? "Empty" : "Not required";
  approvalEmpty.hidden = hasApproval;
  approvalEmpty.textContent = requiresApproval
    ? `Requests for discounts above ${approvalLimit}% appear in this queue.`
    : `Salesforce skips manager review because the discount is ${approvalLimit}% or less.`;
  approvalRecord.hidden = !hasApproval;
  approvalDiscount.textContent = `${rate}%`;
  approvalTotal.textContent = totalText;
  approvalReceipt.hidden = !hasApproval || pending;

  erpState.textContent = booked ? "Ready for fulfillment" : "Awaiting acceptance";
  erpEmpty.hidden = booked;
  erpRecord.hidden = !booked;
  erpSavings.textContent = savingsText;
  erpTotal.textContent = totalText;

  steps.forEach((step, index) => {
    const skipped = !requiresApproval && index === 1;
    const complete = index < view.step && !skipped;
    step.dataset.complete = String(complete);
    step.querySelector(".flow-mark").textContent = skipped ? "–" : complete ? "✓" : index + 1;
    if (index === view.step) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
  status.textContent = view.message;
}

discount.addEventListener("change", render);
request.addEventListener("click", () => {
  stage = "pending";
  render();
  approvalTitle.focus();
});
approve.addEventListener("click", () => {
  stage = "approved";
  render();
  accept.focus();
});
accept.addEventListener("click", () => {
  stage = "booked";
  render();
  erpTitle.focus();
});
reset.addEventListener("click", () => {
  stage = "draft";
  discount.value = initialDiscount;
  render();
  discount.focus();
});

render();
