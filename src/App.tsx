import { useState } from 'react';
import type { Algo, Process, Result } from './scheduler/types';
import { ALGORITHMS, algorithmInfo } from './scheduler/algorithms';
import { simulate } from './scheduler/simulate';
import { MAX_PROCESSES, emptyRow, validateInput, type InputError, type RowInput } from './scheduler/validate';
import ProcessInput from './components/ProcessInput';
import GanttChart from './components/GanttChart';
import ResultsTable from './components/ResultsTable';
import Comparison, { type Outcomes } from './components/Comparison';
import { download, resultsToCsv } from './components/exportCsv';
import './App.css';

/** Sample input from the project instructions. */
const SAMPLE: RowInput[] = [
  { arrival: '0', burst: '5', priority: '2' },
  { arrival: '1', burst: '3', priority: '1' },
  { arrival: '2', burst: '1', priority: '3' },
];

/** Everything produced by the last successful Run. */
interface Run { algo: Algo; quantum: number; processes: Process[]; outcomes: Outcomes }

/** Runs every algorithm on the same processes so the comparison and the main view stay consistent. */
function runAll(processes: Process[], quantum: number): Outcomes {
  const outcomes = {} as Outcomes;
  for (const a of ALGORITHMS) {
    if (a.needsPriority && processes.some(p => p.priority === undefined)) {
      outcomes[a.id] = 'Enter a priority for every process to compare this algorithm.';
      continue;
    }
    try { outcomes[a.id] = simulate(processes, a.id, quantum); }
    catch (err) { outcomes[a.id] = err instanceof Error ? err.message : 'Could not run this algorithm.'; }
  }
  return outcomes;
}

export default function App() {
  // `rows` is the process queue (P1 = rows[0]). `count` is the text in the Number of processes box.
  const [rows, setRows] = useState<RowInput[]>([]);
  const [count, setCount] = useState('0');
  const [algo, setAlgo] = useState<Algo>('FCFS');
  const [quantum, setQuantum] = useState('2');
  const [errors, setErrors] = useState<InputError[]>([]);
  const [run, setRun] = useState<Run | null>(null);
  const [stale, setStale] = useState(false);
  const [runId, setRunId] = useState(0);

  const changed = () => { if (run) setStale(true); };

  /** Replaces the queue and keeps the Number of processes box in sync with it. */
  function updateRows(next: RowInput[]) {
    setRows(next);
    setCount(String(next.length));
    setErrors([]);
    changed();
  }

  /** Typing a count grows the queue with blank rows (fill them in with Edit) or removes rows from the end. */
  function changeCount(value: string) {
    setCount(value);
    setErrors(errors.filter(e => e.field !== 'count'));
    const n = Number(value.trim());
    if (value.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= MAX_PROCESSES) {
      setRows(n <= rows.length ? rows.slice(0, n) : [...rows, ...Array.from({ length: n - rows.length }, emptyRow)]);
      changed();
    }
  }
  function saveRow(index: number, row: RowInput) {
    updateRows(index === rows.length ? [...rows, row] : rows.map((r, i) => i === index ? row : r));
  }
  function removeRow(index: number) {
    updateRows(rows.filter((_, i) => i !== index)); // later processes move up one number
  }
  function changeAlgo(next: Algo) {
    setAlgo(next);
    setErrors([]);
    changed();
  }

  function runSimulation(selected = algo) {
    const { processes, errors: found } = validateInput(count, rows, selected, quantum);
    setErrors(found);
    if (found.length) {
      const first = found[0];
      document.getElementById(first.row === null ? (first.field === 'count' ? 'form-arrival' : first.field) : 'edit-' + first.row)?.focus();
      return;
    }
    const q = algorithmInfo(selected).needsQuantum ? Number(quantum) : Number(quantum) || 2;
    setRun({ algo: selected, quantum: q, processes, outcomes: runAll(processes, q) });
    setStale(false);
    setRunId(id => id + 1);
    requestAnimationFrame(() => document.getElementById('output')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function reset() {
    setRows([]);
    setCount('0');
    setErrors([]);
    setRun(null);
    setStale(false);
    document.getElementById('form-arrival')?.focus();
  }

  function loadSample() {
    updateRows(SAMPLE);
  }

  /** Comparison "Show" button: switch the main view to another algorithm already computed for this input. */
  function showAlgorithm(next: Algo) {
    setAlgo(next);
    if (run && !stale) setRun({ ...run, algo: next });
    else runSimulation(next);
    setRunId(id => id + 1);
  }

  const outcome = run?.outcomes[run.algo];
  const result = typeof outcome === 'object' ? outcome as Result : undefined;
  const info = run && algorithmInfo(run.algo);
  const title = info ? info.name + (info.needsQuantum ? ` (q = ${run!.quantum})` : '') : '';

  return <div className="app">
    <header className="masthead"><div className="frame mast-inner">
      <span className="brand-mark" aria-hidden="true" />
      <div><h1>CPU Scheduling Simulator</h1><p className="tagline">OSmosis · FCFS · SJF · SRTF · Priority · and more</p></div>
    </div></header>

    <main className="frame">
      <ProcessInput {...{ count, rows, algo, quantum, errors }}
        onCount={changeCount} onSave={saveRow} onRemove={removeRow} onAlgo={changeAlgo}
        onQuantum={value => { setQuantum(value); setErrors(errors.filter(e => e.field !== 'quantum')); changed(); }}
        onRun={() => runSimulation()} onReset={reset} onSample={loadSample} />

      {run && <div id="output">
        {stale && <p className="stale" role="status">Inputs changed since the last run. Press <b>Run</b> to update the results.</p>}

        <section className="panel" aria-labelledby="gantt-heading">
          <div className="panel-head">
            <h2 id="gantt-heading">2 · Gantt chart <span className="algo-tag">{title}</span></h2>
            {result && <div className="export">
              <button type="button" className="ghost" onClick={() => download(`${run.algo}_results.csv`, resultsToCsv(title, result))}>Export CSV</button>
              <button type="button" className="ghost" onClick={() => window.print()}>Print / PDF</button>
            </div>}
          </div>
          <div className="panel-body">
            {result ? <GanttChart key={runId} timeline={result.timeline} /> : <p className="errors">{outcome as string}</p>}
          </div>
        </section>

        {result && <section className="panel" aria-labelledby="results-heading">
          <div className="panel-head"><h2 id="results-heading">3 · Results</h2><span className="unit">time units</span></div>
          <div className="panel-body"><ResultsTable result={result} showPriority={run.processes.some(p => p.priority !== undefined)} /></div>
        </section>}

        <section className="panel no-print" aria-labelledby="compare-heading">
          <div className="panel-head"><h2 id="compare-heading">4 · Compare algorithms</h2><span className="unit">same input, side by side</span></div>
          <div className="panel-body"><Comparison outcomes={run.outcomes} selected={run.algo} quantum={run.quantum} onSelect={showAlgorithm} /></div>
        </section>
      </div>}

      <footer>
        <span>Ties: earlier arrival, then lower process number · Preemptive ties keep the running process · Lower priority number = higher priority</span>
      </footer>
    </main>
  </div>;
}
