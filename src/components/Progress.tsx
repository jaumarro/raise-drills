'use client';

import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import type { ProgressSample } from '../adapters/mock-progress';
import { readHistory, subscribeHistory } from '../adapters/browser-history';
import { accuracyRows, keyErrorRows, masteryRows, pickResolution, speedRows, type History, type Resolution } from '../core/domain/history.mjs';
import {
  accuracyEnds, accuracyTakeaway, comparableSpeedups, keyErrorTakeaway, layerName, masteryTakeaway, nextPeriod, practisedPeriods,
  progressState, speedTakeaway, type AccuracyEnds,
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

function SpeedFigure({ speedups, period, firstPeriod }: { speedups: Speedup[]; period: Resolution; firstPeriod: boolean }) {
  const takeaway = speedTakeaway(speedups, period);
  if (!takeaway) {
    const note = firstPeriod ? `Your trend starts ${nextPeriod(period)}.` : `Your trend starts once you practise a drill in a second ${period}.`;
    return <ProgressFigure question="Am I getting faster?" takeaway={note} />;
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
  return (
    <ProgressFigure
      question="Where do I still fail?"
      takeaway={takeaway}
      chart={<KeyErrorChart rows={rows} />}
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

function ProgressCharts({ rows, firstPeriod }: { rows: Rows; firstPeriod: boolean }) {
  return (
    <>
      <SpeedFigure speedups={rows.speedups} period={rows.period} firstPeriod={firstPeriod} />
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

function Prompt({ title, lede, href, action }: { title: string; lede: string; href: string; action: string }) {
  return (
    <section className="layout-onboarding" aria-labelledby="progress-prompt-title">
      <h1 className="page-title" id="progress-prompt-title">{title}</h1>
      <p className="layout-lede">{lede}</p>
      <Link href={href} className="button primary">{action}</Link>
    </section>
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
        <ProgressCharts rows={sampleRows} firstPeriod={false} />
      </div>
    );
  }

  if (!ready || !history || !historyRows) return <div className="layout-loading" role="status">Loading your progress…</div>;

  const state = progressState({ hasLayout: record !== null, periods: practisedPeriods(history, historyRows.period) });
  if (state === 'no-layout') {
    return <Prompt title="Load your layout first" lede="Drills, and the progress they record, follow your Bazecor layout." href="/layout" action="Load your layout" />;
  }
  if (state === 'empty') {
    return <Prompt title="No practice yet" lede="Your charts appear here after your first session." href="/practice/keys" action="Start the keys drill" />;
  }
  return (
    <div className="layout-page progress-page">
      <PageHeader lede={LEDE[historyRows.period]} />
      <ProgressCharts rows={historyRows} firstPeriod={state === 'first-period'} />
    </div>
  );
}

export default Progress;
