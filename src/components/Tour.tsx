import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** One stop of the guided demo. `target` is a CSS selector; leave it out for a centred card. */
export interface TourStep {
  target?: string;
  title: string;
  body: React.ReactNode;
  /** Runs when the step opens, e.g. load the sample or press Run for the user. */
  before?: () => void;
}

interface Box { target: string; top: number; left: number; width: number; height: number }

const PAD = 8;      // space between the highlighted element and the spotlight edge
const CARD_W = 340; // card width in px (matches .tour-card in App.css)

/**
 * Guided walkthrough: dims the page, cuts a spotlight around the current element,
 * and shows a card with Back / Next. Esc closes, arrow keys move between steps.
 */
export default function Tour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [measured, setMeasured] = useState<Box | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState(240);

  // Track the card's real height (it changes with each step's text) so placement is exact.
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const observer = new ResizeObserver(() => setCardHeight(card.offsetHeight));
    observer.observe(card);
    return () => observer.disconnect();
  }, []);
  const step = steps[index];
  const last = index === steps.length - 1;
  const box = measured && measured.target === step.target ? measured : null; // ignore the previous step's box

  // Moving to a step first runs its action (load the sample, press Run, ...).
  // A ref keeps the keyboard handler pointing at the latest steps and index.
  const go = (next: number) => {
    if (next < 0 || next >= steps.length) return;
    steps[next].before?.();
    setIndex(next);
  };
  const goRef = useRef(go);
  useLayoutEffect(() => { goRef.current = go; });

  // Wait (up to ~1 s) for the step's element to appear, then scroll it into view.
  useEffect(() => {
    if (!step.target) return;
    let tries = 0, frame = 0;
    const find = () => {
      const el = document.querySelector(step.target!);
      // Tall elements scroll to the top of the window so there is room for the card.
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: el.getBoundingClientRect().height > innerHeight * 0.5 ? 'start' : 'center' }); return; }
      if (tries++ < 60) frame = requestAnimationFrame(find);
    };
    frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, [step.target]);

  // Keep the spotlight on the element while the page scrolls, resizes or re-renders.
  useEffect(() => {
    if (!step.target) return;
    let frame = 0;
    const measure = () => {
      const el = document.querySelector(step.target!);
      if (el) {
        const r = el.getBoundingClientRect();
        const target = step.target!;
        setMeasured(b => b && b.target === target && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height
          ? b : { target, top: r.top, left: r.left, width: r.width, height: r.height });
      }
      frame = requestAnimationFrame(measure);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [step.target]);

  useLayoutEffect(() => { cardRef.current?.focus(); }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goRef.current(index + 1);
      else if (e.key === 'ArrowLeft') goRef.current(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, index]);

  // Place the card where it does not cover the element: below, above, right, left,
  // or (for very large elements) pinned to the bottom corner of the window.
  const vw = window.innerWidth, vh = window.innerHeight;
  const width = Math.min(CARD_W, vw - 24);
  const h = cardHeight, gap = PAD + 12, edge = 12;
  let cardStyle: React.CSSProperties = { width, left: (vw - width) / 2, top: Math.max((vh - h) / 2, edge) };
  if (box) {
    const bottom = box.top + box.height, right = box.left + box.width;
    const left = Math.min(Math.max(box.left, edge), vw - width - edge);
    const top = Math.min(Math.max(box.top, edge), vh - h - edge);
    if (bottom + gap + h <= vh - edge) cardStyle = { width, left, top: bottom + gap };
    else if (box.top - gap - h >= edge) cardStyle = { width, left, top: box.top - gap - h };
    else if (right + gap + width <= vw - edge) cardStyle = { width, left: right + gap, top };
    else if (box.left - gap - width >= edge) cardStyle = { width, left: box.left - gap - width, top };
    else cardStyle = { width, left: vw - width - edge, top: vh - h - edge };
  }

  return <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
    {box
      ? <div className="tour-spot" style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 }} />
      : <div className="tour-dim" />}
    <div className="tour-card" ref={cardRef} tabIndex={-1} style={cardStyle}>
      <p className="tour-progress">Step {index + 1} of {steps.length}</p>
      <h3 id="tour-title">{step.title}</h3>
      <div className="tour-body">{step.body}</div>
      <div className="tour-dots" aria-hidden="true">
        {steps.map((_, i) => <span key={i} className={i === index ? 'on' : ''} />)}
      </div>
      <div className="tour-actions">
        <button type="button" className="link" onClick={onClose}>{last ? 'Close' : 'Skip tour'}</button>
        <span>
          <button type="button" disabled={index === 0} onClick={() => go(index - 1)}>‹ Back</button>
          <button type="button" className="primary" onClick={last ? onClose : () => go(index + 1)}>{last ? 'Finish' : 'Next ›'}</button>
        </span>
      </div>
    </div>
  </div>;
}
