import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Valid phone number is required.')
    .max(20, 'Phone number is too long.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  email: z.string().email('Valid email is required.').optional(),
});

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3, 'Phone number or email is required.').optional(),
    email: z.string().email('Valid email is required.').optional(),
    phone: z.string().trim().min(7).max(20).optional(),
    password: z.string().min(1, 'Password is required.'),
  })
  .refine((data) => Boolean(data.identifier || data.email || data.phone), {
    message: 'Phone number or email is required.',
    path: ['identifier'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email is required.'),
  redirectTo: z.string().url().optional(),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().min(7).max(20).nullable().optional(),
  avatarUrl: z.string().url().nullable().optional(),
});
