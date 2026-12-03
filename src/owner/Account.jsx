import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, Info, Link, LogOut, UserRound } from 'lucide-react';
import { useCloudgateApp } from '../context.jsx';
import { AccountLink } from '../ControlPanel.jsx';
import { useCloudgate } from './adapters.jsx';
import { Modal } from './primitives.jsx';
import { useAgents } from '../../vendor/cloudgate-owner-ui/react/agents/AgentsProvider.jsx';
import { name as packageName, version } from '../../package.json';

export function OwnerAccountMenu() {
  const app = useCloudgateApp(), { openAccount } = useCloudgate();
  const [open, setOpen] = useState(false), [error, setError] = useState(''), [failedImage, setFailedImage] = useState(false);
  const root = useRef(null), trigger = useRef(null), menu = useRef(null), id = useId();
  const name = [app.profile?.name, app.profile?.surname].filter(Boolean).join(' ') || app.profile?.email || 'Owner';
  const close = (restore = false) => { setOpen(false); if (restore) trigger.current?.focus(); };
  useEffect(() => { setFailedImage(false); }, [app.profile?.photoUrl]);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('[role=menuitem]')?.focus();
    const outside = event => { if (!root.current?.contains(event.target)) close(); };
    document.addEventListener('pointerdown', outside); document.addEventListener('focusin', outside);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
  }, [open]);
  return <div ref={root} className="cg-owner-account" onClick={event => event.stopPropagation()}>
    <button type="button" ref={trigger} className="cg-owner-account-trigger" aria-label={`My account: ${name}`} aria-haspopup="menu" aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(value => !value)} onKeyDown={event => { if (['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); setOpen(true); } }}>
      <span className="cg-owner-avatar" aria-hidden="true">{app.profile?.photoUrl && !failedImage ? <img src={app.profile.photoUrl} alt="" onError={() => setFailedImage(true)} /> : name[0].toUpperCase()}</span><span className="cg-owner-account-name">{name}</span><ChevronDown size={12} />
    </button>
    {open && <div ref={menu} id={id} role="menu" aria-label="My account" className="cg-owner-account-menu" onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); return; }
      if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault(); const items = [...menu.current.querySelectorAll('[role=menuitem]')], current = items.indexOf(document.activeElement);
      items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }}>
      <div className="cg-owner-account-heading"><strong>{name}</strong><span>{app.profile?.email}</span><small>Website owner</small></div>
      <button type="button" role="menuitem" onClick={() => { close(); openAccount('profile'); }}><UserRound size={16} /><span>My profile</span></button>
      <button type="button" role="menuitem" onClick={() => { close(); openAccount('connection'); }}><Link size={16} /><span>Cloudgate connection</span></button>
      <button type="button" role="menuitem" onClick={() => { close(); openAccount('about'); }}><Info size={16} /><span>About Cloudgate</span></button>
      <div role="separator" />
      <button type="button" role="menuitem" onClick={async () => { try { await app.signOut(); } catch (error) { setError(error.message); } }}><LogOut size={16} /><span>Sign out</span></button>
      {error && <p role="alert">{error}</p>}
    </div>}
  </div>;
}

export function OwnerAccountDialog({ section, onClose }) {
  const app = useCloudgateApp(), agents = useAgents(), wasLinked = useRef(false);
  return <Modal open={Boolean(section)} onClose={onClose} title={section === 'about' ? 'Cloudgate' : section === 'connection' ? 'Your Cloudgate connection' : 'My profile'}
    description={section === 'about' ? 'Build with AI. Keep your app your own.' : 'Your owner account and connected Cloudgate tools.'}>
    {section === 'about' ? <div className="cg-owner-about"><span className="cg-owner-wordmark">cloudgate<span>®</span></span><p>Agents, workflows and AI building, in your own app.</p><p className="cg-owner-muted">{packageName} · v{version}</p><a href="https://cloudgate.dev" target="_blank" rel="noopener noreferrer">Visit Cloudgate <ExternalLink size={14} /></a></div>
      : <>{section === 'profile' && <dl className="cg-owner-profile"><div><dt>Name</dt><dd>{[app.profile?.name, app.profile?.surname].filter(Boolean).join(' ') || '—'}</dd></div><div><dt>Email</dt><dd>{app.profile?.email}</dd></div></dl>}
        <AccountLink app={app} onLinked={linked => { if (linked && !wasLinked.current) agents?.refresh(); wasLinked.current = linked; }} />
      </>}
  </Modal>;
}
