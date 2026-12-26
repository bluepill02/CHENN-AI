import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
    checkRateLimit,
    getClientIdentifier,
    setCorsHeaders,
    verifySupabaseUser,
} from './_utils/authAndRateLimit';

const MODEL_NAME = 'gemini-2.0-flash-lite-preview-02-05';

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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'Gemini API key not configured' });
    }

    try {
        const { action = 'realTimeData', location = 'Chennai', prompt } = req.body || {};
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: MODEL_NAME,
            tools: [{ googleSearch: {} } as any],
        });

        const finalPrompt =
            action === 'liveUpdates'
                ? `Find the latest live updates for **${location}, Chennai**, regarding Weather, Traffic, and Breaking News right now. 
            Summarize it into a single Tanglish (Tamil + English) ticker line with emojis. 
            Format: "📢 [Weather] | [Traffic] | [News]"
            Keep it concise and engaging.`
                : prompt;

        if (!finalPrompt || typeof finalPrompt !== 'string') {
            return res.status(400).json({ error: 'Missing prompt' });
        }

        const result = await model.generateContent(finalPrompt);
        const text = result.response.text().trim();
        const chunks = (result.response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const sources = chunks
            .map((c: any) => c?.web)
            .filter((w: any) => w?.uri)
            .map((w: any) => ({ title: w.title || w.uri, url: w.uri }));

        return res.status(200).json({ text, sources });
    } catch (error: any) {
        console.error('Gemini API endpoint error:', error);
        return res.status(500).json({ error: 'Failed to fetch Gemini response' });
    }
}
