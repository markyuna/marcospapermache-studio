import type {
  CreationType,
  Direction,
  FrameColor,
  FrameMaterial,
  GeneratorConfig,
  LightDiffusion,
  LightType,
  PanelColor,
  PanelSize,
  Texture,
} from "./generator";
import { PROFILES, type ProfileId } from "./profiles";
import { QUESTIONS, type QuizOption, type QuizQuestion } from "./questions";
import type { QuizSeason } from "./season";
import { encodeAnswers, mixSeed, seedFromCode } from "./share";

export type Answers = Record<string, string>;

type VisibilityOptions = {
  // The season the quiz is being taken in. Seasonal questions are only ASKED in
  // their season; leave it undefined to validate or score answers, where a
  // seasonal question that was answered still counts whatever the date.
  season?: QuizSeason;
};

export function getVisibleQuestions(
  answers: Answers,
  { season }: VisibilityOptions = {},
): QuizQuestion[] {
  return QUESTIONS.filter((q) => {
    if (q.visibleIf && !q.visibleIf(answers)) return false;
    if (q.season && season !== undefined && q.season !== season) return false;
    return true;
  });
}

// The options offered for a question given the answers so far, featured ones
// first (e.g. the Christmas palette when the Christmas theme was chosen).
export function getVisibleOptions(
  question: QuizQuestion,
  answers: Answers,
): QuizOption[] {
  const visible = question.options.filter(
    (o) => !o.visibleIf || o.visibleIf(answers),
  );
  return [
    ...visible.filter((o) => o.featured),
    ...visible.filter((o) => !o.featured),
  ];
}

function visibleAnswer(question: QuizQuestion, answers: Answers) {
  return getVisibleOptions(question, answers).find(
    (o) => o.id === answers[question.id],
  );
}

// Drops answers to questions that are no longer visible (e.g. "marco" after
// switching "forma" away from mural), answers whose option is no longer
// offered (the Christmas palette after switching back to the year-round
// theme) and neutral answers, so equal journeys give equal codes.
export function pruneAnswers(answers: Answers): Answers {
  const pruned: Answers = {};
  for (const q of getVisibleQuestions(answers)) {
    const option = visibleAnswer(q, answers);
    if (option && !option.neutral) pruned[q.id] = option.id;
  }
  return pruned;
}

// Whether every visible question in `ids` has an answer that is still offered.
export function answersAreComplete(answers: Answers, ids: string[]): boolean {
  const covered = new Set(ids);
  return getVisibleQuestions(answers).every(
    (q) => !covered.has(q.id) || visibleAnswer(q, answers) !== undefined,
  );
}

function selectedOptions(answers: Answers): QuizOption[] {
  return getVisibleQuestions(answers).flatMap((q) => {
    const option = visibleAnswer(q, answers);
    return option ? [option] : [];
  });
}

export function computeProfile(answers: Answers): ProfileId {
  const totals = Object.fromEntries(
    PROFILES.map((p) => [p.id, 0])
  ) as Record<ProfileId, number>;

  for (const option of selectedOptions(answers)) {
    for (const [profile, pts] of Object.entries(option.scores)) {
      totals[profile as ProfileId] += pts ?? 0;
    }
  }

  const max = Math.max(...Object.values(totals));
  const tied = PROFILES.filter((p) => totals[p.id] === max);
  if (tied.length === 1) return tied[0].id;

  // Desempate: se elige entre los empatados con un hash de las respuestas.
  // Es estable para las mismas respuestas, pero no favorece a ningún perfil
  // (con el orden de PROFILES, el primero ganaba todos los empates). Otra sal
  // distinta de la de pickPromptKeys evita que ambas elecciones se correlacionen.
  const code = encodeAnswers(pruneAnswers(answers));
  return tied[mixSeed(seedFromCode(code) ^ 0x7f4a7c15) % tied.length].id;
}

export function computeGeneratorConfig(answers: Answers): GeneratorConfig {
  const votes: Partial<Record<Direction, number>> = {};
  const colors: PanelColor[] = [];
  let type: CreationType = "mural";
  let size: PanelSize = "50x70";
  let frame = false;
  let lightType: LightType | undefined;
  let lightDiffusion: LightDiffusion | undefined;
  let texture: Texture | undefined;

  for (const option of selectedOptions(answers)) {
    const g = option.generator;
    if (!g) continue;
    if (g.type) type = g.type;
    if (g.size) size = g.size;
    if (g.frame !== undefined) frame = g.frame;
    if (g.lightType) lightType = g.lightType;
    if (g.lightDiffusion) lightDiffusion = g.lightDiffusion;
    if (g.texture) texture = g.texture;
    for (const c of g.colors ?? []) {
      if (!colors.includes(c)) colors.push(c);
    }
    for (const [d, pts] of Object.entries(g.direction ?? {})) {
      votes[d as Direction] = (votes[d as Direction] ?? 0) + (pts ?? 0);
    }
  }

  // Empate de dirección: gana la dirección de la pregunta "estilo"
  const styleDirection =
    QUESTIONS.find((q) => q.id === "estilo")?.options.find(
      (o) => o.id === answers.estilo
    )?.generator?.direction ?? {};

  let direction: Direction = "abstrait";
  let bestRank = -1;
  for (const d of Object.keys(votes) as Direction[]) {
    const rank = (votes[d] ?? 0) * 10 + (styleDirection[d] ?? 0);
    if (rank > bestRank) {
      bestRank = rank;
      direction = d;
    }
  }

  const hasMarco = type === "mural" && frame;
  const frameColor: FrameColor = colors.includes("dore")
    ? "dore"
    : colors.some((c) => ["noir", "bleu", "gris"].includes(c))
      ? "noir"
      : "blanc";
  const frameMaterial: FrameMaterial = colors.some((c) =>
    ["beige", "brun", "vert", "rose"].includes(c)
  )
    ? "bois"
    : "metal";

  return {
    type,
    direction,
    colors: colors.slice(0, 4),
    size,
    frame: hasMarco,
    ...(hasMarco ? { frameColor, frameMaterial } : {}),
    // The light questions only exist for light sculptures.
    ...(type === "luminosa" && lightType ? { lightType } : {}),
    ...(type === "luminosa" && lightDiffusion ? { lightDiffusion } : {}),
    ...(texture ? { texture } : {}),
  };
}
