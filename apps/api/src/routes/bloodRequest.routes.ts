/**
 * Blood Request Routes
 *
 * POST /api/blood-requests/create    – Create a blood request (hospital only)
 * POST /api/blood-requests/close/:id – Close a blood request (hospital only)
 */

import { Router } from 'express';
import * as bloodRequestController from '../controllers/bloodRequest.controller';
import { protectHospital } from '../middlewares/auth';

const router = Router();

router.post('/create', protectHospital, bloodRequestController.create);
router.post('/close/:id', protectHospital, bloodRequestController.close);

export default router;
