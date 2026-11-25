# Auth0 Integration Guide — NestJS Server

This document details the Auth0 integration architecture, token verification mechanics, NestJS guards, decorators, and client integration contracts for `nest-server`.

---

## 1. Architectural Philosophy

**Auth0 manages authentication and identity. NestJS verifies tokens and authorizes resources.**

The NestJS application does NOT:
- Issue access tokens or refresh tokens.
- Handle password hashing or credential storage.
- Implement login or registration forms.

The NestJS application:
- Verifies Auth0-issued asymmetric JSON Web Tokens (JWT) using Auth0's JSON Web Key Set (JWKS).
- Validates token claims: signature, expiration (`exp`), not-before (`nbf`), issuer (`iss`), and audience (`aud`).
- Extracts user identity, OAuth scopes, permissions, and namespaced roles.
- Protects routes with idiomatic NestJS guards (`AuthGuard`) and decorators (`@Public()`, `@CurrentUser()`).

---

## 2. Token Verification Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Client as Frontend Client (Angular / React / Vue)
    participant Auth0 as Auth0 Identity Provider
    participant Nest as NestJS Server
    participant JWKS as Auth0 JWKS Endpoint

    Client->>Auth0: Authenticate (PKCE / OIDC)
    Auth0-->>Client: ID Token + Access Token (JWT)
    Client->>Nest: GET /api/v1/auth/me (Authorization: Bearer <JWT>)
    Nest->>Nest: AuthGuard extracts Bearer token
    Nest->>JWKS: Fetch / Cache Public Keys (jose createRemoteJWKSet)
    Nest->>Nest: Verify Signature (RS256) & Claims (iss, aud, exp)
    Nest->>Nest: Map claims to AuthenticatedUser & inject to Request
    Nest-->>Client: 200 OK (User Profile & Permissions)
```

---

## 3. Cryptographic Verification Details

- **Library**: `jose` (v6.x)
- **Algorithm**: `RS256` (Asymmetric RSA Signature with SHA-256)
- **Public Key Resolution**: `createRemoteJWKSet` against `https://${AUTH0_DOMAIN}/.well-known/jwks.json`
- **JWKS Cache Strategy**:
  - `cacheMaxAge`: 10 minutes (`600,000ms`)
  - `cooldownDuration`: 30 seconds (`30,000ms`)
  - `timeoutDuration`: 5 seconds (`5,000ms`)
- **Key Rotation**: Handled automatically. If a token arrives with an unknown `kid` (Key ID), `jose` refetches the JWKS adhering to cooldown limits.

---

## 4. Endpoints

### 4.1 `GET /api/v1/auth/status`
Public endpoint returning integration parameters:
- `configured`: `true` when domain and audience are set.
- `domain`: Configured Auth0 domain.
- `audience`: Expected API audience.
- `issuer`: Valid token issuer URL.
- `algorithms`: Allowed signing algorithms (`['RS256']`).
- `jwksUri`: JWKS URL.

### 4.2 `GET /api/v1/auth/me`
Protected endpoint requiring a valid `Bearer` token. Returns caller's decoded profile, scopes, permissions, and roles.
