"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountService = void 0;
const BankAccount_1 = require("../domain/BankAccount");
const uuid_1 = require("uuid");
class AccountService {
    eventStore;
    snapshotStore;
    projectionService;
    constructor(eventStore, snapshotStore, projectionService) {
        this.eventStore = eventStore;
        this.snapshotStore = snapshotStore;
        this.projectionService = projectionService;
    }
    async loadAccount(id) {
        const account = new BankAccount_1.BankAccount();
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
    async saveAccount(account) {
        const uncommittedEvents = account.getUncommittedEvents();
        if (uncommittedEvents.length === 0)
            return;
        await this.eventStore.appendEvents(account.id, 'BankAccount', account.version, uncommittedEvents);
        for (const event of uncommittedEvents) {
            await this.projectionService.handleEvent(event);
        }
        // Snapshot logic
        if (account.version > 0 && account.version % 50 === 0) {
            await this.snapshotStore.saveSnapshot((0, uuid_1.v4)(), account.id, account.getSnapshotData(), account.version);
        }
        account.clearUncommittedEvents();
    }
    async createAccount(id, ownerName, initialBalance, currency) {
        const account = await this.loadAccount(id);
        if (account.id) {
            throw new Error('Account already created');
        }
        account.create(id, ownerName, initialBalance, currency);
        await this.saveAccount(account);
    }
    async deposit(id, amount, description, transactionId) {
        const account = await this.loadAccount(id);
        if (!account.id) {
            throw new Error('Account not found');
        }
        account.deposit(amount, description, transactionId);
        await this.saveAccount(account);
    }
    async withdraw(id, amount, description, transactionId) {
        const account = await this.loadAccount(id);
        if (!account.id) {
            throw new Error('Account not found');
        }
        account.withdraw(amount, description, transactionId);
        await this.saveAccount(account);
    }
    async closeAccount(id, reason) {
        const account = await this.loadAccount(id);
        if (!account.id) {
            throw new Error('Account not found');
        }
        account.close(reason);
        await this.saveAccount(account);
    }
}
exports.AccountService = AccountService;
