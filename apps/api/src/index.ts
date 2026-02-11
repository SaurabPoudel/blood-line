/**
 * Main Entry Point - Blood Donation Alert System API
 */

import "dotenv/config";
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './config/swagger';
import { config } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import passport from './middlewares/auth';

// Import Routes
import userRoutes from './routes/user.routes';
import hospitalRoutes from './routes/hospital.routes';
import bloodRequestRoutes from './routes/bloodRequest.routes';
import responseRoutes from './routes/response.routes';

const app = express();

// ─── Middlewares ─────────────────────────────────────────────────────────────

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: config.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Compression for performance
app.use(compression());

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Passport initialization
app.use(passport.initialize());

// Rate limiting
const limiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please try again later.' },
});
app.use(limiter);

// ─── Health Check ───────────────────────────────────────────────────────────

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Swagger Documentation ──────────────────────────────────────────────────

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ─── API Routes ─────────────────────────────────────────────────────────────

app.use('/api/users', userRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/blood-requests', bloodRequestRoutes);
app.use('/api/responses', responseRoutes);

// ─── Error Handling ─────────────────────────────────────────────────────────

// 404 handler
app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Route not found' });
});

// Central error handler
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────────────────────

const server = app.listen(config.port, () => {
    console.log(`
  🚀 Blood Donation API is running!
  📡 Port: ${config.port}
  🌍 Environment: ${config.nodeEnv}
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});
