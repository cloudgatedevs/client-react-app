// Import committed shared platform source only; never install the business package.
import { execFileSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { textHash } from './verify-platform.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--source')) throw new Error('Usage: npm run sync:platform -- --source ../client-react');
const source = path.resolve(root, args[1] || '../client-react');
const git = (...args) => execFileSync('git', ['-C', source, ...args], { maxBuffer: 4 * 1024 * 1024 });
const commit = git('rev-parse', 'HEAD').toString().trim();
const paths = git('ls-tree', '-r', '--name-only', commit, '--', 'src/platform').toString().trim().split(/\r?\n/);
if (!paths.includes('src/platform/index.js') || paths.some(file => !/^src\/platform\/[^/]+\.js$/.test(file))) throw new Error('Unexpected platform source layout. Review before syncing.');
if (git('diff', '--name-only', 'HEAD', '--', 'src/platform', 'platform.d.ts', 'LICENSE').toString().trim()) throw new Error('Commit shared platform changes before syncing them.');
const files = new Map([...paths, 'platform.d.ts', 'LICENSE'].map(file => [path.basename(file), git('show', `${commit}:${file}`)]));
const output = path.resolve(root, 'vendor/cloudgate-platform');
if (path.dirname(output) !== path.resolve(root, 'vendor') || !output.startsWith(path.resolve(root) + path.sep)) throw new Error('Invalid snapshot target');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const [file, content] of files) await writeFile(path.join(output, file), content);
await writeFile(path.join(output, 'source.json'), JSON.stringify({ repository: 'https://github.com/cloudgatedevs/client-react', commit,
  sourceDirectory: 'src/platform', files: Object.fromEntries([...files].map(([name, content]) => [name, textHash(content)])) }, null, 2) + '\n');
console.log(`Synced shared platform source at ${commit}. Review the snapshot diff and run npm test.`);
