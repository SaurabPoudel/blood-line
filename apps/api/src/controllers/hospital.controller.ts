/**
 * Hospital Controller – handles HTTP request/response for hospital endpoints.
 */

import type { Request, Response, NextFunction } from 'express';
import { hospitalRegisterSchema, hospitalLoginSchema } from '../utils/validators';
import * as hospitalService from '../services/hospital.service';

/** POST /api/hospitals/register */
export async function register(req: Request, res: Response, next: NextFunction) {
    try {
        const input = hospitalRegisterSchema.parse(req.body);
        const result = await hospitalService.registerHospital(input);
        res.status(201).json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

/** POST /api/hospitals/login */
export async function login(req: Request, res: Response, next: NextFunction) {
    try {
        const input = hospitalLoginSchema.parse(req.body);
        const result = await hospitalService.loginHospital(input);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}
