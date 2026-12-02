'use client';

import { useMemo, useRef, useState, type DragEvent } from 'react';
import { describeExport } from '../core/domain/layout.mjs';
import { Trainer } from './Trainer';
import { useLayout } from './LayoutProvider';
import stockLayout from '../../layouts/raise2-stock.json';
import { DYGMA_DOCS } from './dygma-docs';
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
  const usingStock = !record || record.demo === true;
  const boardData = record?.data ?? stockLayout;
  const details = useMemo(() => describeExport(boardData), [boardData]);
  const layerCount = `${details.layers.length} layers in export`;
  const previewNote = usingStock ? 'Stock layout · type to light its keys' : layerCount;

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
          <h1 className="page-title">{usingStock ? 'Stock Raise 2 layout' : 'Your layout'}</h1>
          <p>
            {usingStock
              ? 'This is the layout Dygma ships on every Raise 2. Load your Bazecor backup so every drill matches your own keys.'
              : 'Review the layout used by every drill, or replace it with a newer Bazecor backup.'}
          </p>
        </div>
        <div className="layout-page-actions">
          {usingStock && <a className="button primary" href="#layout-import-title">Load your layout</a>}
          {record && <a className={usingStock ? 'button secondary' : 'button primary'} href="/practice/keys?start=basics">Start practicing</a>}
        </div>
      </header>

      {notice && (
        <div className="layout-notice layout-notice-wide" role="status">
          <span>{notice}</span>
          <button type="button" onClick={dismissNotice} aria-label="Dismiss message">×</button>
        </div>
      )}

      {record && (
          <section className="panel layout-summary" aria-labelledby="layout-summary-title">
            <div className="layout-summary-title">
              <div>
                <p className="eyebrow">Current export</p>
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
      )}

      <section className="panel layout-preview" aria-labelledby="layout-preview-title">
        <div className="section-heading">
          <h2 id="layout-preview-title">Layer map</h2>
          <span>{previewNote}</span>
        </div>
        <Trainer data={boardData} mode="keys" preview live />
      </section>

      <section className="panel layout-import-panel" aria-labelledby="layout-import-title">
        <div className="section-heading">
          <h2 id="layout-import-title">{usingStock ? 'Load your own Bazecor backup' : 'Use a newer Bazecor backup'}</h2>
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
            {busy ? 'Reading…' : usingStock ? 'Choose JSON file' : 'Choose replacement'}
          </button>
        </div>
        {!record && (
          <button className="text-link layout-demo-link" type="button" onClick={useDemoLayout}>
            Or practice with the stock layout for this session
          </button>
        )}
        <details className="export-help">
          <summary>Export a backup from Bazecor</summary>
          <p>Connect your Raise 2, then in Bazecor open Preferences → Backups and press Export Backup. <a href={DYGMA_DOCS.backups} target="_blank" rel="noopener noreferrer">Dygma’s guide to backups</a></p>
        </details>
      </section>

      {record && (
        <section className="panel layout-data-panel" aria-labelledby="layout-data-title">
          <div>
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
