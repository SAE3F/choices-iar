/**
 * Computes partial credit in [0, 1] for single or multiple choice questions.
 * - Wrong selections do NOT subtract points (since multiple-choice questions are capped at N selections).
 * - Example: 1 correct + 1 wrong out of 2 -> 1 / 2 = 0.5.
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

  const raw = Math.min(1, hits / correctSet.size);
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

/**
 * Returns the maximum number of selectable options for a question.
 * Single choice -> 1; Multiple choice -> number of correct answers (or explicit N in prompt), or null if unspecified.
 */
export function getMaxSelections(q) {
  if (!q) return 1;
  if (!q.is_multiple) return 1;
  const correctArr = q.correct_options || q.correct_answers || [];
  if (correctArr.length >= 2) return correctArr.length;
  const m = String(q.prompt || '').match(/(?:marque|seleccione|elija|indique)\s+(\d+)/i);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 2 && n <= 10) return n;
  }
  return null;
}

export function getAnswerScore(record) {
  if (!record) return 0;
  if (typeof record.score === 'number') return record.score;
  return record.isCorrect ? 1 : 0;
}

export function roundScore(val) {
  return Math.round((val || 0) * 100) / 100;
}
