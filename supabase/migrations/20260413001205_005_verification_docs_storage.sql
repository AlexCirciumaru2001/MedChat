/*
  # Create verification-docs storage bucket

  1. Storage
    - Creates `verification-docs` bucket (private - only admin and owner can access)
  2. Policies
    - Authenticated users can upload their own documents
    - Admin (itrapidcn@gmail.com) can read all documents via service role
    - Users can read their own uploaded documents
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-docs', 'verification-docs', false)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Users can upload verification docs' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Users can upload verification docs"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'verification-docs'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Users can read own verification docs' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Users can read own verification docs"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'verification-docs'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Admin can read all verification docs' AND tablename = 'objects'
  ) THEN
    CREATE POLICY "Admin can read all verification docs"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (
        bucket_id = 'verification-docs'
        AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND (profiles.role = 'admin' OR profiles.email = 'itrapidcn@gmail.com')
        )
      );
  END IF;
END $$;
