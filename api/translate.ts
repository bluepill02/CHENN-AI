import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
    checkRateLimit,
    getClientIdentifier,
    setCorsHeaders,
    verifySupabaseUser,
} from './_utils/authAndRateLimit';

async function translateAzure(endpoint: string, apiKey: string, text: string, toLanguage: string): Promise<string> {
    const baseUrl = endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
    const url = `${baseUrl}translator/text/v3.0/translate?api-version=3.0&to=${encodeURIComponent(toLanguage)}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Ocp-Apim-Subscription-Key': apiKey,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify([{ Text: text }]),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error?.error?.message || 'Translation failed');
    }

    const data = await response.json();
    return data?.[0]?.translations?.[0]?.text || text;
}

async function transliterateAzure(
    endpoint: string,
    apiKey: string,
    text: string,
    language: string,
    fromScript: string,
    toScript: string
): Promise<string> {
    const baseUrl = endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
    const url = `${baseUrl}translator/text/v3.0/transliterate?api-version=3.0&language=${encodeURIComponent(language)}&fromScript=${encodeURIComponent(fromScript)}&toScript=${encodeURIComponent(toScript)}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Ocp-Apim-Subscription-Key': apiKey,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify([{ Text: text }]),
    });

    if (!response.ok) return text;
    const data = await response.json();
    return data?.[0]?.text || text;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { user } = await verifySupabaseUser(req);
    const rateLimit = checkRateLimit(getClientIdentifier(req, user?.id), 30, 60_000);
    res.setHeader('X-RateLimit-Remaining', String(rateLimit.remaining));
    if (!rateLimit.allowed) {
        res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
        return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const apiKey = process.env.AZURE_AI_SERVICE_KEY;
    const endpoint = process.env.AZURE_AI_SERVICE_ENDPOINT;
    if (!apiKey || !endpoint) {
        return res.status(500).json({ error: 'Azure translation credentials not configured' });
    }

    try {
        const { text, toLanguage } = req.body || {};
        if (!text || !toLanguage) {
            return res.status(400).json({ error: 'Missing text or toLanguage' });
        }

        if (toLanguage === 'ta-rom') {
            const tamilText = await translateAzure(endpoint, apiKey, text, 'ta');
            const transliterated = await transliterateAzure(endpoint, apiKey, tamilText, 'ta', 'Taml', 'Latn');
            return res.status(200).json({ text: transliterated });
        }

        const translated = await translateAzure(endpoint, apiKey, text, toLanguage);
        return res.status(200).json({ text: translated });
    } catch (error: any) {
        console.error('Translate endpoint error:', error);
        return res.status(500).json({ error: error.message || 'Translation failed' });
    }
}
