/*
  # Add user_code to profiles and extend posts/comments/chats

  ## Changes

  1. profiles table
     - Add `user_code` column: a short unique alphanumeric code (8 chars) for each user
       used to find and start direct chats

  2. posts table
     - Posts can be both global AND associated to a hospital (is_global = true, hospital_id set)
       This was already the schema, just clarifying: a post with hospital_id appears in hospital tab too

  3. comments table
     - Already exists. Enable RLS properly (was missing policies).

  4. chats table
     - Add `created_by` column to track who created the group

  ## Security
  - RLS on comments: authenticated users can read all comments on accessible posts,
    insert own comments, update/delete own comments
  - user_code is readable by all authenticated users (needed for search)
*/

-- Add user_code to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'user_code'
  ) THEN
    ALTER TABLE profiles ADD COLUMN user_code text UNIQUE;
  END IF;
END $$;

-- Generate codes for existing profiles that don't have one
UPDATE profiles
SET user_code = upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8))
WHERE user_code IS NULL;

-- Add created_by to chats if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chats' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE chats ADD COLUMN created_by uuid REFERENCES profiles(id);
  END IF;
END $$;

-- RLS on comments
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read comments" ON comments;
DROP POLICY IF EXISTS "Users can insert own comments" ON comments;
DROP POLICY IF EXISTS "Users can update own comments" ON comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON comments;

CREATE POLICY "Authenticated users can read comments"
  ON comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own comments"
  ON comments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);
