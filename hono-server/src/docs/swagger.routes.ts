import { Hono } from 'hono';
import { html } from 'hono/html';
import { openApiSpec } from './openapi.spec.js';
import { appConfig } from '../config/app.config.js';

export const swaggerRoutes = new Hono();

export function getSwaggerHtml(specUrl: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui.css" />
  <style>
    body { margin: 0; padding: 0; }
    .swagger-ui .topbar { display: none }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-bundle.js" crossorigin="anonymous"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '${specUrl}',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIBundle.SwaggerUIStandalonePreset
        ],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>`;
}

// Raw OpenAPI JSON specification
swaggerRoutes.get('/openapi.json', (c) => {
  return c.json(openApiSpec);
});

// Interactive Swagger UI
swaggerRoutes.get('/docs', (c) => {
  if (!appConfig.swagger.enabled) {
    return c.text('Swagger documentation is disabled in this environment', 404);
  }
  const specUrl = `${appConfig.server.apiPrefix}/openapi.json`;
  const pageHtml = getSwaggerHtml(specUrl, 'Auth0 Authentication System API Docs — Hono Server');
  return c.html(html`${html([pageHtml])}`);
});
