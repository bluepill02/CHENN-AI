import { describe, it, expect, vi, beforeEach } from 'vitest';
import handler from './translate';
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

describe('api/translate', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.AZURE_AI_SERVICE_KEY = 'azure-key';
    process.env.AZURE_AI_SERVICE_ENDPOINT = 'https://api.cognitive.microsofttranslator.com/';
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

  it('returns 400 when text or toLanguage is missing', async () => {
    const req: any = { method: 'POST', headers: {}, body: { text: 'Hello' } };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
  });

  it('translates text to Tamil', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [{ translations: [{ text: 'வணக்கம்' }] }],
    } as Response);

    const req: any = {
      method: 'POST',
      headers: {},
      body: { text: 'Hello', toLanguage: 'ta' },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.text).toBe('வணக்கம்');
  });

  it('translates and transliterates for Tanglish (ta-rom)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ translations: [{ text: 'வணக்கம்' }] }],
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ text: 'Vanakkam' }],
      } as Response);

    const req: any = {
      method: 'POST',
      headers: {},
      body: { text: 'Hello', toLanguage: 'ta-rom' },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.text).toBe('Vanakkam');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
