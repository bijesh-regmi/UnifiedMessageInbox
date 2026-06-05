export function createInboxStore() {
  const messages = new Map();
  const conversations = new Map();

  function addMessage(input) {
    const id = `${input.platform}:${input.nativeId}`;
    if (messages.has(id)) {
      return messages.get(id);
    }

    const now = new Date().toISOString();
    const conversationId = `${input.platform}:${input.conversationKey}`;
    const message = {
      id,
      conversationId,
      platform: input.platform,
      nativeId: input.nativeId,
      conversationKey: input.conversationKey,
      senderId: input.senderId,
      senderName: input.senderName ?? input.senderId,
      recipientId: input.recipientId ?? null,
      direction: input.direction ?? "inbound",
      type: input.type ?? "text",
      text: input.text ?? "",
      attachments: input.attachments ?? [],
      receivedAt: input.receivedAt ?? now,
      raw: input.raw ?? {}
    };

    messages.set(id, message);

    const existing = conversations.get(conversationId);
    conversations.set(conversationId, {
      id: conversationId,
      platform: input.platform,
      key: input.conversationKey,
      status: existing?.status ?? "open",
      participantId: input.direction === "outbound" ? input.recipientId : input.senderId,
      participantName: input.senderName ?? existing?.participantName ?? input.senderId,
      lastMessageAt: message.receivedAt,
      lastMessagePreview: message.text,
      messageCount: (existing?.messageCount ?? 0) + 1
    });

    return message;
  }

  function listMessages(filters = {}) {
    return [...messages.values()]
      .filter((message) => {
        if (filters.conversationId && message.conversationId !== filters.conversationId) {
          return false;
        }
        if (filters.platform && message.platform !== filters.platform) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
  }

  function listConversations(filters = {}) {
    return [...conversations.values()]
      .filter((conversation) => {
        if (filters.platform && conversation.platform !== filters.platform) {
          return false;
        }
        if (filters.status && conversation.status !== filters.status) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  }

  return {
    addMessage,
    getMessage: (id) => messages.get(id),
    listMessages,
    listConversations
  };
}
