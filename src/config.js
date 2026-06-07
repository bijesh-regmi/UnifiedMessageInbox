const DEFAULT_GRAPH_VERSION = "v23.0";

export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT ?? 3000),
    publicBaseUrl: env.PUBLIC_BASE_URL ?? "",
    storage: {
      dataFile: env.INBOX_DATA_FILE ?? ""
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
