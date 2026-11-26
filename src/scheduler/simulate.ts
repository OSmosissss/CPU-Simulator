import type { Algo, Metrics, Process, Segment } from './types';

interface Job extends Process {
  remaining: number;
  first?: number;
  completion: number;
}

const byId = new Intl.Collator('en', { numeric: true });
const arrivalOrder = (a: Process, b: Process) =>
  a.arrival - b.arrival || byId.compare(a.id, b.id);

export function isAlgorithmEnabled(algo: string): boolean {
  return algo === 'FCFS';
}

export function simulate(processes: readonly Process[], algo: Algo, quantum = 2) {
  if (!isAlgorithmEnabled(algo)) throw new Error(algo + ' is currently unavailable.');
  if (algo === 'RR' && (!Number.isSafeInteger(quantum) || quantum < 1))
    throw new Error('Time quantum must be a positive whole number.');
  const ids = new Set<string>();
  const jobs: Job[] = processes.map(p => {
    if (!p.id || ids.has(p.id)) throw new Error('Each process needs a unique ID.');
    if (!Number.isSafeInteger(p.arrival) || p.arrival < 0 ||
        !Number.isSafeInteger(p.burst) || p.burst < 1)
      throw new Error('Use a whole arrival time of 0 or more and a positive whole burst time.');
    ids.add(p.id);
    return { ...p, remaining: p.burst, completion: 0 };
  });
  const arrivals = [...jobs].sort(arrivalOrder);
  const ready: Job[] = [];
  const timeline: Segment[] = [];
  let next = 0;
  let time = 0;

  function admit() {
    while (next < arrivals.length && arrivals[next].arrival <= time) ready.push(arrivals[next++]);
  }
  function advance(pid: string | null, duration: number) {
    const end = time + duration;
    if (!Number.isSafeInteger(end)) throw new Error('The total timeline exceeds the safe integer range.');
    const last = timeline.at(-1);
    if (last && last.pid === pid) last.end = end;
    else {
      if (timeline.length >= 100_000)
        throw new Error('This timeline exceeds 100,000 segments. Use fewer processes.');
      timeline.push({ pid, start: time, end });
    }
    time = end;
  }

  while (next < arrivals.length || ready.length) {
    if (!ready.length && time < arrivals[next].arrival) advance(null, arrivals[next].arrival - time);
    admit();
    if (algo === 'SJF' || algo === 'SRTF')
      ready.sort((a, b) => a.remaining - b.remaining || arrivalOrder(a, b));
    const job = ready.shift()!;
    job.first ??= time;
    let duration = job.remaining;
    const untilArrival = (arrivals[next]?.arrival ?? Infinity) - time;
    // Skip ticks where no scheduling decision could change the running job.
    if (algo === 'SRTF') duration = Math.min(duration, untilArrival);
    if (algo === 'RR') {
      const untilRotation = ready.length ? quantum : Math.ceil(untilArrival / quantum) * quantum;
      duration = Math.min(duration, untilRotation);
    }
    advance(job.id, duration);
    job.remaining -= duration;
    admit(); // Includes arrivals at the exact end of a quantum.
    if (job.remaining) ready.push(job);
    else job.completion = time;
  }

  const metrics: Metrics[] = jobs.map(job => {
    const turnaround = job.completion - job.arrival;
    return { id: job.id, completion: job.completion, turnaround,
      waiting: turnaround - job.burst, response: job.first! - job.arrival };
  });
  return { timeline, metrics };
}

export function averages(metrics: Metrics[]) {
  const mean = (key: 'waiting' | 'turnaround' | 'response') =>
    metrics.reduce((sum, row) => sum + row[key] / metrics.length, 0);
  return { waiting: mean('waiting'), turnaround: mean('turnaround'), response: mean('response') };
}
