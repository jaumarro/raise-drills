import type { ReactNode } from 'react';
import type { DrillAccuracy, KeyErrors, Mastery, ProgressSample, ProseSpeed } from '../adapters/mock-progress';
import { DRILLS } from './progress/drills';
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

const timesFirst = (rows: ProseSpeed[], wpm: number) => (wpm / rows[0].wpm).toFixed(1);

function speedTakeaway(rows: ProseSpeed[]): string {
  const first = rows[0].wpm;
  const last = rows.at(-1)?.wpm ?? first;
  return `${first} WPM in week 1, ${last} WPM now: ${timesFirst(rows, last)}× your first week. A slow start is the normal cost of a split keyboard.`;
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
        takeaway={speedTakeaway(speed)}
        chart={<SpeedChart rows={speed} />}
        table={<Table caption="Prose words per minute" head={['Week', 'WPM', 'Against week 1']} rows={speed.map((row, index) => [weekLabel(index), row.wpm, `${timesFirst(speed, row.wpm)}×`])} />}
      />
      <ProgressFigure
        question="Am I making fewer mistakes?"
        takeaway={accuracyTakeaway(accuracy)}
        chart={<AccuracyChart rows={accuracy} />}
        table={<Table caption="Accuracy per drill, first week against last" head={['Drill', 'Week 1', 'Now', 'Change']} rows={accuracyEnds(accuracy).map(row => [row.label, `${row.first}%`, `${row.last}%`, `+${(row.last - row.first).toFixed(1)}`])} />}
      />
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
  );
}

export default Progress;
