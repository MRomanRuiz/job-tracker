# Job Tracker

A small full-stack application for tracking job applications and professional contacts. The React interface lets you review and edit records, follow status changes over time, while an Express API stores records using either local JSON files or MongoDB.

## Features

- Track job applications and professional contacts in the same dashboard.
- Create applications with a position, company, type, and country; city and contract details are optional. The frontend assigns the application date automatically.
- Manage contacts with a name, contact details, institution, and country; department and city are optional. The frontend assigns the contact date automatically.
- Search applications or contacts by different fields.
- Filter applications by type or status and contacts by status, with summary counts for both.
- Change record statuses from the table or edit dialog; available transitions are restricted by server-side status rules.
- Browse results in pages of 10, sorted by application or contact date (newest first).
- Open full record details in a dedicated modal.
- Edit and delete applications and contacts from the record view.
- Review a timeline of record creation and status changes.
- Review pending or interview applications, and pending or in-conversation contacts, whose last status change (or creation date if they have no status history) was more than 30 calendar days ago.
- Add and edit notes for applications and contacts through dedicated modal windows.
- Persist data using either local JSON files or MongoDB.
- Run backend tests against both storage implementations.

## Tech stack

- **Frontend:** React 19, Vite 8
- **Backend:** Node.js, Express 5
- **Testing:** Node.js test runner, Vitest, React Testing Library
- **Code quality:** ESLint
- **Coverage:** c8 for the backend and Vitest's V8 coverage provider for the frontend
- **Storage:** Pluggable JSON-file and MongoDB backends

## Prerequisites

- Node.js version specified in `.nvmrc`.
- npm (included with Node.js).
- A MongoDB instance accessible through the configured connection string when using MongoDB storage or running MongoDB backend tests.

## Getting started

Install dependencies for the root project, backend, and frontend:

```sh
npm run install:all
```

## Environment variables

Create a `.env` file in the project root. For a default local setup, it can contain:

```env
VITE_LANGUAGE=es
STORAGE_TYPE=json
PORT=3001
```

| Variable              | Required         | Description                                                                                                                                 |
| --------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_LANGUAGE`       | No               | Frontend language: `es` or `en`. Defaults to `es`. This variable is included in the client bundle; do not put secrets in `VITE_` variables. |
| `STORAGE_TYPE`        | No               | Storage backend: `json` or `mongodb`. Defaults to `json`. Values are case-sensitive and must not contain surrounding whitespace.            |
| `PORT`                | No               | API server port. Defaults to `3001`.                                                                                                        |
| `JSON_DATA_DIR`       | No               | Directory for JSON data files. Defaults to `client/data`. Applies when using JSON storage.                                                  |
| `MONGODB_URI`         | Only for MongoDB | MongoDB connection string.                                                                                                                  |
| `MONGODB_DB`          | Only for MongoDB | MongoDB database name.                                                                                                                      |
| `RENDER_EXTERNAL_URL` | No               | Public frontend URL allowed to make cross-origin API requests when deployed.                                                                |
| `TEST_STORAGE_TYPE`   | Tests only       | Storage backend used by server tests; takes precedence over `STORAGE_TYPE`.                                                                 |

Backend tests load test-specific values from `server/.env.test`. The root `.env` is ignored by Git and must not be committed.

Start the API and frontend together from the project root:

```sh
npm run dev
```

The API listens at [http://localhost:3001](http://localhost:3001). Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to the backend.

You can also run each part separately.

From the `server` directory:

```sh
npm start
```

Or start the backend in development mode, with automatic restarts on changes:

```sh
npm run dev
```

From the `client` directory:

```sh
npm run dev
```

## Available scripts

### From the project root

| Command                | Description                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `npm run install:all`  | Install dependencies for the root, backend, and frontend.                                                                        |
| `npm run dev`          | Start the API and Vite development server concurrently.                                                                          |
| `npm run lint`         | Run ESLint on the backend and frontend.                                                                                          |
| `npm test`             | Run backend tests with JSON and MongoDB storage, followed by frontend tests. The command exits with an error if any suite fails. |
| `npm run test:json`    | Run backend tests using JSON storage.                                                                                            |
| `npm run test:mongodb` | Run backend tests using MongoDB storage.                                                                                         |
| `npm run test:server`  | Run backend tests using both JSON and MongoDB storage.                                                                           |
| `npm run test:client`  | Run frontend tests with Vitest and coverage.                                                                                     |
| `npm run build`        | Build the frontend for production in `client/dist`.                                                                              |

### From `client`

| Command           | Description                                     |
| ----------------- | ----------------------------------------------- |
| `npm run dev`     | Start the Vite development server.              |
| `npm run build`   | Build the frontend for production.              |
| `npm run preview` | Preview the production build locally.           |
| `npm run lint`    | Run ESLint on the frontend.                     |
| `npm test`        | Run Vitest tests and generate coverage reports. |

### From `server`

| Command        | Description                                       |
| -------------- | ------------------------------------------------- |
| `npm start`    | Start the API server.                             |
| `npm run dev`  | Start the API with automatic restarts on changes. |
| `npm run lint` | Run ESLint on the backend.                        |
| `npm test`     | Run backend tests and generate coverage reports.  |

## Continuous integration

GitHub Actions runs the CI workflow on every pull request and every push to `master`.

The workflow:

- Checks out the repository.
- Requires a higher semantic version in `server/package.json` or `client/package.json` whenever files in the corresponding package change.
- Sets up the Node.js version specified in `.nvmrc`.
- Installs root, backend, and frontend dependencies using `npm ci`.
- Runs ESLint on the backend and frontend.
- Runs backend tests using JSON storage with temporary data files.
- Runs backend tests using MongoDB storage against a dedicated test database (`job_tracker_test`).
- Runs frontend tests using Vitest and its V8 coverage provider.
- Uploads coverage reports as a downloadable GitHub Actions artifact.
- Builds the frontend for production.

The MongoDB test service uses an isolated test database. Test configuration must never point to a production database or a database containing personal data.

Coverage artifacts are retained for 14 days. They can be downloaded from the **Artifacts** section of a completed workflow run.

The workflow uses read-only repository permissions and cancels superseded runs for the same branch or pull request.

The CI currently reports coverage but does not enforce minimum coverage thresholds.

## Data storage

The backend supports two storage implementations.

- **JSON:** Stores applications and contacts in `jobs.json` and `contacts.json` under `client/data` by default. On first read, the server creates the directory and any missing files with empty collections, without replacing existing files. Each JSON file also stores an internal `_lastId` value so that deleted record IDs are not reused.
- **MongoDB:** Stores applications and contacts in separate collections. A `_counters` collection maintains numeric record IDs so that IDs are not reused after deletion.

JSON tests use temporary data files so they do not modify regular application data.

MongoDB tests must use a dedicated test database, such as `job_tracker_test`, and must never run against a database containing production or personal data.

Back up JSON files or your MongoDB database before manually changing or replacing stored data.

### Applications

Application records are stored in the `applications` collection when using MongoDB, or in `jobs.json` when using JSON storage. The JSON file contains an object with an `applications` array and an internal `_lastId` value.

A record can contain the following fields:

| Field            | Description                                                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `id`             | Numeric record identifier, generated by the server.                                                                    |
| `company`        | Company or organization. Required.                                                                                     |
| `position`       | Job title. Required.                                                                                                   |
| `type`           | Application type: `industry` or `research`. Required.                                                                  |
| `country`        | Country. Required.                                                                                                     |
| `city`           | City. Optional.                                                                                                        |
| `appliedAt`      | Application timestamp. Must be a valid UTC ISO 8601 timestamp with milliseconds; the table displays only `YYYY-MM-DD`. |
| `scheduledAt`    | Optional scheduled follow-up timestamp in ISO 8601 format; `null` when not scheduled.                                  |
| `durationType`   | Contract duration type: empty string, `fixed`, or `indefinite`.                                                        |
| `durationMonths` | Positive integer for `fixed`; must be `null` for `indefinite` or an empty `durationType`.                              |
| `notes`          | Free-text notes or follow-up comments. Optional.                                                                       |
| `status`         | `pending`, `interview`, `offer`, `accepted`, `declined`, `rejected`, or `suspended`. New records default to `pending`. |
| `updatedAt`      | Server-managed UTC ISO 8601 timestamp for the most recent effective change.                                            |
| `history`        | Server-managed list of status changes, including the old value, new value, field, and change timestamp.                |

Example `jobs.json`:

```json
{
  "_lastId": 1,
  "applications": [
    {
      "id": 1,
      "appliedAt": "2026-10-01T09:30:15.123Z",
      "scheduledAt": "2026-11-25T10:00:00.000Z",
      "company": "Example Company",
      "position": "Software Engineer",
      "type": "industry",
      "country": "España",
      "city": "Madrid",
      "durationType": "fixed",
      "durationMonths": 12,
      "notes": "",
      "status": "pending",
      "updatedAt": "2026-10-01T09:30:15.123Z",
      "history": []
    }
  ]
}
```

When using JSON storage, use a top-level `applications` array. Each entry should have a unique numeric `id`, non-empty `company`, `position`, `type`, and `country`, a valid `appliedAt` timestamp, and a valid status.

Optional text fields can be empty strings. Omitted optional text fields are stored as empty strings. Explicit `null` values are not accepted for text fields.

Application duration rules:

- An empty `durationType` requires `durationMonths: null`.
- `fixed` requires a positive integer `durationMonths`.
- `indefinite` requires `durationMonths: null`.

When creating an application through the frontend, the current timestamp is assigned automatically. The API also requires `appliedAt` in the exact UTC ISO 8601 format `YYYY-MM-DDTHH:mm:ss.sssZ`. The server generates the record `id`.

### Contacts

Contact records are stored in the `contacts` collection when using MongoDB, or in `contacts.json` when using JSON storage. The JSON file contains an object with a `contacts` array and an internal `_lastId` value.

A record can contain the following fields:

| Field         | Description                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `id`          | Numeric record identifier, generated by the server.                                                                      |
| `contact`     | Contact person's name. Required.                                                                                         |
| `email`       | Email address or other contact detail. Required.                                                                         |
| `institution` | Company, university, or institution. Required.                                                                           |
| `department`  | Department or laboratory. Optional.                                                                                      |
| `city`        | City. Optional.                                                                                                          |
| `country`     | Country. Required.                                                                                                       |
| `contactedAt` | First-contact timestamp. Must be a valid UTC ISO 8601 timestamp with milliseconds; the table displays only `YYYY-MM-DD`. |
| `scheduledAt` | Optional scheduled follow-up timestamp in ISO 8601 format; `null` when not scheduled.                                    |
| `status`      | `pending`, `in_conversation`, `follow_up`, `completed`, `rejected`, or `suspended`. New records default to `pending`.    |
| `notes`       | Free-text notes or follow-up comments. Optional.                                                                         |
| `updatedAt`   | Server-managed UTC ISO 8601 timestamp for the most recent effective change.                                              |
| `history`     | Server-managed list of status changes, including the old value, new value, field, and change timestamp.                  |

Example `contacts.json`:

```json
{
  "_lastId": 1,
  "contacts": [
    {
      "id": 1,
      "contact": "Ana García",
      "email": "ana@example.com",
      "institution": "Acme Labs",
      "department": "Research",
      "city": "Madrid",
      "country": "España",
      "contactedAt": "2026-10-02T14:45:30.456Z",
      "scheduledAt": "2026-11-25T10:00:00.000Z",
      "status": "pending",
      "notes": "Asked for a meeting next week.",
      "updatedAt": "2026-10-02T14:45:30.456Z",
      "history": []
    }
  ]
}
```

When using JSON storage, use a top-level `contacts` array. Each entry should have a unique numeric `id`, non-empty `contact`, `email`, `institution`, and `country`, a valid `contactedAt` timestamp, and a valid status.

Optional text fields can be empty strings. Omitted optional text fields are stored as empty strings. Explicit `null` values are not accepted for text fields.

When creating a contact through the frontend, the current timestamp is assigned automatically. The API also requires `contactedAt` in the exact UTC ISO 8601 format `YYYY-MM-DDTHH:mm:ss.sssZ`. The server generates the record `id`.

### Record updates and history

Omit `id`, `updatedAt`, and `history` when creating or updating records through the API; these fields are managed by the server.

New records start with an empty `history`. The API updates `updatedAt` whenever a record has an effective change. It appends history entries only when the `status` changes.

The detail view builds the creation event from `appliedAt` or `contactedAt`. Records without status history remain readable.

### Stale records

Applications with status `pending` or `interview`, and contacts with status `pending` or `in_conversation`, are considered eligible for stale alerts.

A record is stale when more than 30 calendar days have elapsed since its most recent status change. If it has no valid status history, the application date (`appliedAt`) or contact date (`contactedAt`) is used instead.

The comparison uses UTC calendar days and ignores the time of day. Exactly 30 days does not qualify; the record must be older than 30 days.

The API provides dedicated endpoints to list and suspend eligible stale records. A record can only be suspended while its current status is eligible and it exceeds the stale limit.

## API

The API runs at [http://localhost:3001](http://localhost:3001). The frontend accesses it through the Vite proxy at `/api`.

Interactive API documentation is available at [http://localhost:3001/api-docs/](http://localhost:3001/api-docs/), and the OpenAPI specification is available at [http://localhost:3001/api-docs.json](http://localhost:3001/api-docs.json).

### HTTP errors

- Invalid input, malformed JSON, empty request bodies, empty update payloads, and invalid dates return `400 Bad Request`.
- Unknown record IDs return `404 Not Found`.
- Invalid application or contact status transitions return `409 Conflict`.
- Attempts to suspend a record whose status is not eligible or that is not older than 30 days return `400 Bad Request`.
- A record that changes before a suspension is completed can cause a `409 Conflict`.
- Requests from origins that are not allowed return `403 Forbidden`.
- JSON request bodies larger than the configured Express limit return `413 Payload Too Large`.

API errors are returned as JSON objects containing a `message` field and optional `description` and `details` entries.

### Health

| Method | Endpoint  | Description                             |
| ------ | --------- | --------------------------------------- |
| `GET`  | `/health` | Return `200` with `{ "status": "ok" }`. |

### Applications

| Method   | Endpoint                        | Description                                                                                                                                                                                                                                            |
| -------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`    | `/api/applications`             | Return `{ "applications": [...] }`.                                                                                                                                                                                                                    |
| `POST`   | `/api/applications`             | Create an application. Requires `company`, `position`, `type` (`industry` or `research`), `country`, and `appliedAt` as a UTC ISO 8601 timestamp. Status defaults to `pending`.                                                                        |
| `PATCH`  | `/api/applications/:id`         | Partially update an application's details, status, or notes. Editable fields: `company`, `position`, `type`, `city`, `country`, `durationType`, `durationMonths`, `appliedAt`, `status`, and `notes`. Status changes must follow the transition rules. |
| `GET`    | `/api/applications/old`         | Return eligible `pending` or `interview` applications older than 30 calendar days since their last status change, or since their application date if they have no status history.                                                                      |
| `PATCH`  | `/api/applications/:id/suspend` | Suspend an eligible stale `pending` or `interview` application. The response has status `suspended`.                                                                                                                                                   |
| `DELETE` | `/api/applications/:id`         | Delete an application; returns `204 No Content` on success.                                                                                                                                                                                            |

For application creation and updates, duration fields must follow these rules: `fixed` requires a positive integer `durationMonths`; `indefinite` requires `null`; an empty `durationType` also requires `null`.

### Contacts

| Method   | Endpoint                    | Description                                                                                                                                                                                                                         |
| -------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/contacts`             | Return `{ "contacts": [...] }`.                                                                                                                                                                                                     |
| `POST`   | `/api/contacts`             | Create a contact. Requires `contact`, `email`, `institution`, `country`, and `contactedAt` as a UTC ISO 8601 timestamp. Status defaults to `pending`.                                                                               |
| `PATCH`  | `/api/contacts/:id`         | Partially update a contact's details, status, or notes. Editable fields: `contact`, `email`, `institution`, `department`, `city`, `country`, `contactedAt`, `status`, and `notes`. Status changes must follow the transition rules. |
| `GET`    | `/api/contacts/old`         | Return eligible `pending` or `in_conversation` contacts older than 30 calendar days since their last status change, or since their contact date if they have no status history.                                                     |
| `PATCH`  | `/api/contacts/:id/suspend` | Suspend an eligible stale `pending` or `in_conversation` contact. The response has status `suspended`.                                                                                                                              |
| `DELETE` | `/api/contacts/:id`         | Delete a contact; returns `204 No Content` on success.                                                                                                                                                                              |

Example contact update request:

```json
{
  "status": "in_conversation",
  "notes": "Followed up"
}
```

### Contact status transitions

| Current status    | Allowed next statuses                                   |
| ----------------- | ------------------------------------------------------- |
| `pending`         | `in_conversation`, `follow_up`, `rejected`, `suspended` |
| `in_conversation` | `follow_up`, `completed`, `rejected`, `suspended`       |
| `follow_up`       | `in_conversation`                                       |
| `suspended`       | `in_conversation`, `follow_up`, `rejected`              |
| `completed`       | None                                                    |
| `rejected`        | None                                                    |

### Application status transitions

| Current status | Allowed next statuses                        |
| -------------- | -------------------------------------------- |
| `pending`      | `interview`, `rejected`, `suspended`         |
| `interview`    | `offer`, `declined`, `rejected`, `suspended` |
| `offer`        | `accepted`, `declined`                       |
| `suspended`    | `interview`, `rejected`                      |
| `accepted`     | None                                         |
| `declined`     | None                                         |
| `rejected`     | None                                         |

A status change outside the relevant transition table returns `409 Conflict`.

The table status controls and the record edit dialog expose only the allowed next statuses for the current record. A record with no allowed next statuses is shown with its status field disabled. `suspended` is not offered in these selectors; a record is suspended through the stale-items alert.

### CORS and persistence behavior

By default, the API allows browser requests from `http://localhost:3000` and `http://localhost:5173`. When configured, `RENDER_EXTERNAL_URL` is also allowed. Requests from other origins receive `403 Forbidden`.

JSON storage serializes write operations and writes updated data through a temporary file before replacing the original file. MongoDB storage uses database operations and an internal revision field to detect conflicting updates.

## Project structure

```text
.
├── package.json                    Root scripts for development, lint, tests and build
├── client/                         React frontend (Vite)
│   ├── data/                       Ignored local JSON data, created as needed
│   └── src/
│       ├── app/                    Application composition and app-level tests
│       ├── features/
│       │   ├── applications/       Application view, table and feature tests
│       │   └── contacts/           Contact view, notes, table and feature tests
│       ├── lib/                    Shared record field
│       ├── shared/
│       │   ├── api/                API request helper and tests
│       │   ├── components/         Shared UI components
│       │   ├── hooks/              Collection and pagination hooks with tests
│       │   └── lib/                Shared constants, utilities and tests
│       ├── test/                   Vitest setup and reusable test helpers
│       ├── main.jsx                Browser entry point
│       └── *.css                   Global styles
└── server/                         Express API
    ├── server.js                   Process startup and shutdown
    ├── src/
    │   ├── app.js                  Express app composition
    │   ├── domain/                 Validation, status transitions, record rules and HTTP errors
    │   ├── middleware/             Security and error handling
    │   ├── routes/                 Application and contact endpoints
    │   ├── storage/                Storage factory and JSON/MongoDB adapters
    │   └── db.js                   MongoDB connection lifecycle
    └── test/
        ├── integration/            HTTP/API behavior tests
        └── unit/                   Database and storage factory tests
```

Frontend coverage reports are generated in `client/coverage/`. Backend coverage reports are generated by c8. Coverage directories are generated locally and should not be committed to Git.
