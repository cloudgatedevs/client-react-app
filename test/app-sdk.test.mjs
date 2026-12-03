import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { ownerUiPlugin } from '../scripts/owner-ui.mjs';

const require = createRequire(import.meta.url);
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://site.test/' });
globalThis.window = dom.window; globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = require('react-dom/client');
const compiled = await build({ entryPoints: [fileURLToPath(new URL('../src/react.jsx', import.meta.url))], bundle: true, write: false, format: 'cjs', platform: 'node', packages: 'external', plugins: [ownerUiPlugin()], jsx: 'automatic', logLevel: 'silent' });
const module = { exports: {} };
new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(require, module, module.exports);
const { CloudgateAppProvider, CloudgateOwnerBar, CloudgateOwnerAccess } = module.exports;
const h = React.createElement;

test('public visitors and customer accounts have no owner bar or tool requests; signed-in owners can exit owner mode', async () => {
  let profile = null, authenticated = false, listener, profileReads = 0;
  const client = { config: {}, initialize: async () => null,
    auth: { isAuthenticated: () => authenticated, subscribe: fn => { listener = fn; return () => { listener = null; }; }, logout: async () => { authenticated = false; listener?.(); } },
    profile: { get: async () => { profileReads++; return profile; } },
    agents: { overview: () => assert.fail('Users without an agents grant must not request agents') },
    developerWorkspace: { open: () => assert.fail('Must not launch automatically') },
  };
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  try {
    await React.act(async () => root.render(h(CloudgateAppProvider, { client }, h(CloudgateOwnerBar))));
    assert.equal(host.querySelector('[aria-label="Website owner tools"]'), null); assert.equal(profileReads, 0);
    authenticated = true; profile = { id: 1, rolePermissions: [] };
    await React.act(async () => listener()); assert.equal(host.querySelector('[aria-label="Website owner tools"]'), null);
    profile = { id: 1, name: 'Owner', rolePermissions: [{ key: 'backoffice.access', value: 'true' }, { key: 'backoffice.developer.access', value: 'true' }] };
    await React.act(async () => listener());
    assert.ok(host.querySelector('[aria-label="Website owner tools"]'));
    await React.act(async () => host.querySelector('[aria-label^="My account:"]').click());
    await React.act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Sign out').click());
    assert.equal(host.querySelector('[aria-label="Website owner tools"]'), null);
  } finally { await React.act(async () => root.unmount()); host.remove(); }
});

test('owner entry uses the app login and does not grant ordinary signed-in users owner access', async () => {
  let signedIn = false, callback, logins = 0;
  const client = { initialize: async () => null, login: url => { logins++; assert.equal(url, 'https://site.test/'); },
    auth: { isAuthenticated: () => signedIn, subscribe: fn => { callback = fn; return () => {}; } }, profile: { get: async () => ({ id: 2, role: 'Admin', rolePermissions: [] }) } };
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  try {
    await React.act(async () => root.render(h(CloudgateAppProvider, { client }, h(CloudgateOwnerAccess))));
    await React.act(async () => host.querySelector('button').click()); assert.equal(logins, 1);
    signedIn = true; await React.act(async () => callback());
    assert.match(host.textContent, /does not have owner tools/);
  } finally { await React.act(async () => root.unmount()); host.remove(); }
});

test('lightweight package has no business UI dependencies and its root bundle contains no React or CSS', async () => {
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(manifest.dependencies), ['@cloudgatedevs/cloudgate-client']);
  const result = await build({ entryPoints: [fileURLToPath(new URL('../src/index.js', import.meta.url))], bundle: true, write: false, metafile: true, packages: 'external', format: 'esm', logLevel: 'silent' });
  assert.ok(Object.keys(result.metafile.inputs).every(path => !path.includes('/src/react/') && !path.endsWith('.css')));
  assert.ok(Object.values(result.metafile.outputs).every(output => output.imports.every(item => item.path === '@cloudgatedevs/cloudgate-client')));
});
