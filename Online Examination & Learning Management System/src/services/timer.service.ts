export function calculateEffectiveDeadline(
  startedAtIso: string,
  durationMinutes: number,
  extraTimeMinutes = 0,
  availabilityEndIso?: string | null,
  capAtAvailabilityEnd = false
): string {
  const startMs = new Date(startedAtIso).getTime();
  const totalMs = Math.max(0, (durationMinutes + extraTimeMinutes) * 60 * 1000);
  let deadlineMs = startMs + totalMs;

  if (capAtAvailabilityEnd && availabilityEndIso) {
    const endMs = new Date(availabilityEndIso).getTime();
    if (Number.isFinite(endMs) && endMs < deadlineMs) {
      deadlineMs = endMs;
    }
  }
  return new Date(deadlineMs).toISOString();
}

export function getRemainingSeconds(effectiveDeadlineIso: string, nowMs = Date.now()): number {
  const deadlineMs = new Date(effectiveDeadlineIso).getTime();
  if (!Number.isFinite(deadlineMs)) return 0;
  return Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
}

export function isDeadlineExpired(effectiveDeadlineIso: string, nowMs = Date.now()): boolean {
  const deadlineMs = new Date(effectiveDeadlineIso).getTime();
  if (!Number.isFinite(deadlineMs)) return true;
  return nowMs >= deadlineMs;
}
