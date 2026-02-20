# Campaigo - Project Architecture

> **Last Updated:** December 27, 2025  
> **Version:** 0.1.0  
> **Framework:** Next.js 16.0.10 (App Router)

---

## 📋 Overview

**Campaigo** is a subscription-based campaign creation platform that enables users to create custom campaign images using templates, add interactive elements, and generate shareable outputs. The platform features a canvas-based design builder powered by Fabric.js, Firebase authentication and database, and a custom storage integration.

---

## 🛠️ Tech Stack

| Category | Technology | Version |
|----------|------------|---------|
| **Framework** | Next.js (App Router) | 16.0.10 |
| **UI Library** | React | 19.2.0 |
| **Language** | TypeScript | ^5 |
| **Styling** | TailwindCSS | ^4 |
| **Canvas Engine** | Fabric.js | ^6.9.0 |
| **Image Generation** | html2canvas | ^1.4.1 |
| **Image Cropping** | react-easy-crop, react-image-crop | ^5.5.6, ^11.0.10 |
| **Authentication** | Firebase Auth | ^12.6.0 |
| **Database** | Firebase Firestore | ^12.6.0 |
| **Charts** | Recharts | ^3.5.1 |
| **Icons** | Lucide React | ^0.555.0 |
| **Notifications** | React Hot Toast | ^2.6.0 |
| **Utilities** | clsx, tailwind-merge | Latest |

---

## 📁 Project Structure

```
campaigo/
├── .agent/                     # Agent workflows
│   └── workflows/
│       └── build_app.md
├── .git/                       # Git version control
├── .next/                      # Next.js build output
├── node_modules/               # Dependencies
├── out/                        # Static export output
├── public/                     # Static assets
│   ├── apple-touch-icon.png
│   ├── favicon.ico
│   ├── icon.png
│   ├── logo-dark.png
│   ├── logo-light.png
│   ├── og-image.png
│   └── *.svg                   # SVG icons
├── src/                        # Source code (main)
│   ├── app/                    # Next.js App Router pages
│   ├── components/             # React components
│   ├── context/                # React Context providers
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Utility libraries
│   └── types/                  # TypeScript type definitions
├── *.md                        # Documentation files
├── package.json                # Project dependencies
├── tsconfig.json               # TypeScript configuration
├── next.config.ts              # Next.js configuration
├── eslint.config.mjs           # ESLint configuration
├── postcss.config.mjs          # PostCSS configuration
└── firestore.rules             # Firestore security rules
```

---

## 📂 Source Directory (`src/`)

### 📄 App Directory (`src/app/`)

Next.js App Router pages and API routes.

```
src/app/
├── favicon.ico
├── globals.css                 # Global styles & TailwindCSS
├── layout.tsx                  # Root layout wrapper
├── page.tsx                    # Homepage (landing page)
├── robots.ts                   # SEO robots.txt generation
├── sitemap.ts                  # SEO sitemap generation
│
├── admin/                      # Admin Panel
│   ├── page.tsx                # Admin dashboard
│   ├── campaigns/page.tsx      # Manage campaigns
│   ├── gallery/page.tsx        # Template gallery management
│   ├── pro-approvals/page.tsx  # Pro plan approvals
│   ├── recharges/page.tsx      # Recharge management
│   └── users/page.tsx          # User management
│
├── api/                        # API Routes
│   ├── campaigns/
│   │   └── [id]/
│   │       ├── route.ts        # Campaign CRUD operations
│   │       ├── bulk/route.ts   # Bulk campaign generation
│   │       └── generate/route.ts  # Image generation
│   └── keys/route.ts           # API key management
│
├── api-docs/                   # API documentation page
│   └── page.tsx
│
├── auth/                       # Authentication pages
│   ├── login/page.tsx          # Login page
│   └── signup/page.tsx         # Signup page (if exists)
│
├── builder/                    # Campaign builder
│   └── page.tsx                # Interactive canvas builder
│
├── c/                          # Public campaign viewer
│   └── [id]/page.tsx           # Dynamic campaign page
│
├── contact/                    # Contact page
│   └── page.tsx
│
├── dashboard/                  # User dashboard
│   ├── page.tsx                # Dashboard main view
│   └── [campaignId]/page.tsx   # Individual campaign editor
│
├── features/                   # Features page
│   └── page.tsx
│
├── privacy/                    # Privacy policy
│   └── page.tsx
│
├── subscription/               # Subscription/pricing page
│   └── page.tsx
│
└── terms/                      # Terms of service
    └── page.tsx
```

---

### 🧩 Components Directory (`src/components/`)

Reusable React components organized by domain.

```
src/components/
│
├── admin/                      # Admin-specific components
│   └── ImageUploadForm.tsx     # Template image upload
│
├── analytics/                  # Analytics components
│   └── AnalyticsCharts.tsx     # Dashboard charts (Recharts)
│
├── auth/                       # Authentication components
│   ├── ProtectedRoute.tsx      # Auth route wrapper
│   └── SubscriptionGuard.tsx   # Subscription check wrapper
│
├── builder/                    # Campaign builder components
│   ├── AddElementModal.tsx     # Add text/image/sticker modal
│   ├── CampaignMetadataModal.tsx  # Campaign settings modal
│   ├── FabricCanvas.tsx        # Main Fabric.js canvas (121KB+)
│   ├── LayersPanel.tsx         # Layer management panel
│   └── ShareCampaignModal.tsx  # Share/export modal
│
├── campaign/                   # Campaign viewer components
│   ├── CampaignInputModal.tsx  # Dynamic input modal
│   ├── CampaignResultModal.tsx # Result display modal
│   └── CampaignViewer.tsx      # Public campaign viewer
│
├── common/                     # Shared components
│   ├── Footer.tsx              # Main footer
│   ├── Header.tsx              # Main header/navigation
│   ├── MinimalFooter.tsx       # Minimal footer variant
│   ├── MinimalHeader.tsx       # Minimal header variant
│   └── StandardModal.tsx       # Reusable modal component
│
└── dashboard/                  # Dashboard components
    ├── BulkCreateModal.tsx     # Bulk campaign creation
    ├── CampaignSetupModal.tsx  # New campaign setup
    ├── PlanSelectionModal.tsx  # Subscription plan selection
    └── RechargeModal.tsx       # Credit recharge modal
```

---

### 🔧 Library Directory (`src/lib/`)

Utility functions and service integrations.

```
src/lib/
├── canvasCoordinates.ts        # Canvas positioning utilities
├── cropImage.ts                # Image cropping utilities
├── firebase.ts                 # Firebase configuration & initialization
├── imageHandler.ts             # Image processing utilities
└── storage.ts                  # Storage API integration (Technotalim)
```

---

### 🌐 Context Directory (`src/context/`)

React Context providers for global state.

```
src/context/
├── AuthContext.tsx             # Authentication state & user management
└── ThemeContext.tsx            # Theme/dark mode management
```

---

### 📝 Types Directory (`src/types/`)

TypeScript type definitions.

```
src/types/
└── index.ts                    # All type definitions
```

---

## 📊 Data Models

### UserProfile

```typescript
interface UserProfile {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    subscription?: Subscription;
    role?: 'user' | 'admin';
    plan?: 'free' | 'basic' | 'pro' | 'enterprise';
    usage?: UserUsage;
}
```

### UserUsage

```typescript
interface UserUsage {
    campaignsCreated: number;
    downloadsUsed: number;
    downloadCredits: number;
    lastReset: number;  // Timestamp for monthly reset
}
```

### Subscription

```typescript
interface Subscription {
    plan: 'free' | 'basic' | 'pro' | 'enterprise';
    status: 'active' | 'inactive' | 'expired';
    expiry: number;  // Timestamp
    downloadCredits?: number;
}
```

### Campaign

```typescript
interface Campaign {
    id: string;
    userId: string;
    baseImageUrl: string;
    canvasWidth: number;
    canvasHeight: number;
    elements: CampaignElement[];
    allowDynamicInput: boolean;
    createdAt: number;
    name?: string;
    description?: string;
    tags?: string[];
    visibility?: 'public' | 'private' | 'link';
    views?: number;
    downloads?: number;
    customSlug?: string;
    plan?: 'free' | 'basic' | 'pro';
    downloadLimit?: number;
    expiresAt?: number;
}
```

### CampaignElement

```typescript
interface CampaignElement {
    id: string;
    fieldName?: string;
    type: 'text' | 'number' | 'image' | 'sticker';
    value?: string;
    src?: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    rotation?: number;
    fontSize?: number;
    color?: string;
    fontFamily?: string;
    fontWeight?: string;
    fontStyle?: string;
    fontUrl?: string;
    gradient?: { 
        enabled: boolean; 
        color1: string; 
        color2: string; 
        angle: number; 
    };
    cropShape?: 'rectangle' | 'circle' | 'star';
    borderRadius?: number;
    textAlign?: 'left' | 'center' | 'right';
    lineHeight?: number;
}
```

### Template

```typescript
interface Template {
    id: string;
    imageUrl: string;
    name: string;
    category?: string;
    description?: string;
    tags?: string[];
    isActive?: boolean;
    createdAt: number;
    createdBy?: string;
}
```

### PricingPlan

```typescript
interface PricingPlan {
    id: string;
    name: string;
    price: number;
    currency: string;
    features: string[];
    limits: {
        campaigns?: number;
        downloads?: number;
    };
}
```

---

## 🔌 External Services

### Firebase

- **Auth:** User authentication (email/password, social)
- **Firestore:** Database for users, campaigns, templates
- **Project ID:** `campaigo`
- **Config Location:** `src/lib/firebase.ts`

### Technotalim Storage

- **Purpose:** Image storage and CDN
- **Base URL:** `https://storage2.technotalim.com`
- **Folder:** `website-files/Campaigo/web/images`
- **Config Location:** `src/lib/storage.ts`

---

## 🎨 Key Features

1. **Authentication**
   - Firebase Auth integration
   - Protected routes
   - Role-based access (user/admin)

2. **Subscription System**
   - Free, Basic, Pro, Enterprise tiers
   - Download credits
   - Monthly usage reset

3. **Campaign Builder**
   - Fabric.js canvas editor
   - Text, number, image, sticker elements
   - Dynamic input fields
   - Image cropping (circle, rectangle, star shapes)
   - Font customization with Google Fonts
   - Gradient text support
   - Layer management

4. **Image Generation**
   - Canvas to image export
   - Bulk generation support
   - Download tracking

5. **Sharing**
   - Public campaign links (`/c/[id]`)
   - Custom slugs
   - Visibility settings

6. **Admin Panel**
   - User management
   - Template gallery
   - Campaign monitoring
   - Pro approvals
   - Recharge management
   - Analytics charts

7. **API**
   - RESTful endpoints
   - Campaign CRUD
   - Bulk generation
   - API documentation

---

## 🚀 Scripts

```json
{
  "dev": "next dev",           // Development server
  "build": "next build",       // Production build
  "start": "next start",       // Production server
  "lint": "eslint",            // Linting
  "export": "next export"      // Static export
}
```

---

## 📚 Documentation Files

| File | Description |
|------|-------------|
| `README.md` | Project overview and setup |
| `CANVAS_IMPROVEMENTS.md` | Canvas feature improvements |
| `CROP_APPLICATION_FIX.md` | Image cropping fixes |
| `CROP_FIXES.md` | Additional crop fixes |
| `FIRESTORE_ERROR_FIX.md` | Firestore error solutions |
| `PUBLIC_UPLOAD_FIX.md` | Public upload fixes |
| `RADIUS_FIX.md` | Border radius fixes |
| `SHAPE_CROP_FEATURE.md` | Shape cropping feature |
| `VIEWER_INTEGRATION.md` | Viewer integration notes |

---

## 🔒 Security

- **Firestore Rules:** `firestore.rules`
- **Protected Routes:** `ProtectedRoute.tsx`, `SubscriptionGuard.tsx`
- **Admin Access:** Email-based + database role

---

## 📦 File Sizes (Notable)

| File | Size | Description |
|------|------|-------------|
| `FabricCanvas.tsx` | ~121KB | Main canvas component |
| `AddElementModal.tsx` | ~52KB | Element addition modal |
| `admin/page.tsx` | ~33KB | Admin dashboard |
| `page.tsx` (home) | ~24KB | Landing page |
| `BulkCreateModal.tsx` | ~27KB | Bulk creation |
| `PlanSelectionModal.tsx` | ~20KB | Plan selection |
| `CampaignMetadataModal.tsx` | ~19KB | Campaign settings |

---

## 🌍 SEO

- **Robots:** `src/app/robots.ts`
- **Sitemap:** `src/app/sitemap.ts`
- **OpenGraph:** `public/og-image.png`

---

*This document provides a comprehensive overview of the Campaigo project architecture.*
