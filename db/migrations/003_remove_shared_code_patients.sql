-- Google sign-in replaces the old sign-in that accepted any mobile number or email.
-- Permanently deletes every non-admin user who is not one of the seeded sample patients (src/server/demo-data.ts PATIENTS),
-- together with their appointments and reminder_log rows (existing cascades). Nothing else is touched.
delete from users
where is_admin = false
  and not (
    coalesce(email in ('asha@example.com', 'sneha@example.com'), false)
    or coalesce(phone in ('0000000001', '0000000002', '0000000004'), false)
  );
