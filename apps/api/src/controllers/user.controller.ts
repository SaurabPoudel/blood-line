/**
 * User Controller – handles HTTP request/response for user endpoints.
 */

import type { Request, Response, NextFunction } from 'express';
import { userRegisterSchema, userLoginSchema, userLocationSchema } from '../utils/validators';
import * as userService from '../services/user.service';

/** POST /api/users/register */
export async function register(req: Request, res: Response, next: NextFunction) {
    try {
        const input = userRegisterSchema.parse(req.body);
        const result = await userService.registerUser(input);
        res.status(201).json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

/** POST /api/users/login */
export async function login(req: Request, res: Response, next: NextFunction) {
    try {
        const input = userLoginSchema.parse(req.body);
        const result = await userService.loginUser(input);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

/** POST /api/users/location (protected – user) */
export async function updateLocation(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = (req as any).user.id as string;
        const input = userLocationSchema.parse(req.body);
        const user = await userService.updateUserLocation(userId, input);
        res.json({ success: true, user });
    } catch (error) {
        next(error);
    }
}

/** GET /api/users/me (protected – user) */
export async function getMe(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = (req as any).user.id as string;
        const user = await userService.getUserById(userId);
        res.json({ success: true, user });
    } catch (error) {
        next(error);
    }
}
