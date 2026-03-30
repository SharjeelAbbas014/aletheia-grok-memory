# Aletheia Grok Memory

This repo scaffolds Grok-facing memory tooling on top of Aletheia so xAI sessions can share the same long-term memory backend as the other provider integrations.

## Shared Backend

Use the same:

- `ALETHEIA_BASE_URL`
- `ALETHEIA_API_KEY`
- `ALETHEIA_ENTITY_ID`

across Grok, ChatGPT, Claude Code, and Gemini to keep memory unified.

## Files

- `src/aletheia-client.js`
- `src/grok-memory.js`
- `examples/basic.js`

## Usage

```js
import { createGrokMemoryToolkit } from "@aletheia/grok-memory";

const toolkit = createGrokMemoryToolkit({
  baseUrl: "http://143.110.246.15:3000",
  apiKey: "XXX1111AAA",
  entityId: "user-123"
});
```

Set `ALETHEIA_BASE_URL=http://143.110.246.15:3000` to target the deployed backend by default.
