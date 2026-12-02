/**
 * OSmosis logo: a CPU chip whose die is split by a dotted (semipermeable) membrane.
 * Processes wait as molecules on the left, one passes through, and they leave as Gantt bars on the right.
 * Same drawing as public/favicon.svg — keep the two in sync.
 */
export default function Logo({ size = 44 }: { size?: number }) {
  return <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="logo-die" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#0a4a5c" />
        <stop offset="1" stopColor="#1a9aa8" />
      </linearGradient>
    </defs>
    {/* pins: 3 per side */}
    <g fill="#2bb3c0">
      {[19, 30, 41].map(p => <g key={p}>
        <rect x={p} y="2" width="4" height="9" rx="2" /><rect x={p} y="53" width="4" height="9" rx="2" />
        <rect x="2" y={p} width="9" height="4" rx="2" /><rect x="53" y={p} width="9" height="4" rx="2" />
      </g>)}
    </g>
    <rect x="8" y="8" width="48" height="48" rx="11" fill="url(#logo-die)" stroke="#bff1f6" strokeWidth="2" />
    {/* membrane */}
    <line x1="30" y1="15" x2="30" y2="49" stroke="#bff1f6" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 4.4" />
    {/* waiting processes, one crossing */}
    <circle cx="18" cy="21" r="3.6" fill="#ffffff" />
    <circle cx="21.5" cy="32" r="3" fill="#bff1f6" />
    <circle cx="17" cy="42" r="3.4" fill="#ffd6c9" />
    <circle cx="30" cy="32" r="3.2" fill="#ff9f86" />
    {/* scheduled: Gantt bars */}
    <rect x="35" y="18" width="14" height="6" rx="3" fill="#ffffff" />
    <rect x="35" y="29" width="9" height="6" rx="3" fill="#ff9f86" />
    <rect x="35" y="40" width="12" height="6" rx="3" fill="#bff1f6" />
  </svg>;
}
