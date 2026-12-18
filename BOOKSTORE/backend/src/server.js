import { env, isSupabaseConfigured, isRazorpayConfigured } from './config/env.js';
import { requireSupabaseAdmin } from './config/supabase.js';
import { syncSchema, watchSchema } from './database/syncSchema.js';
import { ensureAdminUser } from './database/ensureAdmin.js';
import app from './app.js';
import { logger } from './utils/logger.js';

async function verifyConnections() {
  if (!isSupabaseConfigured()) {
    logger.warn('Supabase credentials missing in backend/.env');
  } else {
    try {
      const supabase = requireSupabaseAdmin();
      const [{ error: dbError }, { data: buckets, error: storageError }] = await Promise.all([
        supabase.from('store_settings').select('id').limit(1),
        supabase.storage.listBuckets(),
      ]);

      if (dbError) {
        logger.error(`Supabase Database check failed: ${dbError.message}`);
      } else {
        logger.info('Supabase Database: Connected');
      }

      if (storageError) {
        logger.error(`Supabase Storage check failed: ${storageError.message}`);
      } else {
        logger.info(`Supabase Storage: Connected (${(buckets || []).length} buckets)`);
      }
    } catch (err) {
      logger.error(`Supabase connection error: ${err.message}`);
    }
  }

  if (!isRazorpayConfigured()) {
    logger.warn('Razorpay keys not set in backend/.env (payments disabled until configured)');
  } else {
    logger.info('Razorpay: Configured');
  }
}

app.listen(env.PORT, async () => {
  logger.info(`Bookstore backend server running on http://localhost:${env.PORT}`);
  await syncSchema();
  watchSchema();
  await ensureAdminUser();
  await verifyConnections();
});
