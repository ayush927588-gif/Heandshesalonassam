-- He & She A+ Salon: Phase 1 compatibility migration
-- Run once in Supabase SQL Editor before publishing the updated website.
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS note TEXT;
