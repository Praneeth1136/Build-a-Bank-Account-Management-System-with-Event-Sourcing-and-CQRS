"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const EventStore_1 = require("./infrastructure/EventStore");
const SnapshotStore_1 = require("./infrastructure/SnapshotStore");
const ProjectionService_1 = require("./application/ProjectionService");
const AccountService_1 = require("./application/AccountService");
const QueryService_1 = require("./application/QueryService");
const routes_1 = require("./api/routes");
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use(express_1.default.json());
// Initialize infrastructure
const eventStore = new EventStore_1.EventStore();
const snapshotStore = new SnapshotStore_1.SnapshotStore();
// Initialize application services
const projectionService = new ProjectionService_1.ProjectionService(eventStore);
const accountService = new AccountService_1.AccountService(eventStore, snapshotStore, projectionService);
const queryService = new QueryService_1.QueryService(eventStore);
// Setup routes
const apiRouter = (0, routes_1.setupRoutes)(accountService, queryService, projectionService);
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
