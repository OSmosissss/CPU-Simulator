import type { Algo } from '../scheduler/types';
import { algorithms } from './workload';
import { averages, simulate } from '../scheduler/simulate';

export type Outcome = { result: ReturnType<typeof simulate>; error?: never } | { error: string; result?: never };
export default function ComparisonTable({ outcomes, algo, quantum }: { outcomes: Record<Algo, Outcome>; algo: Algo; quantum: string }) {
  return <div className="scroll"><table aria-label="Algorithm comparison"><thead><tr><th>Algorithm</th><th>Avg. waiting</th><th>Avg. turnaround</th><th>Avg. response</th></tr></thead>
    <tbody>{(Object.keys(algorithms) as Algo[]).map(id => {
      const outcome = outcomes[id];
      const mean = outcome.result && averages(outcome.result.metrics);
      return <tr className={id === algo ? 'selected' : ''} key={id}><th scope="row" title={algorithms[id]}>{id}{id === 'RR' && outcome.result && <small> · q = {quantum || '—'}</small>}{id === algo && <small> · selected</small>}</th>
        {mean ? <><td>{mean.waiting.toFixed(2)}</td><td>{mean.turnaround.toFixed(2)}</td><td>{mean.response.toFixed(2)}</td></> : <td colSpan={3}>{outcome.error}</td>}</tr>;
    })}</tbody></table></div>;
}
