import { useEffect, useState } from 'react';
import type { Segment } from '../scheduler/types';
import { processColor } from './colors';

interface Props {
  timeline: Segment[];
  compact?: boolean; // small version used in the comparison grid (no controls)
}

const STEP_MS = 700;

/**
 * Gantt chart: one block per segment, width proportional to its length, time labels at every boundary.
 * Idle CPU time is drawn as a hatched "Idle" block. The full-size chart can be played step by step.
 */
export default function GanttChart({ timeline, compact = false }: Props) {
  const [shown, setShown] = useState(timeline.length);
  const [playing, setPlaying] = useState(false);

  // A new run passes a new timeline. Reset playback so every block shows again;
  // otherwise a run with more blocks than the last one (common in Round Robin) leaves the extra blocks blank.
  const [prevTimeline, setPrevTimeline] = useState(timeline);
  if (timeline !== prevTimeline) {
    setPrevTimeline(timeline);
    setShown(timeline.length);
    setPlaying(false);
  }
  const isPlaying = playing && shown < timeline.length;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => setShown(s => s + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [isPlaying, shown]);

  if (!timeline.length) return null;
  const total = timeline.at(-1)!.end;
  const label = (s: Segment) => (s.pid ?? 'Idle') + ` (${s.start} to ${s.end})`;
  const now = shown ? timeline[shown - 1].end : 0;

  const play = () => {
    if (shown >= timeline.length) setShown(0);
    setPlaying(true);
  };

  return <div className={compact ? 'gantt compact' : 'gantt'}>
    {!compact && <div className="gantt-controls" aria-label="Step-by-step playback">
      <button type="button" onClick={isPlaying ? () => setPlaying(false) : play}>{isPlaying ? '❚❚ Pause' : '▶ Play'}</button>
      <button type="button" disabled={shown === 0} onClick={() => { setPlaying(false); setShown(shown - 1); }}>‹ Back</button>
      <button type="button" disabled={shown >= timeline.length} onClick={() => { setPlaying(false); setShown(shown + 1); }}>Step ›</button>
      <button type="button" disabled={shown >= timeline.length} onClick={() => { setPlaying(false); setShown(timeline.length); }}>Show all</button>
      <span className="gantt-status" aria-live="polite">
        Step {shown} of {timeline.length} · t = {now}
        {shown > 0 && shown < timeline.length && <> · now: <b>{label(timeline[shown - 1])}</b></>}
      </span>
    </div>}

    <div className="gantt-scroll" tabIndex={0} role="img" aria-label={'Gantt chart: ' + timeline.map(label).join(', ')}>
      <div className="gantt-track">
        {timeline.map((s, i) => {
          const visible = i < shown;
          const isLastVisible = i === shown - 1;
          return <div key={s.start} title={label(s)}
            className={'gantt-bar' + (s.pid ? '' : ' idle') + (visible ? '' : ' hidden') + (isLastVisible && isPlaying ? ' current' : '')}
            style={{ flexGrow: s.end - s.start, background: visible ? processColor(s.pid) : undefined }}>
            <span className="gantt-pid">{s.pid ?? 'Idle'}</span>
            {visible && <small className="tick start">{s.start}</small>}
            {isLastVisible && <small className="tick end">{s.end}</small>}
          </div>;
        })}
      </div>
    </div>

    {!compact && <p className="gantt-sequence">
      {timeline.slice(0, shown).map((s, i) => <span key={s.start} className={s.pid ? '' : 'idle-text'}>{i > 0 && ' → '}{label(s)}</span>)}
      {shown === timeline.length && <span className="total"> · Total time: {total}</span>}
    </p>}
  </div>;
}
