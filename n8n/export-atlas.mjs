import { workflowCode } from "./atlas-support.mjs";

const trigger = "Atlas demo webhook";
const processTurn = "Look up orders and simulate Salesforce";
const workflow = {
  name: "Atlas Industries support demo",
  nodes: [
    {
      id: "0f1e4127-10c4-4aea-ac3c-79ee80cb0881",
      name: trigger,
      type: "n8n-nodes-base.webhook",
      typeVersion: 2,
      position: [0, 0],
      webhookId: "68a89e55-b52d-42a7-81cf-7696cb69d39d",
      parameters: {
        httpMethod: "POST", path: "atlas-support-demo", authentication: "headerAuth",
        responseMode: "lastNode", responseData: "firstEntryJson", options: {},
      },
    },
    {
      id: "9bd49f38-7dd4-4a57-9b6b-dfc458688ebb",
      name: processTurn,
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [280, 0],
      parameters: { jsCode: workflowCode.trim() },
    },
  ],
  connections: { [trigger]: { main: [[{ node: processTurn, type: "main", index: 0 }]] } },
  settings: {
    executionOrder: "v1", saveDataErrorExecution: "none",
    saveDataSuccessExecution: "none", saveManualExecutions: false,
    saveExecutionProgress: false,
  },
};

process.stdout.write(JSON.stringify(workflow, null, 2) + "\n");
