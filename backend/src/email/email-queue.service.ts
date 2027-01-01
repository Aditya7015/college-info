import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

export interface EmailQueueJob {
  id: string;
  type: 'transactional_booking' | 'promotional_campaign' | 'welcome_email';
  payload: {
    to: string;
    toName?: string;
    subject: string;
    html: string;
    text?: string;
  };
  attempts: number;
  createdAt: number;
}

const EMAIL_QUEUE_KEY = 'email:queue:outgoing';
const MAX_ATTEMPTS = 3;
const SEND_PACE_MS = 150;

@Injectable()
export class EmailQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailQueueService.name);
  private redis: Redis | null = null;
  private readonly memoryQueue: EmailQueueJob[] = [];
  private handler: ((job: EmailQueueJob) => Promise<boolean>) | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private processing = false;

  onModuleInit() {
    const redisUrl = process.env.REDIS_URL?.trim();
    if (redisUrl) {
      try {
        this.redis = new Redis(redisUrl, {
          maxRetriesPerRequest: 2,
          enableReadyCheck: false,
          lazyConnect: true,
        });
        this.redis.on('error', (err: Error) => {
          this.logger.warn(`Email queue Redis error: ${err.message}`);
        });
      } catch (err) {
        this.logger.warn(
          `Email queue Redis init failed, using in-memory queue: ${err instanceof Error ? err.message : String(err)}`,
        );
        this.redis = null;
      }
    }

    this.timer = setInterval(() => {
      void this.drain();
    }, 2000);
  }

  async onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.redis) {
      await this.redis.quit().catch(() => {});
      this.redis = null;
    }
  }

  registerHandler(fn: (job: EmailQueueJob) => Promise<boolean>) {
    this.handler = fn;
  }

  async getQueueDepth(): Promise<{ queuedCount: number; backend: 'redis' | 'memory' }> {
    if (this.redis) {
      try {
        const len = await this.redis.llen(EMAIL_QUEUE_KEY);
        return { queuedCount: len + this.memoryQueue.length, backend: 'redis' };
      } catch {
        // fallback to memory count
      }
    }
    return { queuedCount: this.memoryQueue.length, backend: 'memory' };
  }

  async enqueue(
    type: EmailQueueJob['type'],
    payload: EmailQueueJob['payload'],
  ): Promise<void> {
    const job: EmailQueueJob = {
      id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      payload,
      attempts: 0,
      createdAt: Date.now(),
    };

    if (this.redis) {
      try {
        await this.redis.lpush(EMAIL_QUEUE_KEY, JSON.stringify(job));
        setImmediate(() => {
          void this.drain();
        });
        return;
      } catch (err) {
        this.logger.warn(
          `Redis email enqueue failed, falling back to memory: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    this.memoryQueue.push(job);
    setImmediate(() => {
      void this.drain();
    });
  }

  private async popJob(): Promise<EmailQueueJob | null> {
    if (this.redis) {
      try {
        const raw = await this.redis.rpop(EMAIL_QUEUE_KEY);
        if (raw) {
          return JSON.parse(raw) as EmailQueueJob;
        }
      } catch {
        // fallback to memory queue
      }
    }
    return this.memoryQueue.shift() ?? null;
  }

  private async requeue(job: EmailQueueJob): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.lpush(EMAIL_QUEUE_KEY, JSON.stringify(job));
        return;
      } catch {
        // fallback to memory queue
      }
    }
    this.memoryQueue.push(job);
  }

  async drain(): Promise<void> {
    if (this.processing || !this.handler) return;
    this.processing = true;
    try {
      while (true) {
        const job = await this.popJob();
        if (!job) break;

        let ok = false;
        try {
          ok = await this.handler(job);
        } catch (err) {
          this.logger.warn(
            `Email queue job ${job.id} threw: ${err instanceof Error ? err.message : String(err)}`,
          );
        }

        if (!ok) {
          job.attempts += 1;
          if (job.attempts < MAX_ATTEMPTS) {
            await this.requeue(job);
          } else {
            this.logger.error(
              `Email queue job ${job.id} to ${job.payload.to} dropped after ${MAX_ATTEMPTS} attempts`,
            );
          }
        }

        await new Promise((r) => setTimeout(r, SEND_PACE_MS));
      }
    } finally {
      this.processing = false;
    }
  }
}
