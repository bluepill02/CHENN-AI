import type { VercelRequest, VercelResponse } from '@vercel/node';
import * as cheerio from 'cheerio';
import {
    checkRateLimit,
    getClientIdentifier,
    setCorsHeaders,
    verifySupabaseUser,
} from './_utils/authAndRateLimit';

export interface NewsFeedItem {
    title: string;
    link: string;
    pubDate: string;
    source: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    setCorsHeaders(res, 'GET, OPTIONS');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { user } = await verifySupabaseUser(req);
    const rateLimit = checkRateLimit(getClientIdentifier(req, user?.id), 30, 60_000);
    res.setHeader('X-RateLimit-Remaining', String(rateLimit.remaining));
    if (!rateLimit.allowed) {
        res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
        return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const area = typeof req.query.area === 'string' && req.query.area.trim()
        ? req.query.area.trim()
        : 'Chennai';

    try {
        const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(`${area} Chennai`)}&hl=en-IN&gl=IN&ceid=IN:en`;
        const response = await fetch(rssUrl, {
            headers: { 'User-Agent': 'Chenn-AI/1.0' },
        });

        if (!response.ok) {
            throw new Error(`RSS feed returned ${response.status}`);
        }

        const xml = await response.text();
        const $ = cheerio.load(xml, { xmlMode: true });
        const items: NewsFeedItem[] = [];

        $('item').slice(0, 6).each((_idx, el) => {
            const title = $(el).find('title').text().trim();
            const link = $(el).find('link').text().trim();
            const pubDate = $(el).find('pubDate').text().trim();
            const source = $(el).find('source').text().trim() || 'News';

            if (title && link) {
                items.push({ title, link, pubDate, source });
            }
        });

        return res.status(200).json({ items });
    } catch (error: any) {
        console.error('News feed error:', error);
        return res.status(502).json({ error: 'Unable to load news feed right now' });
    }
}
