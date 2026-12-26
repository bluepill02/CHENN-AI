import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventService } from './EventService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
    auth: { getUser: vi.fn() },
  },
}));

describe('EventService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters upcoming events by date >= now', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: [{ id: 'ev-1', title: 'Beach Cleanup', participants: [{ count: 4 }] }],
      error: null,
    });
    const gteMock = vi.fn().mockReturnValue({ order: orderMock });
    const eqMock = vi.fn().mockReturnValue({ gte: gteMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });

    (supabase.from as any).mockReturnValue({ select: selectMock });
    (supabase.auth.getUser as any).mockResolvedValue({ data: { user: null } });

    const events = await EventService.getEvents();

    expect(eqMock).toHaveBeenCalledWith('status', 'upcoming');
    expect(gteMock).toHaveBeenCalledWith('date', expect.any(String));
    expect(events[0].participants_count).toBe(4);
  });

  it('excludes cancelled events from getMyEvents', async () => {
    const eqMock = vi.fn().mockResolvedValue({
      data: [
        { event_id: 'e1', events: { id: 'e1', title: 'Active Event', status: 'upcoming' } },
        { event_id: 'e2', events: { id: 'e2', title: 'Cancelled Event', status: 'cancelled' } },
      ],
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });

    (supabase.from as any).mockReturnValue({ select: selectMock });

    const myEvents = await EventService.getMyEvents('u1');

    expect(myEvents).toHaveLength(1);
    expect(myEvents[0].id).toBe('e1');
  });
});
