'use client';

import { useState } from 'react';
import { ArrowRight, Check, Lightbulb, RotateCcw, ShieldCheck } from 'lucide-react';

const rounds = [
  {
    prompt: 'Which of these is usually rebuildable?',
    options: ['A project’s node_modules folder', 'Your photo library', 'A folder of tax records'],
    answer: 0,
    note: 'Package folders can be restored by reinstalling the project dependencies. Still check before clearing.',
  },
  {
    prompt: 'What makes a duplicate worth removing?',
    options: ['The filenames look alike', 'The contents are verified identical', 'They are in different folders'],
    answer: 1,
    note: 'SpaceScope compares file contents byte-for-byte, not just names.',
  },
  {
    prompt: 'A large backup shows up. What’s the careful move?',
    options: ['Delete it to free space', 'Review it manually first', 'Assume it is a cache'],
    answer: 1,
    note: 'Backups and personal data are never treated as automatic cleanup wins.',
  },
];

export function StorageQuest() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const finished = round >= rounds.length;
  const current = rounds[Math.min(round, rounds.length - 1)];

  function choose(index: number) {
    if (picked !== null) return;
    setPicked(index);
    if (index === current.answer) setScore((value) => value + 1);
  }

  function advance() {
    setRound((value) => value + 1);
    setPicked(null);
  }

  function reset() {
    setRound(0);
    setPicked(null);
    setScore(0);
  }

  return (
    <section className="quest-panel" aria-labelledby="quest-title">
      <div className="quest-heading">
        <span className="quest-icon"><Lightbulb size={18} /></span>
        <div><h2 id="quest-title">Storage scout</h2><p>A quick cleanup-safety side quest.</p></div>
        <span className="quest-progress">{finished ? 'COMPLETE' : `${round + 1} / ${rounds.length}`}</span>
      </div>
      <div className="quest-body">
        {finished ? (
          <div className="quest-finish">
            <span className="quest-score"><ShieldCheck size={17} /> {score} of {rounds.length} correct</span>
            <p>Nice scouting. Your choices here don’t affect your files.</p>
            <button type="button" className="quest-next" onClick={reset}>Play again <RotateCcw size={14} /></button>
          </div>
        ) : (
          <>
            <h3>{current.prompt}</h3>
            <div className="quest-options">
              {current.options.map((option, index) => (
                <button
                  type="button"
                  className={`quest-option${picked === index ? (index === current.answer ? ' is-correct' : ' is-wrong') : ''}${picked !== null && index === current.answer ? ' reveals-answer' : ''}`}
                  key={option}
                  onClick={() => choose(index)}
                  disabled={picked !== null}
                >
                  <span className="quest-option-key">{String.fromCharCode(65 + index)}</span>{option}
                  {picked !== null && index === current.answer && <Check size={15} />}
                </button>
              ))}
            </div>
            {picked !== null && (
              <div className="quest-feedback" aria-live="polite">
                <p>{current.note}</p>
                <button type="button" className="quest-next" onClick={advance}>
                  {round === rounds.length - 1 ? 'See results' : 'Next clue'} <ArrowRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <p className="quest-disclaimer">Practice data only · This game never reads or changes your files.</p>
    </section>
  );
}
