import { useRef, useState } from 'react';
import type { Algo, Process, Result } from './scheduler/types';
import { ALGORITHMS, algorithmInfo } from './scheduler/algorithms';
import { simulate } from './scheduler/simulate';
import { MAX_PROCESSES, emptyRow, validateInput, type InputError, type RowInput } from './scheduler/validate';
import ProcessInput from './components/ProcessInput';
import GanttChart from './components/GanttChart';
import ResultsTable from './components/ResultsTable';
import Comparison, { type Outcomes } from './components/Comparison';
import { download, resultsToCsv } from './components/exportCsv';
import Tour, { type TourStep } from './components/Tour';
import Logo from './components/Logo';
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
  const [touring, setTouring] = useState(false);
  // Rows cut off by lowering the Number of processes box, kept so raising it again brings them back.
  const trimmed = useRef<RowInput[]>([]);

  const changed = () => { if (run) setStale(true); };

  /** Replaces the queue and keeps the Number of processes box in sync with it. */
  function updateRows(next: RowInput[]) {
    trimmed.current = []; // an edit to the queue itself makes the cut-off rows out of date
    setRows(next);
    setCount(String(next.length));
    setErrors([]);
    changed();
  }

  /**
   * Typing a count removes rows from the end or grows the queue. Removed rows are kept aside and come back
   * first when the count goes up again, so typing "10" over "3" (which passes through "1") keeps P2 and P3.
   * Any rows still missing are added blank (fill them in with Edit).
   */
  function changeCount(value: string) {
    setCount(value);
    setErrors(errors.filter(e => e.field !== 'count'));
    const n = Number(value.trim());
    if (value.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= MAX_PROCESSES && n !== rows.length) {
      const all = [...rows, ...trimmed.current];
      const next = all.slice(0, n);
      while (next.length < n) next.push(emptyRow());
      trimmed.current = all.slice(n);
      setRows(next);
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

  function runSimulation(selected = algo, scroll = true) {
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
    if (scroll) requestAnimationFrame(() => document.getElementById('output')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function reset() {
    trimmed.current = [];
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

  /** Gives every process in the queue a random arrival and burst time from 1 to 20. Priorities are kept. */
  function randomizeRows() {
    const random = () => String(1 + Math.floor(Math.random() * 20));
    updateRows(rows.map(row => ({ ...row, arrival: random(), burst: random() })));
  }

  /** Comparison "Show" button: switch the main view to another algorithm already computed for this input. */
  function showAlgorithm(next: Algo) {
    setAlgo(next);
    if (run && !stale) setRun({ ...run, algo: next });
    else runSimulation(next);
    setRunId(id => id + 1);
  }

  /** The "How to use" demo: it loads the sample, runs FCFS and points at each part of the page. */
  const tourSteps: TourStep[] = [
    { title: 'Welcome to the CPU Scheduling Simulator',
      body: <p>This demo walks you through one complete run using the sample from the project instructions. It replaces the processes in your queue. Use <b>Next</b> or the arrow keys, and <b>Esc</b> to leave.</p> },
    { target: '[data-tour="count"]', title: 'Number of processes',
      body: <p>Choose from 1 to 10 processes. Typing a number adds blank rows or removes rows from the end. Adding a process below updates it for you.</p> },
    { target: '[data-tour="algo"]', title: 'Pick an algorithm', before: () => changeAlgo('FCFS'),
      body: <p>The required algorithms are <b>FCFS, SJF, SRTF and Priority</b>. The rest are bonus. The line below the menu explains how the algorithm picks the next process. We'll use FCFS.</p> },
    { target: '.add-form', title: 'Add a process',
      body: <p>Enter the <b>arrival time</b> (0 or more) and <b>burst time</b> (1 or more). <b>Priority</b> (1 or more) is required only for Priority scheduling, where a lower number means higher priority. Empty, negative, non-numeric or zero-burst values are rejected with a message.</p> },
    { target: '.queue', title: 'Your process queue', before: loadSample,
      body: <p>We loaded the sample: <b>P1</b> (0, 5, 2), <b>P2</b> (1, 3, 1), <b>P3</b> (2, 1, 3). Click <b>Edit</b> to change a row, <b>×</b> to remove it, or <b>Load sample</b> any time to get these back.</p> },
    { target: '.queue .actions', title: 'Run or Reset',
      body: <p><b>Run</b> checks every input first and turns bad cells red. <b>Reset</b> clears everything. Press Next and we'll press Run for you.</p> },
    { target: '#output section:first-of-type', title: 'Gantt chart', before: () => runSimulation('FCFS', false),
      body: <p>Each block shows which process has the CPU, with its start and end time. Gaps where no process has arrived yet appear as hatched <b>Idle</b> blocks. The line under the chart lists the order.</p> },
    { target: '.gantt-controls', title: 'Watch it step by step',
      body: <p><b>▶ Play</b> animates the schedule. <b>Step ›</b> and <b>‹ Back</b> move one block at a time, and <b>Show all</b> jumps to the end.</p> },
    { target: '#output .export', title: 'Export',
      body: <p>Download the results as a <b>CSV</b> file, or use <b>Print / PDF</b> for your documentation.</p> },
    { target: '#output section:nth-of-type(2)', title: 'Results table',
      body: <p><b>Completion</b> is when a process finishes. <b>Turnaround = Completion − Arrival</b> and <b>Waiting = Turnaround − Burst</b>. The averages are rounded to 2 decimals with the working shown. For this sample, FCFS gives <b>6.33</b> and <b>3.33</b>.</p> },
    { target: '#output section:nth-of-type(3)', title: 'Compare algorithms',
      body: <p>This runs the same input through every algorithm. The lowest average waiting time is highlighted. Click <b>Show</b> to view that algorithm's chart above.</p> },
    { title: "You're ready!",
      body: <p>Ties go to the earlier arrival, then the lower process number. In preemptive algorithms, a tie keeps the running process. Press <b>Reset</b> to start fresh, and open <b>How to use</b> any time to see this tour again.</p> },
  ];

  const outcome = run?.outcomes[run.algo];
  const result = typeof outcome === 'object' ? outcome as Result : undefined;
  const info = run && algorithmInfo(run.algo);
  const title = info ? info.name + (info.needsQuantum ? ` (q = ${run!.quantum})` : '') : '';

  return <div className="app">
    <header className="masthead"><div className="frame mast-inner">
      <Logo />
      <div><h1>CPU Scheduling Simulator</h1><p className="team"><span className="team-label">Developed by</span> <span className="team-name">OSmosis</span></p></div>
      <button type="button" className="tour-btn no-print" onClick={() => setTouring(true)}><span aria-hidden="true">?</span> How to use</button>
    </div></header>
    {touring && <Tour steps={tourSteps} onClose={() => setTouring(false)} />}

    <main className="frame">
      <ProcessInput {...{ count, rows, algo, quantum, errors }}
        onCount={changeCount} onSave={saveRow} onRemove={removeRow} onAlgo={changeAlgo}
        onQuantum={value => { setQuantum(value); setErrors(errors.filter(e => e.field !== 'quantum')); changed(); }}
        onRun={() => runSimulation()} onReset={reset} onSample={loadSample} onRandomize={randomizeRows} />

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
    </main>
  </div>;
}
