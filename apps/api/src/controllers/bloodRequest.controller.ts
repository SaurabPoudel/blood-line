/**
 * Blood Request Controller – handles HTTP request/response
 * for blood request creation, closure, and donor responses.
 */

import type { Request, Response, NextFunction } from 'express';
import { bloodRequestCreateSchema, responseActionSchema } from '../utils/validators';
import * as bloodRequestService from '../services/bloodRequest.service';
import { BloodGroup } from '@db';

/** POST /api/blood-requests/create (protected – hospital) */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const hospitalId = (req as any).user.id as string;
        const input = bloodRequestCreateSchema.parse(req.body);

        const result = await bloodRequestService.createBloodRequest({
            hospitalId,
            bloodGroup: input.bloodGroup as BloodGroup,
            radiusKm: input.radiusKm,
        });

        res.status(201).json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

/** POST /api/blood-requests/close/:id (protected – hospital) */
export async function close(req: Request, res: Response, next: NextFunction) {
    try {
        const hospitalId = (req as any).user.id as string;
        const bloodRequestId = req.params.id as string;

        const result = await bloodRequestService.closeBloodRequest(hospitalId, bloodRequestId);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

/** POST /api/responses/accept (protected – user) */
export async function accept(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = (req as any).user.id as string;
        const input = responseActionSchema.parse(req.body);

        const result = await bloodRequestService.acceptBloodRequest(userId, input.bloodRequestId);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}

/** POST /api/responses/reject (protected – user) */
export async function reject(req: Request, res: Response, next: NextFunction) {
    try {
        const userId = (req as any).user.id as string;
        const input = responseActionSchema.parse(req.body);

        const result = await bloodRequestService.rejectBloodRequest(userId, input.bloodRequestId);
        res.json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
}
