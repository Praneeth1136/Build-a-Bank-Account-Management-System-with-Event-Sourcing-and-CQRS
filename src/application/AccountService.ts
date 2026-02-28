import { BankAccount } from '../domain/BankAccount';
import { EventStore } from '../infrastructure/EventStore';
import { SnapshotStore } from '../infrastructure/SnapshotStore';
import { ProjectionService } from './ProjectionService';

import { v4 as uuidv4 } from 'uuid';

export class AccountService {
  constructor(
    private eventStore: EventStore,
    private snapshotStore: SnapshotStore,
    private projectionService: ProjectionService
  ) {}

  private async loadAccount(id: string): Promise<BankAccount> {
    const account = new BankAccount();
    const snapshot = await this.snapshotStore.getLatestSnapshot(id);
    let fromEventNumber = 0;

    if (snapshot) {
      account.loadFromSnapshot(snapshot.snapshotData, snapshot.lastEventNumber);
      fromEventNumber = snapshot.lastEventNumber;
    }

    const events = await this.eventStore.getEvents(id, fromEventNumber);
    if (!snapshot && events.length === 0) {
      return account; // New unsaved account
    }

    account.loadFromHistory(events);
    return account;
  }

  private async saveAccount(account: BankAccount): Promise<void> {
    const uncommittedEvents = account.getUncommittedEvents();
    if (uncommittedEvents.length === 0) return;

    await this.eventStore.appendEvents(
      account.id,
      'BankAccount',
      account.version,
      uncommittedEvents
    );

    for (const event of uncommittedEvents) {
      await this.projectionService.handleEvent(event);
    }

    // Snapshot logic
    if (account.version > 0 && account.version % 50 === 0) {
      await this.snapshotStore.saveSnapshot(
        uuidv4(),
        account.id,
        account.getSnapshotData(),
        account.version
      );
    }

    account.clearUncommittedEvents();
  }

  async createAccount(id: string, ownerName: string, initialBalance: number, currency: string) {
    const account = await this.loadAccount(id);
    if (account.id) {
       throw new Error('Account already created');
    }
    account.create(id, ownerName, initialBalance, currency);
    await this.saveAccount(account);
  }

  async deposit(id: string, amount: number, description: string, transactionId: string) {
    const account = await this.loadAccount(id);
    if (!account.id) {
      throw new Error('Account not found');
    }
    account.deposit(amount, description, transactionId);
    await this.saveAccount(account);
  }

  async withdraw(id: string, amount: number, description: string, transactionId: string) {
    const account = await this.loadAccount(id);
    if (!account.id) {
      throw new Error('Account not found');
    }
    account.withdraw(amount, description, transactionId);
    await this.saveAccount(account);
  }

  async closeAccount(id: string, reason: string) {
    const account = await this.loadAccount(id);
    if (!account.id) {
      throw new Error('Account not found');
    }
    account.close(reason);
    await this.saveAccount(account);
  }
}
