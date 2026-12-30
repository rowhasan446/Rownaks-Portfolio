import { siteUrl } from '@/lib/site-url';

// The admin address is left out on purpose: listing it here would advertise it. The page itself asks not to be indexed.
export default function robots() {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: new URL('/sitemap.xml', siteUrl()).href };
}
