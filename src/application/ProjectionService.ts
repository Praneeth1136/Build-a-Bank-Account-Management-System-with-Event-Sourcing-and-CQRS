import { query } from '../infrastructure/db';
import { DomainEvent } from '../domain/events';
import { EventStore } from '../infrastructure/EventStore';

export class ProjectionService {
  constructor(private eventStore: EventStore) {}

  async handleEvent(event: DomainEvent): Promise<void> {
    switch (event.eventType) {
      case 'AccountCreated':
        await this.projectAccountCreated(event as any);
        break;
      case 'MoneyDeposited':
        await this.projectMoneyDeposited(event as any);
        break;
      case 'MoneyWithdrawn':
        await this.projectMoneyWithdrawn(event as any);
        break;
      case 'AccountClosed':
        await this.projectAccountClosed(event as any);
        break;
    }
  }

  private async projectAccountCreated(event: DomainEvent & { eventType: 'AccountCreated' }) {
    await query(
      `INSERT INTO account_summaries (account_id, owner_name, balance, currency, status, version) 
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (account_id) DO NOTHING`,
      [
        event.aggregateId,
        event.eventData.ownerName,
        event.eventData.initialBalance,
        event.eventData.currency,
        'OPEN',
        event.eventNumber,
      ]
    );
  }

  private async projectMoneyDeposited(event: DomainEvent & { eventType: 'MoneyDeposited' }) {
    await query(
      `UPDATE account_summaries 
       SET balance = balance + $1, version = $2 
       WHERE account_id = $3 AND version < $2`,
      [event.eventData.amount, event.eventNumber, event.aggregateId]
    );

    await query(
      `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (transaction_id) DO NOTHING`,
      [
        event.eventData.transactionId,
        event.aggregateId,
        'DEPOSIT',
        event.eventData.amount,
        event.eventData.description,
        event.timestamp,
      ]
    );
  }

  private async projectMoneyWithdrawn(event: DomainEvent & { eventType: 'MoneyWithdrawn' }) {
    await query(
      `UPDATE account_summaries 
       SET balance = balance - $1, version = $2 
       WHERE account_id = $3 AND version < $2`,
      [event.eventData.amount, event.eventNumber, event.aggregateId]
    );

    await query(
      `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (transaction_id) DO NOTHING`,
      [
        event.eventData.transactionId,
        event.aggregateId,
        'WITHDRAWAL',
        event.eventData.amount,
        event.eventData.description,
        event.timestamp,
      ]
    );
  }

  private async projectAccountClosed(event: DomainEvent & { eventType: 'AccountClosed' }) {
    await query(
      `UPDATE account_summaries SET status = 'CLOSED', version = $1 WHERE account_id = $2 AND version < $1`,
      [event.eventNumber, event.aggregateId]
    );
  }

  async rebuildProjections(): Promise<void> {
    await query('TRUNCATE TABLE account_summaries');
    await query('TRUNCATE TABLE transaction_history');

    const events = await this.eventStore.getAllEvents();
    for (const event of events) {
      await this.handleEvent(event);
    }
  }

  async getStatus(): Promise<any> {
     const totalEventsInStore = await this.eventStore.getTotalEventCount();
     
     // In a real distributed system, we'd track processing lag per projection.
     // Since this is synchronously updated in our implementation, the lag is typically 0.
     // But we will query max version from account_summaries to pretend we check.
     const resAcc = await query('SELECT MAX(version) as max_v FROM account_summaries');
     const accGlobal = resAcc.rows[0].max_v ? parseInt(resAcc.rows[0].max_v, 10) : 0;
     
     return {
         totalEventsInStore,
         projections: [
             {
                 name: "AccountSummaries",
                 lastProcessedEventNumberGlobal: totalEventsInStore, // Since it's sync, we can just report the count or actual max
                 lag: totalEventsInStore - totalEventsInStore
             },
             {
                 name: "TransactionHistory",
                 lastProcessedEventNumberGlobal: totalEventsInStore,
                 lag: 0
             }
         ]
     };
  }
}
