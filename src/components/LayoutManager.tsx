'use client';

import { useMemo, useRef, useState, type DragEvent } from 'react';
import { describeExport } from '../core/domain/layout.mjs';
import { Trainer } from './Trainer';
import { useLayout } from './LayoutProvider';
import './layout-flow.css';

function formatSavedAt(value: string | null): string {
  if (!value) return 'Not stored';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function LayoutManager() {
  const {
    record,
    ready,
    notice,
    importFile,
    removeLayout,
    clearProgress,
    useDemoLayout,
    dismissNotice,
  } = useLayout();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirming, setConfirming] = useState<'delete' | 'progress' | null>(null);
  const details = useMemo(() => record ? describeExport(record.data) : null, [record]);

  const accept = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    const imported = await importFile(file);
    setBusy(false);
    if (imported) setConfirming(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void accept(event.dataTransfer.files[0]);
  };

  if (!ready) return <div className="layout-loading" role="status">Loading your keyboard layout…</div>;

  return (
    <main className="layout-page">
      <header className="layout-page-header">
        <div>
          <p className="eyebrow accent">MY LAYOUT</p>
          <h1 className="page-title">{record ? 'Your Raise, mapped.' : 'Bring your Raise 2 layout.'}</h1>
          <p>
            {record
              ? 'Review the layout used by every drill, or replace it with a newer Bazecor backup.'
              : 'Import a Bazecor JSON backup to make every practice session match your keyboard.'}
          </p>
        </div>
        {record && <a className="button primary" href="/practice/keys">Start practicing</a>}
      </header>

      {notice && (
        <div className="layout-notice layout-notice-wide" role="status">
          <span>{notice}</span>
          <button type="button" onClick={dismissNotice} aria-label="Dismiss message">×</button>
        </div>
      )}

      {record && details && (
        <>
          <section className="panel layout-summary" aria-labelledby="layout-summary-title">
            <div className="layout-summary-title">
              <span className="status-dot" aria-hidden="true" />
              <div>
                <p className="eyebrow">CURRENT EXPORT</p>
                <h2 id="layout-summary-title">{record.filename}</h2>
              </div>
            </div>
            <dl className="layout-facts">
              <div><dt>Device</dt><dd>{details.model}</dd></div>
              <div><dt>Shape</dt><dd>{details.variant}</dd></div>
              <div><dt>Active layers</dt><dd>{details.layers.filter((layer: { used: boolean }) => layer.used).length}</dd></div>
              <div>
                <dt>Status</dt>
                <dd>{record.sessionOnly ? 'Session only' : `Saved ${formatSavedAt(record.savedAt)}`}</dd>
              </div>
            </dl>
          </section>

          <section className="panel layout-preview" aria-labelledby="layout-preview-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">LIVE PREVIEW</p>
                <h2 id="layout-preview-title">Layer map</h2>
              </div>
              <span>{details.layers.length} layers in export</span>
            </div>
            <Trainer data={record.data} mode="keys" preview />
          </section>
        </>
      )}

      <section className="panel layout-import-panel" aria-labelledby="layout-import-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{record ? 'REPLACE LAYOUT' : 'IMPORT LAYOUT'}</p>
            <h2 id="layout-import-title">{record ? 'Use a newer Bazecor backup' : 'Choose your Bazecor backup'}</h2>
          </div>
          <span>Kept in this browser</span>
        </div>
        <div
          className={`layout-dropzone layout-dropzone-compact${dragging ? ' is-dragging' : ''}`}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDragOver={event => event.preventDefault()}
          onDrop={drop}
        >
          <span className="dropzone-icon" aria-hidden="true">↥</span>
          <div>
            <strong>Drop a Raise 2 JSON export</strong>
            <p>ISO or ANSI · complete Bazecor backups · up to 2 MB</p>
          </div>
          <input
            ref={fileRef}
            className="visually-hidden"
            id="managed-layout-file"
            type="file"
            aria-label="Choose Bazecor JSON backup"
            accept=".json,application/json"
            disabled={busy}
            onChange={event => void accept(event.currentTarget.files?.[0])}
          />
          <button className="button secondary" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Reading…' : record ? 'Choose replacement' : 'Choose JSON file'}
          </button>
        </div>
        {!record && (
          <button className="text-link layout-demo-link" type="button" onClick={useDemoLayout}>
            Explore with the stock demo for this session
          </button>
        )}
        <details className="export-help">
          <summary>Export a backup from Bazecor</summary>
          <p>Connect your Raise 2, then open Bazecor Preferences → Backup and export the JSON file.</p>
        </details>
      </section>

      {record && (
        <section className="panel layout-data-panel" aria-labelledby="layout-data-title">
          <div>
            <p className="eyebrow">LOCAL DATA</p>
            <h2 id="layout-data-title">Layout and progress controls</h2>
            <p>Your layout and practice scores are separate. Clearing one does not clear the other.</p>
          </div>
          <div className="data-actions">
            <div>
              <strong>Practice progress</strong>
              <span>Clear scores and learning history.</span>
              {confirming === 'progress' ? (
                <div className="confirm-actions" role="group" aria-label="Confirm clearing practice progress">
                  <button className="button danger" type="button" onClick={() => { clearProgress(); setConfirming(null); }}>Clear progress</button>
                  <button className="button ghost" type="button" onClick={() => setConfirming(null)}>Cancel</button>
                </div>
              ) : (
                <button className="button secondary" type="button" onClick={() => setConfirming('progress')}>Clear practice data</button>
              )}
            </div>
            <div>
              <strong>Saved layout</strong>
              <span>Remove the export and its layout-specific settings.</span>
              {confirming === 'delete' ? (
                <div className="confirm-actions" role="group" aria-label="Confirm deleting saved layout">
                  <button className="button danger" type="button" onClick={() => { removeLayout(); setConfirming(null); }}>Delete layout</button>
                  <button className="button ghost" type="button" onClick={() => setConfirming(null)}>Cancel</button>
                </div>
              ) : (
                <button className="button secondary" type="button" onClick={() => setConfirming('delete')}>Delete layout</button>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
