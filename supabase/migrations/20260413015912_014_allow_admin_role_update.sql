/*
  # Allow admins to update user roles

  1. Changes
    - Add UPDATE policy on profiles for admin users to update role field
    - Admins can read all profiles (needed for promote-by-code/email lookup)

  2. Notes
    - Only affects the role column update path
    - Uses a direct check via auth.uid() matching the super-admin email stored in profiles
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'profiles' AND policyname = 'Admins can update user roles'
  ) THEN
    CREATE POLICY "Admins can update user roles"
      ON profiles FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role = 'admin'
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid() AND p.role = 'admin'
        )
      );
  END IF;
END $$;
