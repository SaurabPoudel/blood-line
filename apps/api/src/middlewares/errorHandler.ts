/**
 * Central error handling middleware.
 * Catches all errors and returns a consistent JSON response.
 */

import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

/** Custom application error with HTTP status code */
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

/** 
 * Express error-handling middleware.
 * Handles ZodError, AppError, and generic errors gracefully.
 */
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
    // Zod validation errors
    if (err instanceof ZodError) {
        res.status(400).json({
            success: false,
            error: 'Validation Error',
            details: err.errors.map((e: any) => ({
                field: e.path.join('.'),
                message: e.message,
            })),
        });
        return;
    }

    // Known application errors
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            error: err.message,
        });
        return;
    }

    // Prisma unique constraint violation
    if ((err as any).code === 'P2002') {
        const target = (err as any).meta?.target;
        res.status(409).json({
            success: false,
            error: `A record with this ${Array.isArray(target) ? target.join(', ') : 'value'} already exists`,
        });
        return;
    }

    // Unknown/unhandled errors
    console.error('Unhandled error:', err);
    res.status(500).json({
        success: false,
        error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    });
}
