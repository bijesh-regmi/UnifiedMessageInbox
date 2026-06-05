import { Router } from "express";
import { verifyTikTokSignature } from "../signatures.js";

export function createTikTokRouter({ config, store }) {
  const router = Router();

  router.post("/", (req, res) => {
    const signature = verifyTikTokSignature({
      signatureHeader: req.get("tiktok-signature"),
      rawBody: req.rawBody ?? "",
      clientSecret: config.tiktok.clientSecret
    });

    if (!signature.ok) {
      return res.status(401).json({ error: "invalid_tiktok_signature" });
    }

    const normalized = normalizeTikTokPayload(req.body);
    for (const message of normalized) {
      store.addMessage(message);
    }

    res.status(200).json({
      accepted: true,
      platform: "tiktok",
      count: normalized.length,
      signature
    });
  });

  return router;
}

export function normalizeTikTokPayload(body) {
  const content = parseContent(body.content);
  const nativeId =
    content.request_id ??
    content.share_id ??
    `${body.event}:${body.user_openid ?? "system"}:${body.create_time ?? Date.now()}`;

  return [
    {
      platform: "tiktok",
      nativeId: String(nativeId),
      conversationKey: body.user_openid ?? body.client_key ?? "system",
      senderId: body.user_openid ?? "tiktok",
      recipientId: body.client_key,
      direction: "inbound",
      type: "event",
      text: summarizeTikTokEvent(body.event, content),
      receivedAt: body.create_time
        ? new Date(Number(body.create_time) * 1000).toISOString()
        : undefined,
      raw: { ...body, parsedContent: content }
    }
  ];
}

function parseContent(content) {
  if (!content) {
    return {};
  }

  if (typeof content === "object") {
    return content;
  }

  try {
    return JSON.parse(content);
  } catch {
    return { value: String(content) };
  }
}

function summarizeTikTokEvent(event, content) {
  if (event === "authorization.removed") {
    return "TikTok authorization removed";
  }

  if (event?.startsWith("video.")) {
    return `TikTok ${event} ${content.share_id ?? ""}`.trim();
  }

  if (event?.startsWith("portability.")) {
    return `TikTok data portability event ${content.request_id ?? ""}`.trim();
  }

  return `TikTok event: ${event ?? "unknown"}`;
}
