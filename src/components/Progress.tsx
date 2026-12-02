import type { ReactNode } from 'react';
import type { DrillAccuracy, KeyErrors, Mastery, ProgressSample } from '../adapters/mock-progress';
import { DRILLS, drillSpeedups, type Speedup } from './progress/drills';
import { AccuracyChart, KeyErrorChart, MasteryChart, SpeedChart } from './progress/ProgressCharts';
import './layout-flow.css';

type FigureProps = { question: string; takeaway: string; chart: ReactNode; table: ReactNode };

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
      <details className="progress-data">
        <summary>Show the numbers</summary>
        {table}
      </details>
    </section>
  );
}

const times = (speedup: number) => `${speedup.toFixed(1)}×`;

function latestSpeedups(rows: Speedup[]): Speedup[] {
  const lastWeek = rows.map(row => row.weekStart).sort().at(-1);
  return rows.filter(row => row.weekStart === lastWeek).sort((a, b) => b.speedup - a.speedup);
}

function speedTakeaway(rows: Speedup[]): string {
  const latest = latestSpeedups(rows);
  const fastest = latest[0];
  const slowest = latest[latest.length - 1];
  return `Every drill is faster than in week 1. ${fastest.label} gained most at ${times(fastest.speedup)}, ${slowest.label} least at ${times(slowest.speedup)}.`;
}

function speedTable(rows: Speedup[]): ReactNode[][] {
  const weeks = [...new Set(rows.map(row => row.weekStart))].sort();
  const cell = (drill: string, week: string) => rows.find(row => row.drill === drill && row.weekStart === week)?.speedup;
  return weeks.map((week, index) => [weekLabel(index), ...DRILLS.map(drill => times(cell(drill.id, week) ?? 0))]);
}

function accuracyEnds(rows: DrillAccuracy[]) {
  const weeks = [...new Set(rows.map(row => row.weekStart))].sort();
  const at = (drill: string, week: string | undefined) => rows.find(row => row.drill === drill && row.weekStart === week)?.accuracy ?? 0;
  return DRILLS.map(drill => ({ ...drill, first: at(drill.id, weeks[0]), last: at(drill.id, weeks.at(-1)) }));
}

function accuracyTakeaway(rows: DrillAccuracy[]): string {
  const ends = accuracyEnds(rows);
  const biggest = [...ends].sort((a, b) => b.last - b.first - (a.last - a.first))[0];
  return `Every drill misses less than in week 1. ${biggest.label} gained most, from ${biggest.first}% to ${biggest.last}%.`;
}

function keyErrorTakeaway(rows: KeyErrors[]): string {
  const worstFirst = [...rows].sort((a, b) => b.errorRate - a.errorRate);
  const layer = worstFirst[0].layer;
  const keys = worstFirst.filter(row => row.layer === layer).slice(0, 3).map(row => row.key).join(' ');
  const oneIn = Math.round(100 / worstFirst[0].errorRate);
  return `Misses cluster on layer ${layer.replace('L', '')}: ${keys} still miss about one press in ${oneIn}. Drill those next.`;
}

function masteryTakeaway(rows: Mastery[]): string {
  const last = rows[rows.length - 1];
  const total = last.new + last.learning + last.mastered;
  return `${last.mastered} of ${total} keys mastered after ${rows.length} weeks, ${last.new} still new.`;
}

const weekLabel = (index: number) => `Week ${index + 1}`;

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

export function Progress({ sample }: { sample: ProgressSample }) {
  const { speed, accuracy, mastery, keyErrors } = sample;
  const speedups = drillSpeedups(speed);
  return (
    <div className="layout-page progress-page">
      <header className="layout-page-header">
        <div>
          <p className="eyebrow accent">Sample data</p>
          <h1 className="page-title">Your progress</h1>
          <p>Eight weeks of made-up results, to shape this page before it reads your own.</p>
        </div>
      </header>
      <ProgressFigure
        question="Am I getting faster?"
        takeaway={speedTakeaway(speedups)}
        chart={<SpeedChart rows={speedups} />}
        table={<Table caption="Times faster than week 1, from the median time per item" head={['Week', ...DRILLS.map(drill => drill.label)]} rows={speedTable(speedups)} />}
      />
      <ProgressFigure
        question="Am I making fewer mistakes?"
        takeaway={accuracyTakeaway(accuracy)}
        chart={<AccuracyChart rows={accuracy} />}
        table={<Table caption="Accuracy per drill, first week against last" head={['Drill', 'Week 1', 'Now', 'Change']} rows={accuracyEnds(accuracy).map(row => [row.label, `${row.first}%`, `${row.last}%`, `+${(row.last - row.first).toFixed(1)}`])} />}
      />
      <div className="progress-pair">
        <ProgressFigure
          question="Where do I still fail?"
          takeaway={keyErrorTakeaway(keyErrors)}
          chart={<KeyErrorChart rows={keyErrors} />}
          table={<Table caption="Errors per key and layer, worst first" head={['Key', 'Layer', 'Presses', 'Errors', 'Error rate']} rows={[...keyErrors].sort((a, b) => b.errorRate - a.errorRate).map(row => [<kbd key="key">{row.key}</kbd>, row.layer, row.presses, row.errors, `${row.errorRate}%`])} />}
        />
        <ProgressFigure
          question="How much of my layout have I mastered?"
          takeaway={masteryTakeaway(mastery)}
          chart={<MasteryChart rows={mastery} />}
          table={<Table caption="Drillable keys by state" head={['Week', 'New', 'Learning', 'Mastered']} rows={mastery.map((row, index) => [weekLabel(index), row.new, row.learning, row.mastered])} />}
        />
      </div>
    </div>
  );
}

export default Progress;
