import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { prisma, pool } from './prisma.client.js';
import { logger } from '../services/logger.service.js';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private isConnected = false;

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
  }

  async connect(): Promise<void> {
    if (this.isConnected) return;
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      this.isConnected = true;
      logger.info('Database connection established successfully');
    } catch (error) {
      this.isConnected = false;
      logger.error({ err: error }, 'Failed to establish database connection');
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) return;
    try {
      await prisma.$disconnect();
      await pool.end();
      this.isConnected = false;
      logger.info('Database connection closed cleanly');
    } catch (error) {
      logger.error({ err: error }, 'Error closing database connection');
      throw error;
    }
  }

  async isHealthy(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      logger.warn({ err: error }, 'Database health check failed');
      return false;
    }
  }

  async ping(): Promise<{ healthy: boolean; latencyMs: number }> {
    const start = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { healthy: true, latencyMs: Date.now() - start };
    } catch {
      return { healthy: false, latencyMs: Date.now() - start };
    }
  }

  get connected(): boolean {
    return this.isConnected;
  }

  get client() {
    return prisma;
  }
}

export const databaseService = new DatabaseService();
