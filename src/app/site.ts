// Absolute URLs for canonical links, the sitemap and share cards. Vercel sets the production host; elsewhere set SITE_URL.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const vercelUrl = vercelHost ? `https://${vercelHost}` : undefined;

export const SITE_URL = process.env.SITE_URL ?? vercelUrl ?? 'http://127.0.0.1:3000';
export const SITE_NAME = 'Raise Drills';
export const SITE_DESCRIPTION = 'Free typing and shortcut drills for the Dygma Raise 2. Practice keys, layers, thumb keys and symbols on your own Bazecor layout, right in your browser. No account needed.';
export const AUTHOR = { name: 'Jaume Nicolau Prohens', url: 'https://jaume-nicolau.vercel.app' };
