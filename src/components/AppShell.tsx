"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Command, X } from "lucide-react";
import { ThemeControl } from "./ThemeControl";

const shortcuts = [
  ["1", "Keys", "/practice/keys"],
  ["2", "Prose", "/practice/prose"],
  ["3", "Code", "/practice/code"],
  ["4", "Navigate", "/practice/nav"],
  ["5", "Chords", "/practice/chords"],
  ["L", "My layout", "/layout"],
  ["P", "My progress", "/progress"],
] as const;

const HALF = 'M6 19h21a2 2 0 0 1 2 2v23a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2v-6H6a2 2 0 0 1-2-2V21a2 2 0 0 1 2-2z';

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
      <path d={HALF} transform="translate(33 0) scale(-1 1) rotate(-6 17 32)" />
      <path d={HALF} transform="translate(31 0) rotate(-6 17 32)" />
    </svg>
  );
}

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
        <Link className="brand" href="/"><BrandMark />Raise Drills</Link>
        <nav className="primary-nav" aria-label="Main navigation">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
          <Link href="/practice/keys" aria-current={isPractice ? "page" : undefined}>Practice</Link>
          <Link href="/layout" aria-current={pathname === "/layout" ? "page" : undefined}>My layout <kbd>L</kbd></Link>
          <Link href="/progress" aria-current={pathname === "/progress" ? "page" : undefined}>My progress <kbd>P</kbd></Link>
        </nav>
        <div className="header-actions">
          <ThemeControl />
          <button className="icon-button shortcut-trigger" onClick={() => dialog.current?.showModal()} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)"><Command size={17} aria-hidden="true" /><kbd>?</kbd></button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="footer-bottom"><span className="footer-credit">Made with <span role="img" aria-label="love">❤️</span> by <a href="https://www.linkedin.com/in/jaume-nicolau-prohens-9785465a/" target="_blank" rel="noopener noreferrer">Jaume<span className="sr-only"> (opens in a new tab)</span></a> · not affiliated with Dygma</span><nav aria-label="Legal"><Link href="/privacy">Privacy & storage</Link><Link href="/terms">Terms</Link><Link href="/legal">Legal notice</Link><Link href="/credits">Credits & licenses</Link></nav></div>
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
