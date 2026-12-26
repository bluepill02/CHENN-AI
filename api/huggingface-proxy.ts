// Hugging Face API Proxy - Requires signed-in user, model allowlist, and rate limiting
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
    checkRateLimit,
    getClientIdentifier,
    setCorsHeaders,
    verifySupabaseUser,
} from './_utils/authAndRateLimit';

export const ALLOWED_HF_MODELS = new Set([
    'Groq/Llama-3-Groq-8B-Tool-Use',
    'Groq/Llama-3-Groq-70B-Tool-Use',
    'CohereForAI/c4ai-command-r-plus-08-2024',
    'mistralai/Mistral-7B-Instruct-v0.3',
    'mistralai/Mistral-Large-Instruct-2411',
    'mistralai/Mixtral-8x7B-Instruct-v0.1',
]);

// Simple in-memory cache (for serverless, consider Redis for production)
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export default async function handler(req: VercelRequest, res: VercelResponse) {
    setCorsHeaders(res);

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Require signed-in user
    const { user, error: authError } = await verifySupabaseUser(req);
    if (!user) {
        return res.status(401).json({ error: authError || 'Authentication required' });
    }

    // Per-user rate limiting (20 requests per minute)
    const rateLimit = checkRateLimit(getClientIdentifier(req, user.id), 20, 60_000);
    res.setHeader('X-RateLimit-Remaining', String(rateLimit.remaining));
    if (!rateLimit.allowed) {
        res.setHeader('Retry-After', String(rateLimit.retryAfterSeconds));
        return res.status(429).json({
            error: 'Rate limit exceeded. Please try again later.',
            retryAfterSeconds: rateLimit.retryAfterSeconds,
        });
    }

    try {
        const { model, payload } = req.body || {};

        if (!model || !payload) {
            return res.status(400).json({ error: 'Missing model or payload' });
        }

        if (typeof model !== 'string' || !ALLOWED_HF_MODELS.has(model)) {
            return res.status(403).json({ error: 'Model not allowed' });
        }

        const hfApiKey = process.env.HUGGING_FACE_API_KEY;
        if (!hfApiKey) {
            return res.status(500).json({ error: 'Hugging Face API key not configured' });
        }

        // Check cache
        const cacheKey = `${model}:${JSON.stringify(payload)}`;
        const cached = cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
            return res.status(200).json(cached.data);
        }

        // Make request to Hugging Face
        const response = await fetch(
            `https://api-inference.huggingface.co/models/${model}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${hfApiKey}`,
                },
                body: JSON.stringify(payload),
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Hugging Face API error:', response.status, errorText);
            return res.status(response.status).json({
                error: `Hugging Face API error: ${response.status}`,
                details: errorText,
            });
        }

        const data = await response.json();

        cache.set(cacheKey, { data, timestamp: Date.now() });
        if (cache.size > 100) {
            const oldestKey = cache.keys().next().value;
            if (oldestKey) cache.delete(oldestKey);
        }

        return res.status(200).json(data);
    } catch (error: any) {
        console.error('Proxy error:', error);
        return res.status(500).json({
            error: 'Internal server error',
            message: error.message,
        });
    }
}
