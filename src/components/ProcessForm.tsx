import { useState } from 'react';
import type { Algo, Process } from '../scheduler/types';
import { isAlgorithmEnabled } from '../scheduler/simulate';
import { algorithms, example, integer } from './workload';

interface Props {
  processes: Process[];
  setProcesses: (p: Process[]) => void;
  algo: Algo;
  setAlgo: (a: Algo) => void;
  quantum: string;
  setQuantum: (q: string) => void;
}

export default function ProcessForm({ processes, setProcesses, algo, setAlgo, quantum, setQuantum }: Props) {
  const [arrival, setArrival] = useState('0');
  const [burst, setBurst] = useState('1');
  const [edit, setEdit] = useState<string | null>(null);
  const [error, setError] = useState('');
  function reset() { setEdit(null); setArrival('0'); setBurst('1'); setError(''); }
  function save() {
    if (!integer(arrival, 0)) return setError('Arrival time must be a whole number of 0 or more.');
    if (!integer(burst, 1)) return setError('Burst time must be a positive whole number.');
    const id = edit ?? 'P' + (processes.reduce((n, p) => Math.max(n, Number(p.id.slice(1))), 0) + 1);
    const process = { id, arrival: Number(arrival), burst: Number(burst) };
    setProcesses(edit ? processes.map(p => p.id === edit ? process : p) : [...processes, process]);
    reset();
  }
  return <section className="panel" aria-labelledby="setup">
    <div className="panel-head"><div className="section-title"><span className="module-icon" aria-hidden="true">≡</span><h1 id="setup">Simulation setup</h1></div>
      <button className="outline example" onClick={() => { setProcesses([...example]); reset(); }}>Load example <span aria-hidden="true">↗</span></button>
    </div>
    <div className="setup-grid">
      <div className="config">
        <label htmlFor="algo">Scheduling algorithm</label>
        <select id="algo" value={algo} onChange={e => {
          const next = e.target.value as Algo;
          if (isAlgorithmEnabled(next)) setAlgo(next);
        }}>
          {Object.entries(algorithms).map(([id, name]) => <option value={id} key={id} disabled={!isAlgorithmEnabled(id)}>
            {name} ({id}){isAlgorithmEnabled(id) ? '' : ' (unavailable)'}
          </option>)}
        </select>
        {algo === 'RR' && <div className="quantum"><label htmlFor="quantum">Time quantum</label>
          <input id="quantum" type="number" min="1" value={quantum} onChange={e => setQuantum(e.target.value)} aria-invalid={!integer(quantum, 1)} />
          {!integer(quantum, 1) && <p role="alert" className="error">Enter a positive whole time quantum.</p>}</div>}
        <form noValidate onSubmit={e => { e.preventDefault(); save(); }}>
          {edit && <p className="editing">Editing {edit}</p>}
          <div className="input-pair"><div><label htmlFor="arrival">Arrival time</label>
            <input id="arrival" type="number" min="0" value={arrival} onChange={e => setArrival(e.target.value)} /></div>
            <div><label htmlFor="burst">Burst time</label>
            <input id="burst" type="number" min="1" value={burst} onChange={e => setBurst(e.target.value)} /></div></div>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="form-actions"><button className="primary" type="submit">{edit ? 'Save changes' : '+  Add process'}</button>
          {edit && <button type="button" onClick={reset}>Cancel</button>}</div>
        </form>
      </div>
      <div className="queue"><div className="subhead"><h3>Process queue <span className="count">{processes.length}</span></h3>
        <button className="text-button" disabled={!processes.length} onClick={() => { setProcesses([]); reset(); }}>Clear all</button></div>
        {processes.length ? <div className="scroll"><table><thead><tr><th>Process</th><th>Arrival</th><th>Burst</th><th aria-label="Actions" /></tr></thead>
          <tbody>{processes.map(p => <tr key={p.id}><th scope="row">{p.id}</th><td>{p.arrival}</td><td>{p.burst}</td>
            <td className="actions"><button aria-label={'Edit ' + p.id} onClick={() => { setEdit(p.id); setArrival(String(p.arrival)); setBurst(String(p.burst)); setError(''); document.getElementById('arrival')?.focus(); }}>Edit</button>
            <button aria-label={'Remove ' + p.id} onClick={() => { setProcesses(processes.filter(item => item.id !== p.id)); if (edit === p.id) reset(); }}>×</button></td></tr>)}</tbody></table></div>
          : <div className="queue-empty"><div className="queue-symbol" aria-hidden="true"><i/><i/><i/></div><strong>Your queue is empty</strong><p>Add a process or load the example workload.</p></div>}
      </div>
    </div>
  </section>;
}
