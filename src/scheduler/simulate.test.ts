import { describe, expect, it } from 'vitest';
import { formatAverage, simulate } from './simulate';
import { ALGORITHMS } from './algorithms';
import { checkWholeNumber, emptyRow, validateInput } from './validate';
import type { Algo, Process } from './types';

/** Builds P1..Pn from [arrival, burst, priority?] triples. */
const make = (rows: number[][]): Process[] =>
  rows.map(([arrival, burst, priority], i) => ({ id: 'P' + (i + 1), arrival, burst, priority }));
const gantt = (jobs: Process[], algo: Algo, q = 2) =>
  simulate(jobs, algo, q).timeline.map(s => [s.pid ?? 'Idle', s.start, s.end]);
const column = (jobs: Process[], algo: Algo, key: 'completion' | 'turnaround' | 'waiting' | 'response', q = 2) =>
  simulate(jobs, algo, q).metrics.map(m => m[key]);

// Sample input from the project instructions (Section 3).
const sample = make([[0, 5, 2], [1, 3, 1], [2, 1, 3]]);
// Textbook SRTF workload.
const classic = make([[0, 8, 1], [1, 4, 1], [2, 9, 1], [3, 5, 1]]);

describe('FCFS', () => {
  it('matches the worked example in the instructions', () => {
    const result = simulate(sample, 'FCFS');
    expect(gantt(sample, 'FCFS')).toEqual([['P1', 0, 5], ['P2', 5, 8], ['P3', 8, 9]]);
    expect(result.metrics.map(m => [m.completion, m.turnaround, m.waiting])).toEqual([[5, 5, 0], [8, 7, 4], [9, 7, 6]]);
    expect(formatAverage(result.averages.turnaround)).toBe('6.33');
    expect(formatAverage(result.averages.waiting)).toBe('3.33');
  });
  it('orders by arrival even when entered out of order', () => {
    expect(gantt(make([[4, 2], [0, 3], [1, 1]]), 'FCFS')).toEqual([['P2', 0, 3], ['P3', 3, 4], ['P1', 4, 6]]);
  });
});

describe('SJF', () => {
  it('runs the shortest arrived burst to completion', () => {
    expect(gantt(sample, 'SJF')).toEqual([['P1', 0, 5], ['P3', 5, 6], ['P2', 6, 9]]);
    const { averages } = simulate(sample, 'SJF');
    expect(formatAverage(averages.turnaround)).toBe('5.67');
    expect(formatAverage(averages.waiting)).toBe('2.67');
  });
  it('breaks burst ties by arrival, then process number', () => {
    expect(gantt(make([[0, 2], [1, 3], [0, 3], [1, 3]]), 'SJF'))
      .toEqual([['P1', 0, 2], ['P3', 2, 5], ['P2', 5, 8], ['P4', 8, 11]]);
  });
});

describe('SRTF', () => {
  it('preempts when a shorter job arrives', () => {
    expect(gantt(sample, 'SRTF')).toEqual([['P1', 0, 1], ['P2', 1, 2], ['P3', 2, 3], ['P2', 3, 5], ['P1', 5, 9]]);
    expect(column(sample, 'SRTF', 'completion')).toEqual([9, 5, 3]);
  });
  it('solves the textbook example (average waiting 6.50)', () => {
    expect(gantt(classic, 'SRTF')).toEqual([['P1', 0, 1], ['P2', 1, 5], ['P4', 5, 10], ['P1', 10, 17], ['P3', 17, 26]]);
    expect(formatAverage(simulate(classic, 'SRTF').averages.waiting)).toBe('6.50');
  });
  it('lets the running process continue on a tie', () => {
    expect(gantt(make([[0, 3], [1, 2]]), 'SRTF')).toEqual([['P1', 0, 3], ['P2', 3, 5]]);
  });
  it('handles heavy preemption', () => {
    expect(gantt(make([[0, 10], [1, 8], [2, 6], [3, 4], [4, 2]]), 'SRTF'))
      .toEqual([['P1', 0, 1], ['P2', 1, 2], ['P3', 2, 3], ['P4', 3, 4], ['P5', 4, 6], ['P4', 6, 9], ['P3', 9, 14], ['P2', 14, 21], ['P1', 21, 30]]);
  });
});

describe('Priority (non-preemptive)', () => {
  it('runs the lowest priority number among arrived processes', () => {
    expect(gantt(sample, 'PRIORITY')).toEqual([['P1', 0, 5], ['P2', 5, 8], ['P3', 8, 9]]);
    expect(gantt(make([[0, 2, 3], [0, 4, 1], [1, 1, 2]]), 'PRIORITY')).toEqual([['P2', 0, 4], ['P3', 4, 5], ['P1', 5, 7]]);
  });
  it('breaks priority ties by arrival, then process number', () => {
    expect(gantt(make([[0, 4, 2], [2, 2, 1], [1, 3, 1], [1, 1, 1]]), 'PRIORITY'))
      .toEqual([['P1', 0, 4], ['P3', 4, 7], ['P4', 7, 8], ['P2', 8, 10]]);
  });
  it('requires a priority for every process', () => {
    expect(() => simulate(make([[0, 1]]), 'PRIORITY')).toThrow(/priority/);
  });
});

describe('Bonus algorithms', () => {
  it('Round Robin admits a boundary arrival before the preempted process', () => {
    expect(gantt(sample, 'RR', 2)).toEqual([['P1', 0, 2], ['P2', 2, 4], ['P3', 4, 5], ['P1', 5, 7], ['P2', 7, 8], ['P1', 8, 9]]);
    expect(gantt(sample, 'RR', 4)).toEqual([['P1', 0, 4], ['P2', 4, 7], ['P3', 7, 8], ['P1', 8, 9]]);
    expect(simulate(classic, 'RR', 99)).toEqual(simulate(classic, 'FCFS'));
  });
  it('Round Robin rejects an invalid quantum', () => {
    for (const q of [0, -1, 0.5, NaN]) expect(() => simulate(sample, 'RR', q)).toThrow(/quantum/);
  });
  it('Preemptive Priority preempts on strictly higher priority', () => {
    expect(gantt(sample, 'PPRIORITY')).toEqual([['P1', 0, 1], ['P2', 1, 4], ['P1', 4, 8], ['P3', 8, 9]]);
    expect(gantt(make([[0, 3, 1], [1, 2, 1]]), 'PPRIORITY')).toEqual([['P1', 0, 3], ['P2', 3, 5]]);
  });
  it('HRRN picks the highest response ratio', () => {
    // At t=3: P2 (1+4)/4=1.25, P3 (0+2)/2=1, P4 (... not arrived). At t=7: P3 (4+2)/2=3, P4 (2+1)/1=3 tie -> earlier arrival P3.
    expect(gantt(make([[0, 3], [2, 4], [3, 2], [5, 1]]), 'HRRN'))
      .toEqual([['P1', 0, 3], ['P2', 3, 7], ['P3', 7, 9], ['P4', 9, 10]]);
  });
  it('LJF and LRTF favour long jobs', () => {
    expect(gantt(sample, 'LJF')).toEqual([['P1', 0, 5], ['P2', 5, 8], ['P3', 8, 9]]);
    expect(gantt(sample, 'LRTF')).toEqual([['P1', 0, 3], ['P2', 3, 5], ['P1', 5, 7], ['P2', 7, 8], ['P3', 8, 9]]);
  });
});

describe.each(ALGORITHMS.map(a => a.id))('%s edge cases', algo => {
  it('shows idle time before the first arrival and between gaps', () => {
    expect(gantt(make([[3, 4, 1]]), algo)).toEqual([['Idle', 0, 3], ['P1', 3, 7]]);
    expect(gantt(make([[2, 3, 1], [10, 1, 1]]), algo)).toEqual([['Idle', 0, 2], ['P1', 2, 5], ['Idle', 5, 10], ['P2', 10, 11]]);
  });
  it('runs a single process', () => {
    expect(simulate(make([[0, 4, 1]]), algo).metrics).toEqual([
      { id: 'P1', arrival: 0, burst: 4, priority: 1, completion: 4, turnaround: 4, waiting: 0, response: 0 },
    ]);
  });
  it('breaks identical jobs by process number (P2 before P10) and never changes the input', () => {
    const jobs = [{ id: 'P10', arrival: 1, burst: 1, priority: 1 }, { id: 'P2', arrival: 1, burst: 1, priority: 1 }];
    const before = structuredClone(jobs);
    expect(gantt(jobs, algo)).toEqual([['Idle', 0, 1], ['P2', 1, 2], ['P10', 2, 3]]);
    expect(jobs).toEqual(before);
  });
  it('keeps every metric consistent for 10 processes', () => {
    const ten = make([[0, 7, 3], [2, 4, 1], [2, 4, 2], [3, 1, 5], [5, 9, 4], [6, 2, 2], [8, 5, 1], [9, 3, 3], [20, 6, 2], [30, 2, 1]]);
    const { timeline, metrics, averages } = simulate(ten, algo, 3);
    timeline.forEach((s, i) => expect(s.start).toBe(i ? timeline[i - 1].end : 0));
    for (const p of ten) {
      const parts = timeline.filter(s => s.pid === p.id);
      const m = metrics.find(row => row.id === p.id)!;
      expect(parts.reduce((sum, s) => sum + s.end - s.start, 0)).toBe(p.burst);
      expect(parts[0].start).toBeGreaterThanOrEqual(p.arrival);
      expect(m.completion).toBe(parts.at(-1)!.end);
      expect(m.turnaround).toBe(m.completion - p.arrival);
      expect(m.waiting).toBe(m.turnaround - p.burst);
      expect(m.response).toBe(parts[0].start - p.arrival);
    }
    expect(averages.waiting).toBeCloseTo(metrics.reduce((s, m) => s + m.waiting, 0) / 10);
  });
});

describe('input validation', () => {
  it.each([
    ['', 'is empty'], ['abc', 'is not a number'], ['-2', 'cannot be negative'], ['1.5', 'whole number'], ['0', 'cannot be 0'], ['5000', 'more than'],
  ])('rejects burst time %j', (value, message) => {
    expect(checkWholeNumber(value, 'Burst time', 1)).toMatch(message);
  });
  it('accepts arrival time 0 and trims spaces', () => {
    expect(checkWholeNumber(' 0 ', 'Arrival time', 0)).toBeNull();
  });
  it('rejects a process count outside 1 to 10', () => {
    for (const count of ['0', '11', '', 'x'])
      expect(validateInput(count, [], 'FCFS', '2').errors[0].field).toBe('count');
  });
  it('only says "No processes yet" when the queue really is empty', () => {
    expect(validateInput('0', [], 'FCFS', '2').errors[0].message).toMatch('No processes yet');
    const queued = [{ arrival: '0', burst: '5', priority: '' }];
    expect(validateInput('0', queued, 'FCFS', '2').errors[0].message).toMatch('cannot be 0');
  });
  it('reports every bad cell and builds processes from good input', () => {
    const rows = [{ arrival: '0', burst: '0', priority: '' }, { arrival: '-1', burst: 'x', priority: '' }, emptyRow()];
    expect(validateInput('2', rows, 'FCFS', '2').errors.map(e => [e.row, e.field]))
      .toEqual([[0, 'burst'], [1, 'arrival'], [1, 'burst']]);
    const good = [{ arrival: '0', burst: '5', priority: '' }];
    expect(validateInput('1', good, 'FCFS', '2')).toEqual({ processes: [{ id: 'P1', arrival: 0, burst: 5, priority: undefined }], errors: [] });
  });
  it('requires priority only for priority algorithms', () => {
    const rows = [{ arrival: '0', burst: '5', priority: '' }];
    expect(validateInput('1', rows, 'SJF', '2').errors).toEqual([]);
    expect(validateInput('1', rows, 'PRIORITY', '2').errors[0].field).toBe('priority');
    expect(validateInput('1', rows, 'RR', '0').errors[0].field).toBe('quantum');
  });
});
