import type { Metadata } from 'next';
import { Home } from '../components/Home';
import { AUTHOR, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Any, in a web browser',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  license: 'https://www.gnu.org/licenses/gpl-3.0.html',
  author: { '@type': 'Person', ...AUTHOR },
};
// A literal "<" in the JSON could close the script tag early.
const structuredDataJson = JSON.stringify(structuredData).replace(/</g, '\\u003c');

export default function Page() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson }} />
    <Home />
  </>;
}
