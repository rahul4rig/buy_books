import { requireSupabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../constants/index.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

async function resolveUserFromToken(token) {
  const supabase = requireSupabaseAdmin();
  const { data: authData, error: authError } = await supabase.auth.getUser(token);

  if (authError || !authData?.user) {
    throw new AppError('Invalid or expired authentication token.', 401, 'UNAUTHORIZED');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, avatar_url, role, is_active')
    .eq('id', authData.user.id)
    .single();

  if (profileError || !profile) {
    throw new AppError('User profile not found.', 401, 'PROFILE_NOT_FOUND');
  }

  if (profile.is_active === false) {
    throw new AppError('Account has been deactivated.', 403, 'ACCOUNT_DEACTIVATED');
  }

  return {
    id: authData.user.id,
    email: profile.email || authData.user.email,
    fullName: profile.full_name,
    phone: profile.phone,
    avatarUrl: profile.avatar_url,
    role: profile.role, // Always sourced from DB, never from client headers/body
    accessToken: token,
  };
}

export async function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    req.user = await resolveUserFromToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      req.user = await resolveUserFromToken(token);
    }
    next();
  } catch {
    req.user = null;
    next();
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
    }
    return next();
  };
}

export const requireAdmin = requireRole(ROLES.ADMIN);
