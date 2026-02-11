/**
 * Hospital Routes
 *
 * POST /api/hospitals/register  – Register a new hospital
 * POST /api/hospitals/login     – Login and get JWT
 */

import { Router } from 'express';
import * as hospitalController from '../controllers/hospital.controller';

const router = Router();

router.post('/register', hospitalController.register);
router.post('/login', hospitalController.login);

export default router;
