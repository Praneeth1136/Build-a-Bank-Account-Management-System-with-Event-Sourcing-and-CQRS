"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventStore = void 0;
const db_1 = require("./db");
class EventStore {
    async appendEvents(aggregateId, aggregateType, version, events) {
        if (events.length === 0)
            return;
        const client = await (0, db_1.getClient)();
        try {
            await client.query('BEGIN');
            for (const event of events) {
                const text = `
          INSERT INTO events(
            event_id, aggregate_id, aggregate_type, event_type, 
            event_data, event_number, timestamp, version
          ) VALUES($1, $2, $3, $4, $5, $6, $7, $8)
        `;
                const values = [
                    event.eventId,
                    event.aggregateId,
                    event.aggregateType,
                    event.eventType,
                    event.eventData,
                    event.eventNumber,
                    event.timestamp,
                    event.version || 1,
                ];
                await client.query(text, values);
            }
            await client.query('COMMIT');
        }
        catch (e) {
            await client.query('ROLLBACK');
            throw e;
        }
        finally {
            client.release();
        }
    }
    async getEvents(aggregateId, fromEventNumber = 0) {
        const res = await (0, db_1.query)('SELECT * FROM events WHERE aggregate_id = $1 AND event_number > $2 ORDER BY event_number ASC', [aggregateId, fromEventNumber]);
        return res.rows.map(this.mapRowToEvent);
    }
    async getAllEvents() {
        const res = await (0, db_1.query)('SELECT * FROM events ORDER BY timestamp ASC, event_number ASC');
        return res.rows.map(this.mapRowToEvent);
    }
    async getTotalEventCount() {
        const res = await (0, db_1.query)('SELECT COUNT(*) FROM events');
        return parseInt(res.rows[0].count, 10);
    }
    mapRowToEvent(row) {
        return {
            eventId: row.event_id,
            aggregateId: row.aggregate_id,
            aggregateType: row.aggregate_type,
            eventType: row.event_type,
            eventData: row.event_data,
            eventNumber: row.event_number,
            timestamp: row.timestamp.toISOString(),
            version: row.version,
        };
    }
}
exports.EventStore = EventStore;
