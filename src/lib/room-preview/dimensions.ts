// src/lib/room-preview/dimensions.ts
// Turns the free-text `dimensions` of an artwork ("50 x 70 cm", "57 × 73 cm",
// "H 45 cm", "30 x 20 x 15 cm"…) into the real height of the piece, so the
// room preview can show it at its true size.
//
// The admin field does not say which number is the height. The cut-out image
// does, though: it is trimmed to the sculpture's bounding box, so its aspect
// ratio is the piece's own. Among the numbers given, the (height, width) pair
// whose ratio best matches the image is taken.

const MIN_CM = 1;
const MAX_CM = 600;

const UNIT_TO_CM: Record<string, number> = { mm: 0.1, cm: 1, m: 100 };

type ParsedDimensions = {
  values: number[];
  explicitHeight: number | null;
};

export function parseDimensions(text: string | null | undefined): ParsedDimensions {
  if (!text) return { values: [], explicitHeight: null };

  const source = text.toLowerCase().replace(/ /g, " ");
  const pattern =
    /(?:\b(haut(?:eur)?|alt(?:o|ura)?|height|h))?\s*[:.]?\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?(?![a-z])/g;

  const matches = [...source.matchAll(pattern)];
  // A unit written once ("30 x 53 cm") applies to every number before it.
  const lastUnit = [...matches].reverse().find((match) => match[3])?.[3] ?? "cm";

  const values: number[] = [];
  let explicitHeight: number | null = null;

  for (const match of matches) {
    const raw = Number(match[2].replace(",", "."));
    const unit = match[3] ?? lastUnit;
    const cm = raw * (UNIT_TO_CM[unit] ?? 1);

    if (!Number.isFinite(cm) || cm < MIN_CM || cm > MAX_CM) continue;

    values.push(cm);
    if (match[1] && explicitHeight === null) explicitHeight = cm;
  }

  return { values, explicitHeight };
}

/**
 * Real height of the piece in centimetres, or null when it can't be told.
 * `imageAspect` is the cut-out's height / width.
 */
export function resolveHeightCm(
  dimensions: string | null | undefined,
  imageAspect: number
): number | null {
  const { values, explicitHeight } = parseDimensions(dimensions);

  if (explicitHeight !== null) return round(explicitHeight);
  if (values.length === 0) return null;
  if (values.length === 1) return round(values[0]);
  if (!Number.isFinite(imageAspect) || imageAspect <= 0) return null;

  const target = Math.log(imageAspect);
  let best: { height: number; error: number } | null = null;

  for (let i = 0; i < values.length; i += 1) {
    for (let j = 0; j < values.length; j += 1) {
      if (i === j) continue;
      const error = Math.abs(Math.log(values[i] / values[j]) - target);
      if (!best || error < best.error) best = { height: values[i], error };
    }
  }

  return best ? round(best.height) : null;
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}
