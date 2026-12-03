import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../vendor/cloudgate-platform/', import.meta.url));
export const textHash = value => createHash('sha256').update(value.toString().replace(/\r\n/g, '\n')).digest('hex');
export async function verifyPlatform() {
  const manifest = JSON.parse(await readFile(path.join(root, 'source.json'), 'utf8'));
  if (!/^[a-f0-9]{40}$/.test(manifest.commit)) throw new Error('Invalid platform source revision.');
  const actual = (await readdir(root)).filter(file => file !== 'source.json').sort();
  if (JSON.stringify(actual) !== JSON.stringify(Object.keys(manifest.files).sort())) throw new Error('Platform snapshot file list changed. Run npm run sync:platform.');
  for (const [file, expected] of Object.entries(manifest.files)) {
    if (path.basename(file) !== file || textHash(await readFile(path.join(root, file))) !== expected)
      throw new Error(`Platform snapshot changed: ${file}. Edit the canonical client-react source and run npm run sync:platform.`);
  }
  return manifest;
}
