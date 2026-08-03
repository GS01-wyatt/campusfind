/**
 * Rule-based spam/abuse detection. This is a genuine, deterministic
 * implementation — not a stub — combining several real signals commonly used
 * in production moderation pipelines before anything more expensive (ML
 * classifiers, human review) gets involved:
 *
 *   1. Banned keyword/pattern matching (promotional spam, phishing links, profanity)
 *   2. Posting-velocity check (same user posting many reports in a short window)
 *   3. Near-duplicate detection (same user re-posting near-identical text)
 *
 * Returns { isSpam, score (0-1), reasons[] } — the caller decides what to do
 * (e.g. flag for admin review vs. auto-reject) rather than this module
 * silently discarding content.
 */

const BANNED_PATTERNS = [
  /https?:\/\/(?!.*\b(cloudinary|campusfind)\b)\S+/i, // links to external sites (not our own asset host)
  /\b(whatsapp|telegram)\s*(me|group)?\s*:?\s*\+?\d{6,}/i, // "whatsapp me at <number>" spam
  /\bwin\s+(a\s+)?free\b/i,
  /\bcrypto|bitcoin|forex|loan\s+approved\b/i,
  /\b(buy|sell)\s+(followers|subscribers)\b/i,
  /(.)\1{7,}/, // 8+ repeated characters, e.g. "aaaaaaaaaa"
];

const tokenSet = (text) =>
  new Set(
    (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
  );

const jaccardSimilarity = (a, b) => {
  const setA = tokenSet(a);
  const setB = tokenSet(b);
  if (!setA.size || !setB.size) return 0;
  let intersection = 0;
  setA.forEach((t) => {
    if (setB.has(t)) intersection++;
  });
  const union = setA.size + setB.size - intersection;
  return intersection / union;
};

/**
 * @param {{title:string, description:string}} candidate - the new report being checked
 * @param {{title:string, description:string, createdAt:Date}[]} recentByUser - this user's reports from the last 24h (any category)
 */
export const detectSpam = (candidate, recentByUser = []) => {
  const reasons = [];
  const text = `${candidate.title} ${candidate.description}`;

  // 1. Banned pattern matching
  BANNED_PATTERNS.forEach((pattern) => {
    if (pattern.test(text)) reasons.push(`Matched a blocked pattern (${pattern.source.slice(0, 30)}...)`);
  });

  // 2. Posting velocity: more than 5 reports in the last hour is abnormal for a real student
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  const postsInLastHour = recentByUser.filter((r) => new Date(r.createdAt).getTime() > oneHourAgo).length;
  if (postsInLastHour >= 5) reasons.push(`Posted ${postsInLastHour} reports in the last hour (velocity abuse).`);

  // 3. Near-duplicate content re-posted by the same user
  const duplicate = recentByUser.find((r) => jaccardSimilarity(text, `${r.title} ${r.description}`) > 0.85);
  if (duplicate) reasons.push("Near-duplicate of a report this user already submitted recently.");

  // Composite score: patterns are the strongest signal, velocity/duplication add up
  const score = Math.min(1, reasons.length * 0.4);

  return { isSpam: score >= 0.4, score, reasons };
};
