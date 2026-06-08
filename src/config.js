const DEFAULT_GRAPH_VERSION = "v23.0";

export function loadConfig(env = process.env) {
  const aiProvider = String(env.AI_PROVIDER ?? "openai").toLowerCase();

  return {
    port: Number(env.PORT ?? 3000),
    publicBaseUrl: env.PUBLIC_BASE_URL ?? "",
    storage: {
      dataFile: env.INBOX_DATA_FILE ?? ""
    },
    ai: {
      enabled: toBoolean(env.AI_ENABLED, false),
      autoAnalyze: toBoolean(env.AI_AUTO_ANALYZE, false),
      provider: aiProvider,
      apiKey: getProviderApiKey(env, aiProvider),
      baseUrl: env.AI_BASE_URL ?? "",
      model: env.AI_MODEL ?? "",
      timeoutMs: Number(env.AI_TIMEOUT_MS ?? 20000),
      maxTextChars: Number(env.AI_MAX_TEXT_CHARS ?? 4000),
      jsonMode: toBoolean(env.AI_JSON_MODE, true)
    },
    webhookVerifyToken: env.WEBHOOK_VERIFY_TOKEN ?? "dev_verify_token",
    graphApiVersion: env.META_GRAPH_VERSION ?? DEFAULT_GRAPH_VERSION,
    metaAppSecret: env.META_APP_SECRET ?? "",
    facebook: {
      pageId: env.FACEBOOK_PAGE_ID ?? "",
      accessToken: env.FACEBOOK_PAGE_ACCESS_TOKEN ?? ""
    },
    instagram: {
      businessAccountId: env.INSTAGRAM_BUSINESS_ACCOUNT_ID ?? "",
      accessToken: env.INSTAGRAM_PAGE_ACCESS_TOKEN ?? env.FACEBOOK_PAGE_ACCESS_TOKEN ?? ""
    },
    whatsapp: {
      phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID ?? "",
      accessToken: env.WHATSAPP_ACCESS_TOKEN ?? ""
    },
    x: {
      consumerSecret: env.X_CONSUMER_SECRET ?? "",
      bearerToken: env.X_BEARER_TOKEN ?? "",
      accessToken: env.X_ACCESS_TOKEN ?? ""
    },
    tiktok: {
      clientKey: env.TIKTOK_CLIENT_KEY ?? "",
      clientSecret: env.TIKTOK_CLIENT_SECRET ?? ""
    }
  };
}

function toBoolean(value, fallback) {
  if (value === undefined) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function getProviderApiKey(env, provider) {
  if (env.AI_API_KEY) {
    return env.AI_API_KEY;
  }

  const providerKeyMap = {
    openai: env.OPENAI_API_KEY,
    chatgpt: env.OPENAI_API_KEY,
    gemini: env.GEMINI_API_KEY,
    mistral: env.MISTRAL_API_KEY,
    deepseek: env.DEEPSEEK_API_KEY,
    kimi: env.KIMI_API_KEY ?? env.MOONSHOT_API_KEY,
    moonshot: env.MOONSHOT_API_KEY ?? env.KIMI_API_KEY
  };

  return providerKeyMap[provider] ?? "";
}
