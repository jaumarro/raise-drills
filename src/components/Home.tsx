"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, Braces, Command, CornerDownLeft, Crosshair, FileJson, Layers3, MoveUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { useLayout } from "./LayoutProvider";
import { Trainer } from "./Trainer";
import stockLayout from "../../layouts/raise2-stock.json";

const drills = [
  { number: "01", key: "1", slug: "keys", name: "Find your keys", subtitle: "KEYS", description: "Make every key feel familiar. Learn your layers, symbols, and thumb keys one press at a time.", Icon: Crosshair, sample: "A", secondary: "L2", color: "cyan" },
  { number: "02", key: "2", slug: "code", name: "Code in flow", subtitle: "CODE", description: "Brackets. Symbols. Real snippets. Build the muscle memory that keeps up with your thinking.", Icon: Braces, sample: "{ }", secondary: "</>", color: "violet" },
  { number: "03", key: "3", slug: "nav", name: "Own the cursor", subtitle: "NAVIGATE", description: "Move through text with intention. Get comfortable navigating without reaching for the mouse.", Icon: MoveUpRight, sample: "↑", secondary: "← ↓ →", color: "lime" },
  { number: "04", key: "4", slug: "chords", name: "Make it a reflex", subtitle: "CHORDS", description: "Turn multi-key shortcuts into second nature with focused editor and terminal drills.", Icon: Command, sample: "⌘", secondary: "+ K", color: "peach" },
];

export function Home() {
  const { record, ready } = useLayout();
  return (
    <div className="home-page">
      <section className="hero page-container" aria-labelledby="hero-title">
        <div className="hero-orbit" aria-hidden="true" />
        <div className="hero-copy">
          <span className="eyebrow accent hero-eyebrow"><span className="status-dot" /> YOUR KEYBOARD. YOUR NEW SUPERPOWER.</span>
          <div className="hero-headline-row"><h1 id="hero-title">From split keyboard.<br />To <span>second nature.</span></h1><div className="hero-side-note"><span className="tiny-asterisk">✳</span><p>A little less thinking.<br />A lot more flow.</p></div></div>
          <div className="hero-bottom-row"><p className="hero-description">Get to know your Dygma Raise 2.<br className="desktop-break" /> Your layout, your layers, your rhythm. One drill at a time.</p><div className="hero-actions"><Link href="/practice/keys" className="button primary">Let’s get practicing <ArrowRight size={18} aria-hidden="true" /></Link><Link href="/layout" className="button secondary"><FileJson size={16} aria-hidden="true" />{record ? "Explore my layout" : "Import your layout"}</Link></div></div>
        </div>
        <div className="keyboard-studio">
          <div className="studio-topline"><span className="studio-title"><span className="status-dot" /> RAISE 2 <span className="studio-separator">/</span> THE SPLIT IS JUST THE START</span><span className="studio-badge">{ready && record && !record.demo ? (record.sessionOnly ? "YOUR LAYOUT · SESSION ONLY" : "YOUR LAYOUT") : "STOCK DEMO LAYOUT"}</span></div>
          <div className="keyboard-aura" aria-hidden="true" />
          <div className="hero-keyboard"><Trainer data={record?.data ?? stockLayout} preview /></div>
          <div className="studio-bottomline"><span><Layers3 size={14} aria-hidden="true" /> Explore the layers. Find your flow.</span><Link href="/layout">{record ? "Manage layout" : "Make it yours"} <ArrowRight size={14} aria-hidden="true" /></Link></div>
          <span className="studio-corner top-left" aria-hidden="true" /><span className="studio-corner top-right" aria-hidden="true" /><span className="studio-corner bottom-left" aria-hidden="true" /><span className="studio-corner bottom-right" aria-hidden="true" />
        </div>
        <div className="hero-footnote"><span><ShieldCheck size={14} aria-hidden="true" /> Your layout stays in your browser.</span><span>RAISE 2 · ISO + ANSI · NO ACCOUNT NEEDED</span><a href="#drills" aria-label="Explore the drills"><ArrowDown size={17} /></a></div>
      </section>
      <section id="drills" className="drills-section page-container" aria-labelledby="drills-title">
        <div className="section-heading"><div><span className="eyebrow">SMALL SESSIONS. BIG MUSCLE MEMORY.</span><h2 id="drills-title">Find your next gear<span className="accent-text">.</span></h2></div><p>Four ways to practice.<br />One keyboard that feels more like you.</p></div>
        <div className="drill-grid">{drills.map(({ number, key, slug, name, subtitle, description, Icon, sample, secondary, color }) => <Link key={slug} href={`/practice/${slug}`} className={`drill-card ${color}`}><div className="drill-card-top"><span>{number} / {subtitle}</span><Icon size={18} aria-hidden="true" /></div><div className="drill-illustration" aria-hidden="true"><span className="illustration-key">{sample}</span><span className="illustration-small">{secondary}</span></div><h3>{name}</h3><p>{description}</p><div className="drill-card-bottom"><span>Start session <ArrowRight size={15} aria-hidden="true" /></span><span className="shortcut-hint">press <kbd>{key}</kbd></span></div></Link>)}</div>
      </section>
      <section className="setup-section page-container" aria-labelledby="setup-title">
        <div className="setup-intro"><span className="eyebrow hold"><Sparkles size={14} aria-hidden="true" /> BUILT AROUND YOU</span><h2 id="setup-title">Your custom layout.<br />An unfair advantage.</h2><p>No one-size-fits-all exercises. Bring your Bazecor export and practice the keys you actually use.</p><Link href="/layout" className="text-link">Set up your keyboard <ArrowRight size={17} aria-hidden="true" /></Link></div>
        <ol className="setup-steps"><li><span className="step-number">01</span><div><h3>Bring your layout</h3><p>Export your Raise 2 configuration from Bazecor as a JSON file.</p></div><FileJson size={21} aria-hidden="true" /></li><li><span className="step-number">02</span><div><h3>Drop it in. Make it yours.</h3><p>Import once. Your layers and key mappings stay saved in this browser.</p></div><Layers3 size={21} aria-hidden="true" /></li><li><span className="step-number">03</span><div><h3>Build your muscle memory</h3><p>Pick a drill, keep your hands on the keys, and find your rhythm.</p></div><CornerDownLeft size={21} aria-hidden="true" /></li></ol>
      </section>
    </div>
  );
}

export default Home;
