/**
 * Hospital Service – handles hospital registration and authentication.
 */

import bcrypt from 'bcrypt';
import { prismaClient } from '@db';
import { issueHospitalToken } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import type { HospitalRegisterInput, HospitalLoginInput } from '../utils/validators';

const SALT_ROUNDS = 10;

/**
 * Register a new hospital account.
 */
export async function registerHospital(input: HospitalRegisterInput) {
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    const hospital = await prismaClient.hospital.create({
        data: {
            name: input.name,
            email: input.email,
            phone: input.phone,
            passwordHash,
            latitude: input.latitude,
            longitude: input.longitude,
        },
    });

    const token = issueHospitalToken(hospital.id);

    return {
        hospital: { ...hospital, passwordHash: undefined },
        token,
    };
}

/**
 * Authenticate a hospital by email + password and return a JWT.
 */
export async function loginHospital(input: HospitalLoginInput) {
    const hospital = await prismaClient.hospital.findUnique({
        where: { email: input.email },
    });

    if (!hospital) {
        throw new AppError('Invalid email or password', 401);
    }

    const passwordValid = await bcrypt.compare(input.password, hospital.passwordHash);
    if (!passwordValid) {
        throw new AppError('Invalid email or password', 401);
    }

    const token = issueHospitalToken(hospital.id);

    return {
        hospital: { ...hospital, passwordHash: undefined },
        token,
    };
}

/**
 * Get hospital by ID (without password hash).
 */
export async function getHospitalById(hospitalId: string) {
    const hospital = await prismaClient.hospital.findUnique({ where: { id: hospitalId } });
    if (!hospital) throw new AppError('Hospital not found', 404);
    return { ...hospital, passwordHash: undefined };
}
