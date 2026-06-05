import { Router } from "express";
import { buildXChallengeResponse, verifyXSignature } from "../signatures.js";

export function createXRouter({ config, store }) {
  const router = Router();

  router.get("/", (req, res) => {
    const crcToken = req.query.crc_token;
    if (!crcToken || !config.x.consumerSecret) {
      return res.status(400).json({ error: "crc_token_and_consumer_secret_required" });
    }

    res.json({
      response_token: buildXChallengeResponse(crcToken, config.x.consumerSecret)
    });
  });

  router.post("/", (req, res) => {
    const signature = verifyXSignature({
      signatureHeader: req.get("x-twitter-webhooks-signature"),
      rawBody: req.rawBody ?? "",
      consumerSecret: config.x.consumerSecret
    });

    if (!signature.ok) {
      return res.status(401).json({ error: "invalid_x_signature" });
    }

    const normalized = normalizeXPayload(req.body);
    for (const message of normalized) {
      store.addMessage(message);
    }

    res.status(200).json({
      accepted: true,
      platform: "x",
      count: normalized.length,
      signature
    });
  });

  return router;
}

export function normalizeXPayload(body) {
  const messages = [];
  const users = new Map((body.users ?? []).map((user) => [user.id, user]));

  for (const event of body.direct_message_events ?? []) {
    const messageCreate = event.message_create;
    if (!messageCreate) {
      continue;
    }

    const senderId = messageCreate.sender_id;
    const targetId = messageCreate.target?.recipient_id;
    const text = messageCreate.message_data?.text ?? "";
    const user = users.get(senderId);

    messages.push({
      platform: "x",
      nativeId: event.id,
      conversationKey: [senderId, targetId].filter(Boolean).sort().join(":"),
      senderId,
      senderName: user?.screen_name ?? user?.username ?? senderId,
      recipientId: targetId,
      direction: "inbound",
      type: "text",
      text,
      receivedAt: event.created_timestamp
        ? new Date(Number(event.created_timestamp)).toISOString()
        : undefined,
      raw: event
    });
  }

  return messages;
}
