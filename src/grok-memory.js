import { AletheiaMemoryClient, AletheiaMemoryError } from "./aletheia-client.js";

export const GROK_MEMORY_TOOLS = [
  {
    name: "aletheia_recall",
    description: "Recall relevant long-term context from Aletheia.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
        entityId: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 20 }
      },
      required: ["query"]
    }
  },
  {
    name: "aletheia_remember",
    description: "Store durable knowledge, decisions, or preferences into Aletheia.",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string" },
        entityId: { type: "string" },
        kind: { type: "string" },
        memoryId: { type: "string" },
        timestamp: { type: "integer" }
      },
      required: ["text"]
    }
  }
];

function parseArgs(raw) {
  if (raw == null) {
    return {};
  }
  if (typeof raw === "string") {
    return JSON.parse(raw);
  }
  return raw;
}

export function buildGrokMemoryInstructions({ entityId } = {}) {
  const lines = [
    "Use Aletheia shared memory to recover relevant user and project context.",
    "Recall before answering when prior facts or decisions matter.",
    "Remember durable information after the interaction if it is likely to be useful later."
  ];
  if (entityId) {
    lines.push(`Default entityId: ${entityId}.`);
  }
  return lines.join(" ");
}

export async function executeGrokMemoryToolCall(toolCall, { client } = {}) {
  const memoryClient = client || new AletheiaMemoryClient();
  const name = toolCall?.name;
  const input = parseArgs(toolCall?.arguments || toolCall?.args);

  switch (name) {
    case "aletheia_recall":
      return memoryClient.recall({
        query: input.query,
        entityId: input.entityId,
        limit: input.limit
      });
    case "aletheia_remember":
      return memoryClient.remember({
        entityId: input.entityId,
        memoryId: input.memoryId,
        text: input.text,
        timestamp: input.timestamp,
        kind: input.kind,
        source: "grok"
      });
    default:
      throw new AletheiaMemoryError(`Unknown Grok memory tool: ${name}`);
  }
}

export function createGrokMemoryToolkit(options = {}) {
  const client = options.client || new AletheiaMemoryClient(options);
  return {
    client,
    instructions: buildGrokMemoryInstructions({
      entityId: options.entityId || client.entityId
    }),
    tools: GROK_MEMORY_TOOLS,
    async runToolCall(toolCall) {
      return executeGrokMemoryToolCall(toolCall, { client });
    }
  };
}

