import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { playUiSound } from '../utils/sound';

interface EnterNameScreenProps {
  initialName: string;
  soundEnabled: boolean;
  onConfirm: (name: string) => void;
}

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const MAX_LEN = 12;

export const EnterNameScreen: React.FC<EnterNameScreenProps> = ({
  initialName,
  soundEnabled,
  onConfirm,
}) => {
  const [name, setName] = useState(initialName.toUpperCase());
  const [error, setError] = useState('');

  const addLetter = (letter: string) => {
    setError('');
    setName((prev) => {
      if (prev.length >= MAX_LEN) return prev;
      playUiSound('key', soundEnabled);
      return prev + letter;
    });
  };

  const handleClear = () => {
    setError('');
    setName('');
    playUiSound('close', soundEnabled);
  };

  const handleSubmit = () => {
    if (name.length < 1) {
      setError('Enter at least 1 letter (A–Z) to continue.');
      playUiSound('error', soundEnabled);
      return;
    }
    playUiSound('select', soundEnabled);
    onConfirm(name);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        addLetter(e.key.toUpperCase());
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setError('');
        setName((prev) => {
          if (!prev.length) return prev;
          playUiSound('key', soundEnabled);
          return prev.slice(0, -1);
        });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <>
      <div className="scene-shade" />
      <motion.section
        className="name-panel"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Player setup"
      >
        <div className="name-panel-rule" />
        <div className="name-eyebrow">AETHER &nbsp;/&nbsp; PLAYER SETUP</div>
        <h1 className="name-title">Enter your name</h1>
        <p className="name-subtitle">Choose 1–12 letters for your player profile.</p>

        <div className="name-input-box" aria-live="polite">
          <div className="name-caret" />
          <span className="name-value">{name}</span>
          {name.length > 0 && (
            <span className="name-counter">
              {name.length} / {MAX_LEN}
            </span>
          )}
        </div>

        <div className="keyboard-wrap" role="group" aria-label="Virtual keyboard">
          {ROWS.map((row, rIdx) => (
            <div className="kb-row" key={rIdx}>
              {row.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  className="kb-key"
                  onClick={() => addLetter(letter)}
                >
                  {letter}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="name-actions">
          <button type="button" className="btn-clear" onClick={handleClear}>
            Clear
          </button>
          <button
            type="button"
            className="btn-continue"
            onClick={handleSubmit}
            aria-disabled={name.length === 0}
          >
            Continue
          </button>
        </div>

        {error && <div className="name-error">{error}</div>}
      </motion.section>
    </>
  );
};
