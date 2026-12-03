import { lazy, Suspense, useEffect, useState } from 'react';
import { useCloudgateApp } from './context.jsx';
export { CloudgateAppProvider, useCloudgateApp } from './context.jsx';
import { BACKOFFICE_PERMISSIONS as P } from '../vendor/cloudgate-platform/backoffice-permissions.js';

const ControlPanel = lazy(() => import('./ControlPanel.jsx'));
const OwnerRuntime = lazy(() => import('./owner/OwnerRuntime.jsx'));

/** Optional owner controls. No requests or tool panels mount without the relevant grant. */
export function CloudgateTools({ developer = true, agents = true, className = '', label = 'Build with AI' }) {
  const app = useCloudgateApp();
  const [open, setOpen] = useState(false);
  const canBuild = developer && app.can(P.DeveloperAccess);
  const canUseAgents = agents && app.can(P.AgentsAccess);
  if (!app.enabled || !app.profile || (!canBuild && !canUseAgents) || import.meta.env?.VITE_CLOUDGATE_BUILD_PREVIEW === 'true') return null;
  return <span className={`cg-app-tools ${className}`}>
    <button type="button" className="cg-app-launch" onClick={() => setOpen(true)} aria-haspopup="dialog">{canBuild ? label : 'Agents'}</button>
    {open && <Suspense fallback={<span role="status">Opening tools…</span>}>
      <ControlPanel app={app} developer={canBuild} agents={canUseAgents} onClose={() => setOpen(false)} />
    </Suspense>}
  </span>;
}

/** Mount at the app's owner entry route. Login returns here, then to the public site. */
export function CloudgateOwnerAccess({ returnPath = '/' }) {
  const app = useCloudgateApp();
  const permitted = app.can(P.DeveloperAccess) || app.can(P.AgentsAccess);
  useEffect(() => {
    if (!app.loading && permitted) {
      const destination = new URL(returnPath, window.location.origin);
      window.location.replace(destination.origin === window.location.origin && destination.pathname !== window.location.pathname ? destination.href : '/');
    }
  }, [app.loading, permitted, returnPath]);
  return <main className="cg-app-owner-entry"><h1>Website owner sign-in</h1>
    {!app.enabled ? <p>Connect this website to Cloudgate to enable owner access.</p>
      : app.loading ? <p role="status">Checking your account…</p>
        : app.error ? <><p role="alert">{app.error.message}</p><button type="button" onClick={app.refresh}>Try again</button></>
          : permitted ? <p role="status">Returning to your website…</p>
            : app.profile ? <><p role="alert">This account does not have owner tools for this website.</p><button type="button" onClick={app.signOut}>Sign out</button></>
              : <><p>Sign in to edit your website and use your Cloudgate agents.</p><button type="button" onClick={app.signIn}>Sign in</button></>}
    <a href={returnPath.startsWith('/') && !returnPath.startsWith('//') ? returnPath : '/'}>Back to website</a>
  </main>;
}

/** Complete owner tools, isolated from the public app's styles and routing. */
export function CloudgateOwnerBar() {
  const app = useCloudgateApp();
  const allowed = app.enabled && app.profile && (app.can(P.DeveloperAccess) || app.can(P.AgentsAccess));
  if (!allowed || import.meta.env?.VITE_CLOUDGATE_BUILD_PREVIEW === 'true') return null;
  return <Suspense fallback={null}><OwnerRuntime key={app.profile.id} /></Suspense>;
}
