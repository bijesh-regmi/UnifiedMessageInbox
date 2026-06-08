import { HttpError } from "../http.js";

const OPENAI_COMPATIBLE_DEFAULTS = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini"
  },
  chatgpt: {
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini"
  },
  mistral: {
    baseUrl: "https://api.mistral.ai/v1",
    model: "mistral-large-latest"
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat"
  },
  kimi: {
    baseUrl: "https://api.moonshot.ai/v1",
    model: "kimi-k2.6"
  },
  moonshot: {
    baseUrl: "https://api.moonshot.ai/v1",
    model: "kimi-k2.6"
  },
  compatible: {
    baseUrl: "",
    model: ""
  }
};

const GEMINI_DEFAULTS = {
  baseUrl: "https://generativelanguage.googleapis.com/v1beta",
  model: "gemini-2.5-flash"
};

export function createLlmClient(aiConfig, options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const provider = String(aiConfig.provider ?? "openai").toLowerCase();

  if (provider === "mock") {
    return createMockClient(aiConfig);
  }

  if (!aiConfig.enabled) {
    return createDisabledClient("AI is disabled");
  }

  if (!aiConfig.apiKey) {
    return createDisabledClient(`Missing API key for AI provider "${provider}"`);
  }

  if (provider === "gemini") {
    const defaults = GEMINI_DEFAULTS;
    return createGeminiClient({
      fetchImpl,
      apiKey: aiConfig.apiKey,
      baseUrl: aiConfig.baseUrl || defaults.baseUrl,
      model: aiConfig.model || defaults.model,
      timeoutMs: aiConfig.timeoutMs
    });
  }

  const defaults = OPENAI_COMPATIBLE_DEFAULTS[provider] ?? OPENAI_COMPATIBLE_DEFAULTS.compatible;
  const baseUrl = aiConfig.baseUrl || defaults.baseUrl;
  const model = aiConfig.model || defaults.model;

  if (!baseUrl || !model) {
    return createDisabledClient(
      `AI provider "${provider}" needs AI_BASE_URL and AI_MODEL`
    );
  }

  return createOpenAiCompatibleClient({
    fetchImpl,
    provider,
    apiKey: aiConfig.apiKey,
    baseUrl,
    model,
    timeoutMs: aiConfig.timeoutMs,
    jsonMode: aiConfig.jsonMode
  });
}

function createDisabledClient(reason) {
  return {
    enabled: false,
    reason,
    provider: "disabled",
    model: null,
    async completeJson() {
      throw new HttpError(503, "ai_not_configured", reason);
    }
  };
}

function createMockClient(aiConfig) {
  return {
    enabled: true,
    provider: "mock",
    model: aiConfig.model || "mock-risk-model",
    async completeJson(prompt) {
      const text = `${prompt.system}\n${prompt.user}`.toLowerCase();
      const fraud = /(wire|gift card|password|otp|crypto|bank|urgent payment)/.test(text);
      const harassment = /(idiot|stupid|hate)/.test(text);

      return {
        contentFlags: harassment
          ? [{ type: "harassment", severity: "medium", reason: "Insulting language" }]
          : [],
        fraudRisk: {
          level: fraud ? "high" : "low",
          score: fraud ? 0.92 : 0.08,
          signals: fraud ? ["Payment or credential pressure"] : [],
          recommendedAction: fraud ? "review" : "allow"
        },
        customerIntent: fraud ? "suspicious_payment_request" : "general_message",
        summary: fraud ? "Message asks for risky payment or credentials." : "No obvious risk.",
        language: "en",
        confidence: fraud || harassment ? 0.82 : 0.55
      };
    }
  };
}

function createOpenAiCompatibleClient({
  fetchImpl,
  provider,
  apiKey,
  baseUrl,
  model,
  timeoutMs,
  jsonMode
}) {
  return {
    enabled: true,
    provider,
    model,
    async completeJson(prompt) {
      const payload = {
        model,
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user }
        ],
        temperature: 0
      };

      if (jsonMode) {
        payload.response_format = { type: "json_object" };
      }

      const data = await postWithTimeout({
        fetchImpl,
        timeoutMs,
        url: `${baseUrl.replace(/\/$/, "")}/chat/completions`,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        payload
      });

      return parseJsonText(data.choices?.[0]?.message?.content);
    }
  };
}

function createGeminiClient({ fetchImpl, apiKey, baseUrl, model, timeoutMs }) {
  return {
    enabled: true,
    provider: "gemini",
    model,
    async completeJson(prompt) {
      const data = await postWithTimeout({
        fetchImpl,
        timeoutMs,
        url: `${baseUrl.replace(/\/$/, "")}/models/${model}:generateContent`,
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json"
        },
        payload: {
          systemInstruction: {
            parts: [{ text: prompt.system }]
          },
          contents: [
            {
              role: "user",
              parts: [{ text: prompt.user }]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0
          }
        }
      });

      const text = data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("");

      return parseJsonText(text);
    }
  };
}

async function postWithTimeout({ fetchImpl, timeoutMs, url, headers, payload }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new HttpError(
        response.status,
        "ai_provider_request_failed",
        data.error?.message ?? response.statusText
      );
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function parseJsonText(text) {
  if (!text) {
    throw new HttpError(502, "ai_provider_empty_response", "AI provider returned no text");
  }

  const cleaned = String(text)
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new HttpError(502, "ai_provider_invalid_json", "AI provider did not return valid JSON");
  }
}
