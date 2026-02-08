# Verified Next

A GitHub-style dashboard for technical assessments with Firebase authentication, Firestore database, and LeetCode-style coding problems.

## Features

- **Firebase Authentication**: GitHub-style authentication with user profiles
- **Tests Tab**: Browse and take 5-question multiple-choice assessments for Java and Python
- **Coding Problems**: LeetCode-style coding challenges with test cases
- **User Profiles**: GitHub-inspired profile pages with experience, education, projects, and skills
- **Dashboard**: Track your progress and view your assessment history

## Prerequisites

Before you begin, ensure you have:

- **Node.js** (v18 or later) and npm installed
- **Firebase project** set up at [Firebase Console](https://console.firebase.google.com)
- **Firebase service account key** for seeding data (see Setup below)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Firebase

Create a Firebase project and set up authentication and Firestore:

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (or use an existing one)
3. Enable **Authentication** → Sign-in method → Enable GitHub provider
4. Enable **Firestore Database** → Create database in production mode
5. Enable **Storage** (optional, for profile images)

### 3. Set Up Environment Variables

Create a `.env.local` file in the project root with your Firebase configuration:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-auth-domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-storage-bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### 4. Seed Test Data

The Tests tab requires seed data. Follow these steps:

#### Get Firebase Service Account Key

1. Go to [Firebase Console](https://console.firebase.google.com) → **Project settings** → **Service accounts**
2. Click **Generate new private key** → Download the JSON file
3. Save it as `private/service-account-key.json` (this path is in `.gitignore`)

Alternatively, set an environment variable:
```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json
```

#### Run the Seed Script

```bash
npm run seed:tests
```

This will:
- Upload 50 questions (25 Java, 25 Python) to the `questions` collection
- Create 10 tests (one per focus area + difficulty level) in the `tests` collection

For more details, see [SEED-TESTS.md](./SEED-TESTS.md).

### 5. Deploy Firestore Rules

Deploy your Firestore security rules so the app can read questions and tests:

```bash
firebase deploy --only firestore:rules
```

See [FIRESTORE-RULES-DEPLOY.md](./FIRESTORE-RULES-DEPLOY.md) for more information.

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/                    # Next.js app directory (pages and routes)
│   ├── tests/             # Tests page and individual test pages
│   ├── problems/          # Coding problems pages
│   └── profile/           # User profile pages
├── components/            # React components
├── contexts/              # React contexts (AuthContext, etc.)
├── lib/                   # Utility libraries
│   └── firebase/          # Firebase configuration and helpers
├── types/                 # TypeScript type definitions
├── data/                  # Seed data (questions, problems)
├── scripts/               # Seed scripts
│   ├── seed-tests.ts      # Seed questions and tests
│   └── seed-problems.ts   # Seed coding problems
├── constants/             # App constants (routes, levels, etc.)
└── hooks/                 # Custom React hooks
```

## Available Scripts

- **`npm run dev`**: Start the development server
- **`npm run build`**: Build the production application
- **`npm start`**: Start the production server
- **`npm run lint`**: Run ESLint
- **`npm run seed:tests`**: Seed questions and tests to Firestore
- **`npm run seed:problems`**: Seed coding problems to Firestore

## Documentation

- **[SEED-TESTS.md](./SEED-TESTS.md)**: Detailed guide for seeding test questions and assessments
- **[FIRESTORE-RULES-DEPLOY.md](./FIRESTORE-RULES-DEPLOY.md)**: Guide for deploying Firestore security rules
- **[issues/](./issues/)**: Issue documentation and troubleshooting

## Common Issues

### "No tests yet" on Tests Page

If you see "No tests yet" when opening the Tests tab, you need to seed the test data:

1. Ensure you have a Firebase service account key at `private/service-account-key.json`
2. Run `npm run seed:tests`
3. Deploy Firestore rules with `firebase deploy --only firestore:rules`
4. Refresh the Tests page

See [issues/no-tests-yet-seed-required.md](./issues/no-tests-yet-seed-required.md) for more details.

## Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Authentication**: [Firebase Authentication](https://firebase.google.com/docs/auth)
- **Database**: [Cloud Firestore](https://firebase.google.com/docs/firestore)
- **Storage**: [Cloud Storage](https://firebase.google.com/docs/storage)

## License

This project is private and proprietary.

## Support

For issues and questions, please refer to the [issues/](./issues/) directory or create a new GitHub issue.
