import { createGrokMemoryToolkit } from "../src/index.js";

const toolkit = createGrokMemoryToolkit({
  entityId: process.env.ALETHEIA_ENTITY_ID || "shared-user"
});

const memories = await toolkit.runToolCall({
  name: "aletheia_recall",
  arguments: {
    query: "What long-term context should Grok know about this user?",
    limit: 3
  }
});

console.log(JSON.stringify(memories, null, 2));

