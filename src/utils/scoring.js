/**
 * Computes partial credit in [0, 1] for single or multiple choice questions.
 * - Single choice (1 correct option): 1 if exact match, else 0.
 * - Multiple choice (>1 correct options):
 *   raw = (hits - wrong) / correctSet.size, clamped to [0, 1], rounded to 2 decimals.
 *   Example: 1 of 2 correct with 0 wrong -> 0.5.
 */
export function scoreAnswer(selectedOptions = [], correctOptions = []) {
  const correctSet = new Set(
    (correctOptions || []).map((x) => String(x).trim().toUpperCase()).filter(Boolean)
  );
  const selectedSet = new Set(
    (selectedOptions || []).map((x) => String(x).trim().toUpperCase()).filter(Boolean)
  );

  if (correctSet.size === 0 || selectedSet.size === 0) {
    return {
      score: 0,
      isCorrect: false,
      isPartial: false,
      hits: 0,
      wrong: 0,
      totalCorrect: correctSet.size,
    };
  }

  let hits = 0;
  let wrong = 0;
  for (const s of selectedSet) {
    if (correctSet.has(s)) hits++;
    else wrong++;
  }

  const raw = Math.max(0, (hits - wrong) / correctSet.size);
  const score = Math.round(raw * 100) / 100;
  const isCorrect = hits === correctSet.size && wrong === 0;
  const isPartial = !isCorrect && score > 0;

  return {
    score,
    isCorrect,
    isPartial,
    hits,
    wrong,
    totalCorrect: correctSet.size,
  };
}

export function getAnswerScore(record) {
  if (!record) return 0;
  if (typeof record.score === 'number') return record.score;
  return record.isCorrect ? 1 : 0;
}

export function roundScore(val) {
  return Math.round((val || 0) * 100) / 100;
}
