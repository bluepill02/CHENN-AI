import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PostService } from './PostService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
    auth: {
      getUser: vi.fn(),
    },
  },
}));

describe('PostService likes and error handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sets is_liked_by_user on getPosts for the signed-in user', async () => {
    const postsOrderMock = vi.fn().mockResolvedValue({
      data: [
        { id: 'post-1', content: 'A', user_id: 'u2', likes: 2, comments_count: 0 },
        { id: 'post-2', content: 'B', user_id: 'u3', likes: 0, comments_count: 0 },
      ],
      error: null,
    });
    const postsSelectMock = vi.fn().mockReturnValue({ order: postsOrderMock });

    const likesInMock = vi.fn().mockResolvedValue({
      data: [{ post_id: 'post-1' }],
      error: null,
    });
    const likesEqMock = vi.fn().mockReturnValue({ in: likesInMock });
    const likesSelectMock = vi.fn().mockReturnValue({ eq: likesEqMock });

    (supabase.auth.getUser as any).mockResolvedValue({
      data: { user: { id: 'user-1' } },
    });

    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'posts') return { select: postsSelectMock };
      if (table === 'post_likes') return { select: likesSelectMock };
      return {};
    });

    const posts = await PostService.getPosts();

    expect(posts[0].is_liked_by_user).toBe(true);
    expect(posts[1].is_liked_by_user).toBe(false);
  });

  it('throws when likePost insert fails so UI can roll back', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({ data: null, error: null });
    const eqUserMock = vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock });
    const eqPostMock = vi.fn().mockReturnValue({ eq: eqUserMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqPostMock });

    const insertMock = vi.fn().mockResolvedValue({
      error: new Error('RLS violation'),
    });

    (supabase.from as any).mockReturnValue({
      select: selectMock,
      insert: insertMock,
    });

    await expect(PostService.likePost('post-1', 'user-1')).rejects.toThrow('RLS violation');
  });
});
