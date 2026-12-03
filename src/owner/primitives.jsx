import { Component, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ownerPortal } from './portal.js';

export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback ?? <p role="alert">These tools could not load. Refresh to try again.</p> : this.props.children; }
}

export function Modal({ open, title, description, onClose, footer, children }) {
  const dialog = useRef(null), titleId = useId(), descriptionId = useId(), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); previous?.isConnected && previous.focus(); };
  }, [open]);
  if (!open) return null;
  return createPortal(<dialog ref={dialog} className="modal-panel cg-owner-modal" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
    onCancel={event => { event.preventDefault(); close.current?.(); }} onClick={event => { if (event.target === dialog.current) { const box = dialog.current.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close.current?.(); } }}>
    <header className="modal-head"><div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div><button type="button" className="cg-owner-icon" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></header>
    <div className="modal-body">{children}</div>{footer && <footer className="modal-foot">{footer}</footer>}
  </dialog>, ownerPortal());
}

export function Tabs({ label, items, value, onChange }) {
  const id = useId();
  return <div className="cg-owner-tabs" role="tablist" aria-label={label} onKeyDown={event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = items.findIndex(item => item.value === value);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    onChange(items[index].value); event.currentTarget.querySelectorAll('[role=tab]')[index].focus();
  }}>{items.map(item => { const Icon = item.icon; return <button type="button" key={item.value} id={`${id}-${item.value}`} role="tab" aria-selected={item.value === value} tabIndex={item.value === value ? 0 : -1} onClick={() => onChange(item.value)}>{Icon && <Icon size={16} />}{item.label}</button>; })}</div>;
}
