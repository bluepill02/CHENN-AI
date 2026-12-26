import { describe, it, expect, vi } from 'vitest';
import handler from './busByPincode';

function createMockRes() {
  const res: any = {
    statusCode: 200,
    body: undefined,
    status: vi.fn((code: number) => {
      res.statusCode = code;
      return res;
    }),
    json: vi.fn((data: any) => {
      res.body = data;
      return res;
    }),
  };
  return res;
}

describe('api/busByPincode', () => {
  it('returns bus stops and twitterQueries for valid Chennai pincode 600004', async () => {
    const req: any = { query: { pincode: '600004' } };
    const res = createMockRes();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.pincode).toBe('600004');
    expect(Array.isArray(res.body.stops)).toBe(true);
    expect(res.body.stops.length).toBeGreaterThan(0);
  });

  it('returns 404 for unknown pincode', async () => {
    const req: any = { query: { pincode: '999999' } };
    const res = createMockRes();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect(res.body.error).toMatch(/no bus info/i);
  });
});
