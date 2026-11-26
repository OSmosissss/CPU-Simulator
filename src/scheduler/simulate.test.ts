import { describe, expect, it } from 'vitest';
import { averages, isAlgorithmEnabled, simulate } from './simulate';
import type { Algo, Process } from './types';

const processes = (pairs: number[][]) => pairs.map(([arrival, burst], i) => ({ id: 'P' + (i + 1), arrival, burst }));
const three = processes([[0, 5], [1, 3], [2, 1]]);
const classic = processes([[0, 8], [1, 4], [2, 9], [3, 5]]);
const blocks = (jobs: Process[], algo: Algo, q = 2) =>
  simulate(jobs, algo, q).timeline.map(s => [s.pid, s.start, s.end]);
const algorithms: Algo[] = ['FCFS', 'SJF', 'SRTF', 'RR'];

it.each(['SJF', 'SRTF', 'RR'] as const)('blocks %s while only FCFS is available', algo => {
  expect(() => simulate(three, algo)).toThrow(/unavailable/);
});
it('FCFS dispatches by arrival with known wait and response times', () => {
  expect(simulate(three, 'FCFS').metrics).toEqual([
    { id: 'P1', completion: 5, turnaround: 5, waiting: 0, response: 0 },
    { id: 'P2', completion: 8, turnaround: 7, waiting: 4, response: 4 },
    { id: 'P3', completion: 9, turnaround: 7, waiting: 6, response: 6 },
  ]);
});
it.skipIf(!isAlgorithmEnabled('SJF'))('SJF finishes its current job before choosing the shortest ready burst', () => {
  expect(blocks(three, 'SJF')).toEqual([['P1', 0, 5], ['P3', 5, 6], ['P2', 6, 9]]);
});
it.skipIf(!isAlgorithmEnabled('SRTF'))('SRTF preempts at an arrival and gives a 6.5-tick average wait', () => {
  expect(blocks(classic, 'SRTF')).toEqual([['P1',0,1],['P2',1,5],['P4',5,10],['P1',10,17],['P3',17,26]]);
  expect(averages(simulate(classic, 'SRTF').metrics).waiting).toBe(6.5);
});
it.skipIf(!isAlgorithmEnabled('SRTF'))('SRTF retains the earlier arrival when remaining time ties', () => {
  expect(blocks(processes([[0,3],[1,2]]), 'SRTF')).toEqual([['P1',0,3],['P2',3,5]]);
});
it.skipIf(!isAlgorithmEnabled('RR'))('RR with quantum 2 admits a boundary arrival before requeueing', () => {
  expect(blocks(three,'RR')).toEqual([['P1',0,2],['P2',2,4],['P3',4,5],['P1',5,7],['P2',7,8],['P1',8,9]]);
});
it.skipIf(!isAlgorithmEnabled('RR'))('RR with quantum 4 preserves FIFO order across slices', () => {
  expect(blocks(three,'RR',4)).toEqual([['P1',0,4],['P2',4,7],['P3',7,8],['P1',8,9]]);
});
it.skipIf(!isAlgorithmEnabled('RR'))('RR keeps the unused part of its current quantum when a competitor arrives', () => {
  expect(blocks(processes([[0,9],[5,2]]),'RR',3)).toEqual([['P1',0,6],['P2',6,8],['P1',8,11]]);
});
it.skipIf(!isAlgorithmEnabled('RR'))('RR behaves like FCFS with a sufficiently large quantum', () => {
  expect(simulate(classic, 'RR', 99)).toEqual(simulate(classic, 'FCFS'));
});
describe.each(algorithms.filter(isAlgorithmEnabled))('%s', algo => {
  it('handles empty, single-process, and idle intervals', () => {
    expect(simulate([], algo)).toEqual({timeline: [], metrics: []});
    expect(blocks(processes([[3,4]]), algo)).toEqual([[null,0,3],['P1',3,7]]);
    expect(blocks(processes([[4,1],[9,1]]), algo)).toEqual([[null,0,4],['P1',4,5],[null,5,9],['P2',9,10]]);
  });
  it('resolves simultaneous equal jobs by numeric process ID and preserves inputs', () => {
    const jobs = [{ id:'P10', arrival:1, burst:1 }, { id:'P2', arrival:1, burst:1 }];
    const before = structuredClone(jobs);
    expect(blocks(jobs,algo)).toEqual([[null,0,1],['P2',1,2],['P10',2,3]]);
    expect(jobs).toEqual(before);
  });
  it('conserves CPU time with contiguous segments and consistent metrics', () => {
    for (const workload of [classic, three, processes([[9,4],[1,2],[2,3],[16,5],[9,1]])]) {
      const { timeline, metrics } = simulate(workload, algo);
      timeline.forEach((s, i) => {
        expect(s.start).toBe(i ? timeline[i-1].end : 0);
        expect(s.end).toBeGreaterThan(s.start);
      });
      for (const p of workload) {
        const segments = timeline.filter(s => s.pid === p.id);
        const first = segments[0].start;
        const completion = segments.at(-1)!.end;
        expect(first).toBeGreaterThanOrEqual(p.arrival);
        expect(completion).toBeGreaterThanOrEqual(p.arrival + p.burst);
        expect(segments.reduce((sum,s) => sum + s.end - s.start, 0)).toBe(p.burst);
        expect(metrics.find(m => m.id === p.id)).toEqual({ id: p.id, completion,
          turnaround: completion - p.arrival, waiting: completion - p.arrival - p.burst, response: first - p.arrival });
      }
    }
  });
  it('skips long idle and uninterrupted periods', () => {
    expect(blocks(processes([[1e12, 1e12]]), algo)).toEqual([[null, 0, 1e12], ['P1', 1e12, 2e12]]);
  });
});
it.skipIf(!isAlgorithmEnabled('RR')).each([0, -1, 0.5, NaN, Infinity])('rejects invalid RR quantum %s', q => {
  expect(() => simulate(three,'RR',q)).toThrow(/quantum/);
});
it.each([[-1,1], [0,0], [1.5,2], [0,Infinity]])('rejects invalid process times', (a,b) => {
  expect(() => simulate(processes([[a,b]]),'FCFS')).toThrow();
});
it('rejects duplicate IDs and unsafe totals', () => {
  expect(() => simulate([three[0],three[0]],'FCFS')).toThrow(/unique/);
  expect(() => simulate(processes([[Number.MAX_SAFE_INTEGER,1]]),'FCFS')).toThrow(/range/);
});
