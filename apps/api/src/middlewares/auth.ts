/**
 * Passport.js configuration for JWT authentication.
 * Supports both User and Hospital authentication strategies.
 */

import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { prismaClient } from '@db';

// ─── JWT Strategy for Users ─────────────────────────────────────────────────

passport.use(
    'jwt-user',
    new JwtStrategy(
        {
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: config.jwtSecret,
        },
        async (payload, done) => {
            try {
                if (payload.role !== 'user') return done(null, false);
                const user = await prismaClient.user.findUnique({ where: { id: payload.id } });
                if (!user) return done(null, false);
                return done(null, { ...user, role: 'user' as const });
            } catch (err) {
                return done(err, false);
            }
        }
    )
);

// ─── JWT Strategy for Hospitals ─────────────────────────────────────────────

passport.use(
    'jwt-hospital',
    new JwtStrategy(
        {
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: config.jwtSecret,
        },
        async (payload, done) => {
            try {
                if (payload.role !== 'hospital') return done(null, false);
                const hospital = await prismaClient.hospital.findUnique({ where: { id: payload.id } });
                if (!hospital) return done(null, false);
                return done(null, { ...hospital, role: 'hospital' as const });
            } catch (err) {
                return done(err, false);
            }
        }
    )
);

// ─── Token Issuance ─────────────────────────────────────────────────────────

/** Issue a signed JWT token for a user */
export function issueUserToken(userId: string): string {
    return jwt.sign({ id: userId, role: 'user' }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn as any,
    });
}

/** Issue a signed JWT token for a hospital */
export function issueHospitalToken(hospitalId: string): string {
    return jwt.sign({ id: hospitalId, role: 'hospital' }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn as any,
    });
}

// ─── Protect Middleware ─────────────────────────────────────────────────────

import type { Request, Response, NextFunction } from 'express';

/** Middleware that requires a valid User JWT token */
export function protectUser(req: Request, res: Response, next: NextFunction): void {
    passport.authenticate('jwt-user', { session: false }, (err: any, user: any) => {
        if (err) return next(err);
        if (!user) {
            res.status(401).json({ success: false, error: 'Unauthorized – valid user token required' });
            return;
        }
        (req as any).user = user;
        next();
    })(req, res, next);
}

/** Middleware that requires a valid Hospital JWT token */
export function protectHospital(req: Request, res: Response, next: NextFunction): void {
    passport.authenticate('jwt-hospital', { session: false }, (err: any, hospital: any) => {
        if (err) return next(err);
        if (!hospital) {
            res.status(401).json({ success: false, error: 'Unauthorized – valid hospital token required' });
            return;
        }
        (req as any).user = hospital;
        next();
    })(req, res, next);
}

export default passport;
