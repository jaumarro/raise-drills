import type { MetadataRoute } from 'next';
import { DRILLS } from '../core/domain/training';
import { SITE_URL } from './site';

const POLICY_PAGES = ['/credits', '/privacy', '/terms', '/legal'];

export default function sitemap(): MetadataRoute.Sitemap {
  const home = { url: SITE_URL, changeFrequency: 'monthly' as const, priority: 1 };
  const drills = DRILLS.map(drill => ({ url: `${SITE_URL}/practice/${drill.id}`, changeFrequency: 'monthly' as const, priority: 0.8 }));
  const policies = POLICY_PAGES.map(path => ({ url: `${SITE_URL}${path}`, changeFrequency: 'yearly' as const, priority: 0.3 }));
  return [home, ...drills, ...policies];
}
