import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ErrorHandler, makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core';
import { environment } from '../../environments/environment';
import { APP_ENVIRONMENT, CORE_APP_METADATA } from './config/app.config.tokens';
import { apiHeadersInterceptor } from './interceptors/api-headers.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { GlobalErrorHandler } from './services/global-error-handler.service';

/**
 * Registers all application-wide core providers for Angular client & SSR runtimes.
 */
export function provideCore(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: APP_ENVIRONMENT, useValue: environment },
    {
      provide: CORE_APP_METADATA,
      useValue: {
        architecturePhase: 1,
        ecosystemClients: ['angular-client', 'react-client', 'vue-client', 'astro-client'],
        ecosystemBackends: ['express-server', 'nest-server', 'fastify-server', 'hono-server'],
      },
    },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideHttpClient(withFetch(), withInterceptors([apiHeadersInterceptor, errorInterceptor])),
  ]);
}
