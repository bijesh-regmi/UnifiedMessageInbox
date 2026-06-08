import { buildMessageAnalysisPrompt } from "./prompt.js";
import { createLlmClient } from "./providers.js";

export function createMessageAnalyzer(aiConfig, options = {}) {
  const client = options.client ?? createLlmClient(aiConfig, options);

  return {
    enabled: client.enabled,
    reason: client.reason,
    provider: client.provider,
    model: client.model,
    async analyzeMessage(message) {
      const prompt = buildMessageAnalysisPrompt(message, aiConfig.maxTextChars ?? 4000);
      const raw = await client.completeJson(prompt);

      return normalizeAnalysis(raw, {
        provider: client.provider,
        model: client.model,
        analyzedAt: new Date().toISOString()
      });
    }
  };
}

export function attachAutoAnalysis(store, analyzer, options = {}) {
  if (!options.autoAnalyze) {
    return store;
  }

  return {
    addMessage(input) {
      const message = store.addMessage(input);
      if (shouldAnalyze(message)) {
        analyzer
          .analyzeMessage(message)
          .then((analysis) => store.setMessageAnalysis(message.id, analysis))
          .catch((error) =>
            store.setMessageAnalysis(message.id, {
              status: "failed",
              provider: analyzer.provider,
              model: analyzer.model,
              analyzedAt: new Date().toISOString(),
              error: error.code ?? "ai_analysis_failed"
            })
          );
      }
      return message;
    },
    getMessage: (...args) => store.getMessage(...args),
    listMessages: (...args) => store.listMessages(...args),
    listConversations: (...args) => store.listConversations(...args),
    setMessageAnalysis: (...args) => store.setMessageAnalysis(...args),
    getSnapshot: (...args) => store.getSnapshot(...args)
  };
}

function shouldAnalyze(message) {
  return (
    message.direction === "inbound" &&
    typeof message.text === "string" &&
    message.text.trim().length > 0 &&
    !message.ai
  );
}

function normalizeAnalysis(raw, metadata) {
  const fraudRisk = raw.fraudRisk ?? raw.fraud_risk ?? {};

  return {
    status: "complete",
    provider: metadata.provider,
    model: metadata.model,
    analyzedAt: metadata.analyzedAt,
    contentFlags: normalizeFlags(raw.contentFlags ?? raw.content_flags ?? []),
    fraudRisk: {
      level: normalizeRiskLevel(fraudRisk.level),
      score: clampScore(fraudRisk.score),
      signals: normalizeStringArray(fraudRisk.signals),
      recommendedAction: normalizeAction(
        fraudRisk.recommendedAction ?? fraudRisk.recommended_action
      )
    },
    customerIntent: String(raw.customerIntent ?? raw.customer_intent ?? "unknown"),
    summary: String(raw.summary ?? ""),
    language: String(raw.language ?? "unknown"),
    confidence: clampScore(raw.confidence),
    raw
  };
}

function normalizeFlags(flags) {
  if (!Array.isArray(flags)) {
    return [];
  }

  return flags.map((flag) => ({
    type: String(flag.type ?? "other"),
    severity: ["low", "medium", "high"].includes(flag.severity)
      ? flag.severity
      : "low",
    reason: String(flag.reason ?? "")
  }));
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => String(item));
}

function normalizeRiskLevel(value) {
  return ["low", "medium", "high"].includes(value) ? value : "low";
}

function normalizeAction(value) {
  return ["allow", "review", "block"].includes(value) ? value : "review";
}

function clampScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.min(1, Math.max(0, number));
}
