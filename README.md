# CPU Simulator

CPU Simulator models one CPU, integer time ticks, and a single uninterrupted CPU burst per process. Enter arrival and burst times to see the First Come, First Served (FCFS) timeline and metrics. SJF, SRTF, and Round Robin are temporarily disabled. The simulation assumes zero context-switch overhead.

## Run the simulator

In the downloadable ZIP, extract the files and open **CPU-Simulator.html** in a browser. The standalone version works offline.

For development, use Node.js 24 and run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use **Load example** to run four processes in arrival order. P1 runs from tick 0 to 8, P2 from 8 to 12, P3 from 12 to 21, and P4 from 21 to 26. The average waiting time is **8.75 ticks**.

![FCFS example showing the process queue, execution timeline and per-process metrics](docs/simulator.png)

## Work with a schedule

- Press Enter in an arrival or burst field to add a process. Use **Edit** to update a row while keeping its ID.
- Adding, editing, or removing a process recalculates FCFS immediately.
- Long charts use 32-tick windows with horizontal scrolling. Use **Previous** and **Next** to move between windows. Each bar shows its process ID. An italic Idle label marks time when the CPU has no ready process.
- **Load example** replaces the current queue. **Clear all** empties it. Workloads live in the current browser tab and reset on refresh.

## Dispatch rules

FCFS runs jobs to completion in arrival order. Jobs arriving together run in numeric process ID order. Intervals include their start tick and exclude their end tick.

The engine skips straight to the next scheduling decision when intervening ticks would produce the same result. Time values and completion times must fit in JavaScript's safe integer range. A schedule with more than 100,000 separate timeline segments reports an inline error.

## Interpret the metrics

| Metric | Calculation |
|---|---|
| Completion | Tick at which the process finishes |
| Turnaround | Completion minus arrival |
| Waiting | Turnaround minus burst |
| Response | First CPU tick minus arrival |

## Verify and build

```sh
npm test -- --run
npm run lint
npm run build
```

Vitest covers FCFS scheduling, disabled algorithm requests, numeric ID ties, idle intervals, input validation, and CPU-time conservation. The GitHub Actions workflow runs tests, lint, and a production build for pushes and pull requests.

The production build writes the web app to `dist/` and the single-file version to `dist/CPU-Simulator.html`. Use `npm run preview` to serve the production web app locally.

## Source layout

- `src/scheduler/` contains the pure TypeScript scheduling engine, metrics, and tests.
- `src/components/` contains the editable queue, execution timeline, and result tables.
- `src/App.tsx` connects the inputs and calculated schedules.
- `scripts/standalone.mjs` packages the production assets for offline use.

