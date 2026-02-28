import {
  DomainEvent,
  AccountCreatedEventData,
  MoneyDepositedEventData,
  MoneyWithdrawnEventData,
  AccountClosedEventData
} from './events';

export abstract class AggregateRoot {
  public id: string = '';
  public version: number = 0;
  protected uncommittedEvents: DomainEvent[] = [];

  public getUncommittedEvents(): DomainEvent[] {
    return this.uncommittedEvents;
  }

  public clearUncommittedEvents(): void {
    this.uncommittedEvents = [];
  }

  public loadFromHistory(events: DomainEvent[]): void {
    for (const event of events) {
      this.applyEvent(event, false);
      this.version = event.eventNumber;
    }
  }

  protected applyChange(event: DomainEvent): void {
    this.version++;
    event.eventNumber = this.version;
    this.applyEvent(event, true);
    this.uncommittedEvents.push(event);
  }

  protected abstract applyEvent(event: DomainEvent, isNew: boolean): void;
}
