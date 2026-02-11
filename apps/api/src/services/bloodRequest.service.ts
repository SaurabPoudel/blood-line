/**
 * Blood Request Service – Core business logic.
 *
 * Handles the complete intelligent donor selection pipeline:
 * 1. Fetch eligible donors by blood group, feasibility, and donation gap
 * 2. Calculate geographic distance via Haversine
 * 3. Build ML feature vectors
 * 4. Get acceptance probabilities from ML microservice
 * 5. Rank and select top donors
 * 6. Send push notifications to selected donors
 * 7. Persist the blood request
 *
 * Also handles donor accept/reject responses and request closure.
 */

import { prismaClient, BloodGroup, RequestStatus } from '@db';
import { distanceKm } from './geo.service';
import { predictDonorProbabilities, type DonorFeature } from './ml.service';
import { sendPush } from './notification.service';
import { config } from '../config/env';
import { AppError } from '../middlewares/errorHandler';

// ─── Types ──────────────────────────────────────────────────────────────────

interface CreateBloodRequestInput {
    hospitalId: string;
    bloodGroup: BloodGroup;
    radiusKm: number;
}

/** Donor candidate with calculated features and ML score */
interface ScoredDonor {
    userId: string;
    pushToken: string | null;
    features: DonorFeature;
    probability: number;
}

// ─── Create Blood Request (THE MAIN FLOW) ───────────────────────────────────

/**
 * Creates a blood request and triggers the intelligent donor notification pipeline.
 *
 * Flow:
 * 1. Validate hospital exists and has coordinates
 * 2. Fetch eligible donors (blood group + feasibility + 90-day gap)
 * 3. Filter by geographic radius using Haversine formula
 * 4. Build ML feature vectors for each eligible donor
 * 5. Send features to ML service for probability prediction
 * 6. Sort by probability descending, select top N
 * 7. Send push notifications to selected donors
 * 8. Persist the blood request in the database
 */
export async function createBloodRequest(input: CreateBloodRequestInput) {
    // 1. Validate hospital
    const hospital = await prismaClient.hospital.findUnique({
        where: { id: input.hospitalId },
    });

    if (!hospital) {
        throw new AppError('Hospital not found', 404);
    }

    if (!hospital.latitude || !hospital.longitude) {
        throw new AppError('Hospital location is required to create a blood request', 400);
    }

    // 2. Fetch eligible donors
    const minDonationDate = new Date();
    minDonationDate.setDate(minDonationDate.getDate() - config.minDonationGapDays);

    const eligibleDonors = await prismaClient.user.findMany({
        where: {
            bloodGroup: input.bloodGroup,
            isFeasibleToGiveBlood: true,
            OR: [
                { lastDonationDate: null },                // Never donated
                { lastDonationDate: { lte: minDonationDate } }, // Donated >= 90 days ago
            ],
            latitude: { not: null },
            longitude: { not: null },
        },
    });

    // 3. Calculate distances and filter by radius
    const now = new Date();
    const requestHour = now.getHours();
    const requestDayOfWeek = now.getDay(); // 0=Sunday, 6=Saturday

    const donorsWithDistance = eligibleDonors
        .map((donor) => {
            const distance = distanceKm(
                hospital.latitude!,
                hospital.longitude!,
                donor.latitude!,
                donor.longitude!
            );
            return { donor, distance };
        })
        .filter(({ distance }) => distance <= input.radiusKm);

    // 4. Build ML feature vectors
    const features: DonorFeature[] = donorsWithDistance.map(({ donor, distance }) => {
        const daysSinceLastDonation = donor.lastDonationDate
            ? Math.floor((now.getTime() - donor.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24))
            : 365; // Default for never-donated users

        const acceptanceRate =
            donor.totalRequestsReceived > 0
                ? donor.totalRequestsAccepted / donor.totalRequestsReceived
                : 0.5; // Default for new users (neutral prior)

        return {
            distanceKm: Math.round(distance * 100) / 100,
            daysSinceLastDonation,
            acceptanceRate: Math.round(acceptanceRate * 100) / 100,
            requestHour,
            requestDayOfWeek,
        };
    });

    // 5. Get ML predictions
    let predictions = features.length > 0
        ? await predictDonorProbabilities(features)
        : [];

    // 6. Combine and sort by probability descending
    const scoredDonors: ScoredDonor[] = donorsWithDistance.map(({ donor }, index) => ({
        userId: donor.id,
        pushToken: donor.pushToken,
        features: features[index]!,
        probability: predictions[index]?.probability ?? 0,
    }));

    scoredDonors.sort((a, b) => b.probability - a.probability);

    // 7. Select top N donors
    const selectedDonors = scoredDonors.slice(0, config.maxDonorsToNotify);

    // 8. Create the blood request in the database
    const bloodRequest = await prismaClient.bloodRequest.create({
        data: {
            hospitalId: input.hospitalId,
            bloodGroup: input.bloodGroup,
            radiusKm: input.radiusKm,
        },
    });

    // 9. Send push notifications ONLY to selected donors
    const notificationPromises = selectedDonors
        .filter((d) => d.pushToken)
        .map((donor) =>
            sendPush(
                donor.pushToken!,
                '🩸 Blood Donation Request',
                `A hospital nearby needs ${formatBloodGroup(input.bloodGroup)} blood. You are ${donor.features.distanceKm.toFixed(1)}km away. Can you help?`,
                {
                    bloodRequestId: bloodRequest.id,
                    bloodGroup: input.bloodGroup,
                }
            )
        );

    await Promise.allSettled(notificationPromises);

    return {
        bloodRequest,
        totalEligible: eligibleDonors.length,
        withinRadius: donorsWithDistance.length,
        notified: selectedDonors.length,
        topDonors: selectedDonors.map((d) => ({
            userId: d.userId,
            probability: d.probability,
            distanceKm: d.features.distanceKm,
        })),
    };
}

// ─── Accept Blood Request ───────────────────────────────────────────────────

/**
 * When a donor ACCEPTS a blood request:
 * 1. Create a BloodRequestResponse with status ACCEPTED
 * 2. Save a DonorHistory row with accepted=true
 * 3. Increment totalRequestsReceived and totalRequestsAccepted
 * 4. Notify hospital with donor contact info
 */
export async function acceptBloodRequest(userId: string, bloodRequestId: string) {
    // Validate the blood request exists and is OPEN
    const bloodRequest = await prismaClient.bloodRequest.findUnique({
        where: { id: bloodRequestId },
        include: { hospital: true },
    });

    if (!bloodRequest) {
        throw new AppError('Blood request not found', 404);
    }

    if (bloodRequest.status !== 'OPEN') {
        throw new AppError('This blood request is no longer open', 400);
    }

    // Check for existing response
    const existingResponse = await prismaClient.bloodRequestResponse.findUnique({
        where: { bloodRequestId_userId: { bloodRequestId, userId } },
    });

    if (existingResponse) {
        throw new AppError('You have already responded to this request', 400);
    }

    // Get the donor's details
    const user = await prismaClient.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User not found', 404);

    // Calculate distance for donor history
    const distance = (user.latitude && user.longitude && bloodRequest.hospital.latitude && bloodRequest.hospital.longitude)
        ? distanceKm(bloodRequest.hospital.latitude, bloodRequest.hospital.longitude, user.latitude, user.longitude)
        : 0;

    const now = new Date();
    const daysSinceLastDonation = user.lastDonationDate
        ? Math.floor((now.getTime() - user.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24))
        : 365;

    // Use a transaction to ensure data consistency
    const result = await prismaClient.$transaction(async (tx) => {
        // 1. Create response
        const response = await tx.bloodRequestResponse.create({
            data: {
                bloodRequestId,
                userId,
                status: 'ACCEPTED',
            },
        });

        // 2. Save donor history
        await tx.donorHistory.create({
            data: {
                userId,
                distanceKm: Math.round(distance * 100) / 100,
                daysSinceLastDonation,
                requestHour: now.getHours(),
                requestDayOfWeek: now.getDay(),
                accepted: true,
            },
        });

        // 3. Increment counters
        await tx.user.update({
            where: { id: userId },
            data: {
                totalRequestsReceived: { increment: 1 },
                totalRequestsAccepted: { increment: 1 },
            },
        });

        return response;
    });

    // 4. Notify hospital (mock – log contact info)
    console.log(`🏥 [HOSPITAL NOTIFICATION] Donor accepted!`);
    console.log(`   Hospital: ${bloodRequest.hospital.name}`);
    console.log(`   Donor: ${user.name} | Phone: ${user.phone} | Email: ${user.email}`);

    return {
        response: result,
        message: 'Thank you for accepting the blood donation request!',
    };
}

// ─── Reject Blood Request ───────────────────────────────────────────────────

/**
 * When a donor REJECTS a blood request:
 * 1. Create a BloodRequestResponse with status REJECTED
 * 2. Save a DonorHistory row with accepted=false
 * 3. Increment totalRequestsReceived (but NOT totalRequestsAccepted)
 */
export async function rejectBloodRequest(userId: string, bloodRequestId: string) {
    const bloodRequest = await prismaClient.bloodRequest.findUnique({
        where: { id: bloodRequestId },
        include: { hospital: true },
    });

    if (!bloodRequest) {
        throw new AppError('Blood request not found', 404);
    }

    if (bloodRequest.status !== 'OPEN') {
        throw new AppError('This blood request is no longer open', 400);
    }

    // Check for existing response
    const existingResponse = await prismaClient.bloodRequestResponse.findUnique({
        where: { bloodRequestId_userId: { bloodRequestId, userId } },
    });

    if (existingResponse) {
        throw new AppError('You have already responded to this request', 400);
    }

    const user = await prismaClient.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User not found', 404);

    const distance = (user.latitude && user.longitude && bloodRequest.hospital.latitude && bloodRequest.hospital.longitude)
        ? distanceKm(bloodRequest.hospital.latitude, bloodRequest.hospital.longitude, user.latitude, user.longitude)
        : 0;

    const now = new Date();
    const daysSinceLastDonation = user.lastDonationDate
        ? Math.floor((now.getTime() - user.lastDonationDate.getTime()) / (1000 * 60 * 60 * 24))
        : 365;

    const result = await prismaClient.$transaction(async (tx) => {
        // 1. Create response
        const response = await tx.bloodRequestResponse.create({
            data: {
                bloodRequestId,
                userId,
                status: 'REJECTED',
            },
        });

        // 2. Save donor history
        await tx.donorHistory.create({
            data: {
                userId,
                distanceKm: Math.round(distance * 100) / 100,
                daysSinceLastDonation,
                requestHour: now.getHours(),
                requestDayOfWeek: now.getDay(),
                accepted: false,
            },
        });

        // 3. Increment only totalRequestsReceived
        await tx.user.update({
            where: { id: userId },
            data: {
                totalRequestsReceived: { increment: 1 },
            },
        });

        return response;
    });

    return {
        response: result,
        message: 'Response recorded. Thank you for letting us know.',
    };
}

// ─── Close Blood Request ────────────────────────────────────────────────────

/**
 * Hospital closes a blood request (marks it as CLOSED).
 */
export async function closeBloodRequest(hospitalId: string, bloodRequestId: string) {
    const bloodRequest = await prismaClient.bloodRequest.findUnique({
        where: { id: bloodRequestId },
    });

    if (!bloodRequest) {
        throw new AppError('Blood request not found', 404);
    }

    if (bloodRequest.hospitalId !== hospitalId) {
        throw new AppError('You are not authorized to close this request', 403);
    }

    if (bloodRequest.status === 'CLOSED') {
        throw new AppError('This request is already closed', 400);
    }

    const updated = await prismaClient.bloodRequest.update({
        where: { id: bloodRequestId },
        data: { status: 'CLOSED' },
    });

    return { bloodRequest: updated };
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Format blood group enum to human-readable string */
function formatBloodGroup(bg: BloodGroup): string {
    const map: Record<string, string> = {
        A_POS: 'A+', A_NEG: 'A-',
        B_POS: 'B+', B_NEG: 'B-',
        AB_POS: 'AB+', AB_NEG: 'AB-',
        O_POS: 'O+', O_NEG: 'O-',
    };
    return map[bg] || bg;
}
