/**
 * User Routes
 *
 * POST /api/users/register   – Register a new user
 * POST /api/users/login      – Login and get JWT
 * POST /api/users/location   – Update location (protected)
 * GET  /api/users/me          – Get current user profile (protected)
 */

import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { protectUser } from '../middlewares/auth';

const router = Router();

router.post('/register', userController.register);
router.post('/login', userController.login);
router.post('/location', protectUser, userController.updateLocation);
router.get('/me', protectUser, userController.getMe);

export default router;
