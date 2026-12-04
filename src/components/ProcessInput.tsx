import { useState } from 'react';
import type { Algo } from '../scheduler/types';
import { ALGORITHMS, algorithmInfo } from '../scheduler/algorithms';
import { MAX_PROCESSES, checkRow, type InputError, type RowInput } from '../scheduler/validate';

interface Props {
  count: string;
  rows: RowInput[];
  algo: Algo;
  quantum: string;
  errors: InputError[]; // errors from the last Run
  onCount: (value: string) => void;
  onSave: (index: number, row: RowInput) => void; // index === rows.length adds a new process
  onRemove: (index: number) => void;
  onAlgo: (algo: Algo) => void;
  onQuantum: (value: string) => void;
  onRun: () => void;
  onReset: () => void;
  onSample: () => void;
  onRandomize: () => void; // random arrival and burst (1–20) for every process in the queue
}

const FIELDS: { field: keyof RowInput; label: string }[] = [
  { field: 'arrival', label: 'Arrival time' },
  { field: 'burst', label: 'Burst time' },
  { field: 'priority', label: 'Priority' },
];

/**
 * Input screen. Left: number of processes, algorithm, and a form that adds (or edits) one process.
 * Right: the process queue with Edit and Remove buttons, plus Run and Reset.
 */
export default function ProcessInput(props: Props) {
  const { count, rows, algo, quantum, errors } = props;
  const info = algorithmInfo(algo);
  const [form, setForm] = useState<RowInput>({ arrival: '0', burst: '1', priority: '' });
  const [editing, setEditing] = useState<number | null>(null);
  const [formErrors, setFormErrors] = useState<InputError[]>([]);
  const full = editing === null && rows.length >= MAX_PROCESSES; // queue is at the 10-process limit
  const runError = (row: number | null, field: string) => errors.some(e => e.row === row && e.field === field);

  function clearForm() {
    setEditing(null);
    setForm({ arrival: '0', burst: '1', priority: '' });
    setFormErrors([]);
  }

  function save() {
    const index = editing ?? rows.length;
    if (editing === null && rows.length >= MAX_PROCESSES) {
      setFormErrors([{ row: null, field: 'count', message: `The simulator supports up to ${MAX_PROCESSES} processes.` }]);
      return;
    }
    const found = checkRow(form, index, info.needsPriority);
    if (found.length) {
      setFormErrors(found);
      document.getElementById('form-' + found[0].field)?.focus();
      return;
    }
    props.onSave(index, { arrival: form.arrival.trim(), burst: form.burst.trim(), priority: form.priority.trim() });
    clearForm();
    document.getElementById('form-arrival')?.focus();
  }

  function startEdit(index: number) {
    setEditing(index);
    setForm(rows[index]);
    setFormErrors([]);
    document.getElementById('form-arrival')?.focus();
  }

  function remove(index: number) {
    props.onRemove(index);
    if (editing === index) clearForm();
    else if (editing !== null && editing > index) setEditing(editing - 1);
  }

  return <section className="panel" aria-labelledby="setup-heading">
    <div className="panel-head">
      <h2 id="setup-heading">1 · Simulation setup</h2>
      <button type="button" className="ghost" data-tour="sample" onClick={() => { props.onSample(); clearForm(); }}>Load sample</button>
    </div>

    <div className="setup-grid">
      <div className="config">
        <div className="field" data-tour="count">
          <label htmlFor="count">Number of processes <span className="hint">(1–{MAX_PROCESSES})</span></label>
          <div className="stepper">
            <button type="button" aria-label="Fewer processes" disabled={rows.length <= 1}
              onClick={() => props.onCount(String(rows.length - 1))}>−</button>
            <input id="count" inputMode="numeric" autoComplete="off" value={count} aria-invalid={runError(null, 'count')}
              onChange={e => props.onCount(e.target.value)} />
            <button type="button" aria-label="More processes" disabled={rows.length >= MAX_PROCESSES}
              onClick={() => props.onCount(String(rows.length + 1))}>+</button>
          </div>
        </div>

        <div className="field" data-tour="algo">
          <label htmlFor="algo">Scheduling algorithm</label>
          <select id="algo" value={algo} onChange={e => { props.onAlgo(e.target.value as Algo); setFormErrors([]); }}>
            <optgroup label="Required">
              {ALGORITHMS.filter(a => !a.bonus).map(a => <option key={a.id} value={a.id}>{a.name}{a.id === 'PRIORITY' ? '' : ` (${a.id})`}</option>)}
            </optgroup>
            <optgroup label="Bonus">
              {ALGORITHMS.filter(a => a.bonus).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </optgroup>
          </select>
          <p className="rule"><span className="badge">{info.preemptive ? 'Preemptive' : 'Non-preemptive'}</span> {info.rule}</p>
        </div>

        {info.needsQuantum && <div className="field">
          <label htmlFor="quantum">Time quantum</label>
          <input id="quantum" inputMode="numeric" autoComplete="off" value={quantum} aria-invalid={runError(null, 'quantum')}
            onChange={e => props.onQuantum(e.target.value)} />
        </div>}

        <form className="add-form" noValidate onSubmit={e => { e.preventDefault(); save(); }}>
          <h3>{editing !== null ? `Editing P${editing + 1}` : full ? 'Queue full' : `Add process P${rows.length + 1}`}</h3>
          <div className="input-trio">
            {FIELDS.map(f => <div key={f.field}>
              <label htmlFor={'form-' + f.field}>{f.label}{f.field === 'priority' &&
                <span className="hint">{info.needsPriority ? ' *' : ' (opt.)'}</span>}</label>
              <input id={'form-' + f.field} inputMode="numeric" autoComplete="off" value={form[f.field]}
                aria-invalid={formErrors.some(e => e.field === f.field)}
                placeholder={f.field === 'priority' ? (info.needsPriority ? '≥ 1' : '—') : f.field === 'arrival' ? '≥ 0' : '≥ 1'}
                onChange={e => { setForm({ ...form, [f.field]: e.target.value }); setFormErrors(formErrors.filter(x => x.field !== f.field)); }} />
            </div>)}
          </div>
          {formErrors.length > 0 && <ul className="form-errors" role="alert">{formErrors.map((e, i) => <li key={i}>{e.message}</li>)}</ul>}
          {full && <p className="hint-line" role="status">Maximum of {MAX_PROCESSES} processes reached. Click <b>Edit</b> to change one, or × to remove one.</p>}
          <div className="form-actions">
            <button type="submit" className="primary" disabled={full}>
              {editing === null ? '+ Add process' : 'Save changes'}</button>
            {editing !== null && <button type="button" onClick={clearForm}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="queue">
        <div className="subhead">
          <h3>Process queue <span className="count">{rows.length}</span></h3>
          <div className="subhead-actions">
            <button type="button" className="link" disabled={!rows.length} title="Random arrival and burst time (1–20) for every process"
              onClick={() => { props.onRandomize(); clearForm(); }}>Randomize</button>
            <button type="button" className="link" disabled={!rows.length} onClick={() => { props.onReset(); clearForm(); }}>Clear all</button>
          </div>
        </div>

        {rows.length ? <div className="scroll"><table className="queue-table">
          <thead><tr><th scope="col">Process</th><th scope="col">Arrival</th><th scope="col">Burst</th><th scope="col">Priority</th><th scope="col" aria-label="Actions" /></tr></thead>
          <tbody>{rows.map((row, i) => <tr key={i} className={editing === i ? 'editing' : ''}>
            <th scope="row">P{i + 1}</th>
            {FIELDS.map(f => <td key={f.field} className={runError(i, f.field) ? 'bad' : ''}>{row[f.field] || '—'}</td>)}
            <td className="row-actions">
              <button type="button" id={'edit-' + i} className="link" aria-label={`Edit P${i + 1}`} onClick={() => startEdit(i)}>Edit</button>
              <button type="button" className="link remove" aria-label={`Remove P${i + 1}`} onClick={() => remove(i)}>×</button>
            </td>
          </tr>)}</tbody>
        </table></div>
          : <div className="queue-empty"><strong>Your queue is empty</strong><p>Add a process on the left, or click Load sample.</p></div>}

        {errors.length > 0 && <div className="errors" role="alert">
          <strong>Please fix {errors.length === 1 ? 'this input' : `these ${errors.length} inputs`}:</strong>
          <ul>{errors.map((e, i) => <li key={i}>{e.message}</li>)}</ul>
          {errors.some(e => e.row !== null) && <p className="hint-line">Click <b>Edit</b> on a highlighted row to fix it.</p>}
        </div>}

        <div className="actions">
          <button type="button" className="primary" onClick={props.onRun}>Run</button>
          <button type="button" className="secondary" onClick={() => { props.onReset(); clearForm(); }}>Reset</button>
        </div>
      </div>
    </div>
  </section>;
}

