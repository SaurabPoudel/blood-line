/**
 * Centralized environment configuration.
 * All environment variable access is funneled through here.
 */

export const config = {
    /** Server port */
    port: parseInt(process.env.PORT || '3000', 10),

    /** JWT secret for token signing/verification */
    jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',

    /** JWT token expiry */
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

    /** ML microservice URL */
    mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',

    /** Minimum days between donations (safety threshold) */
    minDonationGapDays: parseInt(process.env.MIN_DONATION_GAP_DAYS || '90', 10),

    /** Maximum donors to notify per request */
    maxDonorsToNotify: parseInt(process.env.MAX_DONORS_TO_NOTIFY || '20', 10),

    /** CORS allowed origins */
    corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['*'],

    /** Rate limit window in minutes */
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 min

    /** Rate limit max requests */
    rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),

    /** Node environment */
    nodeEnv: process.env.NODE_ENV || 'development',
} as const;
