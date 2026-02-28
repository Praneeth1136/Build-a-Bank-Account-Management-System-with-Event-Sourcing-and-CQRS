"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankAccount = void 0;
const AggregateRoot_1 = require("./AggregateRoot");
const uuid_1 = require("uuid");
class BankAccount extends AggregateRoot_1.AggregateRoot {
    ownerName = '';
    balance = 0;
    currency = 'USD';
    status = 'OPEN';
    processedTransactions = new Set();
    constructor(id) {
        super();
        if (id) {
            this.id = id;
        }
    }
    // Load from snapshot
    loadFromSnapshot(snapshot, lastEventNumber) {
        this.id = snapshot.id;
        this.ownerName = snapshot.ownerName;
        this.balance = snapshot.balance;
        this.currency = snapshot.currency;
        this.status = snapshot.status;
        this.processedTransactions = new Set(snapshot.processedTransactions);
        this.version = lastEventNumber;
    }
    getSnapshotData() {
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
    create(id, ownerName, initialBalance, currency) {
        if (this.id) {
            throw new Error('Account already created');
        }
        this.id = id;
        const event = {
            eventId: (0, uuid_1.v4)(),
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
    deposit(amount, description, transactionId) {
        if (this.status === 'CLOSED') {
            throw new Error('Cannot deposit to a closed account');
        }
        if (amount <= 0) {
            throw new Error('Deposit amount must be positive');
        }
        if (this.processedTransactions.has(transactionId)) {
            return; // Idempotency
        }
        const event = {
            eventId: (0, uuid_1.v4)(),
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
    withdraw(amount, description, transactionId) {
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
        const event = {
            eventId: (0, uuid_1.v4)(),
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
    close(reason) {
        if (this.status === 'CLOSED') {
            throw new Error('Account is already closed');
        }
        if (this.balance !== 0) {
            throw new Error('Account balance must be zero to be closed');
        }
        const event = {
            eventId: (0, uuid_1.v4)(),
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
    applyEvent(event, isNew) {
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
exports.BankAccount = BankAccount;
