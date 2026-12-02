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
        <div className="practice-layout-status">
          <span>Stock Raise 2 layout</span>
          <Link href="/layout">Load your own layout</Link>
        </div>
      )}
      <Trainer data={record?.data ?? stockLayout} mode={mode} />
    </section>
  );
}
