const orders = {
  "AT-1042": { id: "AT-1042", item: "Pressure sensor", quantity: 10, status: "In transit", delivery: "Expected in two business days" },
  "AT-1038": { id: "AT-1038", item: "Flow meter", quantity: 6, status: "Delivered", delivery: "Delivered yesterday" },
};

export function runAtlasSupport({ action, message, interpretation, state, nextCaseId }) {
  const orderId = message.match(/\bAT[-\s]?(\d{4})\b/i)?.[1];
  const requestedId = orderId ? `AT-${orderId}` : interpretation?.orderId;
  const order = orders[requestedId || state.orderId];
  const context = order?.id === state.orderId ? state : { orderId: order?.id };

  if (action === "confirm") {
    if (state.supportCase) {
      return {
        message: `Case ${state.supportCase.id} is already open in the simulator.`,
        order: orders[state.orderId], supportCase: state.supportCase, state,
      };
    }
    if (!state.draft || !order) {
      return { message: "Describe a missing-items issue before opening a case.", order, state };
    }
    const supportCase = { ...state.draft, status: "New", priority: "Normal" };
    return {
      message: `I opened case ${supportCase.id} in the Salesforce simulator. The support team would receive the order and shortage details shown below.`,
      order, supportCase, state: { orderId: order.id, supportCase },
    };
  }
  if (action === "cancel") {
    return { message: "The draft was discarded. You can check another order or report an issue.", order, state: { orderId: order?.id } };
  }

  if (requestedId && !order) {
    return { message: `I couldn’t find ${requestedId} in the sample data. Try AT-1042 or AT-1038.`, state };
  }

  const receivedText = message.match(/\b(?:received|got|counted|arrived with)\s+(?:only\s+)?(\d{1,3})\b/i)?.[1]
    ?? message.match(/^\s*(\d{1,3})(?:\s+units?)?\s*[.!]?$/i)?.[1];
  const received = receivedText === undefined ? interpretation?.received : Number(receivedText);
  const hasQuantity = Number.isInteger(received);
  const isShortage = /\b(?:missing|shortage|short shipment|short shipped|fewer|incomplete|received only|only received)\b/i.test(message)
    || interpretation?.intent === "shortage"
    || (context.awaiting === "received" && hasQuantity);
  const isStatus = /\b(?:status|where(?:’|'| i)?s|track(?:ing)?|shipped|delivery|arrive|look up)\b/i.test(message)
    || interpretation?.intent === "status";

  if (isShortage || (context.awaiting === "received" && !isStatus && !requestedId)) {
    if (!order) {
      return { message: "Which sample order had the shortage? Try “I received only 8 units on AT-1042.”", state };
    }
    if (!hasQuantity || received < 0 || received >= order.quantity) {
      const prompt = hasQuantity
        ? `That doesn’t indicate a shortage for an order of ${order.quantity} units. How many units actually arrived?`
        : `Order ${order.id} includes ${order.quantity} units of ${order.item}. How many did you receive?`;
      return { message: prompt, order, state: { orderId: order.id, awaiting: "received" } };
    }
    const missing = order.quantity - received;
    const draft = {
      id: nextCaseId, orderId: order.id, item: order.item, ordered: order.quantity, received, missing,
      subject: `Short shipment on order ${order.id}`,
      description: `Customer received ${received} of ${order.quantity} units of ${order.item}. ${missing} units are missing.`,
    };
    return {
      message: `I drafted a case for the ${missing} missing ${missing === 1 ? "unit" : "units"} of ${order.item}. Review the details and confirm to open it.`,
      order, draft, state: { orderId: order.id, draft },
    };
  }

  if (order && (requestedId || isStatus)) {
    return {
      message: `Order ${order.id} is ${order.status.toLowerCase()}. ${order.delivery}.`,
      order, draft: context.draft, supportCase: context.supportCase, state: context,
    };
  }

  return {
    message: "You can check a sample order or report missing items. Try “Where’s order AT-1042?”",
    draft: state.draft, supportCase: state.supportCase, state,
  };
}

export const workflowCode = `
const orders = ${JSON.stringify(orders)};
${runAtlasSupport.toString()}
return [{ json: runAtlasSupport($input.first().json.body) }];
`;
