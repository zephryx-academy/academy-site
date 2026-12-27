import type { Metadata } from 'next';
import ErrorScreen from '@/components/ErrorScreen';

// A 404 shouldn't claim a canonical URL — it isn't the canonical location of
// anything — and it shouldn't inherit the homepage's title either.
export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="ln ln-page">
      <ErrorScreen
        code={404}
        title="Nothing at this address"
        message="The link is old, or there is a typo in it. Every lesson is on the Learn page."
        actions={[
          { href: '/', label: 'Go to the home page' },
          { href: '/guides/', label: 'All lessons' },
        ]}
      />
    </div>
  );
}
