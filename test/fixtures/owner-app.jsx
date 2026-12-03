import React from 'react';
import { createRoot } from 'react-dom/client';
import { CloudgateAppProvider, CloudgateOwnerBar } from '../../dist/react.js';

// Local review fixture only. No real accounts, agent messages or workflows are changed.
let role = 'owner', listener, socketHandlers, linked = true;
const calls = [];
const agents = [{ id: 'helper', name: 'Studio assistant', avatarColor: '#8b5cf6', chatConversationId: 'studio-chat', unreadCount: 2, typeDisplayName: 'AI assistant' }, { id: 'monitor', name: 'Project monitor', avatarColor: '#34b7a0', chatConversationId: 'monitor-chat', unreadCount: 0, typeDisplayName: 'Workflow agent' }];
const messages = [{ id: 'welcome', content: 'Good morning! **Your studio is looking good.** What would you like to work on?', senderPersonId: 0, creationTimeUtc: new Date().toISOString() }];
const profile = () => ({ id: 1, name: 'Alex', surname: 'Morgan', email: 'alex@example.invalid', rolePermissions: role === 'customer' ? [] : ['backoffice.access', ...(role === 'agents' ? [] : ['backoffice.developer.access']), 'backoffice.agents.access'].map(key => ({ key, value: 'true' })) });
const client = {
  config: { apiUrl: location.origin, gatewayUrl: location.origin, environment: 'sbx', webAppId: 'owner-review' },
  initialize: async () => {}, resolveAppIdentity: async () => ({ environment: 'sbx', webAppId: 'owner-review' }),
  auth: { tenancyName: 'review', isAuthenticated: () => role !== 'visitor', subscribe: fn => { listener = fn; return () => { listener = null; }; }, logout: async () => { role = 'visitor'; listener?.(); } },
  profile: { get: async () => profile() },
  notifications: { connect: handlers => { socketHandlers = handlers; return () => { socketHandlers = null; }; } },
  accountLink: { get: async () => ({ linked, available: true, displayName: 'Alex Morgan' }), start: async () => ({ code: 'local-only', authorizationUrl: location.origin + '/link', expiresAt: new Date(Date.now() + 60000).toISOString() }), complete: async () => { linked = true; return { linked: true, available: true }; } },
  developerWorkspace: {
    sdkStatus: async options => { calls.push({ type: 'sdk-status', ...options }); return { updateAvailable: false }; },
    open: async options => { calls.push({ type: 'builder', ...options }); if (!linked) throw Object.assign(new Error('Connect your Cloudgate account'), { status: 403, body: { code: 'developer-link-required' } }); return { frameUrl: location.origin + '/developer', frameOrigin: location.origin, projectName: 'Forma studio', appName: 'Owner tools review', environment: 'sbx', controllerPath: '*' }; },
  },
  agents: {
    overview: async () => { calls.push({ type: 'agents' }); if (!linked) throw Object.assign(new Error('Connect Cloudgate to see your agents'), { status: 403, body: { code: 'agents-link-required' } }); return { agents, canChat: true, canApprove: true, myPersonId: 1 }; },
    attention: async () => ({ items: [] }), chatMessages: async () => ({ items: messages, streams: [] }), chatThread: async () => ({ items: [] }), chatRead: async () => {},
    chatSend: async value => { calls.push({ type: 'chat', ...value }); messages.push({ id: String(messages.length), content: value.content, senderPersonId: 1, creationTimeUtc: new Date().toISOString() }); },
    watchList: async () => ({ items: [] }), watchResolve: async () => ({ items: [], supportsRequestGroups: true }), watchWorkflows: async () => ({ items: [] }),
  },
};
window.ownerReview = { calls, setRole(value) { role = value; listener?.(); }, setLinked(value) { linked = value; },
  notify() { agents[0].unreadCount = 3; socketHandlers?.onAgents?.({ type: 'agentsChanged', environment: 'sbx' }); } };
function Review() {
  return <><div className="review-note">LOCAL DESIGN REVIEW · Mock account and agent data</div><header className="site-header"><a href="#home">forma<span>®</span></a><nav><a href="#work">Our work</a><a href="#about">The studio</a><a href="#contact">Let’s talk ↗</a></nav></header>
    <main id="main" data-cloudgate-content><section className="hero"><p>INDEPENDENT DESIGN STUDIO</p><h1>Good things<br />take <em>forma.</em><span>✳</span></h1><div className="hero-bottom"><p>We turn thoughtful ideas into brands<br />and digital experiences that feel right.</p><a href="#work">Explore our work ↓</a></div></section>
      <section id="work" className="work"><h2>Selected work <small>(02)</small></h2><div className="work-grid"><article style={{ background: '#c7d4bf' }}><span>01 / SELECTED WORK</span><strong>q</strong><h3>The quiet kind ↗</h3></article><article style={{ background: '#e1b284' }}><span>02 / SELECTED WORK</span><strong>oo</strong><h3>Out of office ↗</h3></article></div></section>
    </main><CloudgateOwnerBar /></>;
}
createRoot(document.getElementById('root')).render(<CloudgateAppProvider client={client}><Review /></CloudgateAppProvider>);
