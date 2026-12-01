/** Every scheduling algorithm the simulator can run. */
export type Algo =
  | 'FCFS' | 'SJF' | 'SRTF' | 'PRIORITY'          // required
  | 'RR' | 'PPRIORITY' | 'HRRN' | 'LJF' | 'LRTF'; // bonus

/** One process as entered by the user. `priority` is optional unless a priority algorithm runs. */
export interface Process {
  id: string;        // "P1", "P2", ... (the number is used for tie-breaking)
  arrival: number;   // whole number >= 0
  burst: number;     // whole number >= 1
  priority?: number; // whole number >= 1, lower number = higher priority
}

/** One block of the Gantt chart. `pid` is null when the CPU is idle. Covers [start, end). */
export interface Segment { pid: string | null; start: number; end: number }

/** Per-process results row. */
export interface Metrics {
  id: string;
  arrival: number;
  burst: number;
  priority?: number;
  completion: number; // time the process finished
  turnaround: number; // completion - arrival
  waiting: number;    // turnaround - burst
  response: number;   // first time on the CPU - arrival
}

export interface Averages { turnaround: number; waiting: number; response: number }

export interface Result { timeline: Segment[]; metrics: Metrics[]; averages: Averages }
