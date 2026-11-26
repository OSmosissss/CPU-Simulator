export type Algo = 'FCFS' | 'SJF' | 'SRTF' | 'RR';
export interface Process { id: string; arrival: number; burst: number }
export interface Segment { pid: string | null; start: number; end: number } // null = idle
export interface Metrics { id: string; completion: number; turnaround: number; waiting: number; response: number }