-- Walk-In Store: shopkeeper contact number setup
-- Run this in Supabase SQL Editor before deploying the updated website.

-- 1) Add a phone column to shopkeepers. Existing rows remain NULL until updated.
ALTER TABLE public.shopkeepers
ADD COLUMN IF NOT EXISTS phone text;

-- 2) Copy the phone number from Supabase Auth user metadata into the matching
--    shopkeepers row after the existing profile-creation trigger has run.
CREATE OR REPLACE FUNCTION public.sync_shopkeeper_phone_from_auth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.shopkeepers
    SET phone = NULLIF(trim(NEW.raw_user_meta_data ->> 'phone'), '')
    WHERE user_id = NEW.id;

    RETURN NEW;
END;
$$;

-- PostgreSQL runs triggers for the same event alphabetically by trigger name.
-- The zzzz prefix is intended to run this after the existing shopkeeper-profile
-- creation trigger (commonly named on_auth_user_created).
DROP TRIGGER IF EXISTS zzzz_sync_shopkeeper_phone ON auth.users;
CREATE TRIGGER zzzz_sync_shopkeeper_phone
AFTER INSERT OR UPDATE ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.sync_shopkeeper_phone_from_auth();

-- 3) Optional: after running the migration, add existing shopkeeper phone
--    numbers in Table Editor > shopkeepers > phone. Do not invent numbers.
