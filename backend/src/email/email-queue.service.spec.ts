import { describe, expect, it, vi } from 'vitest';
import { EmailQueueService } from './email-queue.service.js';

describe('EmailQueueService', () => {
  it('enqueues and drains email jobs through registered handler', async () => {
    const queue = new EmailQueueService();
    const sent: string[] = [];
    queue.registerHandler(async (job) => {
      sent.push(job.payload.to);
      return true;
    });

    await queue.enqueue('transactional_booking', {
      to: 'student@example.com',
      subject: 'Confirmed',
      html: '<p>Hi</p>',
    });

    await queue.drain();
    expect(sent).toEqual(['student@example.com']);
    const depth = await queue.getQueueDepth();
    expect(depth.queuedCount).toBe(0);
  });

  it('retries failed jobs up to 3 attempts before dropping', async () => {
    const queue = new EmailQueueService();
    const handler = vi.fn().mockResolvedValue(false);
    queue.registerHandler(handler);

    await queue.enqueue('promotional_campaign', {
      to: 'retry@example.com',
      subject: 'Offer',
      html: '<p>Offer</p>',
    });

    await queue.drain();
    expect(handler).toHaveBeenCalledTimes(3);
  });
});
