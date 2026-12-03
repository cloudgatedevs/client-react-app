// Reuse the business SDK's maintained tools, without its shell, pages or widget package.
import { execFileSync } from 'node:child_process';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import postcss from 'postcss';
import { textHash } from './verify-platform.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const snapshot = path.join(root, 'vendor/cloudgate-owner-ui');
const agents = ['AgentAvatar.jsx', 'AgentChatBubble.jsx', 'AgentDock.jsx', 'AgentsProvider.jsx', 'AgentWatch.jsx', 'AgentWatchDialog.jsx', 'MetricsApp.jsx', 'metricsAppStores.js', 'storeLogos.js', 'markdown.jsx'];
export const sourceFiles = [...agents.map(name => `src/react/agents/${name}`), 'src/react/components/DeveloperDock.jsx', 'src/react/integrations/DeveloperDock.css', 'src/react/integrations/agents.css', 'LICENSE'];

export async function syncOwnerUi(source = path.resolve(root, '../client-react')) {
  const git = (...args) => execFileSync('git', ['-C', source, ...args], { maxBuffer: 4 * 1024 * 1024 }).toString();
  if (git('diff', '--name-only', 'HEAD', '--', ...sourceFiles).trim()) throw new Error('Commit business owner UI changes before syncing.');
  const commit = git('rev-parse', 'HEAD').trim(), files = {};
  for (const original of sourceFiles) {
    const destination = original.replace(/^src\//, ''), content = git('show', `${commit}:${original}`);
    await mkdir(path.dirname(path.join(snapshot, destination)), { recursive: true });
    await writeFile(path.join(snapshot, destination), content);
    files[destination] = textHash(content);
  }
  await writeFile(path.join(snapshot, 'source.json'), JSON.stringify({ repository: 'https://github.com/cloudgatedevs/client-react', commit, files }, null, 2) + '\n');
}

export async function verifyOwnerUi() {
  const manifest = JSON.parse(await readFile(path.join(snapshot, 'source.json'), 'utf8'));
  if (!/^[a-f0-9]{40}$/.test(manifest.commit)) throw new Error('Invalid owner UI snapshot revision.');
  const actual = [];
  async function visit(directory, prefix = '') {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const relative = prefix + item.name;
      if (item.isDirectory()) await visit(path.join(directory, item.name), relative + '/');
      else if (relative !== 'source.json') actual.push(relative);
    }
  }
  await visit(snapshot);
  if (JSON.stringify(actual.sort()) !== JSON.stringify(Object.keys(manifest.files).sort())) throw new Error('Owner UI snapshot file list changed. Run npm run sync:owner-ui.');
  for (const [file, hash] of Object.entries(manifest.files)) {
    if (file.includes('..') || textHash(await readFile(path.join(snapshot, file))) !== hash) throw new Error(`Owner UI snapshot changed: ${file}`);
  }
  return manifest;
}

const replace = (source, before, after) => {
  if (!source.includes(before)) throw new Error(`Business UI changed; review adapter for: ${before}`);
  return source.replaceAll(before, after);
};

export const ownerUiPlugin = () => ({ name: 'cloudgate-owner-ui', setup(build) {
  build.onResolve({ filter: /.*/ }, args => {
    if (!args.importer.replaceAll('\\', '/').includes('/vendor/cloudgate-owner-ui/')) return;
    const target = args.path;
    if (target.includes('/platform/')) return { path: path.join(root, 'vendor/cloudgate-platform', path.basename(target)) };
    if (['../context.jsx', '../auth/index.js', '../auth/permissions.jsx', '../notifications/NotificationsProvider.jsx', '../components/Toaster.jsx', 'react-router-dom'].includes(target)) return { path: path.join(root, 'src/owner/adapters.jsx') };
    if (['../components/forms.jsx', '../widgets/Tabs.jsx', '../widgets/ErrorBoundary.jsx'].includes(target)) return { path: path.join(root, 'src/owner/primitives.jsx') };
    if (target.endsWith('/package.json')) return { path: path.join(root, 'package.json') };
  });
  build.onLoad({ filter: /cloudgate-owner-ui[\\/].*\.(jsx|js)$/ }, async args => {
    let content = await readFile(args.path, 'utf8');
    if (content.includes('createPortal(')) {
      content = replace(content, 'document.body)', 'ownerPortal())');
      content = `import { ownerPortal } from ${JSON.stringify(path.join(root, 'src/owner/portal.js'))};\n` + content;
    }
    if (args.path.endsWith('DeveloperDock.jsx')) {
      content = replace(content, 'version as sdkVersion', 'version as sdkVersion, name as sdkPackage');
      content = replace(content, '{ runningVersion: sdkVersion, sdkSource }', '{ runningVersion: sdkVersion, sdkSource, sdkPackage }');
      content = replace(content, 'sdkVersion, sdkSource }', 'sdkVersion, sdkSource, sdkPackage }');
      content = replace(content, '<div className="developer-dock"', '<div className="developer-dock cg-app-owner-bar" role="complementary" aria-label="Website owner tools"');
      content = replace(content, '<button ref={toggle}', '<OwnerAccountMenu /><button aria-label="Developer workspace" ref={toggle}');
      content = `import { OwnerAccountMenu } from ${JSON.stringify(path.join(root, 'src/owner/Account.jsx'))};\n` + content;
    }
    if (args.path.endsWith('AgentWatch.jsx')) {
      content = replace(content, "document.getElementById('main-content')", "document.querySelector('[data-cloudgate-content], main, [role=main]')");
      content = replace(content, "'#main-content'", "'[data-cloudgate-content], main, [role=main]'");
      content = replace(content, '`#main-content ${TARGET}`', '`[data-cloudgate-content] ${TARGET}, main ${TARGET}, [role=main] ${TARGET}`');
    }
    if (args.path.endsWith('AgentDock.jsx')) content = replace(content, 'Drag an agent onto a widget', 'Drag an agent onto your content');
    if (args.path.endsWith('AgentWatchDialog.jsx')) {
      content = replace(content, 'This widget combines or shares page data.', 'This content combines or shares page data.');
      content = replace(content, 'save widget checks', 'save content checks');
      content = replace(content, 'inputs used by this widget.', 'inputs used by this content.');
      content = replace(content, 'Other widgets keep their own checks.', 'Other content keeps its own checks.');
    }
    return { contents: content, loader: args.path.endsWith('.jsx') ? 'jsx' : 'js', resolveDir: path.dirname(args.path) };
  });
} });

export async function ownerUiCss() {
  const sources = await Promise.all(['DeveloperDock.css', 'agents.css'].map(name => readFile(path.join(snapshot, 'react/integrations', name), 'utf8')));
  const ast = postcss.parse(sources.join('\n'));
  const watchColors = { accent: '112 73 225', 'ink-800': '242 244 248', 'ink-850': '250 251 253' };
  ast.walkRules(rule => {
    // Watch markers live on the host's content, outside our theme boundary.
    if (rule.selector.includes('[data-cg-') || rule.parent.name?.endsWith('keyframes')) {
      rule.walkDecls(declaration => { declaration.value = declaration.value.replace(/var\(--(accent|ink-800|ink-850)\)/g, (_, name) => watchColors[name]); });
    }
    if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    // Shell layout and unrelated business dialogs are not part of this SDK.
    if (rule.selectors.some(selector => selector.includes('body:has') || selector.startsWith('.has-developer-dock'))) { rule.remove(); return; }
    rule.selectors = rule.selectors.map(selector => {
      if (selector.startsWith('body[')) return selector.replace(/(body\[[^\]]+\]) /, '$1 .cg-app-surface ');
      if (selector.startsWith('.cg-agent-dragging')) return selector;
      // Watch markers deliberately decorate only elements the user attached an agent to.
      if (selector.includes('[data-cg-') || selector.startsWith('.cg-watch-anchor')) return selector;
      return `.cg-app-surface ${selector}`;
    });
  });
  return ast.toString();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--source')) throw new Error('Usage: npm run sync:owner-ui -- --source ../client-react');
  await syncOwnerUi(path.resolve(root, args[1] || '../client-react'));
  console.log('Synced business owner tools. Review adapters and run tests.');
}
