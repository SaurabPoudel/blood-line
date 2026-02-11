/**
 * ML Service Client.
 * Sends donor feature vectors to the Python FastAPI ML microservice
 * and returns acceptance probability scores.
 */

import { config } from '../config/env';

/** Feature vector for a single donor prediction */
export interface DonorFeature {
    distanceKm: number;
    daysSinceLastDonation: number;
    acceptanceRate: number;
    requestHour: number;
    requestDayOfWeek: number;
}

/** ML prediction result for a single donor */
export interface PredictionResult {
    probability: number;
}

/**
 * Send batch donor features to the ML microservice for prediction.
 * Falls back to a simple heuristic score if the ML service is unavailable.
 *
 * @param features - Array of donor feature vectors
 * @returns Array of probability scores (0–1), same order as input
 */
export async function predictDonorProbabilities(
    features: DonorFeature[]
): Promise<PredictionResult[]> {
    try {
        const response = await fetch(`${config.mlServiceUrl}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(features),
        });

        if (!response.ok) {
            console.warn(`ML service returned ${response.status}, falling back to heuristic scoring`);
            return fallbackScoring(features);
        }

        const predictions = await response.json() as PredictionResult[];
        return predictions;
    } catch (error) {
        console.warn('ML service unreachable, using fallback heuristic scoring:', error);
        return fallbackScoring(features);
    }
}

/**
 * Fallback heuristic scoring when the ML service is unavailable.
 * Uses a simple weighted formula to approximate donor acceptance likelihood.
 *
 * Factors:
 * - Closer distance → higher score
 * - Higher acceptance rate → higher score
 * - More days since last donation → higher score
 */
function fallbackScoring(features: DonorFeature[]): PredictionResult[] {
    return features.map((f) => {
        // Normalize distance: closer = better (max 50km considered)
        const distanceScore = Math.max(0, 1 - f.distanceKm / 50);

        // Acceptance rate directly as a score (0–1)
        const acceptanceScore = f.acceptanceRate;

        // Days since donation: more = better (normalize against 365 days)
        const donationScore = Math.min(1, f.daysSinceLastDonation / 365);

        // Weighted combination
        const probability = 0.4 * distanceScore + 0.35 * acceptanceScore + 0.25 * donationScore;

        return { probability: Math.round(probability * 100) / 100 };
    });
}
