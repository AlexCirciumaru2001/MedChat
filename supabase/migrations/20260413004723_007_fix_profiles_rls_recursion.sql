/*
  # Fix infinite recursion in profiles RLS policies

  ## Problem
  The "Admin can read all profiles" policy used auth.jwt() ->> 'email' combined with
  auth.uid() = id in a single OR condition. This caused infinite recursion because
  evaluating the policy triggered another profiles lookup.

  ## Fix
  - Drop the recursive SELECT and UPDATE policies
  - Recreate them using only auth.uid() and auth.jwt() (no subqueries into profiles)
  - Admin check uses auth.jwt() ->> 'email' which reads from the JWT token directly,
    not from the profiles table, avoiding recursion
*/

DROP POLICY IF EXISTS "Admin can read all profiles" ON profiles;
DROP POLICY IF EXISTS "Admin can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admin can read all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'itrapidcn@gmail.com');

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admin can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'itrapidcn@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'itrapidcn@gmail.com');
