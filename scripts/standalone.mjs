import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve('dist');
// Asset URLs look like "./assets/index-abc.js" (relative base) or "/assets/..." (absolute base).
const readAsset = url => readFileSync(resolve(output, url.replace(/^\.?\//, '')), 'utf8');

// Embed the production entry points so the simulator can also run over file:// with no setup.
const page = readFileSync(resolve(output, 'index.html'), 'utf8')
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, url) => '<script type="module">' + readAsset(url).replaceAll('</script', '<\\/script') + '</script>')
  .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, url) => '<style>' + readAsset(url) + '</style>')
  .replace(/href="\.?\/favicon\.svg"/, 'href="data:image/svg+xml;base64,' + readFileSync(resolve(output, 'favicon.svg')).toString('base64') + '"');

if (/(src|href)="\.?\/assets\//.test(page))
  throw new Error('The standalone page still references external build assets.');
writeFileSync(resolve(output, 'CPU-Simulator.html'), page);
