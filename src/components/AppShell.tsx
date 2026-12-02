"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Command, X } from "lucide-react";
import { ThemeControl } from "./ThemeControl";

const shortcuts = [
  ["1", "Keys", "/practice/keys"],
  ["2", "Prose", "/practice/prose"],
  ["3", "Code", "/practice/code"],
  ["4", "Navigate", "/practice/nav"],
  ["5", "Chords", "/practice/chords"],
  ["L", "My layout", "/layout"],
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [shortcutsEnabled, setShortcutsEnabled] = useState(true);
  const isPractice = pathname.startsWith("/practice/");
  useEffect(() => {
    try { setShortcutsEnabled(localStorage.getItem("raise.shortcuts.v1") !== "off"); } catch { /* Optional preference. */ }
  }, []);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (!shortcutsEnabled || isPractice || event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], [role='textbox'], .trainer .stage")) return;
      if (event.key === "?") {
        event.preventDefault();
        dialog.current?.showModal();
        return;
      }
      const shortcut = shortcuts.find(([key]) => key.toLowerCase() === event.key.toLowerCase());
      if (shortcut) { event.preventDefault(); router.push(shortcut[2]); }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [shortcutsEnabled, isPractice, router]);

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Raise Drills home">
          <span className="brand-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>raise<span className="brand-light">drills</span><span className="brand-dot">.</span></span>
        </Link>
        <nav className="primary-nav" aria-label="Main navigation">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
          <Link href="/#drills" aria-current={isPractice ? "page" : undefined}>Practice</Link>
          <Link href="/layout" aria-current={pathname === "/layout" ? "page" : undefined}>My layout <kbd>L</kbd></Link>
        </nav>
        <div className="header-actions">
          <ThemeControl />
          <button className="icon-button shortcut-trigger" onClick={() => dialog.current?.showModal()} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)"><Command size={17} aria-hidden="true" /><kbd>?</kbd></button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="footer-top">
          <div><Link className="footer-brand" href="/">Raise Drills</Link><p>Free practice drills for the Dygma Raise 2. Made by one person, not affiliated with Dygma.</p></div>
          <a className="author-link" href="https://www.linkedin.com/in/jaume-nicolau-prohens-9785465a/" target="_blank" rel="noopener noreferrer"><span>Made by <strong>Jaume Nicolau Prohens</strong></span><ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
        </div>
        <div className="footer-bottom"><span>Raise Drills · Not affiliated with Dygma</span><nav aria-label="Legal"><Link href="/privacy">Privacy & storage</Link><Link href="/terms">Terms</Link><Link href="/legal">Legal notice</Link><Link href="/credits">Credits & licenses</Link></nav><span className="footer-local"><span className="status-dot" />Runs in your browser</span></div>
      </footer>
      <dialog ref={dialog} className="shortcut-dialog" aria-labelledby="shortcut-title" onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div className="dialog-heading"><h2 id="shortcut-title">Keyboard shortcuts</h2><button className="icon-button" onClick={() => dialog.current?.close()} aria-label="Close keyboard shortcuts"><X size={19} /></button></div>
        <p className="muted">Press a key to jump to a page. Shortcuts are off while you practice or type in a field.</p>
        <div className="shortcut-list">{shortcuts.map(([key, label]) => <div key={key}><span>{label}</span><kbd>{key}</kbd></div>)}<div><span>Show this guide</span><kbd>?</kbd></div><div><span>Close a dialog</span><kbd>Esc</kbd></div></div>
        <label className="shortcut-toggle"><input type="checkbox" checked={shortcutsEnabled} onChange={(event) => { setShortcutsEnabled(event.target.checked); try { localStorage.setItem("raise.shortcuts.v1", event.target.checked ? "on" : "off"); } catch { /* Session preference remains available. */ } }} />Enable single-key navigation shortcuts</label>
        <p className="fine-print">Tab and Shift + Tab move between controls. Enter activates links and buttons. Browser and system shortcuts still belong to your browser and system.</p>
      </dialog>
    </div>
  );
}

export default AppShell;
