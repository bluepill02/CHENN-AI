-- Add phone_number column to auto_share_posts table
ALTER TABLE auto_share_posts 
ADD COLUMN IF NOT EXISTS phone_number TEXT;

-- Comment on column
COMMENT ON COLUMN auto_share_posts.phone_number IS 'Contact phone number for the ride provider';

-- Create food_hunt_likes table
CREATE TABLE IF NOT EXISTS food_hunt_likes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    post_id UUID REFERENCES food_hunt_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(post_id, user_id)
);

-- Add likes column to food_hunt_posts if not exists (as a counter cache)
ALTER TABLE food_hunt_posts ADD COLUMN IF NOT EXISTS likes INTEGER DEFAULT 0;

-- Enable RLS on food_hunt_likes
ALTER TABLE food_hunt_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Food hunt likes viewable by everyone" ON food_hunt_likes;
CREATE POLICY "Food hunt likes viewable by everyone"
    ON food_hunt_likes FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Users can like food hunt posts" ON food_hunt_likes;
CREATE POLICY "Users can like food hunt posts"
    ON food_hunt_likes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike food hunt posts" ON food_hunt_likes;
CREATE POLICY "Users can unlike food hunt posts"
    ON food_hunt_likes FOR DELETE
    USING (auth.uid() = user_id);

-- RPCs for Food Hunt like count updates
CREATE OR REPLACE FUNCTION public.increment_food_hunt_likes(post_id uuid)
RETURNS void AS $$
BEGIN
    UPDATE public.food_hunt_posts
    SET likes = (SELECT count(*) FROM public.food_hunt_likes l WHERE l.post_id = $1)
    WHERE id = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.decrement_food_hunt_likes(post_id uuid)
RETURNS void AS $$
BEGIN
    UPDATE public.food_hunt_posts
    SET likes = (SELECT count(*) FROM public.food_hunt_likes l WHERE l.post_id = $1)
    WHERE id = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Community-reported live traffic & alerts (replaces AI-generated traffic/alerts)
CREATE TABLE IF NOT EXISTS public.live_reports (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    area text NOT NULL,
    category text NOT NULL CHECK (category IN ('traffic', 'alert')),
    severity text NOT NULL CHECK (severity IN ('heavy', 'moderate', 'light', 'warning', 'info', 'success')),
    title text NOT NULL,
    location text,
    estimated_delay text
);

ALTER TABLE public.live_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Live reports are viewable by everyone" ON public.live_reports;
CREATE POLICY "Live reports are viewable by everyone"
    ON public.live_reports FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Authenticated users can submit live reports" ON public.live_reports;
CREATE POLICY "Authenticated users can submit live reports"
    ON public.live_reports FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own live reports" ON public.live_reports;
CREATE POLICY "Users can delete own live reports"
    ON public.live_reports FOR DELETE
    USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_live_reports_area_expires ON public.live_reports(area, expires_at);

-- Protect auto_share_posts.phone_number when contact_via = 'chat'
REVOKE SELECT ON public.auto_share_posts FROM anon, authenticated;
GRANT SELECT (
    id, created_at, updated_at, expires_at, user_id,
    from_location, to_location, seats_available, pincode, area,
    departure_time, vehicle_type, fare_sharing, notes, status,
    views_count, contact_via
) ON public.auto_share_posts TO anon, authenticated;

CREATE OR REPLACE VIEW public.auto_share_posts_public AS
SELECT
    id, created_at, updated_at, expires_at, user_id,
    from_location, to_location, seats_available, pincode, area,
    departure_time, vehicle_type, fare_sharing, notes, status,
    views_count, contact_via,
    CASE
        WHEN contact_via IN ('phone', 'both') OR auth.uid() = user_id THEN phone_number
        ELSE NULL
    END AS phone_number
FROM public.auto_share_posts;

GRANT SELECT ON public.auto_share_posts_public TO anon, authenticated;
