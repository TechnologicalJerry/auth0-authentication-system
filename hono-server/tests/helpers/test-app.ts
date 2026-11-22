import { createApp, type AppContext } from '../../src/app.js';
import type { Hono } from 'hono';

let appInstance: Hono<AppContext> | null = null;

export function getTestApp(): Hono<AppContext> {
  if (!appInstance) {
    appInstance = createApp();
  }
  return appInstance;
}
