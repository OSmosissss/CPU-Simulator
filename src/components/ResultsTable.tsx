import type { Result } from '../scheduler/types';
import { formatAverage } from '../scheduler/simulate';

/** Per-process results plus averages written out as (a + b + c) / n = x.xx. */
export default function ResultsTable({ result, showPriority }: { result: Result; showPriority: boolean }) {
  const { metrics, averages } = result;
  const n = metrics.length;
  const formula = (values: number[], avg: number) => `(${values.join(' + ')}) / ${n} = ${formatAverage(avg)}`;

  return <>
    <div className="scroll">
      <table className="results-table">
        <thead><tr>
          <th scope="col">Process</th><th scope="col">Arrival</th><th scope="col">Burst</th>
          {showPriority && <th scope="col">Priority</th>}
          <th scope="col">Completion</th><th scope="col">Turnaround</th><th scope="col">Waiting</th><th scope="col">Response</th>
        </tr></thead>
        <tbody>{metrics.map(m => <tr key={m.id}>
          <th scope="row">{m.id}</th><td>{m.arrival}</td><td>{m.burst}</td>
          {showPriority && <td>{m.priority ?? '—'}</td>}
          <td>{m.completion}</td><td>{m.turnaround}</td><td>{m.waiting}</td><td>{m.response}</td>
        </tr>)}</tbody>
        <tfoot><tr>
          <th scope="row" colSpan={showPriority ? 5 : 4}>Average</th>
          <td>{formatAverage(averages.turnaround)}</td><td>{formatAverage(averages.waiting)}</td><td>{formatAverage(averages.response)}</td>
        </tr></tfoot>
      </table>
    </div>
    <dl className="averages">
      <div><dt>Average turnaround time</dt><dd>{formula(metrics.map(m => m.turnaround), averages.turnaround)}</dd></div>
      <div><dt>Average waiting time</dt><dd>{formula(metrics.map(m => m.waiting), averages.waiting)}</dd></div>
      <div><dt>Average response time</dt><dd>{formula(metrics.map(m => m.response), averages.response)}</dd></div>
    </dl>
    <p className="formulas">Turnaround = Completion − Arrival · Waiting = Turnaround − Burst · Response = First run − Arrival</p>
  </>;
}
