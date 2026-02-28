# Bank Account Management System (Event Sourcing & CQRS)

A fully functional bank account management API using Event Sourcing and Command Query Responsibility Segregation (CQRS).

## Features
- **Event Sourcing**: Every state change (Account Created, Deposited, Withdrawn, Closed) is stored as an immutable event.
- **CQRS**: Clean separation of writes (Command Handlers) and reads (Query Projections).
- **Projections**: Read models (`account_summaries`, `transaction_history`) are built synchronously for optimized querying.
- **Snapshotting**: To avoid long stream replays, state snapshots are automatically saved after every 50 events per account.
- **Time Travel**: Features an endpoint to reconstruct aggregate state at any given timestamp.
- **Containerized**: Fully configured with Docker & Docker Compose for `app` (Node.js/Express) and `db` (PostgreSQL).

## Environment Setup
Make sure to create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

## Running the Application
The entire application (API and Database) can be started with a single command:

```bash
docker-compose up -d --build
```
This will start PostgreSQL and the Node.js API (exposed locally on port `8081` by default). The PostgreSQL schema will be seeded automatically via `./seeds/init.sql`.

## Architecture Details
- **Command Side**: Validates actions and appends events using aggregate roots (`BankAccount`). Validations use aggregate state loaded from Event Store + Snapshots.
- **Read Side**: Listens to domain events and updates projections (`account_summaries`).

## Available Endpoints

### Commands
- `POST /api/accounts` (Create Account)
- `POST /api/accounts/{accountId}/deposit`
- `POST /api/accounts/{accountId}/withdraw`
- `POST /api/accounts/{accountId}/close`

### Queries
- `GET /api/accounts/{accountId}` (Get Current State)
- `GET /api/accounts/{accountId}/events` (Get Full Event Stream)
- `GET /api/accounts/{accountId}/transactions` (Paginated Transaction History)
- `GET /api/accounts/{accountId}/balance-at/{timestamp}` (Time Travel Balance)

### System
- `POST /api/projections/rebuild` (Rebuild Read Models)
- `GET /api/projections/status` (Get Lag Status)
