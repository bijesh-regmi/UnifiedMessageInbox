import crypto from "node:crypto";

function timingSafeEqualHex(left, right) {
  if (!left || !right || left.length !== right.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));
}

export function verifyMetaSignature({ signatureHeader, rawBody, appSecret }) {
  if (!appSecret) {
    return { ok: true, skipped: true };
  }

  if (!signatureHeader?.startsWith("sha256=")) {
    return { ok: false, skipped: false };
  }

  const expected = crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const actual = signatureHeader.slice("sha256=".length);
  return { ok: timingSafeEqualHex(actual, expected), skipped: false };
}

export function buildXChallengeResponse(crcToken, consumerSecret) {
  const hash = crypto.createHmac("sha256", consumerSecret).update(crcToken).digest("base64");
  return `sha256=${hash}`;
}

export function verifyXSignature({ signatureHeader, rawBody, consumerSecret }) {
  if (!consumerSecret) {
    return { ok: true, skipped: true };
  }

  if (!signatureHeader?.startsWith("sha256=")) {
    return { ok: false, skipped: false };
  }

  const expected = `sha256=${crypto
    .createHmac("sha256", consumerSecret)
    .update(rawBody)
    .digest("base64")}`;

  return {
    ok:
      signatureHeader.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected)),
    skipped: false
  };
}

export function verifyTikTokSignature({ signatureHeader, rawBody, clientSecret, toleranceSeconds = 300 }) {
  if (!clientSecret) {
    return { ok: true, skipped: true };
  }

  const parts = Object.fromEntries(
    String(signatureHeader ?? "")
      .split(",")
      .map((part) => part.trim().split("="))
      .filter(([key, value]) => key && value)
  );

  if (!parts.t || !parts.s) {
    return { ok: false, skipped: false };
  }

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(parts.t));
  if (!Number.isFinite(age) || age > toleranceSeconds) {
    return { ok: false, skipped: false };
  }

  const expected = crypto
    .createHmac("sha256", clientSecret)
    .update(`${parts.t}.${rawBody}`)
    .digest("hex");

  return { ok: timingSafeEqualHex(parts.s, expected), skipped: false };
}
