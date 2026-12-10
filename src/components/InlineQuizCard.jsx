import React, { useState, useMemo } from 'react';
import {
  CheckCircle2, XCircle, AlertCircle, ChevronLeft, ChevronRight,
  Check, RotateCcw, Shuffle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { scoreAnswer, getAnswerScore, roundScore, getMaxSelections } from '../utils/scoring';

export default function InlineQuizCard({ questions, title, storageKey }) {
  const [order, setOrder] = useState(() => questions.map((_, i) => i));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [answers, setAnswers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch {
      return {};
    }
  });
  const [onlyErrors, setOnlyErrors] = useState(false);

  const orderedQuestions = useMemo(() => {
    const base = order.map(i => questions[i]).filter(Boolean);
    if (!onlyErrors) return base;
    return base.filter(q => answers[q.id] && getAnswerScore(answers[q.id]) < 1);
  }, [order, questions, onlyErrors, answers]);

  const currentQ = orderedQuestions[currentIndex] || null;
  const recordedState = currentQ ? answers[currentQ.id] : null;
  const isAnswered = Boolean(recordedState);
  const maxSelections = getMaxSelections(currentQ);

  const answeredCount = Object.keys(answers).filter(id => questions.some(q => q.id === id)).length;
  const totalScore = roundScore(
    questions.reduce((acc, q) => acc + getAnswerScore(answers[q.id]), 0)
  );
  const scorePercent = answeredCount > 0 ? Math.round((totalScore / answeredCount) * 100) : 0;

  const goTo = (idx) => {
    setCurrentIndex(idx);
    const targetQ = orderedQuestions[idx];
    const rec = targetQ ? answers[targetQ.id] : null;
    setSelectedOptions(rec ? rec.selected || [] : []);
  };

  const toggleOption = (optId) => {
    if (isAnswered || !currentQ) return;
    if (currentQ.is_multiple) {
      if (selectedOptions.includes(optId)) {
        setSelectedOptions(selectedOptions.filter(x => x !== optId));
      } else {
        if (maxSelections && selectedOptions.length >= maxSelections) return;
        setSelectedOptions([...selectedOptions, optId]);
      }
    } else {
      setSelectedOptions([optId]);
    }
  };

  const submitAnswer = () => {
    if (!currentQ || selectedOptions.length === 0 || isAnswered) return;
    const result = scoreAnswer(selectedOptions, currentQ.correct_answers);
    if (result.isCorrect) {
      try {
        confetti({
          particleCount: 25,
          spread: 55,
          origin: { y: 0.8 },
          colors: ['#729f7b', '#b95931', '#d7b16a'],
        });
      } catch {}
    }
    const next = {
      ...answers,
      [currentQ.id]: {
        selected: selectedOptions,
        isCorrect: result.isCorrect,
        isPartial: result.isPartial,
        score: result.score,
        hits: result.hits,
        wrong: result.wrong,
        totalCorrect: result.totalCorrect,
      },
    };
    setAnswers(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const shuffleQuestions = () => {
    const arr = questions.map((_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setOrder(arr);
    setOnlyErrors(false);
    setCurrentIndex(0);
    setSelectedOptions([]);
  };

  const resetProgress = () => {
    if (window.confirm('¿Reiniciar tus respuestas de esta práctica?')) {
      setAnswers({});
      setOnlyErrors(false);
      setCurrentIndex(0);
      setSelectedOptions([]);
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }
  };

  if (!currentQ) {
    return (
      <div className="academic-card-elevated rounded-[20px] p-6 text-center space-y-3">
        <p className="font-display font-bold text-base" style={{ color: 'var(--ink)' }}>
          {onlyErrors ? 'No tenés errores pendientes en esta práctica.' : 'No hay preguntas disponibles.'}
        </p>
        {onlyErrors && (
          <button
            onClick={() => { setOnlyErrors(false); setCurrentIndex(0); }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white"
            style={{ backgroundColor: 'var(--clay)' }}
          >
            Ver todas las preguntas
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="academic-card-elevated rounded-[20px] p-5 sm:p-7 space-y-5">
      {/* Header stats & controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--line)' }}>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--clay)' }}>
            {title}
          </span>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs" style={{ color: 'var(--ink-soft)' }}>
            <span className="font-mono font-bold px-2 py-0.5 rounded-md" style={{ backgroundColor: 'var(--cream-2)', color: 'var(--ink)' }}>
              Pregunta {currentIndex + 1} de {orderedQuestions.length}
            </span>
            <span>• Respondidas: <strong>{answeredCount}/{questions.length}</strong></span>
            <span>• Aciertos: <strong>{totalScore}</strong> ({scorePercent}%)</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { setOnlyErrors(v => !v); setCurrentIndex(0); }}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border transition-all"
            style={
              onlyErrors
                ? { backgroundColor: 'var(--clay)', color: '#fff', borderColor: 'var(--clay)' }
                : { backgroundColor: 'var(--cream)', color: 'var(--ink-soft)', borderColor: 'var(--line)' }
            }
          >
            Solo Errores
          </button>
          <button
            onClick={shuffleQuestions}
            title="Mezclar orden"
            className="p-2 rounded-xl border transition-all"
            style={{ backgroundColor: 'var(--cream)', borderColor: 'var(--line)', color: 'var(--ink-soft)' }}
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button
            onClick={resetProgress}
            title="Reiniciar práctica"
            className="p-2 rounded-xl border transition-all"
            style={{ backgroundColor: 'var(--cream)', borderColor: 'var(--line)', color: 'var(--ink-soft)' }}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category & multi badge */}
      <div className="flex flex-wrap items-center gap-2">
        {currentQ.tag && (
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-md" style={{ backgroundColor: 'var(--ochre-tint)', color: 'var(--ochre-ink)' }}>
            {currentQ.tag}
          </span>
        )}
        {currentQ.is_multiple && (
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-md border" style={{ backgroundColor: 'var(--plum-tint)', color: 'var(--plum-deep)', borderColor: '#e4c7e1' }}>
            {maxSelections ? `Elegí ${maxSelections} opciones (${(isAnswered ? recordedState.selected : selectedOptions).length}/${maxSelections})` : 'Selección Múltiple'}
          </span>
        )}
      </div>

      {/* Prompt */}
      <p className="font-medium text-base sm:text-lg leading-relaxed whitespace-pre-line" style={{ color: 'var(--ink)' }}>
        {currentQ.prompt}
      </p>

      {/* Options */}
      <div className="space-y-2.5">
        {currentQ.options.map((opt) => {
          const activeSel = isAnswered ? (recordedState?.selected || []) : selectedOptions;
          const isSelected = activeSel.includes(opt.id);
          const isCorrect = currentQ.correct_answers.includes(opt.id);

          let cardStyle = { backgroundColor: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--ink)' };
          let badgeStyle = { backgroundColor: 'var(--cream-2)', borderColor: 'var(--line)', color: 'var(--ink-soft)' };

          if (isAnswered) {
            if (isCorrect) {
              cardStyle = { backgroundColor: 'var(--sage-tint)', borderColor: 'var(--sage-deep)', color: 'var(--sage-ink)', fontWeight: 500 };
              badgeStyle = { backgroundColor: 'var(--sage-deep)', borderColor: 'var(--sage-deep)', color: '#fff' };
            } else if (isSelected && !isCorrect) {
              cardStyle = { backgroundColor: 'var(--clay-tint)', borderColor: 'var(--clay-deep)', color: 'var(--clay-ink)' };
              badgeStyle = { backgroundColor: 'var(--clay-deep)', borderColor: 'var(--clay-deep)', color: '#fff' };
            } else {
              cardStyle = { backgroundColor: 'var(--cream)', borderColor: 'var(--line)', color: 'var(--ink-faint)', opacity: 0.65 };
            }
          } else if (isSelected) {
            cardStyle = { backgroundColor: 'var(--cream-2)', borderColor: 'var(--clay)', color: 'var(--ink)', fontWeight: 500 };
            badgeStyle = { backgroundColor: 'var(--clay)', borderColor: 'var(--clay)', color: '#fff' };
          }

          return (
            <button
              key={opt.id}
              onClick={() => toggleOption(opt.id)}
              disabled={isAnswered}
              className="w-full text-left p-3.5 sm:p-4 min-h-[50px] rounded-2xl border transition-all flex items-start space-x-3 active:scale-[0.99]"
              style={cardStyle}
            >
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border" style={badgeStyle}>
                {isAnswered && isCorrect ? <Check className="w-4 h-4 stroke-[3]" /> : opt.id}
              </div>
              <div className="text-sm sm:text-base leading-snug pt-0.5 flex-1">{opt.text}</div>
            </button>
          );
        })}
      </div>

      {/* Confirm button */}
      {!isAnswered && (
        <div className="flex justify-end pt-1">
          <button
            onClick={submitAnswer}
            disabled={selectedOptions.length === 0}
            className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 text-white font-semibold rounded-xl transition-all disabled:opacity-40"
            style={{ backgroundColor: 'var(--clay)', boxShadow: 'var(--shadow-sm)' }}
          >
            {currentQ.is_multiple
              ? maxSelections
                ? `Confirmar Selección (${selectedOptions.length}/${maxSelections})`
                : `Confirmar Selección (${selectedOptions.length})`
              : selectedOptions.length === 0
                ? 'Elegí una opción'
                : `Confirmar respuesta (${selectedOptions[0]})`}
          </button>
        </div>
      )}

      {/* Feedback */}
      {isAnswered && (
        <div className="space-y-3 pt-2">
          <div
            className="p-4 rounded-2xl flex items-start space-x-3 border"
            style={
              recordedState?.isCorrect
                ? { backgroundColor: 'var(--sage-tint)', borderColor: 'var(--sage)', color: 'var(--sage-ink)' }
                : getAnswerScore(recordedState) > 0
                  ? { backgroundColor: 'var(--ochre-tint)', borderColor: 'var(--ochre)', color: 'var(--ochre-ink)' }
                  : { backgroundColor: 'var(--clay-tint)', borderColor: 'var(--clay)', color: 'var(--clay-ink)' }
            }
          >
            {recordedState?.isCorrect ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--sage-deep)' }} />
            ) : getAnswerScore(recordedState) > 0 ? (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#9c7118' }} />
            ) : (
              <XCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--clay-deep)' }} />
            )}
            <div className="text-sm">
              <p className="font-display font-bold">
                {recordedState?.isCorrect
                  ? '¡Respuesta Correcta! (+1)'
                  : getAnswerScore(recordedState) > 0
                    ? `Respuesta Parcial (+${getAnswerScore(recordedState)} pts — ${recordedState.hits} de ${recordedState.totalCorrect})`
                    : 'Respuesta Incorrecta (0 pts)'}
              </p>
              <p className="mt-0.5 text-xs opacity-90">
                Correcta(s): <strong className="underline uppercase">{currentQ.correct_answers.join(', ')}</strong>
              </p>
            </div>
          </div>

          {currentQ.explanation && (
            <div className="p-4 rounded-2xl border text-xs sm:text-sm" style={{ backgroundColor: 'var(--cream)', borderColor: 'var(--line)', color: 'var(--ink-soft)' }}>
              {currentQ.explanation}
            </div>
          )}
        </div>
      )}

      {/* Prev / Next */}
      <div className="pt-4 border-t flex items-center justify-between" style={{ borderColor: 'var(--line)' }}>
        <button
          onClick={() => goTo(Math.max(0, currentIndex - 1))}
          disabled={currentIndex === 0}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-40"
          style={{ backgroundColor: 'var(--cream-2)', color: 'var(--ink)' }}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Anterior</span>
        </button>

        <button
          onClick={() => goTo(Math.min(orderedQuestions.length - 1, currentIndex + 1))}
          disabled={currentIndex >= orderedQuestions.length - 1}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
          style={{ backgroundColor: 'var(--ink)' }}
        >
          <span>Siguiente</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
