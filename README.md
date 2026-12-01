# Messy CSV Cleaner

A full-stack web application for cleaning messy CSV files with mixed date formats, inconsistent phone numbers, spelling variations in names, and duplicate rows. Provides detailed change reports for every modification made.

## Features

- **Drag-and-drop CSV upload** with instant preview
- **Comprehensive cleaning rules**:
  - Blank row detection and removal
  - Whitespace trimming and internal space collapsing
  - Date normalization (handles ISO, DD-MM-YYYY, MM/DD/YYYY, written dates)
  - Ambiguous date resolution (e.g., 03/04/2026) with locale-aware defaults
  - Phone number standardization for Indian numbers (+91 format)
  - Name spelling variation detection and clustering (fuzzy matching)
  - Duplicate row removal (exact and normalized)
- **Interactive results dashboard** with:
  - Before/after diff table with row-level detail view
  - Filterable change log (by rule type, column, search)
  - Summary statistics and configuration used
- **Export options**: Cleaned CSV, Change Report (CSV/JSON)
- **Persistent job storage** with SQLite/Prisma
- **Ambiguity resolver controls** for user override

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite + Prisma ORM
- **CSV Processing**: csv-parse/csv-stringify (backend), PapaParse (frontend)

## Project Structure

```
messy-csv-cleaner/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── index.ts                 # Express entry point
│   │   ├── routes/
│   │   │   └── clean.ts             # API routes
│   │   ├── services/
│   │   │   └── cleaningEngine.ts    # Core cleaning logic
│   │   ├── utils/
│   │   │   ├── csvParser.ts         # CSV parsing/generation
│   │   │   ├── dateNormalizer.ts    # Date parsing & ambiguity handling
│   │   │   ├── phoneNormalizer.ts   # Phone number standardization
│   │   │   └── nameNormalizer.ts    # Name clustering & fuzzy matching
│   │   ├── types/
│   │   │   └── index.ts             # TypeScript types
│   │   └── __tests__/
│   │       └── cleaningEngine.test.ts
│   ├── sample-messy.csv             # Test data with all edge cases
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileUpload.tsx
│   │   │   ├── CleaningOptions.tsx
│   │   │   └── ResultsDashboard.tsx
│   │   ├── hooks/
│   │   │   └── useCleaning.ts
│   │   ├── utils/
│   │   │   ├── api.ts
│   │   │   └── csv.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── postcss.config.js
└── README.md
```

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Generate Prisma client and create database
npx prisma generate
npx prisma migrate dev --name init

# Start development server
npm run dev
```

Backend runs on `http://localhost:3001`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on `http://localhost:5173` (proxies API to backend)

## Sample Data

The backend includes a comprehensive test file at `backend/sample-messy.csv` covering:

- Ambiguous dates: `03/04/2026` (DD/MM vs MM/DD)
- Multiple date formats: ISO, DD-MM-YYYY, MM/DD/YYYY, written dates
- Phone numbers: with/without +91, with spaces, dashes, parentheses
- Name variations: "John Doe", "Jon Doe", "Jhon Doe", "John  Doe"
- Duplicate rows (exact and near-duplicates)
- Blank rows
- Whitespace issues

## API Endpoints

### POST /api/clean
Upload and clean a CSV file.

**Request**: `multipart/form-data` with `file` (CSV) and cleaning options as form fields.

**Response**: `CleanResult` with cleaned CSV, change log, and summary.

### POST /api/clean/json
Clean CSV content directly via JSON.

**Request**: `{ csvContent: string, options: CleaningOptions }`

**Response**: `CleanResult`

### POST /api/export
Export cleaned data or change reports.

**Request**: `{ jobId: string, format: 'cleaned-csv' | 'change-report-csv' | 'change-report-json' }`

**Response**: File download

### GET /api/jobs
List recent cleaning jobs.

### GET /api/jobs/:id
Get job details including original/cleaned content and change log.

### POST /api/jobs/:id/resolve
Apply user resolutions for ambiguous dates/name clusters and reprocess.

## Cleaning Rules Detail

### Date Normalization
- Parses: `YYYY-MM-DD`, `DD-MM-YYYY`, `MM/DD/YYYY`, `DD/MM/YYYY`, `MMM D, YYYY`, `D MMM YYYY`
- Ambiguous dates (both parts ≤ 12): Defaults to locale setting (Indian DD/MM/YYYY by default)
- Flags ambiguous resolutions in change log with assumed format
- Invalid dates preserved with `invalid_date_flagged` rule

### Phone Normalization
- Strips: spaces, dashes, parentheses, dots
- Handles prefixes: `+91`, `91`, `0`
- Output formats: `+91 XXXXX XXXXX`, `+91XXXXXXXXXX`, `Indian Standard`
- Malformed numbers flagged with `phone_flagged_malformed`

### Name Standardization
- Trims whitespace, collapses internal spaces
- Title case normalization
- Fuzzy clustering using Jaro-Winkler + Metaphone + token overlap
- Configurable threshold (default 0.85)
- Clusters presented for user review/approval

### Deduplication
- Exact duplicates: identical values across all columns (or configured key columns)
- Normalized duplicates: after cleaning, rows that become identical
- Logged with `duplicate_removed_exact` or `duplicate_removed_normalized`

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `locale` | string | `en-IN` | Locale for ambiguous date resolution |
| `dateFormat` | enum | `YYYY-MM-DD` | Output date format |
| `phoneFormat` | enum | `+91 XXXXX XXXXX` | Output phone format |
| `removeBlankRows` | boolean | `true` | Remove rows with all empty cells |
| `trimWhitespace` | boolean | `true` | Trim leading/trailing whitespace |
| `collapseInternalSpaces` | boolean | `true` | Collapse multiple internal spaces |
| `normalizeDates` | boolean | `true` | Enable date normalization |
| `normalizePhones` | boolean | `true` | Enable phone normalization |
| `normalizeNames` | boolean | `true` | Enable name standardization |
| `removeDuplicates` | boolean | `true` | Enable deduplication |
| `fuzzyNameThreshold` | number | `0.85` | Similarity threshold for name clustering |

## Running Tests

```bash
cd backend
npm test
```

## Production Build

```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
# Serve dist/ with any static file server
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLite database path | `file:./dev.db` |
| `PORT` | Backend port | `3001` |
| `FRONTEND_URL` | CORS origin | `http://localhost:5173` |
| `NODE_ENV` | Environment | `development` |

## License

MIT