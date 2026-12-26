import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AutoShareService } from './AutoShareService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('AutoShareService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches posts from auto_share_posts_public view', async () => {
    const orderMock = vi.fn().mockResolvedValue({ data: [{ id: 'ride-1', contact_via: 'chat', phone_number: null }], error: null });
    const gtMock = vi.fn().mockReturnValue({ order: orderMock });
    const inMock = vi.fn().mockReturnValue({ gt: gtMock });
    const eqMock = vi.fn().mockReturnValue({ in: inMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });

    (supabase.from as any).mockReturnValue({ select: selectMock });

    const posts = await AutoShareService.getPosts('600004');

    expect(supabase.from).toHaveBeenCalledWith('auto_share_posts_public');
    expect(posts).toHaveLength(1);
    expect(posts[0].phone_number).toBeNull();
  });

  it('allows clearing phone_number with null on updatePost', async () => {
    const singleMock = vi.fn().mockResolvedValue({
      data: { id: 'ride-1', contact_via: 'chat' },
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const eqMock = vi.fn().mockReturnValue({ select: selectMock });
    const updateMock = vi.fn().mockReturnValue({ eq: eqMock });

    (supabase.from as any).mockReturnValue({ update: updateMock });

    await AutoShareService.updatePost('ride-1', { contact_via: 'chat', phone_number: null });

    expect(supabase.from).toHaveBeenCalledWith('auto_share_posts');
    expect(updateMock).toHaveBeenCalledWith({ contact_via: 'chat', phone_number: null });
  });
});
