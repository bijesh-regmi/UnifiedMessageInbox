# AI Analysis

Unified Message Inbox can run LLM-backed analysis on inbound messages. The analysis stores two kinds of operator-facing signals:

- Content flags such as spam, harassment, hate, self-harm, violence, illegal goods, PII, or other concerns.
- Fraud risk such as payment pressure, credential requests, impersonation, unusual urgency, or suspicious links.

The result is attached to the message as `ai` and summarized onto the conversation.

## Configuration

```env
AI_ENABLED=true
AI_PROVIDER=openai
AI_API_KEY=replace-me
AI_MODEL=
AI_AUTO_ANALYZE=false
AI_TIMEOUT_MS=20000
AI_MAX_TEXT_CHARS=4000
AI_JSON_MODE=true
```

`AI_API_KEY` is the generic key. Provider-specific keys are also supported:

| Provider | Key fallback | Default base URL | Default model |
| --- | --- | --- | --- |
| `openai` or `chatgpt` | `OPENAI_API_KEY` | `https://api.openai.com/v1` | `gpt-4o-mini` |
| `gemini` | `GEMINI_API_KEY` | `https://generativelanguage.googleapis.com/v1beta` | `gemini-2.5-flash` |
| `mistral` | `MISTRAL_API_KEY` | `https://api.mistral.ai/v1` | `mistral-large-latest` |
| `deepseek` | `DEEPSEEK_API_KEY` | `https://api.deepseek.com/v1` | `deepseek-chat` |
| `kimi` or `moonshot` | `KIMI_API_KEY` or `MOONSHOT_API_KEY` | `https://api.moonshot.ai/v1` | `kimi-k2.6` |
| `compatible` | `AI_API_KEY` | Set `AI_BASE_URL` | Set `AI_MODEL` |

Use `AI_BASE_URL` and `AI_MODEL` to override defaults. The `compatible` provider is for OpenAI-compatible chat-completions APIs that are not listed above.

## Manual Analysis

Analyze a message on demand:

```bash
curl -X POST "http://localhost:3000/api/messages/facebook:mid-1/analyze"
```

The response includes:

```json
{
  "data": {
    "status": "complete",
    "provider": "openai",
    "model": "gpt-4o-mini",
    "contentFlags": [],
    "fraudRisk": {
      "level": "low",
      "score": 0.08,
      "signals": [],
      "recommendedAction": "allow"
    },
    "customerIntent": "general_message",
    "summary": "No obvious risk.",
    "language": "en",
    "confidence": 0.55
  }
}
```

## Automatic Analysis

Set `AI_AUTO_ANALYZE=true` to analyze new inbound text messages in the background after webhooks are accepted.

Automatic analysis is intentionally asynchronous so webhook providers do not wait for LLM latency. A message may appear before its `ai` field is filled in.

## Filtering

List flagged messages:

```bash
curl "http://localhost:3000/api/messages?flagged=true"
```

List messages by fraud level:

```bash
curl "http://localhost:3000/api/messages?riskLevel=high"
```

## Provider Notes

OpenAI, Mistral, DeepSeek, and Kimi use an OpenAI-compatible chat-completions shape in this project. Gemini uses `generateContent` with JSON output requested through generation config.

LLM output should be treated as an assistive signal. Keep a human review path for account actions, blocked replies, or fraud escalations.

## References

- [OpenAI Chat Completions](https://platform.openai.com/docs/api-reference/chat/create)
- [Gemini text generation](https://ai.google.dev/gemini-api/docs/text-generation)
- [Mistral chat completions](https://docs.mistral.ai/api)
- [DeepSeek API docs](https://api-docs.deepseek.com/)
- [Kimi API overview](https://platform.kimi.ai/docs/api/overview)
