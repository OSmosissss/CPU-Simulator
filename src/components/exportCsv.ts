import type { Result } from '../scheduler/types';
import { formatAverage } from '../scheduler/simulate';

/** Builds a CSV file with the Gantt chart, results table and averages of one run. */
export function resultsToCsv(algorithm: string, result: Result): string {
  const lines: (string | number)[][] = [
    ['Algorithm', algorithm],
    [],
    ['Gantt chart'],
    ['Process', 'Start', 'End'],
    ...result.timeline.map(s => [s.pid ?? 'Idle', s.start, s.end]),
    [],
    ['Results'],
    ['Process', 'Arrival', 'Burst', 'Priority', 'Completion', 'Turnaround', 'Waiting', 'Response'],
    ...result.metrics.map(m => [m.id, m.arrival, m.burst, m.priority ?? '', m.completion, m.turnaround, m.waiting, m.response]),
    [],
    ['Average turnaround time', formatAverage(result.averages.turnaround)],
    ['Average waiting time', formatAverage(result.averages.waiting)],
    ['Average response time', formatAverage(result.averages.response)],
  ];
  const cell = (value: string | number) => /[",\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value);
  return lines.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Starts a browser download of `text` as `filename`. */
export function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
