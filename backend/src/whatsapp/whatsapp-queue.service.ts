import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

export interface WhatsappQueueJob {
  id: string;
  type: 'enrollment_welcome';
  payload: unknown;
  attempts: number;
  createdAt: number;
}

const QUEUE_KEY = 'wa:queue:outgoing';
const MAX_ATTEMPTS = 3;

@Injectable()
export class WhatsappQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WhatsappQueueService.name);
  private redis: Redis | null = null;
  private readonly memoryQueue: WhatsappQueueJob[] = [];
  private handler: ((job: WhatsappQueueJob) => Promise<boolean>) | null = null;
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
          this.logger.warn(`Queue Redis error: ${err.message}`);
        });
      } catch (err) {
        this.logger.warn(
          `Queue Redis init failed, using in-memory queue: ${err instanceof Error ? err.message : String(err)}`,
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

  registerHandler(fn: (job: WhatsappQueueJob) => Promise<boolean>) {
    this.handler = fn;
  }

  async enqueue(type: WhatsappQueueJob['type'], payload: unknown): Promise<void> {
    const job: WhatsappQueueJob = {
      id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      payload,
      attempts: 0,
      createdAt: Date.now(),
    };

    if (this.redis) {
      try {
        await this.redis.lpush(QUEUE_KEY, JSON.stringify(job));
        setImmediate(() => {
          void this.drain();
        });
        return;
      } catch (err) {
        this.logger.warn(
          `Redis enqueue failed, falling back to memory: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    this.memoryQueue.push(job);
    setImmediate(() => {
      void this.drain();
    });
  }

  private async popJob(): Promise<WhatsappQueueJob | null> {
    if (this.redis) {
      try {
        const raw = await this.redis.rpop(QUEUE_KEY);
        if (raw) {
          return JSON.parse(raw) as WhatsappQueueJob;
        }
      } catch {
        // fallback to memory queue
      }
    }
    return this.memoryQueue.shift() ?? null;
  }

  private async requeue(job: WhatsappQueueJob): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.lpush(QUEUE_KEY, JSON.stringify(job));
        return;
      } catch {
        // fallback
      }
    }
    this.memoryQueue.push(job);
  }

  async drain(): Promise<void> {
    if (this.processing || !this.handler) return;
    this.processing = true;

    try {
      let processed = 0;
      while (processed < 5) {
        const job = await this.popJob();
        if (!job) break;
        processed++;

        try {
          const ok = await this.handler(job);
          if (!ok && job.attempts + 1 < MAX_ATTEMPTS) {
            job.attempts += 1;
            await this.requeue(job);
            break;
          }
        } catch (err) {
          this.logger.warn(
            `Queue job ${job.id} failed: ${err instanceof Error ? err.message : String(err)}`,
          );
          if (job.attempts + 1 < MAX_ATTEMPTS) {
            job.attempts += 1;
            await this.requeue(job);
            break;
          }
        }
      }
    } finally {
      this.processing = false;
    }
  }
}
