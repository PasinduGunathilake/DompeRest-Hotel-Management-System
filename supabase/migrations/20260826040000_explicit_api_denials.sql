-- Explicitly document the intended API posture for this application.
--
-- The hotel management system authenticates staff with NextAuth credentials and
-- accesses PostgreSQL through server-side Prisma. It does not use Supabase Auth
-- or expose these tables through the Supabase Data API. RLS was already enabled
-- and API-role table grants were revoked in an earlier migration. These explicit
-- rejection policies preserve that deny-by-default boundary while clearing the
-- Supabase advisor's rls_enabled_no_policy findings.
--
-- The table owner/server-side Prisma connection is not affected because these
-- policies target only the Supabase API roles. Do not add broad API grants or
-- permissive policies without first introducing a deliberate Supabase Auth
-- identity-to-staff authorization design.

CREATE POLICY "deny_api_access" ON public."Attendance"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."AuditLog"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Bill"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Booking"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."CleaningTask"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."ComplianceAccessAudit"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."ComplianceDailyArchive"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."ComplianceHold"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."ComplianceHoldLog"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."ComplianceLog"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."FoodOrder"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Guest"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Inventory"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."MenuItem"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Notice"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Notification"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."OrderItem"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."PasswordResetToken"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Payment"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Room"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."RoomRate"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Staff"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_api_access" ON public."Supplier"
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
