import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FoodHuntService } from './FoodHuntService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
    auth: { getUser: vi.fn() },
  },
}));

describe('FoodHuntService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sets is_liked_by_user on getPosts', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: [
        { id: 'fh-1', restaurant_name: 'Murugan Idli', likes: 3 },
        { id: 'fh-2', restaurant_name: 'Saravana Bhavan', likes: 1 },
      ],
      error: null,
    });
    const eqPincodeMock = vi.fn().mockReturnValue({ order: orderMock });
    const selectPostsMock = vi.fn().mockReturnValue({ eq: eqPincodeMock });

    const inLikesMock = vi.fn().mockResolvedValue({ data: [{ post_id: 'fh-2' }], error: null });
    const eqUserMock = vi.fn().mockReturnValue({ in: inLikesMock });
    const selectLikesMock = vi.fn().mockReturnValue({ eq: eqUserMock });

    (supabase.auth.getUser as any).mockResolvedValue({ data: { user: { id: 'u1' } } });
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'food_hunt_posts') return { select: selectPostsMock };
      if (table === 'food_hunt_likes') return { select: selectLikesMock };
      return {};
    });

    const posts = await FoodHuntService.getPosts('600004');
    expect(posts[0].is_liked_by_user).toBe(false);
    expect(posts[1].is_liked_by_user).toBe(true);
  });

  it('decrements likes via RPC when unliking', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({ data: { id: 'like-1' }, error: null });
    const eqUserMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const eqPostMock = vi.fn().mockReturnValue({ eq: eqUserMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqPostMock });

    const deleteEqUser = vi.fn().mockResolvedValue({ error: null });
    const deleteEqPost = vi.fn().mockReturnValue({ eq: deleteEqUser });
    const deleteMock = vi.fn().mockReturnValue({ eq: deleteEqPost });

    (supabase.from as any).mockReturnValue({ select: selectMock, delete: deleteMock });
    (supabase.rpc as any).mockResolvedValue({ error: null });

    await FoodHuntService.likePost('fh-1', 'u1');

    expect(supabase.rpc).toHaveBeenCalledWith('decrement_food_hunt_likes', { post_id: 'fh-1' });
  });
});
