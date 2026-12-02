import type { KeyErrors, WeeklyProgress } from '../adapters/mock-progress';
import { ProgressChart } from './ProgressChart';
import './layout-flow.css';

const DRILL_COLUMNS = [['keys', 'Keys'], ['code', 'Code'], ['navigate', 'Navigate'], ['chords', 'Chords']] as const;

function WeeklyTable({ rows }: { rows: WeeklyProgress[] }) {
  const weeks = [...new Set(rows.map(row => row.week))];
  const cell = (week: string, drill: string) => rows.find(row => row.week === week && row.drill === drill);
  return (
    <table className="progress-table">
      <caption>Speed and accuracy per week</caption>
      <thead>
        <tr><th scope="col">Week</th>{DRILL_COLUMNS.map(([id, label]) => <th key={id} scope="col">{label}</th>)}</tr>
      </thead>
      <tbody>
        {weeks.map(week => (
          <tr key={week}>
            <th scope="row">{week}</th>
            {DRILL_COLUMNS.map(([id]) => {
              const value = cell(week, id);
              return <td key={id}>{value ? <>{value.wpm} wpm <small>{value.accuracy}%</small></> : '–'}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function KeyErrorsTable({ rows }: { rows: KeyErrors[] }) {
  const worstFirst = [...rows].sort((a, b) => b.errorRate - a.errorRate);
  return (
    <table className="progress-table">
      <caption>Errors per key and layer, worst first</caption>
      <thead>
        <tr><th scope="col">Key</th><th scope="col">Layer</th><th scope="col">Presses</th><th scope="col">Errors</th><th scope="col">Error rate</th></tr>
      </thead>
      <tbody>
        {worstFirst.map(row => (
          <tr key={`${row.key}-${row.layer}`}>
            <th scope="row"><kbd>{row.key}</kbd></th><td>{row.layer}</td><td>{row.presses}</td><td>{row.errors}</td><td>{row.errorRate}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Progress({ weekly, keyErrors }: { weekly: WeeklyProgress[]; keyErrors: KeyErrors[] }) {
  return (
    <div className="layout-page progress-page">
      <header className="layout-page-header">
        <div>
          <p className="eyebrow accent">Sample data</p>
          <h1 className="page-title">Your progress</h1>
          <p>Eight weeks of made-up results, to shape this page before it reads your own.</p>
        </div>
      </header>
      <section className="progress-section"><ProgressChart rows={weekly} /></section>
      <section className="progress-section"><WeeklyTable rows={weekly} /></section>
      <section className="progress-section"><KeyErrorsTable rows={keyErrors} /></section>
    </div>
  );
}

export default Progress;
