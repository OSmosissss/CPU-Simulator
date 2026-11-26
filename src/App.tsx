import { useMemo, useState } from 'react';
import type { Algo, Process } from './scheduler/types';
import { isAlgorithmEnabled, simulate } from './scheduler/simulate';
import ProcessForm from './components/ProcessForm';
import GanttChart from './components/GanttChart';
import MetricsTable from './components/MetricsTable';
import ComparisonTable, { type Outcome } from './components/ComparisonTable';
import { algorithms } from './components/workload';
import './App.css';

export default function App() {
  const [processes, setProcesses] = useState<Process[]>([]);
  const [algo, setAlgo] = useState<Algo>('FCFS');
  const [quantum, setQuantum] = useState('2');
  const outcomes = useMemo(() => {
    const all = {} as Record<Algo, Outcome>;
    for (const id of Object.keys(algorithms) as Algo[]) {
      if (!isAlgorithmEnabled(id)) {
        all[id] = { error: 'Unavailable' };
        continue;
      }
      try { all[id] = { result: simulate(processes, id, Number(quantum)) }; }
      catch (err) { all[id] = { error: err instanceof Error ? err.message : 'Unable to simulate this workload.' }; }
    }
    return all;
  }, [processes, quantum]);
  const outcome = outcomes[algo];
  const result = processes.length ? outcome.result : undefined;
  const duration = result?.timeline.at(-1)?.end;
  return <div className="app">
    <header className="masthead"><div className="frame mast-inner">
      <div className="brand"><span className="brand-mark" aria-hidden="true"><i/></span>CPU Simulator</div>
      <span className="mast-rule"/><span className="workspace-label">Scheduling workspace</span>
    </div></header>
    <main className="frame">
      <ProcessForm {...{ processes, setProcesses, algo, setAlgo, quantum, setQuantum }} />
      <section className="panel" aria-labelledby="timeline-heading"><div className="panel-head">
        <div className="section-title"><span className="module-icon bars-icon" aria-hidden="true">▥</span><h2 id="timeline-heading">Execution timeline</h2></div><span className="algo-tag">{algo}</span></div>
        <div className="panel-body">{result ? <GanttChart key={JSON.stringify([processes, algo, algo === 'RR' ? quantum : null])} timeline={result.timeline}/> :
          <div className="empty-timeline"><strong>{outcome.error ?? 'Add a process to begin.'}</strong><p>{outcome.error ? 'Update the workload to calculate the timeline.' : 'Your Gantt chart will appear here.'}</p></div>}</div></section>
      <section className="panel" aria-labelledby="metrics"><div className="panel-head"><h2 id="metrics">Process metrics</h2><span className="unit">Time in ticks</span></div>
        <div className="panel-body">{result ? <MetricsTable metrics={result.metrics}/> : <p className="empty-line">{outcome.error ? 'Update the workload to calculate metrics.' : 'Add a process to see its completion, turnaround, waiting, and response times.'}</p>}</div></section>
      <section className="panel" aria-labelledby="comparison"><div className="panel-head"><h2 id="comparison">Algorithm comparison</h2><span className="unit">Averages in ticks</span></div>
        <div className="panel-body">{processes.length ? <ComparisonTable {...{outcomes, algo, quantum}}/> : <p className="empty-line">Add a process to see average scheduling times.</p>}</div></section>
      <footer><span>CPU Simulator</span><span>{processes.length} processes · {duration ?? '—'} ticks</span></footer>
    </main>
  </div>;
}
