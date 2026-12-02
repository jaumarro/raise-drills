'use client';

import { useRef, useState, type DragEvent } from 'react';
import Link from 'next/link';
import type { DrillMode } from '../core/domain/training';
import { Trainer } from './Trainer';
import { useLayout } from './LayoutProvider';
import './layout-flow.css';

export function Practice({ mode }: { mode: DrillMode }) {
  const { record, ready, notice, importFile, useDemoLayout, dismissNotice } = useLayout();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const accept = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    await importFile(file);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void accept(event.dataTransfer.files[0]);
  };

  if (!ready) {
    return <div className="layout-loading" role="status">Loading your keyboard layout…</div>;
  }

  if (record) {
    return (
      <section className="practice-shell" aria-label={`${mode} practice`}>
        {notice && (
          <div className="layout-notice" role="status">
            <span>{notice}</span>
            <button type="button" onClick={dismissNotice} aria-label="Dismiss message">×</button>
          </div>
        )}
        <div className="practice-layout-status">
          <span className="status-dot" aria-hidden="true" />
          <span>
            {record.demo ? 'Stock demo' : record.filename}
            {record.sessionOnly ? ' · session only' : ' · saved locally'}
          </span>
          <Link href="/layout">Manage layout</Link>
        </div>
        <Trainer data={record.data} mode={mode} />
      </section>
    );
  }

  return (
    <section className="layout-onboarding" aria-labelledby="layout-onboarding-title">
      <p className="eyebrow accent">BEFORE YOU START</p>
      <h1 className="page-title" id="layout-onboarding-title">Load your layout, or use the stock one.</h1>
      <p className="layout-lede">
        Drills follow your Bazecor layout: your layers, symbols and thumb keys.
        The file is read in this browser and never uploaded.
      </p>

      {notice && <div className="layout-notice layout-notice-wide" role="alert">{notice}</div>}

      <div
        className={`layout-dropzone${dragging ? ' is-dragging' : ''}`}
        onDragEnter={() => setDragging(true)}
        onDragLeave={() => setDragging(false)}
        onDragOver={event => event.preventDefault()}
        onDrop={drop}
      >
        <span className="dropzone-icon" aria-hidden="true">↥</span>
        <h2>Drop your Bazecor JSON backup here</h2>
        <p>Raise 2 · ISO or ANSI · up to 2 MB</p>
        <input
          ref={inputRef}
          className="visually-hidden"
          id={`practice-layout-file-${mode}`}
          type="file"
          aria-label="Choose Bazecor JSON backup"
          accept=".json,application/json"
          disabled={busy}
          onChange={event => void accept(event.currentTarget.files?.[0])}
        />
        <button className="button primary" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? 'Reading layout…' : 'Choose JSON file'}
        </button>
      </div>

      <div className="panel demo-option">
        <div>
          <strong>No file handy?</strong>
          <p>Use Dygma’s stock layout for now. It won’t replace a layout you saved.</p>
        </div>
        <button className="button secondary" type="button" onClick={useDemoLayout}>Use the stock layout</button>
      </div>

      <details className="export-help">
        <summary>How do I export from Bazecor?</summary>
        <ol>
          <li>Connect your Raise 2 and open Bazecor.</li>
          <li>Open Preferences, then choose Backup.</li>
          <li>Export the backup as JSON and select it here.</li>
        </ol>
      </details>
    </section>
  );
}
