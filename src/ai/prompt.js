export function buildMessageAnalysisPrompt(message, maxTextChars) {
  const text = String(message.text ?? "").slice(0, maxTextChars);

  return {
    system: [
      "You review customer-support inbox messages for safety and fraud risk.",
      "Return only valid JSON. Do not include markdown.",
      "Do not accuse the sender. Classify risk for operator review.",
      "Use conservative, evidence-based labels."
    ].join(" "),
    user: JSON.stringify(
      {
        task: "Analyze this inbound message for content flags and fraud risk.",
        message: {
          platform: message.platform,
          direction: message.direction,
          senderName: message.senderName,
          text
        },
        outputSchema: {
          contentFlags: [
            {
              type: "spam|harassment|hate|sexual|self_harm|violence|illegal_goods|pii|other",
              severity: "low|medium|high",
              reason: "short evidence-based reason"
            }
          ],
          fraudRisk: {
            level: "low|medium|high",
            score: "number from 0 to 1",
            signals: ["short signals"],
            recommendedAction: "allow|review|block"
          },
          customerIntent: "short intent label",
          summary: "one sentence summary",
          language: "BCP-47 language code if obvious, otherwise unknown",
          confidence: "number from 0 to 1"
        }
      },
      null,
      2
    )
  };
}
