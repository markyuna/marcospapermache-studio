// src/data/quiz/prompts.ts
// Which ready-made prompts a quiz result offers, as next-intl keys under the
// "quiz" namespace. Shared by the result screen, the account page and the
// server-side generation, so all three always agree.
import { PROFILES, type ProfileId } from "./profiles";
import { isChristmasTheme } from "./questions";
import { decodeAnswers, pickPromptKeys, seedFromCode } from "./share";

// quiz.christmas.motifs.<motif>.prompts.<key>
const CHRISTMAS_PROMPT_KEYS = ["p1", "p2", "p3"];

export type QuizPromptSet = {
  // The Christmas motif, for Christmas results.
  motif: string | null;
  // The two prompts offered, stable for a given code. Stored as `prompt_key`
  // (p1, p2…) when an image is generated, so they keep the `pN` shape.
  keys: string[];
  messageKey: (key: string) => string;
};

export function christmasMotif(code: string | null): string | null {
  const answers = decodeAnswers(code);
  if (!answers || !isChristmasTheme(answers)) return null;
  return answers.motivo ?? null;
}

export function getQuizPromptSet(
  profileId: ProfileId,
  code: string | null,
): QuizPromptSet {
  const seed = code ? seedFromCode(code) : 0;
  const motif = christmasMotif(code);

  if (motif) {
    return {
      motif,
      keys: pickPromptKeys(CHRISTMAS_PROMPT_KEYS, seed),
      messageKey: (key) => `christmas.motifs.${motif}.prompts.${key}`,
    };
  }

  const profile = PROFILES.find((p) => p.id === profileId);
  return {
    motif: null,
    keys: profile ? pickPromptKeys(profile.promptKeys, seed) : [],
    messageKey: (key) => `profiles.${profileId}.prompts.${key}`,
  };
}
