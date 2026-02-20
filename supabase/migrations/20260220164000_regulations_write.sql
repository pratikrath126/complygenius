ALTER TABLE regulations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY regulations_insert_auth ON regulations
  FOR INSERT TO authenticated
  WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY regulations_update_auth ON regulations
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
