/*
  # Auto-generate user_code when profile is created or user_code is null

  Creates a function and trigger that automatically assigns a unique 8-character
  alphanumeric code to every new profile row if user_code is not set.
*/

CREATE OR REPLACE FUNCTION generate_user_code()
RETURNS TRIGGER AS $$
DECLARE
  new_code text;
  attempts int := 0;
BEGIN
  IF NEW.user_code IS NULL THEN
    LOOP
      new_code := upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      IF NOT EXISTS (SELECT 1 FROM profiles WHERE user_code = new_code) THEN
        NEW.user_code := new_code;
        EXIT;
      END IF;
      attempts := attempts + 1;
      EXIT WHEN attempts > 10;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_user_code ON profiles;
CREATE TRIGGER set_user_code
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION generate_user_code();
