import { env, isSupabaseConfigured } from '../config/env.js';
import { requireSupabaseAdmin } from '../config/supabase.js';
import { logger } from '../utils/logger.js';

export async function ensureAdminUser() {
  if (!isSupabaseConfigured() || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    return false;
  }

  try {
    const admin = requireSupabaseAdmin();
    const { data: existing } = await admin
      .from('profiles')
      .select('id, role')
      .eq('email', env.ADMIN_EMAIL)
      .maybeSingle();

    if (existing) {
      if (existing.role !== 'admin') {
        await admin.from('profiles').update({ role: 'admin', is_active: true }).eq('id', existing.id);
        logger.info(`Promoted ${env.ADMIN_EMAIL} to admin`);
      }
      await admin.auth.admin.updateUserById(existing.id, {
        password: env.ADMIN_PASSWORD,
        email_confirm: true,
      });
      return true;
    }

    const { data: created, error } = await admin.auth.admin.createUser({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: 'Store Admin' },
    });

    if (error) {
      logger.warn(`Admin seed skipped: ${error.message}`);
      return false;
    }

    if (created?.user?.id) {
      await admin
        .from('profiles')
        .upsert(
          {
            id: created.user.id,
            email: env.ADMIN_EMAIL,
            full_name: 'Store Admin',
            role: 'admin',
            is_active: true,
          },
          { onConflict: 'id' }
        );
      logger.info(`Seeded admin account: ${env.ADMIN_EMAIL}`);
    }
    return true;
  } catch (err) {
    logger.warn(`Admin seed error: ${err.message}`);
    return false;
  }
}
