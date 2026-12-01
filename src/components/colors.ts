/** One fixed colour per process number, so P3 looks the same in every chart. */
// Watery pastels (aqua, periwinkle, seafoam, lavender, coral, sky, sand, mist, orchid, kelp) for the OSmosis theme.
const PALETTE = ['#bfe9ef', '#cddcfb', '#cdf0df', '#e1d8fb', '#ffd6c9', '#c9ecfb', '#f8e6b9', '#d6e5f0', '#f4d3ea', '#dcf1c6'];

export function processColor(pid: string | null): string | undefined {
  if (!pid) return undefined; // idle blocks use the hatched CSS style
  const n = Number(pid.replace(/\D/g, '')) || 1;
  return PALETTE[(n - 1) % PALETTE.length];
}
