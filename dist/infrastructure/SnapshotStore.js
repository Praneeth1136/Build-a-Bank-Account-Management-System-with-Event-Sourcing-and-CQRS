"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SnapshotStore = void 0;
const db_1 = require("./db");
class SnapshotStore {
    async saveSnapshot(snapshotId, aggregateId, snapshotData, lastEventNumber) {
        const text = `
      INSERT INTO snapshots (snapshot_id, aggregate_id, snapshot_data, last_event_number, created_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (aggregate_id) DO UPDATE 
      SET snapshot_id = EXCLUDED.snapshot_id,
          snapshot_data = EXCLUDED.snapshot_data,
          last_event_number = EXCLUDED.last_event_number,
          created_at = NOW()
    `;
        const values = [snapshotId, aggregateId, snapshotData, lastEventNumber];
        await (0, db_1.query)(text, values);
    }
    async getLatestSnapshot(aggregateId) {
        const res = await (0, db_1.query)('SELECT snapshot_id, aggregate_id, snapshot_data, last_event_number FROM snapshots WHERE aggregate_id = $1', [aggregateId]);
        if (res.rows.length === 0)
            return null;
        const row = res.rows[0];
        return {
            snapshotId: row.snapshot_id,
            aggregateId: row.aggregate_id,
            snapshotData: row.snapshot_data,
            lastEventNumber: row.last_event_number,
        };
    }
}
exports.SnapshotStore = SnapshotStore;
