// The **?** next to any money word: tap it for a short explanation. The words come
// from the demo data (demoRead('glossary')); nothing is hard-coded here.

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { demoRead } from '../demo/demoData';
import { glossaryWords } from '../kid/dataWords';
import './Glossary.css';

type Glossary = Map<string, { term: string; text: string }>;
const GlossaryContext = createContext<Glossary | null>(null);

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const [glossary, setGlossary] = useState<Glossary | null>(null);
  useEffect(() => {
    let alive = true;
    void demoRead<{ term: string; kid_text: string }[]>('glossary').then(({ data }) => {
      if (!alive || !data) return;
      setGlossary(
        new Map(
          data.map((g) => [
            g.term.toLowerCase(),
            { term: g.term, text: glossaryWords(g.term, g.kid_text) },
          ]),
        ),
      );
    });
    return () => {
      alive = false;
    };
  }, []);
  return <GlossaryContext.Provider value={glossary}>{children}</GlossaryContext.Provider>;
}

/** A small "?" that explains a glossary term. Renders nothing if the term isn't in the glossary.
 * `live` adds lines worked out for the student (their own rate and figures), after the
 * glossary's words. */
export function Explain({
  term,
  label,
  light = false,
  live = [],
}: {
  term: string;
  /** The name this screen uses for the term, if it isn't the glossary's. */
  label?: string;
  light?: boolean;
  live?: string[];
}) {
  const glossary = useContext(GlossaryContext);
  const [open, setOpen] = useState(false);
  const id = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const entry = glossary?.get(term.toLowerCase());

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!entry) return null;
  const name = label ?? entry.term;
  return (
    <>
      <button
        type="button"
        className={light ? 'explain explain--light' : 'explain'}
        aria-label={`What does "${name}" mean?`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        ?
      </button>
      {open && (
        <div className="explain__backdrop" onClick={() => setOpen(false)}>
          <div
            className="explain__card"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-t`}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={`${id}-t`}>{name}</h2>
            <p>{entry.text}</p>
            {live.map((line) => (
              <p key={line} className="explain__live">
                {line}
              </p>
            ))}
            <button
              ref={closeRef}
              type="button"
              className="explain__close"
              onClick={() => setOpen(false)}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
