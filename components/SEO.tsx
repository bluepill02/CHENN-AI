import { Helmet } from 'react-helmet-async';

export const SITE_URL = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
    'https://chenn-ai.vercel.app'
).replace(/\/$/, '');

export function toAbsoluteUrl(pathOrUrl: string): string {
    if (!pathOrUrl) return SITE_URL;
    if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
    const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
    return `${SITE_URL}${normalizedPath}`;
}

export interface SEOProps {
    title: string;
    description: string;
    canonical?: string;
    ogImage?: string;
    imageAlt?: string;
    ogType?: 'website' | 'article' | 'profile';
    noindex?: boolean;
    keywords?: string[];
    locale?: string;
    jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

export default function SEO({
    title,
    description,
    canonical,
    ogImage = '/assets/app_logo.png',
    imageAlt = 'Chenn-AI - Chennai Community App',
    ogType = 'website',
    noindex = false,
    keywords,
    locale = 'en_IN',
    jsonLd,
}: SEOProps) {
    const siteTitle = 'Chennai Community App';
    const fullTitle = title.includes(siteTitle) ? title : `${title} | ${siteTitle}`;
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    const canonicalUrl = toAbsoluteUrl(canonical || currentPath);
    const absoluteImage = toAbsoluteUrl(ogImage);
    const robotsContent = noindex ? 'noindex, nofollow' : 'index, follow';

    const schemas = jsonLd
        ? Array.isArray(jsonLd)
            ? jsonLd
            : [jsonLd]
        : [];

    return (
        <Helmet>
            {/* Standard Metadata */}
            <title>{fullTitle}</title>
            <meta name="description" content={description} />
            <meta name="robots" content={robotsContent} />
            {keywords && keywords.length > 0 && (
                <meta name="keywords" content={keywords.join(', ')} />
            )}
            <link rel="canonical" href={canonicalUrl} />

            {/* Open Graph / Facebook */}
            <meta property="og:type" content={ogType} />
            <meta property="og:locale" content={locale} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:image" content={absoluteImage} />
            <meta property="og:image:alt" content={imageAlt} />
            <meta property="og:url" content={canonicalUrl} />
            <meta property="og:site_name" content={siteTitle} />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={absoluteImage} />
            <meta name="twitter:image:alt" content={imageAlt} />

            {/* Structured Data (JSON-LD) */}
            {schemas.map((schema, index) => (
                <script key={index} type="application/ld+json">
                    {JSON.stringify(schema)}
                </script>
            ))}
        </Helmet>
    );
}
