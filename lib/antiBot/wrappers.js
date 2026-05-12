import { getClientIp, getFingerprint, checkRateLimitOrThrow, countDistinctUsersFromIp, detectRepeatedPattern, logSecurityEvent, validateUuid, isValidPositiveNumber, isProbablyValidAddress } from "./security";

export async function withAntiBot({
  req,
  action,
  body,
  userIdFromBody,
  handler
}) {
  const ip = getClientIp(req);
  const fingerprint = getFingerprint(req, body);

  // 1) Rate limit per IP per action: max 5/min
  await checkRateLimitOrThrow({ ip, action, max: 5, windowMinutes: 1 });



  // 2) Fraud detection: multiple accounts from same IP
  if (action === "register") {
    // block if same IP created too many accounts in last 7 days
    const sinceIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const distinctUsers = await countDistinctUsersFromIp({ ip, sinceIso });
    if (distinctUsers >= 3) {
      await logSecurityEvent({
        user_id: null,
        ip,
        fingerprint,
        action,
        blocked: true,
        reason: "multi_account_ip"
      });
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  // 3) Repeated suspicious usage pattern (IP+fingerprint)
  {
    const sinceIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const suspicious = await detectRepeatedPattern({
      ip,
      fingerprint,
      action,
      sinceIso,
      minEvents: 8
    });

    if (suspicious) {
      await logSecurityEvent({
        user_id: userIdFromBody || null,
        ip,
        fingerprint,
        action,
        blocked: true,
        reason: "repeated_burst"
      });
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  // 4) Server-side sanity checks (minimal)
  if (action === "withdraw") {
    if (!validateUuid(userIdFromBody)) {
      return Response.json({ error: "Invalid user_id" }, { status: 400 });
    }
    if (!isValidPositiveNumber(body?.amount, { min: 1 })) {
      return Response.json({ error: "Invalid amount" }, { status: 400 });
    }
    if (!isProbablyValidAddress(body?.address)) {
      return Response.json({ error: "Invalid address" }, { status: 400 });
    }
  }

  if (action === "ads_view") {
    if (!validateUuid(userIdFromBody)) {
      return Response.json({ error: "Invalid user_id" }, { status: 400 });
    }
    if (!body?.ad_id || typeof body.ad_id !== "string") {
      return Response.json({ error: "Invalid ad_id" }, { status: 400 });
    }
    if (!isValidPositiveNumber(body?.watch_time, { min: 0 })) {
      return Response.json({ error: "Invalid watch_time" }, { status: 400 });
    }
  }

  if (action === "register") {
    if (!body?.email || typeof body.email !== "string") {
      return Response.json({ error: "Invalid email" }, { status: 400 });
    }
    if (!body?.password || typeof body.password !== "string" || body.password.length < 6) {
      return Response.json({ error: "Invalid password" }, { status: 400 });
    }
  }

  // 5) Log that this sensitive action was attempted and passed anti-bot checks
  await logSecurityEvent({
    user_id: userIdFromBody || null,
    ip,
    fingerprint,
    action,
    blocked: false,
    reason: null
  });

  // 6) Execute the real handler
  return handler({ req, body, ip, fingerprint, userIdFromBody });
}

