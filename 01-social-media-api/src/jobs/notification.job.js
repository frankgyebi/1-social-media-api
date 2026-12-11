/**
 * Background notification job helper.
 *
 * In production this would be backed by a queue (BullMQ + Redis).
 * For this project we provide a simple async dispatcher that keeps
 * the interface explicit and easy to swap.
 *
 * Author: Frank Gyebi
 */
import { logger } from '../config/logger.js';
import { createNotification } from '../modules/notifications/notifications.service.js';

/**
 * Enqueue a notification for async delivery.
 * Falls back to inline execution if no queue is configured.
 */
export async function enqueueNotification(payload) {
  // Swap point: push to BullMQ queue instead of setImmediate.
  setImmediate(async () => {
    try {
      await createNotification(payload);
    } catch (err) {
      logger.error({ err: err.message, payload }, 'Failed to process notification job');
    }
  });
}
