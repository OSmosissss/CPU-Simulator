# OSmosis — CPU Scheduling Simulator

A web app that shows how an operating system schedules processes. Add 1 to 10 processes with their arrival time, burst time and priority, pick an algorithm, and press **Run**. The simulator draws the Gantt chart (including Idle blocks) and fills in a results table and averages rounded to 2 decimal places.

**Live demo:** <https://osmosissss.github.io/CPU-Simulator/>

![FCFS run on the sample input: Gantt chart, results table, averages and algorithm comparison](docs/simulator.png)

## Algorithms

| Algorithm | Type | Status |
| --- | --- | --- |
| First-Come, First-Served (FCFS) | Non-preemptive | Required |
| Shortest Job First (SJF) | Non-preemptive | Required |
| Shortest Remaining Time First (SRTF) | Preemptive | Required |
| Priority | Non-preemptive | Required |
| Round Robin (user-set time quantum) | Preemptive | Bonus |
| Priority | Preemptive | Bonus |
| Highest Response Ratio Next (HRRN) | Non-preemptive | Bonus |
| Longest Job First (LJF) | Non-preemptive | Bonus |
| Longest Remaining Time First (LRTF) | Preemptive | Bonus |

Bonus features: side-by-side comparison of all algorithms, step-by-step Gantt chart playback, CSV and Print/PDF export, a response time column and average, and GitHub Pages deployment.

## Scheduling conventions

These match the conventions in the course answer key.

- Time starts at 0 and moves in whole units.
- A lower priority number means a higher priority.
- Ties go to the earlier arrival time, then to the lower process number (P2 before P10).
- In preemptive algorithms, the running process keeps the CPU on a tie. Another process takes over only if it is strictly better.
- If no process has arrived, the CPU is idle and the Gantt chart shows an **Idle** block.
- Round Robin: a process that arrives during a quantum, or exactly when it ends, joins the ready queue before the preempted process.

Formulas: Turnaround = Completion − Arrival · Waiting = Turnaround − Burst · Response = First run − Arrival. Each average is the sum divided by the number of processes, rounded to 2 decimal places.

## Run the simulator

**No setup:** open `CPU-Simulator.html` (from `dist/` after a build, or from the release download) in any modern browser. It is a single file and works offline.

**Online:** open <https://osmosissss.github.io/CPU-Simulator/>. Every push to `main` redeploys it through `.github/workflows/deploy.yml`.

**Development** (requires Node.js 24):

```sh
npm ci        # install dependencies
npm run dev   # start the dev server, then open the printed local address
```

## User guide

**New here?** Click **? How to use** in the top-right corner for a guided demo. It loads the sample, runs FCFS and points out each part of the page, with Next / Back (or the arrow keys) and Esc to leave.

![The guided tour pointing at the Gantt chart](docs/tour.png)

1. Add processes with the form on the left. Type the **Arrival time** (0 or more) and **Burst time** (1 or more), then press **+ Add process** or Enter. The process joins the **Process queue** on the right as P1, P2, and so on. **Priority** (1 or more) is optional except for the priority algorithms. **Load sample** fills in the example from the project instructions.
2. Change a process with **Edit** (the form switches to **Save changes**) or remove it with **×**. Processes after a removed one move up one number. **Number of processes** (1–10) always matches the queue. Typing a larger number adds blank rows to fill in with **Edit**; typing a smaller one removes rows from the end.
3. Choose an algorithm. For Round Robin, also enter a **Time quantum**.
4. Press **Run**. If any input is invalid, the field or queue cell turns red and a message says what to fix. Nothing runs until every input is valid.
5. Read the results:
   - **Gantt chart:** each block shows the process and its start and end times. Below the chart, the sequence is written out as `P1 (0 to 5) → P2 (5 to 8) → …`. Use **Play**, **Step**, **Back** and **Show all** to walk through the schedule one block at a time.
   - **Results:** arrival, burst, completion, turnaround, waiting and response time for each process, followed by the averages with the full calculation.
   - **Compare algorithms:** the same input run through every algorithm, with averages and a small Gantt chart for each. **Show** switches the main view to that algorithm.
6. **Export CSV** downloads the chart and table. **Print / PDF** opens the print dialog.
7. **Reset** clears every input and result.

![Validation errors highlighted in the process queue](docs/validation.png)

### Sample results

The sample input from the instructions (P1 0/5/2, P2 1/3/1, P3 2/1/3) under each required algorithm, plus a run with idle time:

| Algorithm | Avg turnaround | Avg waiting | Screenshot |
| --- | --- | --- | --- |
| FCFS | 6.33 | 3.33 | [docs/fcfs.png](docs/fcfs.png) |
| SJF | 5.67 | 2.67 | [docs/sjf.png](docs/sjf.png) |
| SRTF | 4.67 | 1.67 | [docs/srtf.png](docs/srtf.png) |
| Priority (non-preemptive) | 6.33 | 3.33 | [docs/priority.png](docs/priority.png) |
| FCFS with idle gaps (P1 2/3, P2 10/2) | 2.50 | 0.00 | [docs/idle.png](docs/idle.png) |

## Verify and build

```sh
npm test -- --run   # Vitest: every algorithm, tie-breakers, idle gaps, 10 processes, validation, randomized cross-check
npm run lint        # oxlint
npm run build       # type-check, build to dist/, and create dist/CPU-Simulator.html
```

GitHub Actions runs the tests, lint and build on every push and pull request.

## Source layout

| Path | Contents |
| --- | --- |
| `src/scheduler/types.ts` | `Process`, `Segment`, `Metrics` and `Result` types |
| `src/scheduler/algorithms.ts` | Algorithm catalog: names, preemptive flag, which inputs each one needs |
| `src/scheduler/simulate.ts` | Scheduling engine. `runWithRule` handles every selection-based algorithm, `runRoundRobin` handles RR, and `simulate` computes metrics and averages |
| `src/scheduler/validate.ts` | Converts form text into processes and produces the error messages |
| `src/scheduler/simulate.test.ts` | Hand-computed test cases |
| `src/scheduler/reference.test.ts` | Randomized cross-check: 2,000 random inputs per algorithm compared against a separate one-unit-at-a-time reference scheduler |
| `src/components/ProcessInput.tsx` | Input screen: add/edit form, process queue, Run and Reset |
| `src/components/GanttChart.tsx` | Gantt chart with step-by-step playback |
| `src/components/ResultsTable.tsx` | Results table and averages |
| `src/components/Comparison.tsx` | Side-by-side comparison |
| `src/components/exportCsv.ts` | CSV export |
| `src/App.tsx` | App state; connects the input screen to the engine |
| `scripts/standalone.mjs` | Packages the build into a single offline HTML file |

### How the engine works

Each non-Round-Robin algorithm is a **selection rule**: a score for every ready process, where the lowest score runs. FCFS scores by arrival, SJF by burst, SRTF by remaining time, Priority by priority number, HRRN by −(waiting + burst) / burst, and LJF/LRTF by −burst / −remaining. `runWithRule` does the rest:

- When no process has arrived, it adds an Idle block up to the next arrival.
- It picks the lowest score. Ties go to the earlier arrival, then the lower process number (`tieBreak`).
- A **non-preemptive** rule runs the chosen process to completion.
- A **preemptive** rule runs one time unit at a time and checks again. The running process stays unless another one scores strictly lower.

Adjacent blocks for the same process are merged into a single Gantt segment.

## Team

| Member | Role | Responsibilities |
| --- | --- | --- |
| **Gudmalin** | Team lead · Backend | Core data structures, Shortest Job First (SJF) |
| Mates | Frontend | Gantt chart, results table |
| Seno | Frontend | Gantt chart, styling (CSS) |
| Sagarino | Frontend | Shortest Remaining Time First (SRTF) |
| Loquellano | Backend | FCFS, Round Robin, Preemptive Priority, side-by-side comparison |
| Costiniano | Preemptive logic & QA | User guide, testing |

### Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React & TypeScript |
| Scheduling logic | TypeScript |
| Build & testing | Vite, Vitest |
| Version control | Git + GitHub |

## Credits

Built with [React](https://react.dev), [Vite](https://vite.dev), [Vitest](https://vitest.dev) and [oxlint](https://oxc.rs). The scheduling logic is the group's own work. No external scheduling libraries or templates were used.
