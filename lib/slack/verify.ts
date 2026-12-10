import crypto from "node:crypto";

const MAX_TIMESTAMP_DRIFT_SECONDS = 60 * 5; // 5 minutes replay window

export interface SlackVerificationResult {
  valid: boolean;
  reason?: string;
}

export function isSlackSecretConfigured(): boolean {
  const secret = process.env.SLACK_SIGNING_SECRET?.trim();
  return Boolean(secret && !secret.includes("your-slack-app") && secret.length >= 16);
}

/**
 * Verifies Slack Events API webhook signatures per Slack's HMAC-SHA256 specification:
 * basestring = `v0:${timestamp}:${rawBody}`
 * expected = `v0=${HMAC_SHA256(signingSecret, basestring)}`
 */
export function verifySlackSignature(params: {
  rawBody: string;
  timestamp: string | null;
  signature: string | null;
  signingSecret?: string;
}): SlackVerificationResult {
  const secret = params.signingSecret ?? process.env.SLACK_SIGNING_SECRET?.trim();

  if (!secret || secret.includes("your-slack-app")) {
    return {
      valid: false,
      reason: "SLACK_SIGNING_SECRET is not configured on the server.",
    };
  }

  if (!params.timestamp || !params.signature) {
    return {
      valid: false,
      reason: "Missing X-Slack-Request-Timestamp or X-Slack-Signature header.",
    };
  }

  const parsedTs = Number(params.timestamp);
  if (!Number.isFinite(parsedTs)) {
    return { valid: false, reason: "Invalid Slack request timestamp." };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - parsedTs) > MAX_TIMESTAMP_DRIFT_SECONDS) {
    return {
      valid: false,
      reason: "Slack request timestamp is outside the 5-minute replay window.",
    };
  }

  const baseString = `v0:${params.timestamp}:${params.rawBody}`;
  const computedSignature = `v0=${crypto
    .createHmac("sha256", secret)
    .update(baseString, "utf8")
    .digest("hex")}`;

  const computedBuf = Buffer.from(computedSignature, "utf8");
  const providedBuf = Buffer.from(params.signature, "utf8");

  if (computedBuf.length !== providedBuf.length) {
    return { valid: false, reason: "Slack signature mismatch." };
  }

  const matches = crypto.timingSafeEqual(computedBuf, providedBuf);
  return matches
    ? { valid: true }
    : { valid: false, reason: "Slack signature verification failed." };
}
