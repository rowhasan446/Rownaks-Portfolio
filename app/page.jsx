import Portfolio from '@/components/Portfolio';
import { getPublic } from '@/lib/content';
import { OPENING_SCRIPT } from '@/lib/opening';

// Served as a ready-made page. Saving in the admin panel rebuilds it at once.
export const revalidate = 3600;

export async function generateMetadata() {
  const { site } = await getPublic();
  const description = site.looking || site.about;
  return {
    title: site.headline,
    description,
    alternates: { canonical: '/' },
    openGraph: { title: site.headline, description, url: '/', type: 'profile' },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: OPENING_SCRIPT }} />
      <Portfolio {...await getPublic()} />
    </>
  );
}
