import { describe, it, expect, vi, beforeEach } from 'vitest';
import handler from './ai-chat';
import * as authAndRateLimit from './_utils/authAndRateLimit';

function createMockRes() {
  const headers: Record<string, string> = {};
  const res: any = {
    statusCode: 200,
    body: undefined,
    headers,
    setHeader: vi.fn((k: string, v: string) => {
      headers[k] = v;
    }),
    status: vi.fn((code: number) => {
      res.statusCode = code;
      return res;
    }),
    json: vi.fn((data: any) => {
      res.body = data;
      return res;
    }),
    end: vi.fn(() => res),
  };
  return res;
}

describe('api/ai-chat', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.GROQ_API_KEY;
    delete process.env.AZURE_OPENAI_ENDPOINT;
    delete process.env.AZURE_OPENAI_KEY;
    delete process.env.AZURE_OPENAI_DEPLOYMENT;
    delete process.env.HUGGING_FACE_API_KEY;

    vi.spyOn(authAndRateLimit, 'verifySupabaseUser').mockResolvedValue({
      user: { id: 'user-1' } as any,
      error: null,
    });
    vi.spyOn(authAndRateLimit, 'checkRateLimit').mockReturnValue({
      allowed: true,
      retryAfterSeconds: 60,
      remaining: 29,
    });
  });

  it('rejects non-POST methods with 405', async () => {
    const req: any = { method: 'GET', headers: {} };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(405);
  });

  it('returns 400 when messages array is missing', async () => {
    const req: any = { method: 'POST', headers: {}, body: {} };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
  });

  it('enforces rate limiting with 429', async () => {
    vi.spyOn(authAndRateLimit, 'checkRateLimit').mockReturnValue({
      allowed: false,
      retryAfterSeconds: 15,
      remaining: 0,
    });
    const req: any = {
      method: 'POST',
      headers: {},
      body: { messages: [{ role: 'user', content: 'hi' }] },
    };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(429);
    expect(res.headers['Retry-After']).toBe('15');
  });

  it('falls back from Groq to Azure OpenAI and returns content', async () => {
    process.env.GROQ_API_KEY = 'groq-key';
    process.env.AZURE_OPENAI_ENDPOINT = 'https://azure.example/v1/';
    process.env.AZURE_OPENAI_KEY = 'azure-key';
    process.env.AZURE_OPENAI_DEPLOYMENT = 'gpt-4o';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: any) => {
      if (String(url).includes('groq.com')) {
        return { ok: false, status: 429 } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content: 'Vanakkam from Azure!' } }] }),
      } as Response;
    });

    const req: any = {
      method: 'POST',
      headers: {},
      body: { messages: [{ role: 'user', content: 'Vanakkam' }] },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.content).toBe('Vanakkam from Azure!');
    expect(fetchSpy).toHaveBeenCalled();
  });

  it('returns 502 when all AI providers fail or are unconfigured', async () => {
    const req: any = {
      method: 'POST',
      headers: {},
      body: { messages: [{ role: 'user', content: 'hello' }] },
    };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(502);
  });
});
