// Spam protection for the public custom-order form (/api/commandes).
//
// Two levels: requests that cannot come from our form are rejected, and
// requests that only *look* like spam are quarantined (status "spam", no
// emails) so that a false positive is never lost.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const SPAM_STATUS = "spam";
export const HONEYPOT_FIELD = "website_url";
export const TOKEN_FIELD = "form_token";

const MIN_FILL_MS = 3_000;
const MAX_TOKEN_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function secret() {
  const value = process.env.ANTI_SPAM_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) throw new Error("Missing ANTI_SPAM_SECRET or SUPABASE_SERVICE_ROLE_KEY");
  return value;
}

function sign(issuedAt: string) {
  return createHmac("sha256", secret()).update(`commande-form|${issuedAt}`).digest("hex");
}

export function createFormToken(now = Date.now()) {
  return `${now}.${sign(String(now))}`;
}

export type TokenState = "ok" | "too_fast" | "invalid";

export function checkFormToken(token: string, now = Date.now()): TokenState {
  const [issuedAt = "", signature = ""] = token.split(".");
  const expected = Buffer.from(sign(issuedAt));
  const received = Buffer.from(signature);

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return "invalid";
  }

  const age = now - Number(issuedAt);
  if (!(age <= MAX_TOKEN_AGE_MS)) return "invalid";
  return age < MIN_FILL_MS ? "too_fast" : "ok";
}

/* ---------------------------------------------------------------- Rate limit */

export const MAX_PER_EMAIL_PER_DAY = 3;
const MAX_PER_IP_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

// Kept in memory: each server instance counts on its own, so this only slows
// down bursts. The per-email limit (counted in the database) is the durable one.
const hits = new Map<string, number[]>();

export function isIpRateLimited(ip: string | null, now = Date.now()) {
  if (!ip) return false;
  if (hits.size > 5_000) hits.clear();

  const recent = (hits.get(ip) ?? []).filter((time) => now - time < HOUR_MS);
  const limited = recent.length >= MAX_PER_IP_PER_HOUR;
  if (!limited) recent.push(now);
  hits.set(ip, recent);
  return limited;
}

/* ------------------------------------------------------------------- Content */

const SPAM_SCORE = 3;

const LINK = /(?:https?:\/\/|www\.)\S+/gi;
const MARKUP = /<a\s|<\/a>|\[url[=\]]|\[link[=\]]/i;
// Cyrillic, Chinese, Japanese and Korean: the site speaks fr, en and es.
const FOREIGN_SCRIPT = /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;

const KEYWORDS = [
  "seo",
  "backlinks?",
  "guest post",
  "first page of google",
  "rank(?:ing)? (?:of )?your (?:web)?site",
  "website traffic",
  "référencement",
  "posicionamiento web",
  "crypto(?:currency|monnaie|moneda)?",
  "bitcoin",
  "forex",
  "casino",
  "viagra",
  "cialis",
  "payday loans?",
  "unsubscribe",
].map((word) => new RegExp(`(?<!\\p{L})(?:${word})(?!\\p{L})`, "iu"));

// Unsolicited offers (catalogues, directories, partnerships) read politely and
// often carry no link, so they are recognised by what they say.
const EMAIL_IN_TEXT = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const DOMAIN_IN_TEXT = /(?<![\w@.-])(?:[\w-]+\.)+(?:com|net|org|info|io|co|biz)(?![\w-])/gi;
const OWN_DOMAIN = "marcospapermache.com";

const PITCH_PHRASES = [
  /\bno commission\b/i,
  /\bfeature you\b/i,
  /\bthrough (?:your (?:web ?site|contact) form|the contact form on your site)\b/i,
  /\byour free (?:page|listing|profile)\b/i,
  /\bif (?:it is|it's|this is) not for you\b/i,
];

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
]);

type Submission = {
  name: string;
  email: string;
  message: string;
  /** Other free-text fields. */
  extras: Array<string | null>;
};

export function looksLikeSpam({ name, email, message, extras }: Submission) {
  const shortFields = [name, ...extras].filter(Boolean).join("\n");
  const text = `${shortFields}\n${message}`;
  let score = 0;

  // Nobody has a link in their name, budget or dimensions.
  if (shortFields.match(LINK)) score += SPAM_SCORE;
  // One or two links in a message can be inspiration pictures.
  score += message.match(LINK)?.length ?? 0;
  // "Write to me over there" and "about your own website" are each a clue, not
  // proof: a customer can do either. Together they are enough.
  if (EMAIL_IN_TEXT.test(message)) score += 2;
  if (text.toLowerCase().includes(OWN_DOMAIN)) score += 2;
  const domains = message.match(DOMAIN_IN_TEXT) ?? [];
  if (domains.some((domain) => domain.toLowerCase() !== OWN_DOMAIN)) score += 1;
  score += PITCH_PHRASES.filter((phrase) => phrase.test(text)).length * 2;
  if (MARKUP.test(text)) score += SPAM_SCORE;
  score += KEYWORDS.filter((keyword) => keyword.test(text)).length * 2;
  if ((text.match(FOREIGN_SCRIPT)?.length ?? 0) > text.length * 0.3) score += SPAM_SCORE;
  if (DISPOSABLE_DOMAINS.has(email.split("@")[1]?.toLowerCase() ?? "")) score += SPAM_SCORE;

  return score >= SPAM_SCORE;
}
