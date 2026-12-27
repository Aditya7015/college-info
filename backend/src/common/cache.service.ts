import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

@Injectable()
export class CacheService implements OnModuleDestroy {
  private redis: Redis | null = null;
  private readonly memory = new Map<string, MemoryEntry>();

  constructor() {
    const redisUrl = process.env.REDIS_URL?.trim();
    if (redisUrl) {
      this.redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 2,
        enableReadyCheck: false,
        lazyConnect: true,
      });
      this.redis.on('error', (err: Error) => {
        console.warn('[CacheService] Redis error, falling back to memory:', err.message);
      });
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.redis) {
      try {
        const raw = await this.redis.get(key);
        if (raw) return JSON.parse(raw) as T;
      } catch {
        // Fall through to in-memory cache
      }
    }

    const entry = this.memory.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memory.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  async set(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    const serialized = JSON.stringify(value);
    if (this.redis) {
      try {
        await this.redis.set(key, serialized, 'EX', ttlSeconds);
      } catch {
        // Fall through to in-memory cache
      }
    }

    if (this.memory.size > 500) {
      const oldestKey = this.memory.keys().next().value;
      if (oldestKey) this.memory.delete(oldestKey);
    }
    this.memory.set(key, {
      value: serialized,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(prefixOrKey: string): Promise<void> {
    for (const key of this.memory.keys()) {
      if (key.startsWith(prefixOrKey)) {
        this.memory.delete(key);
      }
    }
    if (this.redis) {
      try {
        await this.redis.del(prefixOrKey);
      } catch {
        // Ignore
      }
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit().catch(() => undefined);
    }
  }
}
