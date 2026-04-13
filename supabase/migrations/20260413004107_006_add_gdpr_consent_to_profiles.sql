/*
  # Add GDPR consent fields to profiles

  ## Changes
  - Adds `gdpr_accepted` boolean to profiles (default false)
  - Adds `gdpr_accepted_at` timestamp to record when consent was given
  - Adds `gdpr_version` text to track which version of the document was accepted

  ## Purpose
  Stores explicit GDPR consent from medical professionals, required under:
  - GDPR Art. 9(2)(a) - explicit consent for special category health data
  - Legea nr. 190/2018 - Romanian implementing law
  - CMR professional secrecy acknowledgement
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'gdpr_accepted'
  ) THEN
    ALTER TABLE profiles ADD COLUMN gdpr_accepted boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'gdpr_accepted_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN gdpr_accepted_at timestamptz;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'gdpr_version'
  ) THEN
    ALTER TABLE profiles ADD COLUMN gdpr_version text DEFAULT '1.0';
  END IF;
END $$;
