import { useState } from 'react';
import type { Segment } from '../scheduler/types';

const windowSize = 32;

export default function GanttChart({ timeline }: { timeline: Segment[] }) {
  const end = timeline[timeline.length - 1].end;
  const [page, setPage] = useState(0);
  const start = page * windowSize;
  const stop = Math.min(end, start + windowSize);
  const visible = timeline.filter(s => s.end > start && s.start < stop);
  const tickWidth = Math.max(38, String(stop).length * 8 + 12);
  return <>
    <div className="timeline-meta"><span>CPU execution order</span><span>{end} ticks total</span></div>
    <div className="chart-scroll" tabIndex={0} aria-label="Execution timeline"><div className="chart-track" style={{ minWidth: (stop - start) * tickWidth }}>
      <div className="chart-bars">{visible.map(s => {
        const from = Math.max(s.start, start), to = Math.min(s.end, stop);
        return <div key={s.start} className={'bar' + (s.pid ? '' : ' idle')} style={{ flex: to - from }}
          title={(s.pid ?? 'Idle') + ' · ticks ' + s.start + '–' + s.end}>
          <span>{s.pid ?? 'Idle'}</span><small>{from}</small>
        </div>;
      })}</div>
      <span className="last-tick">{stop}</span>
    </div></div>
    {end > windowSize && <div className="paging"><button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Ticks {start}–{stop}</span><button disabled={stop === end} onClick={() => setPage(page + 1)}>Next</button></div>}
  </>;
}
