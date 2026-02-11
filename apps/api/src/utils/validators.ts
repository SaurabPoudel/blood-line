/**
 * Zod validation schemas for all API request bodies.
 * Provides type-safe request validation at the controller layer.
 */

import { z } from 'zod';

// ─── Blood group enum values ────────────────────────────────────────────────

const bloodGroupValues = [
    'A_POS', 'A_NEG', 'B_POS', 'B_NEG',
    'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG',
] as const;

// ─── User Schemas ───────────────────────────────────────────────────────────

export const userRegisterSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(7, 'Phone must be at least 7 characters'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    bloodGroup: z.enum(bloodGroupValues, {
        errorMap: () => ({ message: 'Invalid blood group. Use: A_POS, A_NEG, B_POS, B_NEG, AB_POS, AB_NEG, O_POS, O_NEG' }),
    }),
    nin: z.string().min(1, 'NIN is required'),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    pushToken: z.string().optional(),
});

export const userLoginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

export const userLocationSchema = z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    pushToken: z.string().optional(),
});

// ─── Hospital Schemas ───────────────────────────────────────────────────────

export const hospitalRegisterSchema = z.object({
    name: z.string().min(2, 'Hospital name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(7, 'Phone must be at least 7 characters'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
});

export const hospitalLoginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

// ─── Blood Request Schemas ──────────────────────────────────────────────────

export const bloodRequestCreateSchema = z.object({
    bloodGroup: z.enum(bloodGroupValues, {
        errorMap: () => ({ message: 'Invalid blood group' }),
    }),
    radiusKm: z.number().min(1).max(100).default(10),
});

export const bloodRequestCloseSchema = z.object({
    id: z.string().uuid('Invalid request ID'),
});

// ─── Response Schemas ───────────────────────────────────────────────────────

export const responseActionSchema = z.object({
    bloodRequestId: z.string().uuid('Invalid blood request ID'),
});

// ─── Type exports ───────────────────────────────────────────────────────────

export type UserRegisterInput = z.infer<typeof userRegisterSchema>;
export type UserLoginInput = z.infer<typeof userLoginSchema>;
export type UserLocationInput = z.infer<typeof userLocationSchema>;
export type HospitalRegisterInput = z.infer<typeof hospitalRegisterSchema>;
export type HospitalLoginInput = z.infer<typeof hospitalLoginSchema>;
export type BloodRequestCreateInput = z.infer<typeof bloodRequestCreateSchema>;
export type ResponseActionInput = z.infer<typeof responseActionSchema>;
