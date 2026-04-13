/*
  # Fix verification_documents RLS policies

  ## Problem
  The admin policies on verification_documents used EXISTS subqueries into the
  profiles table to check if the current user is admin. This caused cascading
  errors because profiles itself had RLS issues (now fixed), and subqueries
  into profiles from other tables are fragile.

  ## Fix
  Replace all subquery-based admin checks with direct auth.jwt() ->> 'email'
  comparison, which reads from the JWT token without touching any tables.
*/

DROP POLICY IF EXISTS "Admin can read all documents" ON verification_documents;
DROP POLICY IF EXISTS "Admin can update verification documents" ON verification_documents;

CREATE POLICY "Admin can read all documents"
  ON verification_documents FOR SELECT
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'itrapidcn@gmail.com');

CREATE POLICY "Admin can update verification documents"
  ON verification_documents FOR UPDATE
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'itrapidcn@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'itrapidcn@gmail.com');
