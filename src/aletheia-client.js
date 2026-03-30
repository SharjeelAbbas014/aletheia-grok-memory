const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_TEST_API_KEY = "XXX1111AAA";

export class AletheiaMemoryError extends Error {
  constructor(message) {
    super(message);
    this.name = "AletheiaMemoryError";
  }
}

export class AletheiaMemoryHttpError extends AletheiaMemoryError {
  constructor(statusCode, body, url) {
    super(`Aletheia request failed with HTTP ${statusCode} for ${url}: ${body}`);
    this.name = "AletheiaMemoryHttpError";
    this.statusCode = statusCode;
    this.body = body;
    this.url = url;
  }
}

function normalizeBaseUrl(baseUrl) {
  return String(baseUrl || "http://143.110.246.15:3000").replace(/\/+$/, "");
}

function randomId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replaceAll("-", "");
  }
  return `${Date.now()}${Math.random().toString(16).slice(2, 10)}`;
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export class AletheiaMemoryClient {
  constructor({
    baseUrl = process.env.ALETHEIA_BASE_URL,
    apiKey = process.env.ALETHEIA_API_KEY || DEFAULT_TEST_API_KEY,
    entityId = process.env.ALETHEIA_ENTITY_ID || null,
    timeoutMs = DEFAULT_TIMEOUT_MS
  } = {}) {
    this.baseUrl = normalizeBaseUrl(baseUrl);
    this.apiKey = apiKey;
    this.entityId = entityId;
    this.timeoutMs = timeoutMs;
  }

  async remember({
    entityId,
    memoryId,
    text,
    timestamp,
    relations = [],
    kind = null,
    enableSemanticDedup = null,
    enableConsolidation = null,
    source = "openai"
  }) {
    const resolvedEntityId = entityId || this.entityId;
    if (!resolvedEntityId) {
      throw new AletheiaMemoryError("remember requires entityId or ALETHEIA_ENTITY_ID.");
    }
    if (!text) {
      throw new AletheiaMemoryError("remember requires text.");
    }
    return this.request("/ingest", {
      method: "POST",
      body: {
        entity_id: resolvedEntityId,
        memory_id: memoryId || `${resolvedEntityId}::${source}::${randomId()}`,
        timestamp: timestamp || Date.now(),
        textual_content: text,
        relations,
        kind,
        enable_semantic_dedup: enableSemanticDedup,
        enable_consolidation: enableConsolidation
      }
    });
  }

  async recall({
    query,
    entityId,
    limit = 5,
    enableNeuralRerank = true
  }) {
    if (!query) {
      throw new AletheiaMemoryError("recall requires query.");
    }
    return this.request("/query/semantic", {
      method: "POST",
      body: {
        textual_query: query,
        limit,
        entity_id: entityId || this.entityId || null,
        enable_neural_rerank: enableNeuralRerank
      }
    });
  }

  async recent() {
    return this.request("/query/temporal");
  }

  async request(pathname, { method = "GET", body = null } = {}) {
    const url = `${this.baseUrl}${pathname}`;
    const headers = {
      accept: "application/json"
    };
    if (body !== null) {
      headers["content-type"] = "application/json";
    }
    if (this.apiKey) {
      headers["x-api-key"] = this.apiKey;
      headers.authorization = `Bearer ${this.apiKey}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body === null ? undefined : JSON.stringify(body),
        signal: controller.signal
      });
      const parsed = await parseResponse(response);
      if (!response.ok) {
        throw new AletheiaMemoryHttpError(
          response.status,
          typeof parsed === "string" ? parsed : JSON.stringify(parsed),
          url
        );
      }
      return parsed;
    } finally {
      clearTimeout(timeout);
    }
  }
}
