import Link from 'next/link';
import { PolicyPage } from '../../components/PolicyPage';
export const metadata = { title: 'Privacy & local storage' };
export default function Page() { return <PolicyPage title="Privacy and storage" intro="Raise Drills processes your Bazecor export in your browser. You do not need an account.">
  <h2>What this app stores</h2><p>Your imported export can include keyboard settings, layer names, keymaps, macros, superkeys, and device metadata. When you choose to save a layout, the app keeps that export in this browser’s local storage. It also stores practice progress, a weekly summary of your practice (counts and times per drill and per key, never the text you typed), learned key legends, theme, and shortcut preferences.</p>
  <p>Local storage persists across visits on this browser and origin. It does not sync across devices. Other people with access to the same browser profile may be able to access it.</p>
  <h2>What leaves your browser</h2><p>The app does not upload your export or practice keystrokes. It does not include advertising, analytics, or tracking cookies. Fonts and keyboard data are served with the app. Requests for the app and its assets still reach the hosting provider, which may process technical connection data such as IP addresses, request times, and browser information under its own policies.</p>
  <h2>Managing your data</h2><p>Open <Link href="/layout">My layout</Link> to remove your saved export or reset practice progress. You can also clear this site’s data in your browser to remove all saved preferences. If storage is unavailable, the app offers session-only practice and explains that the layout will not survive a reload.</p>
  <h2>Links to other services</h2><p>LinkedIn, Dygma, GitHub, and other linked websites have their own privacy policies. Following those links takes you to a separate service.</p>
  <h2>Questions</h2><p>The project is maintained by <a href="https://www.linkedin.com/in/jaume-nicolau-prohens-9785465a/" target="_blank" rel="noreferrer">Jaume Nicolau Prohens</a>. You can reach him through his LinkedIn profile.</p>
</PolicyPage>; }
