# Blood Donation Alert System 🩸

Intelligent Blood Donation System with ML-based donor selection to improve notification accuracy and reduce donor fatigue.

## 🏗 Architecture

- **Monorepo**: Turborepo
- **Backend**: Bun + Node.js + Express + TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **ML Service**: Python + FastAPI + scikit-learn
- **Authentication**: JWT-based via Passport.js

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh/)
- [Docker](https://www.docker.com/) (for PostgreSQL)
- [Python 3.9+](https://www.python.org/)

### 1. Database Setup

Spin up the database using Docker Compose:

```bash
docker-compose up -d
```

Initialize the database:

```bash
cd packages/db
bun install
bunx prisma migrate dev
```

### 2. Backend API Setup

```bash
cd apps/api
bun install
bun run dev
```

### 3. ML Service Setup

```bash
cd ml-service
uv venv
source .venv/bin/activate  # On Windows use `.venv\Scripts\activate`
uv pip install -r requirements.txt

# Train the initial model
python model/train.py

# Run the service
python main.py
```

## 🧠 ML Intelligent Selection Flow

When a hospital creates a `BloodRequest`:

1.  **Filtering**: The system fetches users with the matching blood group, who are eligible (feasible = true) and haven't donated in the last 90 days.
2.  **Geo-Scoring**: Haversine distance is calculated between the hospital and eligible donors.
3.  **Feature Extraction**: For each donor within the radius, a feature vector is built:
    -   `distanceKm`
    -   `daysSinceLastDonation`
    -   `acceptanceRate` (totalAccepted / totalReceived)
    -   `requestHour`
    -   `requestDayOfWeek`
4.  **Prediction**: The API calls the ML microservice `/predict` endpoint.
5.  **Ranking**: The Python microservice (Logistic Regression) returns acceptance probabilities.
6.  **Notification**: The system sorts donors by descending probability and notifies the **top 20** donors via push notification.

## 📄 API Documentation

### Auth
- `POST /api/users/register`
- `POST /api/users/login`
- `POST /api/hospitals/register`
- `POST /api/hospitals/login`

### Operations
- `POST /api/blood-requests/create` (Hospital Auth)
- `POST /api/blood-requests/close/:id` (Hospital Auth)
- `POST /api/responses/accept` (User Auth)
- `POST /api/responses/reject` (User Auth)
- `POST /api/users/location` (User Auth)
- `GET /api/users/me` (User Auth)

## 🛠 Features

- **Strict Type Safety**: TypeScript across the whole monorepo.
- **Validation**: Request bodies validated using Zod.
- **Security**: Helmet, CORS, and Rate Limiting implemented.
- **Transactional Consistency**: Prisma transactions used for response handling.
- **Intelligent Feedback Loop**: Every user response (accept/reject) is recorded in `DonorHistory` to improve future ML training.
