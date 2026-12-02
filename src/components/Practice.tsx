'use client';

import Link from 'next/link';
import type { DrillMode } from '../core/domain/training';
import { Trainer } from './Trainer';
import { useLayout } from './LayoutProvider';
import stockLayout from '../../layouts/raise2-stock.json';
import './layout-flow.css';

export function Practice({ mode }: { mode: DrillMode }) {
  const { record, ready, notice, dismissNotice } = useLayout();

  if (!ready) {
    return <div className="layout-loading" role="status">Loading your keyboard layout…</div>;
  }

  return (
    <section className="practice-shell" aria-label={`${mode} practice`}>
      {notice && (
        <div className="layout-notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={dismissNotice} aria-label="Dismiss message">×</button>
        </div>
      )}
      {!record && (
        <aside className="practice-stock-callout">
          <div>
            <strong>You are practicing on the stock Raise 2 layout.</strong>
            <p>Load your Bazecor export so the drills use your own keys, layers and macros.</p>
          </div>
          <Link href="/layout" className="button primary small">Load my layout</Link>
        </aside>
      )}
      <Trainer data={record?.data ?? stockLayout} mode={mode} />
    </section>
  );
}
