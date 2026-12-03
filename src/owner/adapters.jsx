// Bridges shared owner controls to the app session; no business providers or router.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCloudgateApp } from '../context.jsx';
import { ownerPortal } from './portal.js';
const Context = createContext(null);
export const usePermissions = () => useCloudgateApp();
export const useCloudgate = () => useContext(Context);
export const useAuthContext = () => {
  const app = useCloudgateApp();
  return { currentUser: app.profile ? { user: { ...app.profile, emailAddress: app.profile.email } } : null, logout: app.signOut, loading: app.loading };
};
export const useNotifications = () => useContext(Context);
export const useToast = () => useContext(Context)?.toaster;
export const useNavigate = () => useContext(Context)?.openAccount;
export function useLocation() {
  const [location, setLocation] = useState(() => ({ pathname: window.location.pathname + window.location.hash }));
  useEffect(() => {
    const read = () => setLocation(previous => { const pathname = window.location.pathname + window.location.hash; return previous.pathname === pathname ? previous : { pathname }; });
    window.addEventListener('popstate', read); window.addEventListener('hashchange', read);
    // Framework routers need no SDK wrapper or global history monkey patch.
    const timer = setInterval(read, 1000);
    return () => { clearInterval(timer); window.removeEventListener('popstate', read); window.removeEventListener('hashchange', read); };
  }, []);
  return location;
}
export function OwnerBridge({ children, openAccount, agentsEnabled }) {
  const app = useCloudgateApp(), listeners = useRef(new Set()), timers = useRef(new Set());
  const [identity, setIdentity] = useState(null), [toasts, setToasts] = useState([]);
  useEffect(() => { let active = true; app.client.resolveAppIdentity?.().then(value => { if (active) setIdentity(value); }).catch(() => {}); return () => { active = false; }; }, [app.client]);
  const onAgentsChanged = useCallback(callback => { listeners.current.add(callback); return () => listeners.current.delete(callback); }, []);
  useEffect(() => {
    if (!agentsEnabled || !app.can('backoffice.agents.access') || !app.client.notifications?.connect) return;
    return app.client.notifications.connect({ onChange: () => {}, onAgents: event => { for (const listener of listeners.current) listener(event); } });
  }, [app.client, app.profile?.id, agentsEnabled]);
  useEffect(() => () => { for (const timer of timers.current) clearTimeout(timer); }, []);
  const toaster = useMemo(() => ({ toast: value => {
    const id = value.id || `${Date.now()}-${Math.random()}`;
    setToasts(items => [...items.filter(item => item.id !== id), { ...value, id }].slice(-3));
    const timer = setTimeout(() => { setToasts(items => items.filter(item => item.id !== id)); timers.current.delete(timer); }, value.duration || 8000);
    timers.current.add(timer);
  } }), []);
  const value = useMemo(() => ({ client: app.client, identity, basePath: '', backofficePath: path => path, openAccount, onAgentsChanged, toaster }), [app.client, identity, openAccount, onAgentsChanged, toaster]);
  return <Context.Provider value={value}>{children}{toasts.length > 0 && createPortal(<div className="cg-owner-toasts" aria-live="polite">{toasts.map(item => <div key={item.id} className="cg-owner-toast" data-tone={item.tone}><strong>{item.title}</strong>{item.description && <p>{item.description}</p>}{item.action && <button type="button" className="btn-primary" onClick={item.action.onClick}>{item.action.label}</button>}<button type="button" className="cg-owner-icon" aria-label="Dismiss notification" onClick={() => setToasts(items => items.filter(value => value.id !== item.id))}>×</button></div>)}</div>, ownerPortal())}</Context.Provider>;
}
