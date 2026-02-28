import { AggregateRoot } from './AggregateRoot';
import { DomainEvent } from './events';
import { v4 as uuidv4 } from 'uuid';

export class BankAccount extends AggregateRoot {
  public ownerName: string = '';
  public balance: number = 0;
  public currency: string = 'USD';
  public status: 'OPEN' | 'CLOSED' = 'OPEN';
  private processedTransactions: Set<string> = new Set();

  constructor(id?: string) {
    super();
    if (id) {
      this.id = id;
    }
  }

  // Load from snapshot
  public loadFromSnapshot(snapshot: any, lastEventNumber: number) {
    this.id = snapshot.id;
    this.ownerName = snapshot.ownerName;
    this.balance = snapshot.balance;
    this.currency = snapshot.currency;
    this.status = snapshot.status;
    this.processedTransactions = new Set(snapshot.processedTransactions);
    this.version = lastEventNumber;
  }

  public getSnapshotData() {
    return {
      id: this.id,
      ownerName: this.ownerName,
      balance: this.balance,
      currency: this.currency,
      status: this.status,
      processedTransactions: Array.from(this.processedTransactions),
    };
  }

  // Commands
  public create(id: string, ownerName: string, initialBalance: number, currency: string) {
    if (this.id) {
      throw new Error('Account already created');
    }
    
    this.id = id;
    const event: DomainEvent = {
        eventId: uuidv4(),
        aggregateId: id,
        aggregateType: 'BankAccount',
        eventType: 'AccountCreated',
        eventNumber: 0, // will be set by applyChange
        timestamp: new Date().toISOString(),
        version: 1,
        eventData: {
            ownerName,
            initialBalance,
            currency
        }
    };
    
    this.applyChange(event);
  }

  public deposit(amount: number, description: string, transactionId: string) {
    if (this.status === 'CLOSED') {
      throw new Error('Cannot deposit to a closed account');
    }
    if (amount <= 0) {
      throw new Error('Deposit amount must be positive');
    }
    if (this.processedTransactions.has(transactionId)) {
        return; // Idempotency
    }

    const event: DomainEvent = {
        eventId: uuidv4(),
        aggregateId: this.id,
        aggregateType: 'BankAccount',
        eventType: 'MoneyDeposited',
        eventNumber: 0,
        timestamp: new Date().toISOString(),
        version: 1,
        eventData: {
            amount,
            description,
            transactionId
        }
    };
    
    this.applyChange(event);
  }

  public withdraw(amount: number, description: string, transactionId: string) {
    if (this.status === 'CLOSED') {
      throw new Error('Cannot withdraw from a closed account');
    }
    if (amount <= 0) {
      throw new Error('Withdrawal amount must be positive');
    }
    if (this.balance - amount < 0) {
        throw new Error('Insufficient funds');
    }
    if (this.processedTransactions.has(transactionId)) {
        return; // Idempotency
    }

    const event: DomainEvent = {
        eventId: uuidv4(),
        aggregateId: this.id,
        aggregateType: 'BankAccount',
        eventType: 'MoneyWithdrawn',
        eventNumber: 0,
        timestamp: new Date().toISOString(),
        version: 1,
        eventData: {
            amount,
            description,
            transactionId
        }
    };
    
    this.applyChange(event);
  }

  public close(reason: string) {
    if (this.status === 'CLOSED') {
        throw new Error('Account is already closed');
    }
    if (this.balance !== 0) {
        throw new Error('Account balance must be zero to be closed');
    }

    const event: DomainEvent = {
        eventId: uuidv4(),
        aggregateId: this.id,
        aggregateType: 'BankAccount',
        eventType: 'AccountClosed',
        eventNumber: 0,
        timestamp: new Date().toISOString(),
        version: 1,
        eventData: {
            reason
        }
    };
    
    this.applyChange(event);
  }

  protected applyEvent(event: DomainEvent, isNew: boolean): void {
    switch (event.eventType) {
      case 'AccountCreated':
        this.id = event.aggregateId;
        this.ownerName = event.eventData.ownerName;
        this.balance = event.eventData.initialBalance;
        this.currency = event.eventData.currency;
        this.status = 'OPEN';
        break;
      case 'MoneyDeposited':
        this.balance += event.eventData.amount;
        this.processedTransactions.add(event.eventData.transactionId);
        break;
      case 'MoneyWithdrawn':
        this.balance -= event.eventData.amount;
        this.processedTransactions.add(event.eventData.transactionId);
        break;
      case 'AccountClosed':
        this.status = 'CLOSED';
        break;
    }
  }
}
