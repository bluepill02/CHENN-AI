import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProfileService } from './ProfileService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}));

describe('ProfileService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates profile with null values when fields are cleared', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: { id: 'u1', bio: null }, error: null });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const eqMock = vi.fn().mockReturnValue({ select: selectMock });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });

    (supabase.from as any).mockReturnValue({ update: updateMock });

    const updated = await ProfileService.updateProfile('u1', { bio: null, full_name: 'Karthik' });

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ bio: null, full_name: 'Karthik' })
    );
    expect(updated?.bio).toBeNull();
  });

  it('aggregates profile stats including trust score RPC', async () => {
    const eqMock = vi.fn().mockResolvedValue({ count: 3 });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    (supabase.from as any).mockReturnValue({ select: selectMock });
    (supabase.rpc as any).mockResolvedValue({ data: 4.5, error: null });

    const stats = await ProfileService.getProfileStats('u1');

    expect(stats).toEqual({
      postsCount: 3,
      ridesShared: 3,
      eventsJoined: 3,
      trustScore: 4.5,
    });
  });
});
