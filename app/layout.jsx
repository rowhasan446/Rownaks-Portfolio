import { Archivo, Silkscreen } from 'next/font/google';
import { siteUrl } from '@/lib/site-url';
import './site.css';

const sans = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--sans' });
const pixel = Silkscreen({ subsets: ['latin'], weight: '400', variable: '--pixel', preload: false });

export const metadata = { metadataBase: siteUrl() };
export const viewport = { themeColor: '#1b080e', viewportFit: 'cover' };

export default function Layout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${sans.variable} ${pixel.variable}`}>
      <body>
        <div id="loader" aria-hidden="true">
          <i />
        </div>
        {children}
      </body>
    </html>
  );
}
