/*
  # Fix RLS policies for chats and chat_members

  ## Problem
  Missing INSERT and UPDATE policies on chats and chat_members tables prevent
  users from creating new chats or joining them.

  ## Changes
  - Add INSERT policy on chats for authenticated users
  - Add INSERT policy on chat_members for authenticated users
  - Allow reading other members' profiles (needed for user code lookup)
  - Fix profiles RLS to allow authenticated users to read basic info of others
    (needed for displaying chat member names and searching by user_code)
*/

-- Allow authenticated users to create chats
DROP POLICY IF EXISTS "Authenticated users can create chats" ON chats;
CREATE POLICY "Authenticated users can create chats"
  ON chats FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Allow chat members to insert new members (for group management)
DROP POLICY IF EXISTS "Chat members can add members" ON chat_members;
CREATE POLICY "Chat members can add members"
  ON chat_members FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM chat_members cm
      WHERE cm.chat_id = chat_members.chat_id AND cm.user_id = auth.uid()
    )
  );

-- Allow authenticated users to read basic profile info of others (for user_code search and chat display)
DROP POLICY IF EXISTS "Authenticated users can read basic profiles" ON profiles;
CREATE POLICY "Authenticated users can read basic profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);
