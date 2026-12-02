import { PolicyPage } from '../../components/PolicyPage';
export const metadata = { title: 'Legal notice', description: 'Who builds Raise Drills and how to get in touch.', alternates: { canonical: '/legal' } };
export default function Page() { return <PolicyPage title="Legal notice" intro="Built by a keyboard enthusiast, for people learning their own layouts.">
  <h2>Project author</h2><p>Raise Drills is authored by <a href="https://www.linkedin.com/in/jaume-nicolau-prohens-9785465a/" target="_blank" rel="noreferrer">Jaume Nicolau Prohens</a>. His LinkedIn profile provides a way to contact him about the project.</p>
  <h2>Names and trademarks</h2><p>Dygma, Raise, Defy, and Bazecor names are used to identify compatible hardware or source materials. Their trademarks belong to their respective owners. This project is not affiliated with, endorsed by, or operated by Dygma.</p>
  <h2>Supported hardware</h2><p>This release focuses on Dygma Raise 2 in ISO and ANSI configurations. Other keyboards, including Defy, are not supported in this release.</p>
  <h2>External links</h2><p>Links to other websites are provided for reference and attribution. Those services are operated separately and are responsible for their own content and policies.</p>
</PolicyPage>; }
