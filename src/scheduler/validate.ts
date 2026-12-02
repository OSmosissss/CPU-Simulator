import type { Algo, Process } from './types';
import { algorithmInfo } from './algorithms';

export const MIN_PROCESSES = 1;
export const MAX_PROCESSES = 10;
/** Upper limit for arrival, burst, priority and quantum, so the simulator always stays responsive. */
export const MAX_VALUE = 1000;

/** Raw text the user typed for one process row. */
export interface RowInput { arrival: string; burst: string; priority: string }
export type Field = keyof RowInput | 'count' | 'quantum';

export interface InputError {
  row: number | null; // index of the process row, or null for count/quantum
  field: Field;
  message: string;
}

export const emptyRow = (): RowInput => ({ arrival: '', burst: '', priority: '' });

/**
 * Checks one text field and returns an error message, or null if it is a valid whole number in [min, max].
 * Covers the required cases: empty, non-numeric, negative, decimals and zero burst time.
 */
export function checkWholeNumber(raw: string, label: string, min: number, max = MAX_VALUE): string | null {
  const text = raw.trim();
  if (text === '') return `${label} is empty. Enter a whole number from ${min} to ${max}.`;
  if (!/^[+-]?\d+(\.\d+)?$/.test(text)) return `${label} "${text}" is not a number. Use digits only.`;
  const value = Number(text);
  if (value < 0) return `${label} cannot be negative (${text}). Enter ${min} or more.`;
  if (!Number.isInteger(value)) return `${label} must be a whole number, not ${text}.`;
  if (value < min) return `${label} cannot be ${value}. Enter ${min} or more.`;
  if (value > max) return `${label} cannot be more than ${max}.`;
  return null;
}

export interface ValidationResult { processes: Process[]; errors: InputError[] }

/**
 * Checks one process row (index 0 = P1). Used by the "Add process" form and by Run.
 * Priority is required for priority algorithms; otherwise it may be blank but must be valid if filled in.
 */
export function checkRow(row: RowInput, index: number, needsPriority: boolean): InputError[] {
  const id = 'P' + (index + 1);
  const errors: InputError[] = [];
  const check = (field: keyof RowInput, label: string, min: number) => {
    const message = checkWholeNumber(row[field], `${id} ${label}`, min);
    if (message) errors.push({ row: index, field, message });
  };
  check('arrival', 'arrival time', 0);
  check('burst', 'burst time', 1);
  if (needsPriority || row.priority.trim() !== '') check('priority', 'priority', 1);
  return errors;
}

/** Turns the form text into Process objects, or a list of clear error messages. */
export function validateInput(count: string, rows: RowInput[], algo: Algo, quantum: string): ValidationResult {
  const errors: InputError[] = [];
  // An empty queue gets a friendlier message. If the queue has rows, "0" falls through to the normal range error.
  if (count.trim() === '0' && rows.length === 0) return { processes: [], errors: [{ row: null, field: 'count', message: 'No processes yet. Add at least 1 process.' }] };
  const countError = checkWholeNumber(count, 'Number of processes', MIN_PROCESSES, MAX_PROCESSES);
  if (countError) return { processes: [], errors: [{ row: null, field: 'count', message: countError }] };

  const info = algorithmInfo(algo);
  if (info.needsQuantum) {
    const message = checkWholeNumber(quantum, 'Time quantum', 1);
    if (message) errors.push({ row: null, field: 'quantum', message });
  }

  const processes: Process[] = rows.slice(0, Number(count)).map((row, i) => {
    errors.push(...checkRow(row, i, info.needsPriority));
    const priority = row.priority.trim() === '' ? undefined : Number(row.priority);
    return { id: 'P' + (i + 1), arrival: Number(row.arrival), burst: Number(row.burst), priority };
  });

  return { processes: errors.length ? [] : processes, errors };
}
