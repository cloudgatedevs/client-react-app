import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { verifyOwnerUi, ownerUiPlugin, ownerUiCss } from '../scripts/owner-ui.mjs';

test('owner tools come from a verified business source snapshot', async () => {
  const manifest = await verifyOwnerUi();
  assert.ok(manifest.files['react/agents/AgentChatBubble.jsx']);
  assert.ok(manifest.files['react/agents/metricsAppStores.js']);
  assert.ok(Object.keys(manifest.files).every(file => !file.includes('/pages/') && !file.includes('/widgets/')));
});

test('owner UI bundles no business shell, admin pages, router, widget library or runtime icon dependency', async () => {
  const result = await build({ entryPoints: ['src/react.jsx'], bundle: true, write: false, metafile: true, format: 'esm', jsx: 'automatic', external: ['react', 'react-dom', '@cloudgatedevs/cloudgate-client'], plugins: [ownerUiPlugin()], logLevel: 'silent' });
  assert.ok(Object.keys(result.metafile.inputs).every(file => !/\/pages\/|react-router|WidgetLibrary|\/widgets\/|Backoffice|\/Layout\.jsx/.test(file)));
  assert.ok(Object.values(result.metafile.outputs).every(output => output.imports.every(item => /^(react|react-dom|@cloudgatedevs\/cloudgate-client)(\/|$)/.test(item.path))));
  assert.match(result.outputFiles[0].text, /sdkPackage/);
});

test('shared styles exclude business shell sizing and scope normal tool selectors', async () => {
  const css = await ownerUiCss();
  assert.doesNotMatch(css, /body:has\(|\.has-developer-dock/);
  assert.match(css, /\.cg-app-surface \.developer-dock/);
  assert.match(css, /\.cg-app-surface \.cg-agent-bubble/);
});
