# Replit.md

## Overview

This is a full-stack apartment management application built to help apartment associations manage expenses, communications, contacts, and member relationships. The system supports multiple user roles (App Admin, Apartment Admin, and Members) with different permission levels and capabilities. The application provides comprehensive features for association registration, expense tracking with receipt uploads, contact management, event organization, and internal communications.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript running on Vite
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **UI Components**: Radix UI primitives wrapped in custom shadcn/ui components

### Backend Architecture
- **Framework**: Express.js with TypeScript for the API server
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: Replit Auth integration with session-based authentication
- **File Storage**: Google Cloud Storage integration for file uploads and object storage
- **API Design**: RESTful API structure with proper error handling and middleware

### Database Design
- **ORM**: Drizzle with PostgreSQL dialect
- **Schema**: Comprehensive schema covering users, associations, members, expenses, events, contacts, messages, and renewals
- **Relationships**: Proper foreign key relationships between entities
- **Enums**: Type-safe enums for user roles, association status, expense categories, and message types

### Authentication & Authorization
- **Provider**: Replit Auth with OpenID Connect
- **Session Management**: Express sessions with PostgreSQL session store
- **Role-based Access**: Three-tier role system (App Admin, Apartment Admin, Member) with appropriate permissions
- **Security**: Secure cookie handling and CSRF protection

### File Management
- **Storage**: Google Cloud Storage for file uploads
- **Access Control**: Custom ACL (Access Control List) system for object-level permissions
- **Upload Handling**: Uppy.js for client-side file upload with progress tracking
- **Direct Upload**: Presigned URL pattern for efficient file uploads

## External Dependencies

### Cloud Services
- **Neon Database**: PostgreSQL hosting for production database
- **Google Cloud Storage**: Object storage for file uploads and document management
- **Replit Auth**: Authentication service integration

### Third-party Libraries
- **Frontend**: React ecosystem (React Query, React Hook Form, Wouter), Tailwind CSS, shadcn/ui, Radix UI, Uppy.js for file uploads
- **Backend**: Express.js, Drizzle ORM, Passport.js for auth strategy, connect-pg-simple for session storage
- **Development**: Vite for build tooling, TypeScript for type safety, ESBuild for server bundling

### API Integrations
- **Mock UPI**: Placeholder for future payment gateway integration
- **Mock Email**: Placeholder for future email service integration (viewing emails in-app)
- **Object Storage**: Direct integration with Google Cloud Storage APIs

### Development Tools
- **Build System**: Vite for frontend, ESBuild for backend bundling
- **Type Safety**: TypeScript throughout the stack with shared types
- **Database Migrations**: Drizzle Kit for schema management
- **Path Aliases**: Configured for clean imports (@/, @shared/, @assets/)