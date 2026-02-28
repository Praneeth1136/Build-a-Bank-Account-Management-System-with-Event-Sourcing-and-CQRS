"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AggregateRoot = void 0;
class AggregateRoot {
    id = '';
    version = 0;
    uncommittedEvents = [];
    getUncommittedEvents() {
        return this.uncommittedEvents;
    }
    clearUncommittedEvents() {
        this.uncommittedEvents = [];
    }
    loadFromHistory(events) {
        for (const event of events) {
            this.applyEvent(event, false);
            this.version = event.eventNumber;
        }
    }
    applyChange(event) {
        this.version++;
        event.eventNumber = this.version;
        this.applyEvent(event, true);
        this.uncommittedEvents.push(event);
    }
}
exports.AggregateRoot = AggregateRoot;
