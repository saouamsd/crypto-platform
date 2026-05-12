import { validateUuid, isValidPositiveNumber } from "../antiBot/security";

export function assertJsonShape(obj, keys) {
  if (!obj || typeof obj !== "object") return false;
  return keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

export function validateBet(bet) {
  // bet is required and should be positive.
  // You can tune min/max based on your currency.
  return isValidPositiveNumber(bet, { min: 0.01 });
}

export function validateCashoutMultiplier(cashout) {
  // cashout is user-requested multiplier. We will still enforce bounds.
  // Must be >= 1.00 typically.
  const ok = isValidPositiveNumber(cashout, { min: 1 });
  if (!ok) return false;
  const num = Number(cashout);
  // Hard cap to prevent insane multipliers; actual win is computed using crash_point.
  return num <= 100000;
}

export function validateSessionToken(token) {
  // Expect a random opaque string. We don't enforce UUID because we generate tokens.
  return typeof token === "string" && token.length >= 24 && token.length <= 200;
}

export function validateUserId(userId) {
  return validateUuid(userId);
}

