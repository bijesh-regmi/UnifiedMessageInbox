import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createServer } from "node:http";
import crypto from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { createFileBackedInboxStore } from "../src/persistence.js";
import {
  buildXChallengeResponse,
  verifyTikTokSignature,
  verifyXSignature
} from "../src/signatures.js";

async function withServer(app, fn) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe("Unified Message Inbox", () => {
  it("verifies Meta webhook challenges", async () => {
    const app = createApp(loadConfig({ WEBHOOK_VERIFY_TOKEN: "secret" }));

    await withServer(app, async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/webhooks/facebook?hub.mode=subscribe&hub.verify_token=secret&hub.challenge=hello`
      );

      assert.equal(response.status, 200);
      assert.equal(await response.text(), "hello");
    });
  });

  it("normalizes Facebook Messenger messages into the inbox", async () => {
    const app = createApp(loadConfig({ WEBHOOK_VERIFY_TOKEN: "secret" }));

    await withServer(app, async (baseUrl) => {
      const webhook = await fetch(`${baseUrl}/webhooks/facebook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          object: "page",
          entry: [
            {
              messaging: [
                {
                  sender: { id: "psid-1" },
                  recipient: { id: "page-1" },
                  timestamp: 1710000000000,
                  message: { mid: "mid-1", text: "hello" }
                }
              ]
            }
          ]
        })
      });

      assert.equal(webhook.status, 200);

      const messages = await fetch(`${baseUrl}/api/messages?platform=facebook`).then((res) =>
        res.json()
      );

      assert.equal(messages.data.length, 1);
      assert.equal(messages.data[0].text, "hello");
      assert.equal(messages.data[0].conversationId, "facebook:psid-1");
    });
  });

  it("persists messages when a data file is configured", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "umi-store-"));
    const dataFile = path.join(tempDir, "inbox.json");

    try {
      const store = createFileBackedInboxStore(dataFile);
      store.addMessage({
        platform: "whatsapp",
        nativeId: "wamid-1",
        conversationKey: "15551234567",
        senderId: "15551234567",
        text: "hello from disk"
      });

      const persisted = JSON.parse(await readFile(dataFile, "utf8"));
      assert.equal(persisted.messages.length, 1);
      assert.equal(persisted.conversations.length, 1);

      const reloaded = createFileBackedInboxStore(dataFile);
      const messages = reloaded.listMessages({ platform: "whatsapp" });

      assert.equal(messages.length, 1);
      assert.equal(messages[0].text, "hello from disk");
      assert.equal(reloaded.listConversations()[0].messageCount, 1);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("builds the X CRC response token", () => {
    assert.equal(
      buildXChallengeResponse("challenge", "secret"),
      `sha256=${crypto.createHmac("sha256", "secret").update("challenge").digest("base64")}`
    );
  });

  it("verifies X webhook signatures", () => {
    const rawBody = JSON.stringify({ direct_message_events: [] });
    const signature = `sha256=${crypto
      .createHmac("sha256", "consumer-secret")
      .update(rawBody)
      .digest("base64")}`;

    assert.deepEqual(
      verifyXSignature({
        signatureHeader: signature,
        rawBody,
        consumerSecret: "consumer-secret"
      }),
      { ok: true, skipped: false }
    );
  });

  it("verifies TikTok webhook signatures", () => {
    const rawBody = JSON.stringify({ event: "authorization.removed" });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHmac("sha256", "client-secret")
      .update(`${timestamp}.${rawBody}`)
      .digest("hex");

    assert.deepEqual(
      verifyTikTokSignature({
        signatureHeader: `t=${timestamp},s=${signature}`,
        rawBody,
        clientSecret: "client-secret"
      }),
      { ok: true, skipped: false }
    );
  });
});
