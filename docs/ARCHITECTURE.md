# VYNORA — System Architecture & Technical Decisions

## 1. Architectural Philosophy
Following the **Minimal Code (Ponytail)** rule, VYNORA avoids artificial layers of abstraction, microservices, and unnecessary state managers:
- **Client**: Single-Page Application (React 18 + Vite). State is kept local or in two focused React Contexts (`AuthContext` and `ToastContext`).
- **Server**: Modular Express REST API. Routes define endpoints, controllers execute business logic, and MySQL queries use parameterized prepared statements.
- **Database**: Relational MySQL 8.x schema managed via straightforward SQL migration and seed scripts.

## 2. Authentication Strategy
- **Signed HttpOnly Cookie**: Authenticated users receive an encrypted session token via an HttpOnly, SameSite=Lax cookie.
- **Zero XSS Exposure**: The token is completely invisible to client JavaScript, preventing token theft.
- **Zero Session DB Overhead**: The signature is verified cryptographically by server middleware in sub-millisecond time without querying the database for simple read routes.

## 3. UI Design Standards
Adhering to strict anti-slop guidelines (`design-taste-frontend`):
- Single unified design system powered by Tailwind CSS tokens.
- Editorial high-contrast hierarchy (Plus Jakarta Sans/Inter).
- Tone steps between surfaces instead of heavy drop shadows or glows.
- Zero decorative gradient blobs or fake UI elements.
