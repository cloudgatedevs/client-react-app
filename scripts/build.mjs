import { build } from 'esbuild';
import { mkdir, rm, writeFile, copyFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { verifyPlatform } from './verify-platform.mjs';
import { verifyOwnerUi, ownerUiPlugin, ownerUiCss } from './owner-ui.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const outdir = path.resolve(root, 'dist');
if (path.dirname(outdir) !== path.resolve(root)) throw new Error('Invalid build output directory');
await verifyPlatform();
await verifyOwnerUi();
await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await build({ absWorkingDir: root, entryPoints: { index: 'src/index.js', react: 'src/react.jsx' },
  outdir, bundle: true, splitting: true, format: 'esm', target: 'es2020', jsx: 'automatic',
  external: ['react', 'react-dom', '@cloudgatedevs/cloudgate-client'], plugins: [ownerUiPlugin()], minify: true, sourcemap: true,
});
const ownerReset = '.cg-app-surface button { margin: 0; padding: 0; border: 0; color: inherit; background: transparent; }\n';
await writeFile(path.join(outdir, 'styles.css'), (await readFile(path.join(root, 'src/styles.css'), 'utf8')) + '\n' + ownerReset + await ownerUiCss() + '\n' + await readFile(path.join(root, 'src/owner/styles.css'), 'utf8'));
await copyFile(path.join(root, 'node_modules/lucide-react/LICENSE'), path.join(outdir, 'LUCIDE-LICENSE'));
await copyFile(path.join(root, 'vendor/cloudgate-platform/platform.d.ts'), path.join(outdir, 'platform.d.ts'));
await writeFile(path.join(outdir, 'index.d.ts'), "export * from '@cloudgatedevs/cloudgate-client';\nexport * from './platform.js';\n");
console.log('Built Cloudgate App SDK and optional React owner controls.');
