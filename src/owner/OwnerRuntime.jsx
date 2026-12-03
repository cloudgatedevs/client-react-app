import { useCallback, useEffect, useState } from 'react';
import { useCloudgateApp } from '../context.jsx';
import { OwnerBridge } from './adapters.jsx';
import { OwnerAccountMenu, OwnerAccountDialog } from './Account.jsx';
import { ErrorBoundary } from './primitives.jsx';
import { AgentsProvider } from '../../vendor/cloudgate-owner-ui/react/agents/AgentsProvider.jsx';
import { AgentDockIcons } from '../../vendor/cloudgate-owner-ui/react/agents/AgentDock.jsx';
import { AgentChatBubble } from '../../vendor/cloudgate-owner-ui/react/agents/AgentChatBubble.jsx';
import { AgentWatchLayer, AgentWatchDialog } from '../../vendor/cloudgate-owner-ui/react/agents/AgentWatch.jsx';
import { DeveloperDock } from '../../vendor/cloudgate-owner-ui/react/components/DeveloperDock.jsx';

export default function OwnerRuntime() {
  const app = useCloudgateApp(), [account, setAccount] = useState(null);
  const developer = app.can('backoffice.developer.access'), agents = app.can('backoffice.agents.access');
  const openAccount = useCallback(section => setAccount(['connection', 'about'].includes(section) ? section : 'profile'), []);
  useEffect(() => () => { document.getElementById('cloudgate-owner-surfaces')?.remove(); }, []);
  return <OwnerBridge openAccount={openAccount} agentsEnabled={agents}><AgentsProvider enabled={agents}>
    <div className="cg-app-surface"><div className="cg-app-owner-space" aria-hidden="true" />
      <ErrorBoundary>{developer ? <DeveloperDock /> : <aside className="developer-dock cg-app-owner-bar" aria-label="Website owner tools"><OwnerAccountMenu /><span className="cg-owner-agents-label">AI agents</span><AgentDockIcons /></aside>}</ErrorBoundary>
      <ErrorBoundary><AgentChatBubble /><AgentWatchLayer /><AgentWatchDialog /></ErrorBoundary>
      <OwnerAccountDialog section={account} onClose={() => setAccount(null)} />
    </div>
  </AgentsProvider></OwnerBridge>;
}
