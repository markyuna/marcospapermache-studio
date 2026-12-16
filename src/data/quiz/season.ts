// src/data/quiz/season.ts
// When the quiz offers its Christmas edition. Only decides what the quiz ASKS:
// a Christmas result (shared link, saved result) keeps working all year.

export type QuizSeason = "christmas" | null;

// 1 December to 6 January (Epiphany) inclusive, on the studio's clock (Paris).
const SEASON_TIME_ZONE = "Europe/Paris";

function monthAndDay(date: Date): { month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SEASON_TIME_ZONE,
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const value = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  return { month: value("month"), day: value("day") };
}

// `override` (the QUIZ_SEASON env var) forces the edition on ("christmas") or
// off ("off"), e.g. to preview it in October or to end it early.
export function getQuizSeason(
  date: Date = new Date(),
  override: string | undefined = process.env.QUIZ_SEASON,
): QuizSeason {
  if (override === "christmas") return "christmas";
  if (override === "off") return null;

  const { month, day } = monthAndDay(date);
  if (month === 12 || (month === 1 && day <= 6)) return "christmas";

  return null;
}
