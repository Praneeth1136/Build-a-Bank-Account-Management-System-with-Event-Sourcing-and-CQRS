import { query } from './db';

export interface Snapshot {
  snapshotId: string;
  aggregateId: string;
  snapshotData: any;
  lastEventNumber: number;
}

export class SnapshotStore {
  async saveSnapshot(
    snapshotId: string,
    aggregateId: string,
    snapshotData: any,
    lastEventNumber: number
  ): Promise<void> {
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
    await query(text, values);
  }

  async getLatestSnapshot(aggregateId: string): Promise<Snapshot | null> {
    const res = await query(
      'SELECT snapshot_id, aggregate_id, snapshot_data, last_event_number FROM snapshots WHERE aggregate_id = $1',
      [aggregateId]
    );

    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    return {
      snapshotId: row.snapshot_id,
      aggregateId: row.aggregate_id,
      snapshotData: row.snapshot_data,
      lastEventNumber: row.last_event_number,
    };
  }
}
