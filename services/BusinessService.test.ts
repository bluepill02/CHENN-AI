import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BusinessService } from './BusinessService';
import { supabase } from './supabaseClient';

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('BusinessService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters verified businesses in getBusinesses', async () => {
    const orderCreated = vi.fn().mockResolvedValue({ data: [{ id: 'b1', is_verified: true }], error: null });
    const orderRating = vi.fn().mockReturnValue({ order: orderCreated });
    const eqVerified = vi.fn().mockReturnValue({ order: orderRating });
    const selectMock = vi.fn().mockReturnValue({ eq: eqVerified });

    (supabase.from as any).mockReturnValue({ select: selectMock });

    const result = await BusinessService.getBusinesses();

    expect(eqVerified).toHaveBeenCalledWith('is_verified', true);
    expect(result).toHaveLength(1);
  });

  it('upserts reviews on (business_id, user_id) conflict', async () => {
    const singleMock = vi.fn().mockResolvedValue({ data: { id: 'rev-1', rating: 5 }, error: null });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const upsertMock = vi.fn().mockReturnValue({ select: selectMock });

    (supabase.from as any).mockReturnValue({ upsert: upsertMock });

    const review = { business_id: 'b1', user_id: 'u1', rating: 5, review_text: 'Great', is_verified_visit: false };
    await BusinessService.addReview(review);

    expect(upsertMock).toHaveBeenCalledWith(review, { onConflict: 'business_id,user_id' });
  });
});
