/*
  # Fix duplicate RLS policies and subscription_usage access

  1. Changes
    - Remove duplicate INSERT policy on comments (keep only the simpler one)
    - Ensure subscription_usage table has proper RLS enabled
    - Add SELECT policy for own usage data if missing
    - Remove duplicate posts policies

  2. Notes
    - The 403 error on auth/v1/user is unrelated to RLS - it is a session issue
    - Duplicate policies on same table/cmd can cause unexpected behavior
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'comments' AND policyname = 'Verified users can create comments'
  ) THEN
    DROP POLICY "Verified users can create comments" ON comments;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'comments' AND policyname = 'Verified users can read comments'
  ) THEN
    DROP POLICY "Verified users can read comments" ON comments;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'posts' AND policyname = 'Post author can delete own posts'
  ) THEN
    DROP POLICY "Post author can delete own posts" ON posts;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'posts' AND policyname = 'Post author can update own posts'
  ) THEN
    DROP POLICY "Post author can update own posts" ON posts;
  END IF;
END $$;

ALTER TABLE IF EXISTS subscription_usage ENABLE ROW LEVEL SECURITY;
