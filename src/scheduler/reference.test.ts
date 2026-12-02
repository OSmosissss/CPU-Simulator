import { describe, expect, it } from 'vitest';
import { simulate } from './simulate';
import { ALGORITHMS } from './algorithms';
import type { Algo, Process } from './types';

/**
 * Cross-check: a second, deliberately simple scheduler that walks the clock ONE time unit at a time
 * for every algorithm (even the non-preemptive ones). It shares no code with simulate.ts, so if the
 * two ever disagree on a random input, one of them has a bug.
 */
interface RefJob { id: string; num: number; arrival: number; burst: number; priority: number; left: number; done?: number }

/** Negative if `a` should run before `b` under the algorithm's rule (ignoring tie-breaks). */
function compareRule(algo: Algo, a: RefJob, b: RefJob, t: number): number {
  switch (algo) {
    case 'FCFS': return a.arrival - b.arrival;
    case 'SJF': return a.burst - b.burst;
    case 'SRTF': return a.left - b.left;
    case 'PRIORITY': case 'PPRIORITY': return a.priority - b.priority;
    case 'LJF': return b.burst - a.burst;
    case 'LRTF': return b.left - a.left;
    // Higher (wait + burst) / burst first. Cross-multiplied so we compare whole numbers, not decimals.
    case 'HRRN': return (t - b.arrival + b.burst) * a.burst - (t - a.arrival + a.burst) * b.burst;
    default: throw new Error('not a rule-based algorithm');
  }
}

/** Answer-key tie-break: earlier arrival, then lower process number. */
const tie = (a: RefJob, b: RefJob) => a.arrival - b.arrival || a.num - b.num;

function reference(input: Process[], algo: Algo, quantum: number) {
  const jobs: RefJob[] = input.map((p, i) => ({ id: p.id, num: i + 1, arrival: p.arrival, burst: p.burst, priority: p.priority ?? 1, left: p.burst }));
  const preemptive = ALGORITHMS.find(a => a.id === algo)!.preemptive;
  const ticks: (string | null)[] = []; // ticks[t] = who ran during [t, t+1)
  let running: RefJob | undefined;
  let sliceUsed = 0;          // Round Robin: units used in the current quantum
  const queue: RefJob[] = []; // Round Robin ready queue

  for (let t = 0; jobs.some(j => j.left > 0); t++) {
    if (algo === 'RR') {
      // New arrivals at time t join the queue first (in tie-break order)...
      queue.push(...jobs.filter(j => j.arrival === t).sort(tie));
      // ...then the process whose quantum just expired goes to the back.
      if (running && sliceUsed === quantum) { queue.push(running); running = undefined; }
      if (!running) { running = queue.shift(); sliceUsed = 0; }
    } else {
      const ready = jobs.filter(j => j.arrival <= t && j.left > 0);
      if (ready.length) {
        const best = ready.reduce((x, y) => (compareRule(algo, y, x, t) || tie(y, x)) < 0 ? y : x);
        if (!running) running = best;
        // Preemptive: switch only if the best job is STRICTLY better than the running one.
        else if (preemptive && compareRule(algo, best, running, t) < 0) running = best;
      }
    }

    ticks.push(running ? running.id : null);
    if (running) {
      running.left--;
      sliceUsed++;
      if (running.left === 0) { running.done = t + 1; running = undefined; }
    }
  }

  // Squash the tick list into Gantt blocks like [pid, start, end].
  const blocks: [string, number, number][] = [];
  ticks.forEach((pid, t) => {
    const name = pid ?? 'Idle';
    const last = blocks.at(-1);
    if (last && last[0] === name) last[2] = t + 1;
    else blocks.push([name, t, t + 1]);
  });
  return { blocks, completion: jobs.map(j => j.done!) };
}

/**
 * Seeded random generator (mulberry32) so a failing input can always be reproduced.
 * Returns a whole number from 0 to max.
 */
function rng(seed: number) {
  return (max: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const unit = ((t ^ (t >>> 14)) >>> 0) / 4294967296; // 0 <= unit < 1
    return Math.floor(unit * (max + 1));
  };
}

describe.each(ALGORITHMS.map(a => a.id))('%s matches the reference scheduler', algo => {
  it('on 2,000 random inputs of 1 to 10 processes', () => {
    const rand = rng(42);
    for (let run = 0; run < 2000; run++) {
      const n = 1 + rand(9);
      // Small ranges on purpose: they produce lots of ties, shared arrivals and idle gaps.
      const procs: Process[] = Array.from({ length: n }, (_, i) => ({
        id: 'P' + (i + 1), arrival: rand(12), burst: 1 + rand(7), priority: 1 + rand(4),
      }));
      const quantum = 1 + rand(4);
      const got = simulate(procs, algo, quantum);
      const want = reference(procs, algo, quantum);
      const context = `${algo} q=${quantum} input=${JSON.stringify(procs.map(p => [p.arrival, p.burst, p.priority]))}`;
      expect(got.timeline.map(s => [s.pid ?? 'Idle', s.start, s.end]), context).toEqual(want.blocks);
      expect(got.metrics.map(m => m.completion), context).toEqual(want.completion);
    }
  });
});
