import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    console.warn("⚠️ DATABASE_URL is not set in environment variables");
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);

export const prismaClient = new PrismaClient({
    adapter,
    log: ['warn', 'error'],
    errorFormat: 'pretty',
});

// Re-export types and enums for consumer convenience
export type { PrismaClient } from "../generated/prisma/client";
export { BloodGroup, RequestStatus, ResponseStatus } from "../generated/prisma/enums";