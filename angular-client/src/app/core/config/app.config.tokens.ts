import { InjectionToken } from '@angular/core';
import type { AppEnvironment } from '../../../environments/environment.model';

export const APP_ENVIRONMENT = new InjectionToken<AppEnvironment>('APP_ENVIRONMENT');

export interface CoreAppMetadata {
  readonly architecturePhase: number;
  readonly ecosystemClients: readonly string[];
  readonly ecosystemBackends: readonly string[];
}

export const CORE_APP_METADATA = new InjectionToken<CoreAppMetadata>('CORE_APP_METADATA');
