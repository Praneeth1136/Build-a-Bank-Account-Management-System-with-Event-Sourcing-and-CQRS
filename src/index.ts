import express from 'express';
import dotenv from 'dotenv';
import { EventStore } from './infrastructure/EventStore';
import { SnapshotStore } from './infrastructure/SnapshotStore';
import { ProjectionService } from './application/ProjectionService';
import { AccountService } from './application/AccountService';
import { QueryService } from './application/QueryService';

import { setupRoutes } from './api/routes';


dotenv.config();

const app = express();
app.use(express.json());

// Initialize infrastructure
const eventStore = new EventStore();
const snapshotStore = new SnapshotStore();

// Initialize application services
const projectionService = new ProjectionService(eventStore);
const accountService = new AccountService(eventStore, snapshotStore, projectionService);
const queryService = new QueryService(eventStore);

// Setup routes
const apiRouter = setupRoutes(accountService, queryService, projectionService);
app.use('/api', apiRouter);

// Health check needed by Docker
app.get('/api/health', (req, res) => {
  res.status(200).send('OK');
});

// For docker healthcheck specifically mentioned in instructions
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

const PORT = process.env.API_PORT || 8080;

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
