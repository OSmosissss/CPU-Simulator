import type { Algo } from '../scheduler/types';

export const algorithms: Record<Algo, string> = {
  FCFS: 'First Come, First Served',
  SJF: 'Shortest Job First',
  SRTF: 'Shortest Remaining Time First',
  RR: 'Round Robin',
};
export const example = [8, 4, 9, 5].map((burst, arrival) => ({ id: 'P' + (arrival + 1), arrival, burst }));
export function integer(value: string, min: number) {
  return value.trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= min;
}
