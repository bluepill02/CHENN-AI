import { describe, it, expect, vi, beforeEach } from 'vitest';
import handler from './gemini';
import * as authAndRateLimit from './_utils/authAndRateLimit';

const mockGenerateContent = vi.fn();

vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: vi.fn().mockImplementation(function () {
    return {
      getGenerativeModel: vi.fn().mockReturnValue({
        generateContent: mockGenerateContent,
      }),
    };
  }),
}));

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

describe('api/gemini', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = 'test-gemini-key';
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

  it('returns 500 when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    const req: any = { method: 'POST', headers: {}, body: { action: 'liveUpdates', location: 'Adyar' } };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(500);
  });

  it('returns text and extracted grounding sources on realTimeData', async () => {
    mockGenerateContent.mockResolvedValue({
      response: {
        text: () => 'Clear skies in Mylapore',
        candidates: [
          {
            groundingMetadata: {
              groundingChunks: [
                { web: { title: 'Chennai Weather', uri: 'https://example.com/weather' } },
              ],
            },
          },
        ],
      },
    });

    const req: any = {
      method: 'POST',
      headers: {},
      body: { action: 'realTimeData', prompt: 'Weather in Mylapore' },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.text).toBe('Clear skies in Mylapore');
    expect(res.body.sources).toEqual([
      { title: 'Chennai Weather', url: 'https://example.com/weather' },
    ]);
  });

  it('returns 400 when realTimeData prompt is missing', async () => {
    const req: any = { method: 'POST', headers: {}, body: { action: 'realTimeData' } };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
  });
});
