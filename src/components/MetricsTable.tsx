import type { Metrics } from '../scheduler/types';
import { averages } from '../scheduler/simulate';

export default function MetricsTable({ metrics }: { metrics: Metrics[] }) {
  const mean = averages(metrics);
  return <div className="scroll"><table aria-label="Process metrics"><thead><tr>
    {['Process', 'Completion', 'Turnaround', 'Waiting', 'Response'].map(s => <th key={s}>{s}</th>)}
  </tr></thead><tbody>{metrics.map(m => <tr key={m.id}>
    <th scope="row">{m.id}</th><td>{m.completion}</td><td>{m.turnaround}</td><td>{m.waiting}</td><td>{m.response}</td>
  </tr>)}</tbody><tfoot><tr><th>Average</th><td>—</td><td>{mean.turnaround.toFixed(2)}</td><td>{mean.waiting.toFixed(2)}</td><td>{mean.response.toFixed(2)}</td></tr></tfoot></table></div>;
}
