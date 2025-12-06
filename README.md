# Campaigo - Campaign Builder System

Campaigo is a subscription-based campaign creation platform where users can create custom campaign images by choosing a template, adding elements, and generating a shareable output.

## Features

- **Authentication**: Sign up and Sign in using Firebase Auth.
- **Subscription System**: Users must subscribe (mock payment) to create campaigns.
- **Campaign Builder**: Interactive canvas based on Fabric.js to add text, numbers, and images.
- **Templates**: Admin-managed gallery of templates.
- **Shareable Links**: Public links to view and generate campaign images.
- **Admin Panel**: Manage templates, view users, and monitor campaigns.
- **Storage**: Integrated with Technotalim Storage API (Mocked).

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TailwindCSS v4
- **Backend**: Firebase (Auth, Firestore)
- **Canvas**: Fabric.js v6
- **Image Generation**: html2canvas

## Getting Started

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Run Development Server**:
    ```bash
    npm run dev
    ```

3.  **Open in Browser**:
    Navigate to `http://localhost:3000`.

## Configuration

- **Firebase**: Configured in `src/lib/firebase.ts`.
- **Storage**: Configured in `src/lib/storage.ts` with the provided API key.

## Admin Access

To access the admin panel:
1.  Sign up as a user.
2.  In `src/context/AuthContext.tsx`, add your email to the `adminEmails` array or manually update your user document in Firestore to have `role: 'admin'`.
3.  Navigate to `/admin`.

## Project Structure

- `src/app`: Next.js App Router pages.
- `src/components`: Reusable components (Builder, Auth, Campaign).
- `src/context`: React Context (Auth).
- `src/lib`: Utilities (Firebase, Storage).
- `src/types`: TypeScript definitions.
