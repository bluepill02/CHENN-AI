import { describe, it, expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import SEO, { SITE_URL, toAbsoluteUrl } from './SEO';

describe('SEO component', () => {
  it('resolves relative paths to absolute canonical URLs', () => {
    expect(toAbsoluteUrl('/home')).toBe(`${SITE_URL}/home`);
    expect(toAbsoluteUrl('services')).toBe(`${SITE_URL}/services`);
    expect(toAbsoluteUrl('https://example.com/custom')).toBe('https://example.com/custom');
  });

  it('renders canonical, default app_logo.png og:image, and robots tags', async () => {
    render(
      <HelmetProvider>
        <SEO title="Local Services" description="Trusted pros" canonical="/services" />
      </HelmetProvider>
    );

    await waitFor(() => {
      const canonical = document.head.querySelector('link[rel="canonical"]');
      expect(canonical?.getAttribute('href')).toBe(`${SITE_URL}/services`);

      const ogImage = document.head.querySelector('meta[property="og:image"]');
      expect(ogImage?.getAttribute('content')).toBe(`${SITE_URL}/assets/app_logo.png`);

      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute('content')).toBe('index, follow');
    });
  });

  it('renders noindex, nofollow and JSON-LD scripts when specified', async () => {
    render(
      <HelmetProvider>
        <SEO
          title="Community Chat"
          description="Private chat"
          canonical="/chat"
          noindex
          jsonLd={[
            { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Chenn-AI' },
          ]}
        />
      </HelmetProvider>
    );

    await waitFor(() => {
      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute('content')).toBe('noindex, nofollow');

      const ldScript = document.head.querySelector('script[type="application/ld+json"]');
      expect(ldScript?.textContent).toContain('"@type":"WebSite"');
    });
  });
});
