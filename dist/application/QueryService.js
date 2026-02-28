"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryService = void 0;
const db_1 = require("../infrastructure/db");
class QueryService {
    eventStore;
    constructor(eventStore) {
        this.eventStore = eventStore;
    }
    async getAccount(accountId) {
        const res = await (0, db_1.query)('SELECT * FROM account_summaries WHERE account_id = $1', [accountId]);
        if (res.rows.length === 0)
            return null;
        const row = res.rows[0];
        return {
            accountId: row.account_id,
            ownerName: row.owner_name,
            balance: parseFloat(row.balance),
            currency: row.currency,
            status: row.status,
        };
    }
    async getTransactionHistory(accountId, page = 1, pageSize = 10) {
        const offset = (page - 1) * pageSize;
        const countRes = await (0, db_1.query)('SELECT COUNT(*) FROM transaction_history WHERE account_id = $1', [accountId]);
        const totalCount = parseInt(countRes.rows[0].count, 10);
        const totalPages = Math.ceil(totalCount / pageSize);
        const res = await (0, db_1.query)('SELECT * FROM transaction_history WHERE account_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3', [accountId, pageSize, offset]);
        const items = res.rows.map(row => ({
            transactionId: row.transaction_id,
            type: row.type,
            amount: parseFloat(row.amount),
            description: row.description,
            timestamp: row.timestamp.toISOString(),
        }));
        return {
            currentPage: page,
            pageSize,
            totalPages,
            totalCount,
            items,
        };
    }
    async getAccountEvents(accountId) {
        const events = await this.eventStore.getEvents(accountId);
        return events.map(e => ({
            eventId: e.eventId,
            eventType: e.eventType,
            eventNumber: e.eventNumber,
            data: e.eventData,
            timestamp: e.timestamp,
        }));
    }
    async getBalanceAtTimestamp(accountId, timestamp) {
        const events = await this.eventStore.getEvents(accountId);
        const targetDate = new Date(timestamp).getTime();
        let balance = 0;
        let hasCreatedEvent = false;
        // Time travel logic exactly by recreating balance up to the given time
        for (const event of events) {
            if (new Date(event.timestamp).getTime() > targetDate) {
                break; // Stop replaying once we pass the target time
            }
            if (event.eventType === 'AccountCreated') {
                hasCreatedEvent = true;
                balance = event.eventData.initialBalance;
            }
            else if (event.eventType === 'MoneyDeposited') {
                balance += event.eventData.amount;
            }
            else if (event.eventType === 'MoneyWithdrawn') {
                balance -= event.eventData.amount;
            }
        }
        if (!hasCreatedEvent) {
            return null;
        }
        return {
            accountId,
            balanceAt: balance,
            timestamp,
        };
    }
}
exports.QueryService = QueryService;
