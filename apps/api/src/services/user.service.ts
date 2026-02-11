/**
 * User Service – handles user registration, login, and profile updates.
 */

import bcrypt from 'bcrypt';
import { prismaClient, BloodGroup } from '@db';
import { issueUserToken } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import type { UserRegisterInput, UserLoginInput, UserLocationInput } from '../utils/validators';

const SALT_ROUNDS = 10;

/**
 * Register a new user account.
 * Hashes the password and creates the user in the database.
 */
export async function registerUser(input: UserRegisterInput) {
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    const user = await prismaClient.user.create({
        data: {
            name: input.name,
            email: input.email,
            phone: input.phone,
            bloodGroup: input.bloodGroup as BloodGroup,
            nin: input.nin,
            passwordHash,
            latitude: input.latitude,
            longitude: input.longitude,
            pushToken: input.pushToken,
        },
    });

    const token = issueUserToken(user.id);

    return {
        user: { ...user, passwordHash: undefined },
        token,
    };
}

/**
 * Authenticate a user by email + password and return a JWT.
 */
export async function loginUser(input: UserLoginInput) {
    const user = await prismaClient.user.findUnique({
        where: { email: input.email },
    });

    if (!user) {
        throw new AppError('Invalid email or password', 401);
    }

    const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordValid) {
        throw new AppError('Invalid email or password', 401);
    }

    const token = issueUserToken(user.id);

    return {
        user: { ...user, passwordHash: undefined },
        token,
    };
}

/**
 * Update user's location and optionally their push token.
 */
export async function updateUserLocation(userId: string, input: UserLocationInput) {
    const user = await prismaClient.user.update({
        where: { id: userId },
        data: {
            latitude: input.latitude,
            longitude: input.longitude,
            ...(input.pushToken && { pushToken: input.pushToken }),
        },
    });

    return { ...user, passwordHash: undefined };
}

/**
 * Get user by ID (without password hash).
 */
export async function getUserById(userId: string) {
    const user = await prismaClient.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User not found', 404);
    return { ...user, passwordHash: undefined };
}
