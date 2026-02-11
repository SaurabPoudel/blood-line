/**
 * Donor Response Routes
 *
 * POST /api/responses/accept  – Donor accepts a blood request (user only)
 * POST /api/responses/reject  – Donor rejects a blood request (user only)
 */

import { Router } from 'express';
import * as bloodRequestController from '../controllers/bloodRequest.controller';
import { protectUser } from '../middlewares/auth';

const router = Router();

router.post('/accept', protectUser, bloodRequestController.accept);
router.post('/reject', protectUser, bloodRequestController.reject);

export default router;
