'use client';

import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import type { ProgressSample } from '../adapters/mock-progress';
import { readHistory, subscribeHistory } from '../adapters/browser-history';
import {
  accuracyRows, drillTotals, keyErrorRows, masteryRows, pickResolution, speedRows, type History, type Resolution,
} from '../core/domain/history.mjs';
import {
  MIN_KEY_PRESSES, accuracyEnds, accuracyTakeaway, comparableSpeedups, keyErrorTakeaway, keysToDrill, layerName, masteryTakeaway,
  practisedPeriods, progressState, speedTakeaway, type AccuracyEnds,
} from '../core/domain/progress.mjs';
import { useLayout } from './LayoutProvider';
import { DRILLS, PERIOD_HEADING, drillSpeedups, drillsIn, periodLabel, type Speedup } from './progress/drills';
import { AccuracyChart, KeyErrorChart, MasteryChart, SpeedChart } from './progress/ProgressCharts';
import './layout-flow.css';

type FigureProps = { question: string; takeaway: string; chart?: ReactNode; table?: ReactNode };

function ProgressFigure({ question, takeaway, chart, table }: FigureProps) {
  return (
    <section className="progress-section">
      <figure className="progress-chart">
        <figcaption>
          <h2>{question}</h2>
          <p>{takeaway}</p>
        </figcaption>
        {chart}
      </figure>
      {table && (
        <details className="progress-data">
          <summary>Show the numbers</summary>
          {table}
        </details>
      )}
    </section>
  );
}

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <table className="progress-table">
      <caption>{caption}</caption>
      <thead><tr>{head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
      <tbody>
        {rows.map(([first, ...rest], index) => (
          <tr key={index}><th scope="row">{first}</th>{rest.map((cell, column) => <td key={column}>{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

const times = (speedup: number) => `${speedup.toFixed(1)}×`;
const signed = (change: number) => (change > 0 ? `+${change.toFixed(1)}` : change.toFixed(1));

function speedTable(rows: Speedup[], period: Resolution): ReactNode[][] {
  const starts = [...new Set(rows.map(row => row.periodStart))].sort();
  const drills = drillsIn(rows);
  const cell = (drill: string, start: string) => rows.find(row => row.drill === drill && row.periodStart === start)?.speedup;
  return starts.map(start => [periodLabel(start, period), ...drills.map(drill => {
    const speedup = cell(drill.id, start);
    return speedup === undefined ? '' : times(speedup);
  })]);
}

function accuracyTableRow(end: AccuracyEnds): ReactNode[] {
  if (end.first === null) return [end.label, 'Not yet', `${end.last}%`, ''];
  return [end.label, `${end.first}%`, `${end.last}%`, signed(end.last - end.first)];
}

type Rows = Omit<ProgressSample, 'speed' | 'accuracy'> & { speedups: Speedup[]; accuracy: AccuracyEnds[]; period: Resolution };

function rowsFrom(sample: ProgressSample, period: Resolution): Rows {
  return { ...sample, speedups: drillSpeedups(sample.speed), accuracy: accuracyEnds(sample.accuracy, DRILLS), period };
}

function rowsFromHistory(history: History): Rows {
  const period = pickResolution(history);
  const sample = { speed: speedRows(history, period), accuracy: accuracyRows(history, period), mastery: masteryRows(history, period), keyErrors: keyErrorRows(history) };
  return rowsFrom(sample, period);
}

function SpeedFigure({ speedups, period }: { speedups: Speedup[]; period: Resolution }) {
  const takeaway = speedTakeaway(speedups, period);
  if (!takeaway) {
    return <ProgressFigure question="Am I getting faster?" takeaway={`Your trend starts once you practise a drill in a second ${period}.`} />;
  }
  const head = [PERIOD_HEADING[period], ...drillsIn(speedups).map(drill => drill.label)];
  return (
    <ProgressFigure
      question="Am I getting faster?"
      takeaway={takeaway}
      chart={<SpeedChart rows={comparableSpeedups(speedups)} period={period} />}
      table={<Table caption={`Times faster than each drill's first ${period}, from the median time per item`} head={head} rows={speedTable(speedups, period)} />}
    />
  );
}

function AccuracyFigure({ ends, period }: { ends: AccuracyEnds[]; period: Resolution }) {
  const takeaway = accuracyTakeaway(ends, period);
  if (!takeaway) return <ProgressFigure question="Am I making fewer mistakes?" takeaway="Accuracy appears after you finish a drill." />;
  const head = ['Drill', `First ${period}`, `Latest ${period}`, 'Change'];
  return (
    <ProgressFigure
      question="Am I making fewer mistakes?"
      takeaway={takeaway}
      chart={<AccuracyChart ends={ends} />}
      table={<Table caption={`Accuracy per drill, its first ${period} against its latest`} head={head} rows={ends.map(accuracyTableRow)} />}
    />
  );
}

function KeyErrorFigure({ rows }: { rows: Rows['keyErrors'] }) {
  const takeaway = keyErrorTakeaway(rows);
  if (!takeaway) return <ProgressFigure question="Where do I still fail?" takeaway="The keys drill shows which keys you miss." />;
  const worstFirst = [...rows].sort((a, b) => b.errorRate - a.errorRate);
  const judged = rows.filter(row => row.presses >= MIN_KEY_PRESSES);
  return (
    <ProgressFigure
      question="Where do I still fail?"
      takeaway={takeaway}
      chart={judged.length > 0 ? <KeyErrorChart rows={judged} /> : undefined}
      table={<Table caption="Errors per key and layer over the last two weeks, worst first" head={['Key', 'Layer', 'Presses', 'Errors', 'Error rate']} rows={worstFirst.map(row => [<kbd key="key">{row.key}</kbd>, layerName(row.layer), row.presses, row.errors, `${row.errorRate}%`])} />}
    />
  );
}

function MasteryFigure({ rows, period }: { rows: Rows['mastery']; period: Resolution }) {
  const takeaway = masteryTakeaway(rows, period);
  if (!takeaway) return <ProgressFigure question="How much of my layout have I mastered?" takeaway="Mastery appears after a keys drill session." />;
  const tableRows = rows.map(row => [periodLabel(row.periodStart, period), row.new, row.learning, row.mastered]);
  return (
    <ProgressFigure
      question="How much of my layout have I mastered?"
      takeaway={takeaway}
      chart={<MasteryChart rows={rows} period={period} />}
      table={<Table caption="Drillable keys by state" head={[PERIOD_HEADING[period], 'New', 'Learning', 'Mastered']} rows={tableRows} />}
    />
  );
}

function seconds(ms: number): string {
  const value = ms / 1000;
  return value < 10 ? value.toFixed(1) : String(Math.round(value));
}

function MasteryBar({ row }: { row: Rows['mastery'][number] }) {
  const total = row.new + row.learning + row.mastered;
  const parts = [
    { id: 'mastered', label: 'Mastered', count: row.mastered },
    { id: 'learning', label: 'Learning', count: row.learning },
    { id: 'new', label: 'New', count: row.new },
  ];
  return (
    <>
      <div className="progress-day-bar" role="img" aria-label={`${row.mastered} mastered, ${row.learning} learning, ${row.new} new`}>
        {parts.map(part => <span key={part.id} className={`is-${part.id}`} style={{ flexGrow: part.count }} />)}
      </div>
      <ul className="progress-day-legend">
        {parts.map(part => <li key={part.id} className={`is-${part.id}`}><b>{part.count}</b> {part.label.toLowerCase()}</li>)}
      </ul>
      <p className="progress-day-note">{row.mastered} of {total} keys mastered. A key is mastered after three correct presses in a row, each under 1.2 seconds.</p>
    </>
  );
}

function FirstDay({ history, rows }: { history: History; rows: Rows }) {
  const totals = drillTotals(history);
  const drills = DRILLS.flatMap(drill => {
    const total = totals.find(row => row.drill === drill.id);
    return total ? [{ ...drill, ...total }] : [];
  });
  const toDrill = keysToDrill(rows.keyErrors);
  const mastery = rows.mastery.at(-1);
  return (
    <div className="layout-page progress-page">
      <PageHeader eyebrow="Day 1" lede="Your baseline is set. Practise again on another day and these numbers turn into trends." />
      {drills.length > 0 && (
        <section className="progress-day-drills" aria-label="Today by drill">
          {drills.map(drill => (
            <article key={drill.id} className={`progress-day-drill tone-${drill.color}`}>
              <h2>{drill.label}</h2>
              <p className="progress-day-value">{seconds(drill.medianMs)}<small>s per {drill.item}</small></p>
              <p>{drill.done} done · {drill.accuracy}% accurate</p>
            </article>
          ))}
        </section>
      )}
      <div className="progress-pair">
        <section className="progress-section progress-day-panel">
          <h2>Keys to drill next</h2>
          {toDrill.length > 0 ? (
            <ol className="progress-day-keys">
              {toDrill.map(row => (
                <li key={`${row.layer}\t${row.key}`}>
                  <kbd>{row.key}</kbd>
                  <span>{layerName(row.layer)}</span>
                  <span>{row.errors} of {row.presses} missed</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="progress-day-note">No misses yet on keys you pressed at least {MIN_KEY_PRESSES} times. The keys drill finds them.</p>
          )}
        </section>
        <section className="progress-section progress-day-panel">
          <h2>Your layout</h2>
          {mastery ? <MasteryBar row={mastery} /> : <p className="progress-day-note">Mastery appears after a keys drill session.</p>}
        </section>
      </div>
      <aside className="progress-day-next">
        <p><strong>Come back tomorrow.</strong> Your trend starts on your second day of practice.</p>
        <Link href="/practice/keys" className="button primary">Keep practising <ArrowRight size={18} aria-hidden="true" /></Link>
      </aside>
    </div>
  );
}

function ProgressCharts({ rows }: { rows: Rows }) {
  return (
    <>
      <SpeedFigure speedups={rows.speedups} period={rows.period} />
      <AccuracyFigure ends={rows.accuracy} period={rows.period} />
      <div className="progress-pair">
        <KeyErrorFigure rows={rows.keyErrors} />
        <MasteryFigure rows={rows.mastery} period={rows.period} />
      </div>
    </>
  );
}

const LEDE: Record<Resolution, string> = {
  day: 'Day by day, from the drills you finished in this browser.',
  week: 'Week by week, from the drills you finished in this browser.',
  month: 'Month by month, from the drills you finished in this browser.',
};

function PageHeader({ eyebrow, lede }: { eyebrow?: string; lede: string }) {
  return (
    <header className="layout-page-header">
      <div>
        {eyebrow && <p className="eyebrow accent">{eyebrow}</p>}
        <h1 className="page-title">Your progress</h1>
        <p>{lede}</p>
      </div>
    </header>
  );
}

const START_STEPS = [
  { title: 'Load your layout', detail: 'Drills use your layers, symbols and thumb keys.' },
  { title: 'Finish one drill', detail: 'That first day becomes your baseline.' },
  { title: 'Practise on another day', detail: 'Your trend appears from the second day on.' },
];

type StartStep = 0 | 1;

const START_COPY: Record<StartStep, { lede: string; href: string; action: string; alt: { href: string; label: string } }> = {
  0: {
    lede: 'Load your Bazecor layout and every drill you finish shows up here, measured against your own first day.',
    href: '/layout',
    action: 'Load your layout',
    alt: { href: '/practice/keys', label: 'Try the stock layout' },
  },
  1: {
    lede: 'Finish a short keys drill and your first point lands here. Every chart then compares you with that day, not with anyone else.',
    href: '/practice/keys',
    action: 'Start the keys drill',
    alt: { href: '/#drills', label: 'Pick another drill' },
  },
};

function stepState(index: number, current: StartStep) {
  if (index < current) return 'done';
  if (index === current) return 'current';
  return 'next';
}

function ProgressStart({ current }: { current: StartStep }) {
  const copy = START_COPY[current];
  return (
    <section className="progress-start" aria-labelledby="progress-start-title">
      <div className="progress-start-copy">
        <p className="eyebrow accent">Your progress</p>
        <h1 className="page-title" id="progress-start-title">It starts with one drill.</h1>
        <p className="layout-lede">{copy.lede}</p>
        <ol className="progress-start-steps">
          {START_STEPS.map((step, index) => {
            const state = stepState(index, current);
            return (
              <li key={step.title} className={`is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
                <span className="progress-start-mark" aria-hidden="true">{state === 'done' ? <Check size={15} /> : index + 1}</span>
                <div>
                  <h2>{step.title}</h2>
                  <p>{step.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="progress-start-actions">
          <Link href={copy.href} className="button primary">{copy.action} <ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href={copy.alt.href} className="text-link">{copy.alt.label}</Link>
        </div>
      </div>
      <GhostChart />
    </section>
  );
}

function GhostChart() {
  return (
    <figure className="progress-ghost" aria-hidden="true">
      <figcaption>Times faster than your first day</figcaption>
      <svg viewBox="0 0 360 220" preserveAspectRatio="none">
        {[40, 95, 150, 205].map(y => <line key={y} className="progress-ghost-grid" x1="0" x2="360" y1={y} y2={y} />)}
        <path className="progress-ghost-wash" d="M24 180 C 90 172, 130 140, 190 118 S 300 62, 340 48 L 340 205 L 24 205 Z" />
        <path className="progress-ghost-line" d="M24 180 C 90 172, 130 140, 190 118 S 300 62, 340 48" />
        <circle className="progress-ghost-pulse" cx="24" cy="180" r="14" />
        <circle className="progress-ghost-dot" cx="24" cy="180" r="6" />
      </svg>
      <div className="progress-ghost-labels">
        <span className="progress-ghost-today">Day 1 · your baseline</span>
        <span>Every day after</span>
      </div>
    </figure>
  );
}

const serverHistory = () => null;

export function Progress({ sample }: { sample?: ProgressSample }) {
  const { record, ready } = useLayout();
  const history = useSyncExternalStore(subscribeHistory, readHistory, serverHistory);
  const sampleRows = useMemo(() => (sample ? rowsFrom(sample, 'week') : null), [sample]);
  const historyRows = useMemo(() => (history ? rowsFromHistory(history) : null), [history]);

  if (sampleRows) {
    return (
      <div className="layout-page progress-page">
        <PageHeader eyebrow="Sample data" lede="Made-up results, to preview this page without practising. Only in development." />
        <ProgressCharts rows={sampleRows} />
      </div>
    );
  }

  if (!ready || !history || !historyRows) return <div className="layout-loading" role="status">Loading your progress…</div>;

  const state = progressState({ hasLayout: record !== null, periods: practisedPeriods(history, historyRows.period) });
  if (state === 'no-layout') return <ProgressStart current={0} />;
  if (state === 'empty') return <ProgressStart current={1} />;
  if (state === 'first-period') return <FirstDay history={history} rows={historyRows} />;
  return (
    <div className="layout-page progress-page">
      <PageHeader lede={LEDE[historyRows.period]} />
      <ProgressCharts rows={historyRows} />
    </div>
  );
}

export default Progress;
