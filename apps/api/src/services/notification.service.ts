/**
 * Push Notification Service.
 * Sends push notifications to donors' devices.
 *
 * Currently mocked – replace the implementation with your
 * preferred push service (FCM, APNs, Expo, etc.)
 */

/** Notification payload */
export interface PushPayload {
    token: string;
    title: string;
    body: string;
    data?: Record<string, string>;
}

/**
 * Send a push notification to a single device.
 * In production, integrate with Firebase Cloud Messaging or similar.
 *
 * @param token - Device push token
 * @param title - Notification title
 * @param body  - Notification body text
 * @param data  - Optional key-value data payload
 */
export async function sendPush(
    token: string,
    title: string,
    body: string,
    data?: Record<string, string>
): Promise<void> {
    // ─── MOCK IMPLEMENTATION ────────────────────────────────────────────────
    console.log(`📲 [PUSH NOTIFICATION]`);
    console.log(`   Token: ${token.substring(0, 20)}...`);
    console.log(`   Title: ${title}`);
    console.log(`   Body:  ${body}`);
    if (data) console.log(`   Data:  ${JSON.stringify(data)}`);
    console.log('');

    // In production, replace with:
    // await admin.messaging().send({ token, notification: { title, body }, data });
}

/**
 * Send push notifications to multiple devices in parallel.
 *
 * @param notifications - Array of push notification payloads
 */
export async function sendPushBatch(notifications: PushPayload[]): Promise<void> {
    const results = await Promise.allSettled(
        notifications.map((n) => sendPush(n.token, n.title, n.body, n.data))
    );

    const failed = results.filter((r) => r.status === 'rejected');
    if (failed.length > 0) {
        console.warn(`⚠️  ${failed.length}/${notifications.length} push notifications failed`);
    }
}
