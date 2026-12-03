import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { hasBackofficePermission } from '../vendor/cloudgate-platform/backoffice-permissions.js';

const Context = createContext(null);
export function CloudgateAppProvider({ client, enabled = true, children }) {
  const [state, setState] = useState({ profile: null, loading: enabled, error: null });
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    if (!enabled) { setState({ profile: null, loading: false, error: null }); return; }
    try {
      const profile = client.auth.isAuthenticated() ? await client.profile.get() : null;
      if (current === generation.current) setState({ profile, loading: false, error: null });
    } catch (error) {
      if (current === generation.current) setState({ profile: null, loading: false, error });
    }
  }, [client, enabled]);
  useEffect(() => {
    let active = true;
    setState({ profile: null, loading: enabled, error: null });
    if (!enabled) return undefined;
    const unsubscribe = client.auth.subscribe(() => { if (active) void refresh(); });
    client.initialize().then(() => { if (active) void refresh(); }, error => {
      if (active) setState({ profile: null, loading: false, error });
    });
    return () => { active = false; generation.current++; unsubscribe(); };
  }, [client, enabled, refresh]);
  const value = useMemo(() => ({ client, enabled, ...state, refresh,
    can: permission => hasBackofficePermission(state.profile, permission),
    signIn: () => client.login(window.location.href),
    signOut: async () => { await client.auth.logout({ redirectToLogin: false }); await refresh(); },
  }), [client, enabled, state, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCloudgateApp() {
  const value = useContext(Context);
  if (!value) throw new Error('Wrap app integration in CloudgateAppProvider.');
  return value;
}
