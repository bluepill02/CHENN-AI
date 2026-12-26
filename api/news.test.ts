import { describe, it, expect, vi, beforeEach } from 'vitest';
import handler from './news';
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

describe('api/news', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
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

  it('rejects non-GET requests with 405', async () => {
    const req: any = { method: 'POST', headers: {}, query: {} };
    const res = createMockRes();
    await handler(req, res);
    expect(res.statusCode).toBe(405);
  });

  it('parses RSS XML items with source links', async () => {
    const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0"><channel>
        <item>
          <title>Chennai Metro Phase 2 Update</title>
          <link>https://example.com/metro</link>
          <pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate>
          <source>The Hindu</source>
        </item>
      </channel></rss>`;

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => sampleXml,
    } as Response);

    const req: any = { method: 'GET', headers: {}, query: { area: 'Mylapore' } };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toEqual({
      title: 'Chennai Metro Phase 2 Update',
      link: 'https://example.com/metro',
      pubDate: 'Fri, 25 Dec 2026 10:00:00 GMT',
      source: 'The Hindu',
    });
  });

  it('returns 502 when upstream RSS fetch fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
    } as Response);

    const req: any = { method: 'GET', headers: {}, query: { area: 'Adyar' } };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(502);
  });
});
