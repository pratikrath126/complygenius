-- Add auth-integrated profiles and RLS policies

-- Profiles linked to Supabase Auth users
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Helper: is member of org
CREATE OR REPLACE FUNCTION public.is_org_member(org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid() AND p.organization_id = org_id
  );
$$;

-- Organizations: members can read, only members can update; insert allowed by authenticated
CREATE POLICY org_select ON organizations
FOR SELECT TO authenticated
USING (public.is_org_member(id));

CREATE POLICY org_insert ON organizations
FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY org_update ON organizations
FOR UPDATE TO authenticated
USING (public.is_org_member(id))
WITH CHECK (public.is_org_member(id));

-- Profiles: users can read/update own profile
CREATE POLICY profiles_select_own ON profiles
FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY profiles_upsert_own ON profiles
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY profiles_update_own ON profiles
FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Regulations: global read for authenticated, admin insert/update (service role bypasses RLS)
CREATE POLICY regulations_select_all ON regulations
FOR SELECT TO authenticated
USING (true);

-- Tasks: org members only
CREATE POLICY tasks_select_org ON compliance_tasks
FOR SELECT TO authenticated
USING (public.is_org_member(organization_id));

CREATE POLICY tasks_insert_org ON compliance_tasks
FOR INSERT TO authenticated
WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY tasks_update_org ON compliance_tasks
FOR UPDATE TO authenticated
USING (public.is_org_member(organization_id))
WITH CHECK (public.is_org_member(organization_id));

-- Documents: org members only
CREATE POLICY docs_select_org ON documents
FOR SELECT TO authenticated
USING (public.is_org_member(organization_id));

CREATE POLICY docs_insert_org ON documents
FOR INSERT TO authenticated
WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY docs_update_org ON documents
FOR UPDATE TO authenticated
USING (public.is_org_member(organization_id))
WITH CHECK (public.is_org_member(organization_id));

-- AI checks: through documents, allow if user can access document
CREATE POLICY aichecks_select_doc_org ON ai_checks
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM documents d
  WHERE d.id = ai_checks.document_id AND public.is_org_member(d.organization_id)
));

CREATE POLICY aichecks_insert_doc_org ON ai_checks
FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM documents d
  WHERE d.id = ai_checks.document_id AND public.is_org_member(d.organization_id)
));
