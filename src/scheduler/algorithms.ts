import type { Algo } from './types';

export interface AlgorithmInfo {
  id: Algo;
  name: string;
  preemptive: boolean;
  needsPriority: boolean;
  needsQuantum: boolean;
  bonus: boolean;
  rule: string; // one-line explanation shown in the UI
}

/** Catalog of algorithms, in the order they appear in the menu and comparison table. */
export const ALGORITHMS: AlgorithmInfo[] = [
  { id: 'FCFS', name: 'First-Come, First-Served', preemptive: false, needsPriority: false, needsQuantum: false, bonus: false,
    rule: 'Runs processes in arrival order. Ties go to the lower process number.' },
  { id: 'SJF', name: 'Shortest Job First', preemptive: false, needsPriority: false, needsQuantum: false, bonus: false,
    rule: 'Picks the arrived process with the shortest burst and runs it to completion.' },
  { id: 'SRTF', name: 'Shortest Remaining Time First', preemptive: true, needsPriority: false, needsQuantum: false, bonus: false,
    rule: 'Preemptive SJF. A process with strictly less remaining time takes the CPU; ties keep the running process.' },
  { id: 'PRIORITY', name: 'Priority (non-preemptive)', preemptive: false, needsPriority: true, needsQuantum: false, bonus: false,
    rule: 'Picks the arrived process with the highest priority (lowest number) and runs it to completion.' },
  { id: 'RR', name: 'Round Robin', preemptive: true, needsPriority: false, needsQuantum: true, bonus: true,
    rule: 'Each process runs for at most one time quantum, then rejoins the back of the ready queue. Arrivals at the end of a quantum join before the preempted process.' },
  { id: 'PPRIORITY', name: 'Priority (preemptive)', preemptive: true, needsPriority: true, needsQuantum: false, bonus: true,
    rule: 'A process with a strictly higher priority (lower number) takes the CPU; ties keep the running process.' },
  { id: 'HRRN', name: 'Highest Response Ratio Next', preemptive: false, needsPriority: false, needsQuantum: false, bonus: true,
    rule: 'Picks the arrived process with the highest (waiting + burst) / burst and runs it to completion.' },
  { id: 'LJF', name: 'Longest Job First', preemptive: false, needsPriority: false, needsQuantum: false, bonus: true,
    rule: 'Picks the arrived process with the longest burst and runs it to completion.' },
  { id: 'LRTF', name: 'Longest Remaining Time First', preemptive: true, needsPriority: false, needsQuantum: false, bonus: true,
    rule: 'Preemptive LJF. A process with strictly more remaining time takes the CPU; ties keep the running process.' },
];

export const algorithmInfo = (id: Algo) => ALGORITHMS.find(a => a.id === id)!;
