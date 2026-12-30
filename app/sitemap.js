import { siteUrl } from '@/lib/site-url';

export default function sitemap() {
  return [{ url: siteUrl().href }];
}
