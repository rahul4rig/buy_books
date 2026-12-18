import {
  requireSupabaseAdmin,
  requireSupabasePublic,
  createSupabaseUserClient,
} from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';
import { env } from '../../config/env.js';

const normalizePhone = (phone) => phone.replace(/[\s()-]/g, '').trim();

const buildPhoneAuthEmail = (normalizedPhone) => {
  const digits = normalizedPhone.replace(/[^0-9]/g, '');
  return `user.${digits}@phone.bookstore.local`;
};

export async function registerCustomer({ email, password, fullName, phone }) {
  const supabase = requireSupabasePublic();
  const admin = requireSupabaseAdmin();

  const cleanPhone = normalizePhone(phone);
  const { data: existingPhone } = await admin
    .from('profiles')
    .select('id')
    .eq('phone', cleanPhone)
    .maybeSingle();

  if (existingPhone) {
    throw new AppError('An account with this phone number already exists.', 409, 'PHONE_EXISTS');
  }

  const authEmail = email ? email.trim().toLowerCase() : buildPhoneAuthEmail(cleanPhone);

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      phone: cleanPhone,
    },
  });

  if (createError || !created?.user) {
    throw new AppError(createError?.message || 'Registration failed.', 400, 'AUTH_REGISTER_FAILED');
  }

  await admin
    .from('profiles')
    .upsert(
      {
        id: created.user.id,
        email: authEmail,
        full_name: fullName,
        phone: cleanPhone,
        role: 'customer',
        is_logged_in: true,
        last_login_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (signInError || !signInData.session) {
    throw new AppError(signInError?.message || 'Could not start session.', 400, 'AUTH_LOGIN_FAILED');
  }

  return {
    user: {
      id: created.user.id,
      email: email || null,
      fullName,
      phone: cleanPhone,
      role: 'customer',
    },
    session: {
      accessToken: signInData.session.access_token,
      refreshToken: signInData.session.refresh_token,
      expiresAt: signInData.session.expires_at,
    },
    requiresEmailVerification: false,
  };
}

export async function loginUser({ identifier, email, phone, password, requireAdminRole = false }) {
  const supabase = requireSupabasePublic();
  const admin = requireSupabaseAdmin();

  const rawIdentifier = (identifier || email || phone || '').trim();
  let loginEmail = rawIdentifier;

  if (!rawIdentifier.includes('@')) {
    const cleanPhone = normalizePhone(rawIdentifier);
    const { data: profileByPhone } = await admin
      .from('profiles')
      .select('email')
      .eq('phone', cleanPhone)
      .maybeSingle();

    if (!profileByPhone?.email) {
      throw new AppError('Invalid phone number or password.', 401, 'INVALID_CREDENTIALS');
    }
    loginEmail = profileByPhone.email;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginEmail,
    password,
  });
  if (error || !data.session || !data.user) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, email, full_name, phone, avatar_url, role, is_active')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    throw new AppError('User profile not found.', 404, 'PROFILE_NOT_FOUND');
  }

  if (!profile.is_active) {
    throw new AppError('Account is deactivated.', 403, 'ACCOUNT_DEACTIVATED');
  }

  if (requireAdminRole && profile.role !== 'admin') {
    throw new AppError('Admin privileges are required.', 403, 'FORBIDDEN');
  }

  await admin
    .from('profiles')
    .update({ is_logged_in: true, last_login_at: new Date().toISOString() })
    .eq('id', profile.id);

  return {
    user: {
      id: profile.id,
      email: profile.email?.endsWith('@phone.bookstore.local') ? null : profile.email,
      fullName: profile.full_name,
      phone: profile.phone,
      avatarUrl: profile.avatar_url,
      role: profile.role,
    },
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    },
  };
}

export async function logoutUser(accessToken, userId = null) {
  const userClient = createSupabaseUserClient(accessToken);
  await userClient.auth.signOut();
  if (userId) {
    const admin = requireSupabaseAdmin();
    await admin.from('profiles').update({ is_logged_in: false }).eq('id', userId);
  }
  return { loggedOut: true };
}

export async function requestPasswordReset({ email, redirectTo }) {
  const supabase = requireSupabasePublic();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectTo || `${env.FRONTEND_URL}/reset-password`,
  });

  if (error) {
    throw new AppError(error.message, 400, 'PASSWORD_RESET_FAILED');
  }

  return { sent: true };
}

export async function resetUserPassword({ accessToken, password }) {
  const userClient = createSupabaseUserClient(accessToken);
  const { error } = await userClient.auth.updateUser({ password });
  if (error) {
    throw new AppError(error.message, 400, 'PASSWORD_UPDATE_FAILED');
  }
  return { updated: true };
}

export async function updateUserProfile(userId, updates) {
  const admin = requireSupabaseAdmin();
  const payload = {};
  if (updates.fullName !== undefined) payload.full_name = updates.fullName;
  if (updates.phone !== undefined) payload.phone = updates.phone;
  if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

  const { data, error } = await admin
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, email, full_name, phone, avatar_url, role')
    .single();

  if (error) {
    throw new AppError(error.message, 400, 'PROFILE_UPDATE_FAILED');
  }

  return {
    id: data.id,
    email: data.email?.endsWith('@phone.bookstore.local') ? null : data.email,
    fullName: data.full_name,
    phone: data.phone,
    avatarUrl: data.avatar_url,
    role: data.role,
  };
}
