import type { Algo, Averages, Metrics, Process, Result, Segment } from './types';

/** Internal bookkeeping for a process while the simulation runs. */
interface Job extends Process {
  remaining: number;   // CPU time still needed
  firstRun?: number;   // time the process first got the CPU
  completion?: number; // time the process finished
}

/** Longest timeline the engine will simulate, so a bad call can never freeze the page. */
const MAX_TOTAL_TIME = 1_000_000;

const byNumber = new Intl.Collator('en', { numeric: true });

/**
 * Answer-key tie-breaker: earlier arrival first, then the lower process number.
 * The numeric collator puts P2 before P10.
 */
export function tieBreak(a: Process, b: Process): number {
  return a.arrival - b.arrival || byNumber.compare(a.id, b.id);
}

/** Collects Gantt chart segments and merges neighbours that belong to the same process (or idle). */
class Timeline {
  readonly segments: Segment[] = [];
  add(pid: string | null, start: number, end: number) {
    const last = this.segments.at(-1);
    if (last && last.pid === pid && last.end === start) last.end = end;
    else this.segments.push({ pid, start, end });
  }
}

/**
 * A selection rule gives each ready job a score at the current time; the LOWEST score runs.
 * Equal scores fall back to tieBreak (arrival, then process number).
 */
type Score = (job: Job, time: number) => number;
interface SelectionRule { preemptive: boolean; score: Score }

const RULES: Record<Exclude<Algo, 'RR'>, SelectionRule> = {
  FCFS:      { preemptive: false, score: job => job.arrival },
  SJF:       { preemptive: false, score: job => job.burst },
  SRTF:      { preemptive: true,  score: job => job.remaining },
  PRIORITY:  { preemptive: false, score: job => job.priority! },
  PPRIORITY: { preemptive: true,  score: job => job.priority! },
  // Response ratio = (waiting + burst) / burst. Negated so the highest ratio has the lowest score.
  HRRN:      { preemptive: false, score: (job, time) => -((time - job.arrival) + job.burst) / job.burst },
  LJF:       { preemptive: false, score: job => -job.burst },
  LRTF:      { preemptive: true,  score: job => -job.remaining },
};

/** Returns the best ready job under `score`, breaking ties by arrival time and process number. */
function pickBest(ready: Job[], time: number, score: Score): Job {
  return ready.reduce((best, job) => {
    const diff = score(job, time) - score(best, time);
    return diff < 0 || (diff === 0 && tieBreak(job, best) < 0) ? job : best;
  });
}

/**
 * Shared loop for FCFS, SJF, SRTF, Priority, Preemptive Priority, HRRN, LJF and LRTF.
 * - Non-preemptive: the chosen job runs until it finishes.
 * - Preemptive: time moves one unit at a time and the choice is re-checked every unit.
 *   The running job keeps the CPU unless another job is STRICTLY better (ties keep the running job).
 * - When nothing has arrived yet, the CPU is idle until the next arrival.
 */
function runWithRule(jobs: Job[], rule: SelectionRule, timeline: Timeline) {
  let time = 0;
  let running: Job | undefined;
  let finished = 0;

  while (finished < jobs.length) {
    const ready = jobs.filter(job => job.arrival <= time && job.remaining > 0);

    if (ready.length === 0) {
      const nextArrival = Math.min(...jobs.filter(job => job.remaining > 0).map(job => job.arrival));
      timeline.add(null, time, nextArrival);
      time = nextArrival;
      running = undefined;
      continue;
    }

    let job = pickBest(ready, time, rule.score);
    if (running && running.remaining > 0 && !(rule.score(job, time) < rule.score(running, time))) {
      job = running; // tie (or worse) -> the running process continues
    }

    const slice = rule.preemptive ? 1 : job.remaining;
    job.firstRun ??= time;
    timeline.add(job.id, time, time + slice);
    time += slice;
    job.remaining -= slice;
    if (job.remaining === 0) {
      job.completion = time;
      finished++;
    }
    running = rule.preemptive ? job : undefined;
  }
}

/**
 * Round Robin with a FIFO ready queue.
 * After each slice, processes that arrived during it (or exactly when it ended) join the queue
 * BEFORE the preempted process is put back at the end.
 */
function runRoundRobin(jobs: Job[], quantum: number, timeline: Timeline) {
  const notArrived = [...jobs].sort(tieBreak);
  const queue: Job[] = [];
  let time = 0;
  let finished = 0;
  const admitArrivals = () => {
    while (notArrived.length && notArrived[0].arrival <= time) queue.push(notArrived.shift()!);
  };

  while (finished < jobs.length) {
    admitArrivals();
    if (queue.length === 0) {
      const nextArrival = notArrived[0].arrival;
      timeline.add(null, time, nextArrival);
      time = nextArrival;
      continue;
    }

    const job = queue.shift()!;
    const slice = Math.min(quantum, job.remaining);
    job.firstRun ??= time;
    timeline.add(job.id, time, time + slice);
    time += slice;
    job.remaining -= slice;

    admitArrivals(); // new arrivals go ahead of the preempted process
    if (job.remaining > 0) queue.push(job);
    else {
      job.completion = time;
      finished++;
    }
  }
}

/** Defensive checks so the engine never runs on bad data, even when called directly. */
function checkInput(processes: readonly Process[], algo: Algo, quantum: number) {
  const ids = new Set<string>();
  let lastArrival = 0;
  let totalBurst = 0;
  for (const p of processes) {
    if (!p.id || ids.has(p.id)) throw new Error('Each process needs a unique ID.');
    ids.add(p.id);
    if (!Number.isSafeInteger(p.arrival) || p.arrival < 0)
      throw new Error(`${p.id}: arrival time must be a whole number of 0 or more.`);
    if (!Number.isSafeInteger(p.burst) || p.burst < 1)
      throw new Error(`${p.id}: burst time must be a whole number of 1 or more.`);
    if ((algo === 'PRIORITY' || algo === 'PPRIORITY') && (!Number.isSafeInteger(p.priority) || p.priority! < 1))
      throw new Error(`${p.id}: priority must be a whole number of 1 or more.`);
    lastArrival = Math.max(lastArrival, p.arrival);
    totalBurst += p.burst;
  }
  // The schedule can never end later than the last arrival plus every burst.
  if (lastArrival + totalBurst > MAX_TOTAL_TIME) throw new Error(`The schedule would last longer than ${MAX_TOTAL_TIME} time units.`);
  if (algo === 'RR' && (!Number.isSafeInteger(quantum) || quantum < 1))
    throw new Error('Time quantum must be a whole number of 1 or more.');
}

/** Mean of the values, unrounded. Use formatAverage to display it with 2 decimals. */
export function average(values: number[]): number {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;
}

/** Rounds to 2 decimal places for display, e.g. 19 / 3 -> "6.33". */
export function formatAverage(value: number): string {
  return value.toFixed(2);
}

/**
 * Runs one scheduling algorithm and returns the Gantt chart, per-process metrics and averages.
 * The input array is never modified. Metrics are returned in the same order as the input.
 */
export function simulate(processes: readonly Process[], algo: Algo, quantum = 2): Result {
  checkInput(processes, algo, quantum);
  const jobs: Job[] = processes.map(p => ({ ...p, remaining: p.burst }));
  const timeline = new Timeline();

  if (jobs.length) {
    if (algo === 'RR') runRoundRobin(jobs, quantum, timeline);
    else runWithRule(jobs, RULES[algo], timeline);
  }

  const metrics: Metrics[] = jobs.map(job => {
    const turnaround = job.completion! - job.arrival;
    return {
      id: job.id, arrival: job.arrival, burst: job.burst, priority: job.priority,
      completion: job.completion!, turnaround,
      waiting: turnaround - job.burst,
      response: job.firstRun! - job.arrival,
    };
  });
  const averages: Averages = {
    turnaround: average(metrics.map(m => m.turnaround)),
    waiting: average(metrics.map(m => m.waiting)),
    response: average(metrics.map(m => m.response)),
  };
  return { timeline: timeline.segments, metrics, averages };
}
