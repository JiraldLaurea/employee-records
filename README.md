# Employee Records

A simple employee record system with:

- React frontend
- Node.js AWS Lambda handlers
- SQLite SQL persistence

## Login

The local database seeds one demo user on first run:

| Username | Password |
| --- | --- |
| `admin` | `Password123!` |

If planning to deploy the Lambda functions to AWS, set a secure `TOKEN_SECRET` environment variable first.

## Requirements

- Node.js 24 or newer
- npm

The project uses Node's built-in SQLite module and stores the local database file at `backend/data/employees.db` by default. It is created automatically when the backend starts.

## Setup

1. Install dependencies from the repository root:

   ```powershell
   npm install
   ```

2. Start both apps:

   ```powershell
   npm run dev
   ```

3. Open the React app at `http://localhost:5173`.

The frontend Vite server proxies `/api` requests to the local Lambda API at `http://localhost:3001`.

### Optional Backend Configuration

The app runs locally with default backend settings. To override them, create a backend `.env` file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Use it when you need to set a different `PORT`, `TOKEN_SECRET`, or `DB_PATH`.

## Available Scripts

From the repository root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start React and the local Lambda API |
| `npm run dev:frontend` | Start only the React frontend |
| `npm run dev:backend` | Start only the local Lambda API |
| `npm run build` | Build the React frontend |
| `npm test` | Run backend tests when present |

## Backend Design

The backend functions live in `backend/src/handlers` and use API Gateway-compatible Lambda event shapes:

- `POST /api/login`
- `GET /api/employees`
- `POST /api/employees`
- `PUT /api/employees/{id}`
- `DELETE /api/employees/{id}`

`backend/local-server.js` is a thin local HTTP adapter that invokes the same handlers during development. `backend/serverless.yml` maps those handlers for AWS Lambda HTTP API deployment.

## Recording Checklist

The recording is included at:

- `submission-assets/screen-demo.mp4`

The recording shows:

1. Correct and incorrect login attempts.
2. Two added employee records with different country and account type values.
3. One added record with a photo and one added record without a photo.
4. Search, country, and account type filters.
5. Editing an employee record.
6. Deleting an employee record.
7. Multiple refreshes to show data persistence.
8. Logging out.
