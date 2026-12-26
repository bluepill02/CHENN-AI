import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
    checkRateLimit,
    getClientIdentifier,
    setCorsHeaders,
    verifySupabaseUser,
} from './_utils/authAndRateLimit';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_CHAT_MODELS = [
    'llama-3.3-70b-versatile',
    'llama-3.1-70b-versatile',
    'llama-3.1-8b-instant',
    'mixtral-8x7b-32768',
    'gemma2-9b-it',
];
const GROQ_JSON_MODELS = [
    'llama-3.3-70b-versatile',
    'llama-3.1-70b-versatile',
    'llama-3.1-8b-instant',
];
const HF_FALLBACK_MODEL = 'mistralai/Mixtral-8x7B-Instruct-v0.1';

async function callGroq(
    messages: Array<{ role: string; content: string }>,
    options: { mode?: 'chat' | 'json'; temperature?: number; maxTokens?: number; tools?: any[] }
): Promise<string | null> {
    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) return null;

    const models = options.mode === 'json' ? GROQ_JSON_MODELS : GROQ_CHAT_MODELS;

    for (const model of models) {
        try {
            const body: Record<string, any> = {
                model,
                messages,
                temperature: options.temperature ?? (options.mode === 'json' ? 0.1 : 0.7),
                max_tokens: options.maxTokens ?? (options.mode === 'json' ? 2000 : 800),
            };

            if (options.mode === 'json') {
                body.response_format = { type: 'json_object' };
            }
            if (options.tools?.length) {
                body.tools = options.tools;
            }

            const response = await fetch(GROQ_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${groqKey}`,
                },
                body: JSON.stringify(body),
            });

            if (response.status === 429 || !response.ok) {
                continue;
            }

            const data = await response.json();
            const content = data?.choices?.[0]?.message?.content;
            if (content) return content;
        } catch {
            continue;
        }
    }

    return null;
}

async function callAzureOpenAI(
    messages: Array<{ role: string; content: string }>,
    options: { mode?: 'chat' | 'json'; temperature?: number }
): Promise<string | null> {
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    const apiKey = process.env.AZURE_OPENAI_KEY;
    const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
    if (!endpoint || !apiKey || !deployment) return null;

    const baseUrl = endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
    const body: Record<string, any> = {
        model: deployment,
        messages,
        temperature: options.temperature ?? (options.mode === 'json' ? 0.1 : 0.7),
    };
    if (options.mode === 'json') {
        body.response_format = { type: 'json_object' };
    }

    const response = await fetch(`${baseUrl}chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey,
        },
        body: JSON.stringify(body),
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data?.choices?.[0]?.message?.content || null;
}

async function callHuggingFace(
    messages: Array<{ role: string; content: string }>
): Promise<string | null> {
    const hfKey = process.env.HUGGING_FACE_API_KEY;
    if (!hfKey) return null;

    const systemMsg = messages.find((m) => m.role === 'system')?.content || '';
    const userMsg = messages.find((m) => m.role === 'user')?.content || '';
    const prompt = `<s>[INST] ${systemMsg}\n\n${userMsg} [/INST]`;

    const response = await fetch(
        `https://api-inference.huggingface.co/models/${HF_FALLBACK_MODEL}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${hfKey}`,
            },
            body: JSON.stringify({
                inputs: prompt,
                parameters: {
                    max_new_tokens: 800,
                    temperature: 0.7,
                    return_full_text: false,
                },
            }),
        }
    );

    if (!response.ok) return null;
    const data = await response.json();
    if (Array.isArray(data) && data[0]?.generated_text) {
        return data[0].generated_text.trim();
    }
    return data?.generated_text?.trim() || null;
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

    try {
        const { messages, mode = 'chat', temperature, maxTokens, tools } = req.body || {};
        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({ error: 'Missing messages array' });
        }

        const content =
            (await callGroq(messages, { mode, temperature, maxTokens, tools })) ||
            (await callAzureOpenAI(messages, { mode, temperature })) ||
            (mode === 'chat' ? await callHuggingFace(messages) : null);

        if (!content) {
            return res.status(502).json({
                error: 'All AI providers are unavailable or unconfigured.',
            });
        }

        return res.status(200).json({ content });
    } catch (error: any) {
        console.error('AI chat endpoint error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}
