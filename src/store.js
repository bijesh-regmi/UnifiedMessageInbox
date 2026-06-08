export function createInboxStore(options = {}) {
  const messages = new Map(
    (options.initialState?.messages ?? []).map((message) => [message.id, message])
  );
  const conversations = new Map(
    (options.initialState?.conversations ?? []).map((conversation) => [
      conversation.id,
      conversation
    ])
  );
  const onChange = options.onChange ?? (() => {});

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
      ai: input.ai ?? null,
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
      ai: existing?.ai ?? null,
      participantId: input.direction === "outbound" ? input.recipientId : input.senderId,
      participantName: input.senderName ?? existing?.participantName ?? input.senderId,
      lastMessageAt: message.receivedAt,
      lastMessagePreview: message.text,
      messageCount: (existing?.messageCount ?? 0) + 1
    });

    onChange(getSnapshot());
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
        if (filters.flagged && !isMessageFlagged(message)) {
          return false;
        }
        if (filters.riskLevel && message.ai?.fraudRisk?.level !== filters.riskLevel) {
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

  function getSnapshot() {
    return {
      version: 1,
      messages: [...messages.values()],
      conversations: [...conversations.values()]
    };
  }

  function setMessageAnalysis(messageId, analysis) {
    const message = messages.get(messageId);
    if (!message) {
      return null;
    }

    const updatedMessage = { ...message, ai: analysis };
    messages.set(messageId, updatedMessage);

    const conversation = conversations.get(message.conversationId);
    if (conversation) {
      conversations.set(message.conversationId, {
        ...conversation,
        ai: summarizeConversationAi(conversation.ai, analysis)
      });
    }

    onChange(getSnapshot());
    return updatedMessage;
  }

  return {
    addMessage,
    getMessage: (id) => messages.get(id),
    listMessages,
    listConversations,
    setMessageAnalysis,
    getSnapshot
  };
}

function isMessageFlagged(message) {
  return (
    (message.ai?.contentFlags?.length ?? 0) > 0 ||
    ["medium", "high"].includes(message.ai?.fraudRisk?.level)
  );
}

function summarizeConversationAi(existing, analysis) {
  const riskRank = { low: 1, medium: 2, high: 3 };
  const existingLevel = existing?.fraudRisk?.level ?? "low";
  const nextLevel = analysis?.fraudRisk?.level ?? "low";

  return {
    contentFlagCount:
      (existing?.contentFlagCount ?? 0) + (analysis?.contentFlags?.length ?? 0),
    fraudRisk:
      riskRank[nextLevel] > riskRank[existingLevel]
        ? analysis.fraudRisk
        : existing?.fraudRisk ?? analysis?.fraudRisk ?? null,
    lastAnalyzedAt: analysis?.analyzedAt ?? new Date().toISOString()
  };
}
