import express from "express";
import { attachAutoAnalysis, createMessageAnalyzer } from "./ai/analyzer.js";
import { createStoreFromConfig } from "./persistence.js";
import { createMetaRouter } from "./platforms/meta.js";
import { createTikTokRouter } from "./platforms/tiktok.js";
import { createXRouter } from "./platforms/x.js";

export function createApp(config, store = createStoreFromConfig(config), options = {}) {
  const analyzer = options.analyzer ?? createMessageAnalyzer(config.ai, options);
  const inboxStore = attachAutoAnalysis(store, analyzer, {
    autoAnalyze: config.ai.autoAnalyze
  });
  const app = express();

  app.disable("x-powered-by");
  app.use(
    express.json({
      limit: "1mb",
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString("utf8");
      }
    })
  );

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "unified-message-inbox",
      platforms: ["facebook", "instagram", "whatsapp", "x", "tiktok"],
      ai: {
        enabled: analyzer.enabled,
        provider: analyzer.provider,
        model: analyzer.model,
        autoAnalyze: config.ai.autoAnalyze
      }
    });
  });

  app.get("/api/conversations", (req, res) => {
    res.json({
      data: store.listConversations({
        platform: req.query.platform,
        status: req.query.status
      })
    });
  });

  app.get("/api/messages", (req, res) => {
    res.json({
      data: store.listMessages({
        conversationId: req.query.conversationId,
        platform: req.query.platform,
        flagged: req.query.flagged === "true",
        riskLevel: req.query.riskLevel
      })
    });
  });

  app.post("/api/messages/:messageId/analyze", async (req, res, next) => {
    try {
      const message = store.getMessage(req.params.messageId);
      if (!message) {
        return res.status(404).json({ error: "message_not_found" });
      }

      if (!analyzer.enabled) {
        return res.status(503).json({
          error: "ai_not_configured",
          message: analyzer.reason ?? "AI analysis is disabled"
        });
      }

      const analysis = await analyzer.analyzeMessage(message);
      const updated = store.setMessageAnalysis(message.id, analysis);

      res.status(200).json({ data: updated.ai });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/messages/:messageId/reply", async (req, res, next) => {
    try {
      const message = store.getMessage(req.params.messageId);
      if (!message) {
        return res.status(404).json({ error: "message_not_found" });
      }

      const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!text) {
        return res.status(400).json({ error: "reply_text_required" });
      }

      const sender = app.locals.senders.get(message.platform);
      if (!sender) {
        return res.status(422).json({
          error: "reply_not_supported",
          platform: message.platform
        });
      }

      const sent = await sender(message, text);
      const reply = store.addMessage({
        platform: message.platform,
        nativeId: sent.id ?? `${message.id}:reply:${Date.now()}`,
        conversationKey: message.conversationKey,
        senderId: "agent",
        senderName: "Agent",
        recipientId: message.senderId,
        direction: "outbound",
        type: "text",
        text,
        raw: sent.raw ?? sent
      });

      res.status(201).json({ data: reply });
    } catch (error) {
      next(error);
    }
  });

  app.locals.senders = new Map();
  app.locals.analyzer = analyzer;

  app.use(
    "/webhooks/facebook",
    createMetaRouter({ platform: "facebook", config, store: inboxStore, app })
  );
  app.use(
    "/webhooks/instagram",
    createMetaRouter({ platform: "instagram", config, store: inboxStore, app })
  );
  app.use(
    "/webhooks/whatsapp",
    createMetaRouter({ platform: "whatsapp", config, store: inboxStore, app })
  );
  app.use("/webhooks/x", createXRouter({ config, store: inboxStore, app }));
  app.use("/webhooks/tiktok", createTikTokRouter({ config, store: inboxStore }));

  app.use((req, res) => {
    res.status(404).json({ error: "not_found", path: req.path });
  });

  app.use((error, _req, res, _next) => {
    const status = Number.isInteger(error.status) ? error.status : 500;
    res.status(status).json({
      error: error.code ?? "internal_error",
      message: status >= 500 ? "Unexpected server error" : error.message
    });
  });

  return app;
}
