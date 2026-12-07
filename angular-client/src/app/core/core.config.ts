import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ErrorHandler, makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core';
import { provideAuth0 } from '@auth0/auth0-angular';
import { environment } from '../../environments/environment';
import { APP_ENVIRONMENT, CORE_APP_METADATA } from './config/app.config.tokens';
import { buildAuth0ClientConfig, validateAuth0Environment } from './config/auth0.config';
import { apiHeadersInterceptor } from './interceptors/api-headers.interceptor';
import { authTokenInterceptor } from './interceptors/auth-token.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { GlobalErrorHandler } from './services/global-error-handler.service';

/**
 * Registers application-wide core providers for browser and SSR runtimes.
 * Auth0 SDK client providers are registered strictly in browser contexts so Node.js SSR
 * never invokes browser-only `location` / WebCrypto globals inside Auth0's constructor.
 */
export function provideCore(): EnvironmentProviders {
  const isBrowserRuntime = typeof window !== 'undefined';
  const auth0Validation = validateAuth0Environment(environment);

  return makeEnvironmentProviders([
    { provide: APP_ENVIRONMENT, useValue: environment },
    {
      provide: CORE_APP_METADATA,
      useValue: {
        architecturePhase: 2,
        ecosystemClients: ['angular-client', 'react-client', 'vue-client', 'astro-client'],
        ecosystemBackends: ['express-server', 'nest-server', 'fastify-server', 'hono-server'],
      },
    },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideHttpClient(
      withFetch(),
      withInterceptors([apiHeadersInterceptor, authTokenInterceptor, errorInterceptor]),
    ),
    ...(isBrowserRuntime && auth0Validation.isStructurallyValid
      ? [provideAuth0(buildAuth0ClientConfig(environment))]
      : []),
  ]);
}
