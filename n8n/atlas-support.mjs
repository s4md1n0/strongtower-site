const orders = {
  "AT-1042": { id: "AT-1042", item: "Pressure sensor", quantity: 10, status: "In transit", delivery: "Expected in two business days" },
  "AT-1038": { id: "AT-1038", item: "Flow meter", quantity: 6, status: "Delivered", delivery: "Delivered yesterday" },
};

export function runAtlasSupport({ action, message, interpretation, state, nextCaseId }) {
  const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const count = /(?:\d{1,3}|zero|one|two|three|four|five|six|seven|eight|nine|ten)/.source;
  const quantity = value => value === undefined ? undefined : /^\d+$/.test(value) ? Number(value) : numberWords.indexOf(value.toLowerCase());
  const orderId = message.match(/\bAT[-\s]?(\d{4})\b/i)?.[1];
  const requestedId = orderId ? `AT-${orderId}` : interpretation?.orderId;
  const order = orders[requestedId || state.orderId];
  const context = order?.id === state.orderId ? state : {
    orderId: order?.id,
    ...(state.awaiting === "order" ? { awaiting: "order", received: state.received, reportedMissing: state.reportedMissing } : {}),
  };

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
      message: `Case ${supportCase.id} is open. The simulated support team can see the order and shipment details.`,
      order, supportCase, state: { orderId: order.id, supportCase },
    };
  }
  if (action === "cancel") {
    return { message: "The draft was discarded. You can check another order or report an issue.", order, state: { orderId: order?.id } };
  }

  if (requestedId && !order) {
    return { message: `I couldn’t find ${requestedId}. Could you try AT-1042 or AT-1038?`, order: orders[state.orderId], draft: state.draft, supportCase: state.supportCase, state };
  }

  const receivedText = message.match(new RegExp(`\\b(?:received|got|counted|arrived with|box (?:for AT[-\\s]?\\d{4} )?(?:had|held|contained))\\s+(?:only\\s+)?(${count})\\b`, "i"))?.[1]
    ?? message.match(new RegExp(`\\bonly\\s+(${count})(?:\\s+(?:units?|items?|sensors?|meters?))?\\s+arrived\\b`, "i"))?.[1]
    ?? message.match(new RegExp(`^\\s*(${count})(?:\\s+(?:units?|items?))?\\s*[.!]?$`, "i"))?.[1];
  const missingText = message.match(new RegExp(`\\b(${count})\\s+(?:(?:units?|items?|sensors?|meters?)\\s+)?(?:are\\s+|were\\s+)?missing\\b`, "i"))?.[1]
    ?? message.match(new RegExp(`\\bmissing\\s+(${count})\\b`, "i"))?.[1];
  const reportedMissing = quantity(missingText) ?? context.reportedMissing;
  const received = quantity(receivedText) ?? interpretation?.received ?? context.received
    ?? (order && reportedMissing !== undefined ? order.quantity - reportedMissing : undefined);
  const hasQuantity = Number.isInteger(received);
  const asksForStatus = /\b(?:status|where|when|track(?:ing)?|shipped|delivery|arrive|look up|delivered)\b/i.test(message);
  const isStatus = asksForStatus || interpretation?.intent === "status";
  const isShortage = /\b(?:missing|shortage|short shipment|short shipped|fewer|incomplete|received only|only received|packing slip)\b/i.test(message)
    || interpretation?.intent === "shortage"
    || (context.awaiting === "order" && Boolean(requestedId) && !asksForStatus)
    || (context.awaiting === "received" && hasQuantity)
    || (order && receivedText !== undefined && received < order.quantity && !isStatus);

  if (isShortage || (context.awaiting === "received" && !isStatus && !requestedId)) {
    if (!order) {
      return { message: "Which order was that? You can use AT-1042 or AT-1038.", state: { awaiting: "order", received, reportedMissing } };
    }
    if (!hasQuantity || received < 0 || received >= order.quantity) {
      const prompt = hasQuantity
        ? `I have ${order.quantity} units on ${order.id}. Could you double-check how many arrived?`
        : `I found ${order.id}. It has ${order.quantity} units of ${order.item}. How many arrived?`;
      return { message: prompt, order, state: { orderId: order.id, awaiting: "received" } };
    }
    const missing = order.quantity - received;
    const missingDescription = missing === 1 ? "1 unit is missing" : `${missing} units are missing`;
    const draft = {
      id: nextCaseId, orderId: order.id, item: order.item, ordered: order.quantity, received, missing,
      subject: `Short shipment on order ${order.id}`,
      description: `Customer received ${received} of ${order.quantity} units of ${order.item}. ${missingDescription}.`,
    };
    return {
      message: `That leaves ${missing} ${missing === 1 ? "unit" : "units"} missing. I’ve drafted the case. Take a look before opening it.`,
      order, draft, state: { orderId: order.id, draft },
    };
  }

  if (order && (interpretation?.intent === "items" || /\b(?:what (?:was|is) in|what did i order|which (?:product|item)|how many (?:were ordered|did i order))\b/i.test(message))) {
    return { message: `${order.id} has ${order.quantity} units of ${order.item}.`, order, draft: context.draft, supportCase: context.supportCase, state: context };
  }

  if (order && (requestedId || isStatus)) {
    return {
      message: `Order ${order.id} is ${order.status.toLowerCase()}. ${order.delivery}.`,
      order, draft: context.draft, supportCase: context.supportCase, state: context,
    };
  }

  return {
    message: /^\s*(?:thanks|thank you|great|got it)[.! ]*$/i.test(message)
      ? "You’re welcome. Anything else about the order?"
      : order ? `I still have ${order.id} open. Are you asking about delivery or reporting something missing?` : "I can help track an order or report a shortage. Which sample order should I look up?",
    order,
    draft: state.draft, supportCase: state.supportCase, state,
  };
}

export const workflowCode = `
const orders = ${JSON.stringify(orders)};
${runAtlasSupport.toString()}
return [{ json: runAtlasSupport($input.first().json.body) }];
`;
