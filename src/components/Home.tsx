"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, Braces, Command, CornerDownLeft, Crosshair, FileJson, Layers3, MoveUpRight, ShieldCheck, Type } from "lucide-react";
import { useLayout } from "./LayoutProvider";
import { Trainer } from "./Trainer";
import stockLayout from "../../layouts/raise2-stock.json";
import { DYGMA_DOCS } from "./dygma-docs";

const drills = [
  { key: "1", slug: "keys", name: "Find your keys", subtitle: "KEYS", description: "One key at a time, including symbols on other layers and the thumb keys. The board shows where each one is.", Icon: Crosshair, sample: "A", secondary: "L2", color: "cyan", first: true },
  { key: "2", slug: "prose", name: "Type sentences", subtitle: "PROSE", description: "Plain sentences with capitals, commas and full stops. Builds speed on the letters before you add symbols.", Icon: Type, sample: "Aa", secondary: ". ,", color: "amber", first: true },
  { key: "3", slug: "code", name: "Type symbols", subtitle: "CODE", description: "For when symbols slow you down. Real lines of code with brackets, quotes and operators.", Icon: Braces, sample: "{ }", secondary: "</>", color: "violet", first: false },
  { key: "4", slug: "nav", name: "Move the cursor", subtitle: "NAVIGATE", description: "For when you keep reaching for the mouse. Arrows, word jumps and line jumps to a target.", Icon: MoveUpRight, sample: "↑", secondary: "← ↓ →", color: "lime", first: false },
  { key: "5", slug: "chords", name: "Learn shortcuts", subtitle: "CHORDS", description: "For when shortcuts slow you down. Common editor and terminal combos, one at a time.", Icon: Command, sample: "⌘", secondary: "+ K", color: "peach", first: false },
];

export function Home() {
  const { record, ready } = useLayout();
  const ownLayout = ready && Boolean(record) && !record?.demo;
  const setupSteps = <SetupSteps />;
  return (
    <div className="home-page">
      <section className="hero page-container" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-headline-row"><h1 id="hero-title">New Raise 2?<br /><span>Feeling slow on it is normal.</span></h1></div>
          <div className="hero-bottom-row"><p className="hero-description">The split, the thumb keys and the layers take a while to sink in. These short drills use your own Bazecor layout, so you practice the keys your keyboard actually has.</p><div className="hero-actions"><Link href="/practice/keys?start=basics" className="button primary">Start with the basics <ArrowRight size={18} aria-hidden="true" /></Link><Link href="/layout" className="button secondary"><FileJson size={16} aria-hidden="true" />{record ? "See my layout" : "Load my layout"}</Link></div></div>
        </div>
        <div className="keyboard-studio">
          <div className="studio-topline"><span className="studio-title">RAISE 2 <span className="studio-separator">/</span> LAYER MAP</span><span className="studio-badge">{ready && record && !record.demo ? (record.sessionOnly ? "YOUR LAYOUT · SESSION ONLY" : "YOUR LAYOUT") : "STOCK LAYOUT"}</span></div>
          <div className="keyboard-aura" aria-hidden="true" />
          <div className="hero-keyboard"><Trainer data={record?.data ?? stockLayout} preview /></div>
          <div className="studio-bottomline"><span><Layers3 size={14} aria-hidden="true" /> Click a layer to see what each key does on it.</span><Link href="/layout">{record ? "Manage layout" : "Load your own layout"} <ArrowRight size={14} aria-hidden="true" /></Link></div>
          <span className="studio-corner top-left" aria-hidden="true" /><span className="studio-corner top-right" aria-hidden="true" /><span className="studio-corner bottom-left" aria-hidden="true" /><span className="studio-corner bottom-right" aria-hidden="true" />
        </div>
        <div className="hero-footnote"><span><ShieldCheck size={14} aria-hidden="true" /> Runs in your browser. Your layout is never uploaded.</span><span>Works with ISO and ANSI. No account needed.</span><a href="#drills" aria-label="See the drills"><ArrowDown size={17} /></a></div>
      </section>
      <section id="drills" className="drills-section page-container" aria-labelledby="drills-title">
        <div className="section-heading"><div><span className="eyebrow">Five drills</span><h2 id="drills-title">Where to start</h2></div><p>Start with Keys and Prose.<br />Then pick whatever slows you down.</p></div>
        <div className="drill-grid">{drills.map(({ key, slug, name, subtitle, description, Icon, sample, secondary, color, first }) => <Link key={slug} href={`/practice/${slug}`} className={`drill-card ${color}`}><div className="drill-card-top"><span>{subtitle}</span>{first ? <span className="drill-badge">Start here</span> : <Icon size={18} aria-hidden="true" />}</div><div className="drill-illustration" aria-hidden="true"><span className="illustration-key">{sample}</span><span className="illustration-small">{secondary}</span></div><h3>{name}</h3><p>{description}</p><div className="drill-card-bottom"><span>Start session <ArrowRight size={15} aria-hidden="true" /></span><span className="shortcut-hint">press <kbd>{key}</kbd></span></div></Link>)}</div>
      </section>
      <section className="setup-section page-container" aria-labelledby="setup-title">
        <div className="setup-intro"><h2 id="setup-title">Practice the keyboard you actually have.</h2><p>{ownLayout ? "Your layout is loaded, so the drills use your layers, your symbols and your thumb keys. Export a new backup whenever you change it in Bazecor." : "If you changed your layout in Bazecor, the drills follow it: your layers, your symbols, your thumb keys. Without a file they use Dygma’s stock layout."}</p><Link href="/layout" className="text-link">{ownLayout ? "Manage my layout" : "Load my layout"} <ArrowRight size={17} aria-hidden="true" /></Link></div>
        {ownLayout ? <details className="setup-fold"><summary>How to load a new backup</summary>{setupSteps}</details> : setupSteps}
      </section>
    </div>
  );
}

function SetupSteps() {
  return (
        <ol className="setup-steps"><li><span className="step-number">01</span><div><h3>Export from Bazecor</h3><p>Open Preferences, then Backups, and press Export Backup. <a href={DYGMA_DOCS.backups} target="_blank" rel="noopener noreferrer">Dygma’s guide</a></p></div><FileJson size={21} aria-hidden="true" /></li><li><span className="step-number">02</span><div><h3>Load it here</h3><p>Drop the file on My layout. It stays in this browser.</p></div><Layers3 size={21} aria-hidden="true" /></li><li><span className="step-number">03</span><div><h3>Practice a few minutes a day</h3><p>Short, regular sessions work better than one long one.</p></div><CornerDownLeft size={21} aria-hidden="true" /></li></ol>
  );
}

export default Home;
