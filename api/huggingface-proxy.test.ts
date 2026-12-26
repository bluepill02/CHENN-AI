import { describe, it, expect, vi, beforeEach } from 'vitest';
import handler, { ALLOWED_HF_MODELS } from './huggingface-proxy';
import * as authAndRateLimit from './_utils/authAndRateLimit';

function createMockRes() {
  const headers: Record<string, string> = {};
  const res: any = {
    statusCode: 200,
    body: undefined,
    setHeader: vi.fn((key: string, value: string) => {
      headers[key] = value;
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
    headers,
  };
  return res;
}

describe('api/huggingface-proxy', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.HUGGING_FACE_API_KEY = 'test-hf-key';
  });

  it('rejects unauthenticated requests with 401', async () => {
    vi.spyOn(authAndRateLimit, 'verifySupabaseUser').mockResolvedValue({
      user: null,
      error: 'Missing or invalid Authorization header',
    });

    const req: any = { method: 'POST', headers: {}, body: {} };
    const res = createMockRes();

    await handler(req, res);

    expect(res.statusCode).toBe(401);
  });

  it('rejects disallowed models with 403', async () => {
    vi.spyOn(authAndRateLimit, 'verifySupabaseUser').mockResolvedValue({
      user: { id: 'user-123' } as any,
      error: null,
    });
    vi.spyOn(authAndRateLimit, 'checkRateLimit').mockReturnValue({
      allowed: true,
      retryAfterSeconds: 60,
      remaining: 19,
    });

    const req: any = {
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { model: 'unauthorized/arbitrary-model', payload: { inputs: 'hi' } },
    };
    const res = createMockRes();

    await handler(req, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.error).toMatch(/not allowed/i);
  });

  it('enforces rate limiting with 429', async () => {
    vi.spyOn(authAndRateLimit, 'verifySupabaseUser').mockResolvedValue({
      user: { id: 'user-123' } as any,
      error: null,
    });
    vi.spyOn(authAndRateLimit, 'checkRateLimit').mockReturnValue({
      allowed: false,
      retryAfterSeconds: 42,
      remaining: 0,
    });

    const req: any = {
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { model: Array.from(ALLOWED_HF_MODELS)[0], payload: { inputs: 'hi' } },
    };
    const res = createMockRes();

    await handler(req, res);

    expect(res.statusCode).toBe(429);
    expect(res.headers['Retry-After']).toBe('42');
  });
});
