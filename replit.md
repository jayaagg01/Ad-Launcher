# Adsflow - Meta Ads Campaign Manager

## Overview

Adsflow is a full-stack web application for managing Facebook/Meta advertising campaigns. It provides a dashboard interface for creating, organizing, and syncing ad campaigns, ad sets, and individual ads with the Meta Ads API. The application uses Replit Auth for user authentication and PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens defined in CSS variables
- **Build Tool**: Vite with hot module replacement

The frontend follows a pages-based structure under `client/src/pages/` with shared components in `client/src/components/`. Custom hooks in `client/src/hooks/` handle data fetching for campaigns, ad sets, ads, and Meta account management.

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints defined in `server/routes.ts` with Zod schema validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect

The server uses a storage pattern (`server/storage.ts`) that abstracts database operations, making it easy to swap implementations. Routes are registered through a central function that sets up authentication middleware and API endpoints.

### Data Storage
- **Database**: PostgreSQL (connection via `DATABASE_URL` environment variable)
- **Schema Location**: `shared/schema.ts` defines all tables using Drizzle's pgTable
- **Migrations**: Drizzle Kit with `db:push` command for schema synchronization
- **Session Storage**: PostgreSQL-backed sessions via connect-pg-simple

Key database tables:
- `users` - User accounts from Replit Auth
- `sessions` - Session storage for authentication
- `meta_accounts` - Connected Facebook/Meta ad accounts per user
- `campaigns` - Ad campaigns with Meta sync status and currency (USD/INR)
- `ad_sets` - Ad sets with targeting (age, gender, locations, interests) and budget configuration
- `ads` - Individual ads with creative assets, headline, primary text, and call-to-action
- `leads` - Lead/conversion tracking with value, source, and metadata

### Authentication
- **Provider**: Replit Auth (OpenID Connect)
- **Implementation**: Located in `server/replit_integrations/auth/`
- **Session Management**: Express sessions with PostgreSQL store
- **Middleware**: `isAuthenticated` function protects API routes

### Security
- **Multi-tenant Authorization**: All API routes verify resource ownership before access
  - Campaign routes: Verify `campaign.userId` matches authenticated user
  - Ad Set routes: Chain verification through parent campaign ownership
  - Ad routes: Chain verification through ad set → campaign ownership
  - Meta Account routes: Verify `metaAccount.userId` matches authenticated user
- **OAuth CSRF Protection**: Meta OAuth flow uses state parameter with `crypto.randomBytes(32)` stored in session
- **Helper Functions**: `verifyCampaignOwnership`, `verifyAdSetOwnership`, `verifyAdOwnership` ensure consistent checks

### External Service Integrations
- **Meta Graph API**: Service class in `server/services/metaApi.ts` handles campaign, ad set, and ad synchronization with Facebook Ads Manager
- **API Version**: Meta Graph API v21.0
- **OpenAI Integration**: AI-powered audience generation and ad copy creation via Replit AI Integrations (gpt-5-mini model)

### AI Features
- **Audience Generation**: AI generates optimal targeting parameters (age, gender, locations, interests) based on product description
- **Ad Copy Generation**: AI creates headlines, primary text, and call-to-action for ads
- **Currency Support**: Campaigns support USD and INR with proper formatting

## External Dependencies

### Third-Party Services
- **Meta/Facebook Ads API**: Primary integration for syncing campaigns to Facebook Ads Manager
- **Replit Auth**: OpenID Connect authentication provider

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migration tooling
- `@tanstack/react-query`: Server state management
- `express` / `express-session`: HTTP server and session handling
- `passport` / `openid-client`: Authentication flow
- `zod`: Runtime schema validation
- `@radix-ui/*`: Accessible UI primitives
- `tailwindcss`: Utility-first CSS framework

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session encryption
- `ISSUER_URL`: Replit Auth OIDC issuer (defaults to https://replit.com/oidc)
- `REPL_ID`: Replit environment identifier