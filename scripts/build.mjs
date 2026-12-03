import { build } from 'esbuild';
import { mkdir, rm, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { verifyPlatform } from './verify-platform.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const outdir = path.resolve(root, 'dist');
if (path.dirname(outdir) !== path.resolve(root)) throw new Error('Invalid build output directory');
await verifyPlatform();
await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await build({ absWorkingDir: root, entryPoints: { index: 'src/index.js', react: 'src/react.jsx' },
  outdir, bundle: true, splitting: true, format: 'esm', target: 'es2020', jsx: 'automatic',
  packages: 'external', minify: true, sourcemap: true,
});
await copyFile(path.join(root, 'src/styles.css'), path.join(outdir, 'styles.css'));
await copyFile(path.join(root, 'vendor/cloudgate-platform/platform.d.ts'), path.join(outdir, 'platform.d.ts'));
await writeFile(path.join(outdir, 'index.d.ts'), "export * from '@cloudgatedevs/cloudgate-client';\nexport * from './platform.js';\n");
console.log('Built Cloudgate App SDK and optional React owner controls.');
