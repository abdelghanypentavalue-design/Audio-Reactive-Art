import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import { getSupabaseAdmin } from '../../lib/supabase.js';
import { AppError } from '../../middleware/errorHandler.js';
import type { AuthPayload } from '../../middleware/auth.js';

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ token: string; admin: { id: string; email: string; name: string; role: string } }> {
  if (!config.isSupabaseConfigured) {
    if (email === config.admin.email && password === config.admin.password) {
      const payload: AuthPayload = {
        adminId: 'local-admin',
        email: config.admin.email,
        role: 'super_admin',
      };
      const token = jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
      });
      return {
        token,
        admin: {
          id: 'local-admin',
          email: config.admin.email,
          name: 'Admin',
          role: 'super_admin',
        },
      };
    }
    throw new AppError(401, 'Invalid credentials');
  }

  const supabase = getSupabaseAdmin();
  const { data: admin, error } = await supabase
    .from('admin_users')
    .select('*')
    .eq('email', email.toLowerCase())
    .eq('is_active', true)
    .single();

  if (error || !admin) throw new AppError(401, 'Invalid credentials');

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) throw new AppError(401, 'Invalid credentials');

  await supabase
    .from('admin_users')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', admin.id);

  const payload: AuthPayload = {
    adminId: admin.id,
    email: admin.email,
    role: admin.role,
  };

  const token = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });

  return {
    token,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
  };
}

export async function seedAdminUser(): Promise<void> {
  if (!config.isSupabaseConfigured) {
    console.log('[Seed] Supabase not configured - using local admin credentials');
    return;
  }

  const supabase = getSupabaseAdmin();
  const hash = await bcrypt.hash(config.admin.password, 12);

  const { error } = await supabase.from('admin_users').upsert(
    {
      email: config.admin.email.toLowerCase(),
      password_hash: hash,
      name: 'Abdelghany Admin',
      role: 'super_admin',
      is_active: true,
    },
    { onConflict: 'email' }
  );

  if (error) {
    console.error('[Seed] Failed to seed admin:', error.message);
  } else {
    console.log(`[Seed] Admin user ready: ${config.admin.email}`);
  }
}
