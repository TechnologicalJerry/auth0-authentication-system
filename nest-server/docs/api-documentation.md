# API Documentation & OpenAPI Specification — NestJS Server

## 1. Interactive Swagger UI

When `SWAGGER_ENABLED=true` (the default), interactive Swagger UI documentation is available at:

- `http://localhost:3000/docs`
- `http://localhost:3000/api/v1/docs`

## 2. Machine-Readable OpenAPI 3.0.3 Specification

The full raw specification is accessible in JSON format at:

- `http://localhost:3000/openapi.json`
- `http://localhost:3000/api/v1/openapi.json`

## 3. Security Scheme

The API utilizes HTTP Bearer authentication with Auth0-issued RS256 JWTs:

```json
{
  "Authorization": "Bearer <your_auth0_access_token>"
}
```
