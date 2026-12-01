import type { Algo, Result } from '../scheduler/types';
import { ALGORITHMS } from '../scheduler/algorithms';
import { formatAverage } from '../scheduler/simulate';
import GanttChart from './GanttChart';

/** Each algorithm's result on the same input, or the reason it could not run. */
export type Outcomes = Record<Algo, Result | string>;

/** Side-by-side comparison of every algorithm on the same processes. */
export default function Comparison({ outcomes, selected, quantum, onSelect }:
  { outcomes: Outcomes; selected: Algo; quantum: number; onSelect: (algo: Algo) => void }) {
  const results = ALGORITHMS.flatMap(a => typeof outcomes[a.id] === 'string' ? [] : [(outcomes[a.id] as Result).averages.waiting]);
  const best = Math.min(...results.map(v => Number(formatAverage(v))));

  return <>
    <div className="scroll">
      <table className="compare-table">
        <thead><tr>
          <th scope="col">Algorithm</th><th scope="col">Avg. turnaround</th><th scope="col">Avg. waiting</th>
          <th scope="col">Avg. response</th><th scope="col">Finish time</th><th scope="col" aria-label="Actions" />
        </tr></thead>
        <tbody>{ALGORITHMS.map(a => {
          const outcome = outcomes[a.id];
          const name = <>{a.name}{a.id === 'RR' && ` (q = ${quantum})`}{a.bonus && <span className="tag">bonus</span>}</>;
          if (typeof outcome === 'string') return <tr key={a.id} className="muted"><th scope="row">{name}</th><td colSpan={5}>{outcome}</td></tr>;
          const isBest = formatAverage(outcome.averages.waiting) === formatAverage(best);
          return <tr key={a.id} className={a.id === selected ? 'selected' : ''}>
            <th scope="row">{name}</th>
            <td>{formatAverage(outcome.averages.turnaround)}</td>
            <td className={isBest ? 'best' : ''}>{formatAverage(outcome.averages.waiting)}{isBest && <span className="tag good">lowest</span>}</td>
            <td>{formatAverage(outcome.averages.response)}</td>
            <td>{outcome.timeline.at(-1)!.end}</td>
            <td><button type="button" className="link" disabled={a.id === selected} onClick={() => onSelect(a.id)}>
              {a.id === selected ? 'Showing' : 'Show'}</button></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <div className="compare-grid">
      {ALGORITHMS.map(a => {
        const outcome = outcomes[a.id];
        if (typeof outcome === 'string') return null;
        return <figure key={a.id} className={a.id === selected ? 'selected' : ''}>
          <figcaption>{a.name}{a.id === 'RR' && ` (q = ${quantum})`}</figcaption>
          <GanttChart timeline={outcome.timeline} compact />
        </figure>;
      })}
    </div>
  </>;
}
