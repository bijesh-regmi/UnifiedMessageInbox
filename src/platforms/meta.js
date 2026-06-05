import { Router } from "express";
import { postJson } from "../http.js";
import { verifyMetaSignature } from "../signatures.js";

const META_OBJECT_BY_PLATFORM = {
  facebook: "page",
  instagram: "instagram",
  whatsapp: "whatsapp_business_account"
};

export function createMetaRouter({ platform, config, store, app }) {
  const router = Router();

  if (platform === "facebook") {
    app.locals.senders.set(platform, (message, text) =>
      sendFacebookReply(config, message.senderId, text)
    );
  }

  if (platform === "instagram") {
    app.locals.senders.set(platform, (message, text) =>
      sendInstagramReply(config, message.senderId, text)
    );
  }

  if (platform === "whatsapp") {
    app.locals.senders.set(platform, (message, text) =>
      sendWhatsAppReply(config, message.senderId, text)
    );
  }

  router.get("/", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === config.webhookVerifyToken) {
      return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
  });

  router.post("/", (req, res) => {
    const signature = verifyMetaSignature({
      signatureHeader: req.get("x-hub-signature-256"),
      rawBody: req.rawBody ?? "",
      appSecret: config.metaAppSecret
    });

    if (!signature.ok) {
      return res.status(401).json({ error: "invalid_meta_signature" });
    }

    if (!isExpectedObject(platform, req.body?.object)) {
      return res.status(202).json({ accepted: false, reason: "ignored_object" });
    }

    const normalized = normalizeMetaPayload(platform, req.body);
    for (const message of normalized) {
      store.addMessage(message);
    }

    res.status(200).json({
      accepted: true,
      platform,
      count: normalized.length,
      signature
    });
  });

  return router;
}

function isExpectedObject(platform, object) {
  if (platform === "instagram" && object === "page") {
    return true;
  }

  return object === META_OBJECT_BY_PLATFORM[platform];
}

export function normalizeMetaPayload(platform, body) {
  if (platform === "whatsapp") {
    return normalizeWhatsApp(body);
  }

  return normalizeMessengerLike(platform, body);
}

function normalizeMessengerLike(platform, body) {
  const messages = [];

  for (const entry of body.entry ?? []) {
    for (const event of entry.messaging ?? []) {
      const text = event.message?.text;
      const attachments = event.message?.attachments ?? [];
      const nativeId = event.message?.mid ?? event.postback?.mid ?? event.timestamp;

      if (event.message?.is_echo || (!text && attachments.length === 0)) {
        continue;
      }

      messages.push({
        platform,
        nativeId: String(nativeId),
        conversationKey: event.sender?.id,
        senderId: event.sender?.id,
        recipientId: event.recipient?.id,
        direction: "inbound",
        type: attachments.length > 0 ? "attachment" : "text",
        text: text ?? "",
        attachments,
        receivedAt: event.timestamp ? new Date(event.timestamp).toISOString() : undefined,
        raw: event
      });
    }
  }

  return messages;
}

function normalizeWhatsApp(body) {
  const messages = [];

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      const contactsByWaId = new Map(
        (value.contacts ?? []).map((contact) => [contact.wa_id, contact.profile?.name])
      );

      for (const message of value.messages ?? []) {
        messages.push({
          platform: "whatsapp",
          nativeId: message.id,
          conversationKey: message.from,
          senderId: message.from,
          senderName: contactsByWaId.get(message.from) ?? message.from,
          recipientId: value.metadata?.phone_number_id,
          direction: "inbound",
          type: message.type,
          text: message.text?.body ?? message.button?.text ?? "",
          attachments: extractWhatsAppAttachments(message),
          receivedAt: message.timestamp
            ? new Date(Number(message.timestamp) * 1000).toISOString()
            : undefined,
          raw: message
        });
      }
    }
  }

  return messages;
}

function extractWhatsAppAttachments(message) {
  return ["image", "audio", "video", "document", "sticker"]
    .filter((type) => message[type])
    .map((type) => ({ type, ...message[type] }));
}

async function sendFacebookReply(config, psid, text) {
  const url = `https://graph.facebook.com/${config.graphApiVersion}/me/messages`;
  return postJson(url, config.facebook.accessToken, {
    recipient: { id: psid },
    messaging_type: "RESPONSE",
    message: { text }
  });
}

async function sendInstagramReply(config, igScopedUserId, text) {
  const url = `https://graph.facebook.com/${config.graphApiVersion}/me/messages`;
  return postJson(url, config.instagram.accessToken, {
    recipient: { id: igScopedUserId },
    messaging_type: "RESPONSE",
    message: { text }
  });
}

async function sendWhatsAppReply(config, waId, text) {
  const url = `https://graph.facebook.com/${config.graphApiVersion}/${config.whatsapp.phoneNumberId}/messages`;
  return postJson(url, config.whatsapp.accessToken, {
    messaging_product: "whatsapp",
    to: waId,
    type: "text",
    text: { body: text }
  });
}
