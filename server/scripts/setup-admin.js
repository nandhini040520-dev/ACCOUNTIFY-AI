/**
 * Accountify AI — Secure Administrator Setup Utility
 * Creates or promotes the administrator account in Supabase Auth + `profiles` + `user_roles`.
 * NEVER hardcodes passwords: reads `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` from server `.env`.
 *
 * Usage:
 *   1. Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, and `ADMIN_INITIAL_PASSWORD` in `.env`
 *   2. Run: `npm run setup:admin`
 */

import { getServerConfig } from '../config/env.js';
import { createServiceSupabaseClient } from '../lib/supabase.js';

async function runSetupAdmin() {
  const cfg = getServerConfig();
  const service = createServiceSupabaseClient();

  if (!service) {
    console.error('ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in .env first.');
    process.exit(1);
  }

  const adminEmail = cfg.adminEmail;
  const adminPassword = String(process.env.ADMIN_INITIAL_PASSWORD || '').trim();

  if (!adminEmail) {
    console.error('ERROR: ADMIN_EMAIL is missing.');
    process.exit(1);
  }

  const { data: usersPage, error: listErr } = await service.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) {
    console.error('Failed to query Supabase Auth users:', listErr.message);
    process.exit(1);
  }

  let targetUser = (usersPage && usersPage.users || []).find(
    (u) => String(u.email || '').toLowerCase() === adminEmail
  );

  if (!targetUser) {
    if (!adminPassword || adminPassword.length < 8) {
      console.error(
        `Admin user ${adminEmail} does not exist yet in Supabase Auth.\n` +
        'Set ADMIN_INITIAL_PASSWORD (min 8 chars) in your local .env or create the account in Supabase Auth Dashboard, then re-run `npm run setup:admin`.'
      );
      process.exit(1);
    }

    const { data: created, error: createErr } = await service.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: 'Accountify Administrator',
        learner_category: 'professional',
        preferred_language: 'en'
      }
    });

    if (createErr || !created || !created.user) {
      console.error('Failed to create admin user:', (createErr && createErr.message) || 'Unknown error');
      process.exit(1);
    }
    targetUser = created.user;
    console.log(`Created verified Supabase Auth user for ${adminEmail} (${targetUser.id}).`);
  } else if (adminPassword) {
    if (adminPassword.length < 8) {
      console.error('ERROR: ADMIN_INITIAL_PASSWORD must be at least 8 characters to update the admin password.');
      process.exit(1);
    }

    const { data: updated, error: updateErr } = await service.auth.admin.updateUserById(targetUser.id, {
      password: adminPassword,
      email_confirm: true
    });

    if (updateErr || !updated || !updated.user) {
      console.error('Failed to update admin password:', (updateErr && updateErr.message) || 'Unknown error');
      process.exit(1);
    }
    targetUser = updated.user;
    console.log(`Updated password and verified Supabase Auth user for ${adminEmail} (${targetUser.id}).`);
  }

  const { error: profErr } = await service
    .from('profiles')
    .upsert({
      id: targetUser.id,
      full_name: targetUser.user_metadata?.full_name || 'Accountify Administrator',
      role: 'admin',
      account_status: 'active'
    }, { onConflict: 'id' });

  if (profErr) {
    console.error('Failed to promote profile to admin:', profErr.message);
    process.exit(1);
  }

  const { error: roleErr } = await service
    .from('user_roles')
    .upsert({
      user_id: targetUser.id,
      role: 'admin',
      assigned_by: targetUser.id
    }, { onConflict: 'user_id' });

  if (roleErr) {
    console.warn('Warning updating user_roles (run 20261208_phase6_master_backend.sql first):', roleErr.message);
  }

  console.log(`SUCCESS: ${adminEmail} (${targetUser.id}) is now verified as an active administrator.`);
}

runSetupAdmin();
