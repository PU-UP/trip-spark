export type MinimaxChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type MinimaxChatOptions = {
  model?: string;
  temperature?: number;
  maxCompletionTokens?: number;
  /** MiniMax-M3：关闭 thinking 可加快结构化 JSON 输出 */
  thinkingDisabled?: boolean;
  responseFormat?: {
    type: "json_schema";
    json_schema: {
      name: string;
      schema: Record<string, unknown>;
    };
  };
};

function getMinimaxConfig() {
  const apiKey = process.env.MINIMAX_API_KEY;
  const baseUrl = (process.env.MINIMAX_BASE_URL ?? "https://api.minimaxi.com/v1").replace(/\/$/, "");
  const model = process.env.MINIMAX_MODEL ?? "MiniMax-M3";
  return { apiKey, baseUrl, model };
}

export function isMinimaxConfigured(): boolean {
  return Boolean(getMinimaxConfig().apiKey);
}

export async function minimaxChatCompletion(
  messages: MinimaxChatMessage[],
  options: MinimaxChatOptions = {},
): Promise<string | null> {
  const { apiKey, baseUrl, model } = getMinimaxConfig();
  if (!apiKey) return null;

  const body: Record<string, unknown> = {
    model: options.model ?? model,
    messages,
    temperature: options.temperature ?? 0.3,
    max_completion_tokens: options.maxCompletionTokens ?? 4096,
  };

  if (options.thinkingDisabled) {
    body.thinking = { type: "disabled" };
  }

  if (options.responseFormat) {
    body.response_format = options.responseFormat;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`MiniMax API ${res.status}: ${errText.slice(0, 500)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return data.choices?.[0]?.message?.content?.trim() ?? null;
  } finally {
    clearTimeout(timeout);
  }
}

function extractFirstJsonObject(text: string): string {
  const start = text.indexOf("{");
  if (start < 0) throw new Error("No JSON object found in LLM output");

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }

  throw new Error("Unbalanced JSON object in LLM output");
}

export function parseJsonFromLlm(text: string): unknown {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence ? fence[1].trim() : trimmed;
  return JSON.parse(extractFirstJsonObject(raw));
}
