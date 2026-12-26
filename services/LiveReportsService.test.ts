import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LiveReportsService } from './LiveReportsService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
    channel: vi.fn(),
    removeChannel: vi.fn(),
  },
}));

describe('LiveReportsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches non-expired traffic reports for an area', async () => {
    const ilikeMock = vi.fn().mockResolvedValue({ data: [{ id: 'rep-1', area: 'Adyar', category: 'traffic' }], error: null });
    const limitMock = vi.fn().mockReturnValue({ ilike: ilikeMock });
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock });
    const gtMock = vi.fn().mockReturnValue({ order: orderMock });
    const eqMock = vi.fn().mockReturnValue({ gt: gtMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });

    (supabase.from as any).mockReturnValue({ select: selectMock });

    const reports = await LiveReportsService.getReports('traffic', 'Adyar');
    expect(reports).toHaveLength(1);
    expect(eqMock).toHaveBeenCalledWith('category', 'traffic');
    expect(gtMock).toHaveBeenCalledWith('expires_at', expect.any(String));
  });

  it('creates a report with expiry timestamp and user_id', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: { id: 'rep-2' }, error: null });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectMock });

    (supabase.from as any).mockReturnValue({ insert: insertMock });

    await LiveReportsService.createReport(
      { area: 'Mylapore', category: 'alert', severity: 'warning', title: 'Waterlogging' },
      'user-1'
    );

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user-1',
        area: 'Mylapore',
        category: 'alert',
        severity: 'warning',
        title: 'Waterlogging',
        expires_at: expect.any(String),
      })
    );
  });
});
