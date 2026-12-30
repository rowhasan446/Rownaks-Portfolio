import { getPublic } from '@/lib/content';

// Lets a phone add the site to its home screen and open it like an app, without the browser bars.
export default async function manifest() {
  const { site } = await getPublic();
  return {
    name: site.headline,
    short_name: site.headline.split(/\s+/)[0],
    start_url: '/',
    display: 'standalone',
    background_color: '#1b080e',
    theme_color: '#1b080e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
