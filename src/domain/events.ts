export type EventType =
  | 'AccountCreated'
  | 'MoneyDeposited'
  | 'MoneyWithdrawn'
  | 'AccountClosed';

export interface BaseEvent {
  eventId: string;
  aggregateId: string;
  aggregateType: string;
  eventType: EventType;
  eventNumber: number;
  timestamp: string;
  version: number;
}

export interface AccountCreatedEventData {
  ownerName: string;
  initialBalance: number;
  currency: string;
}

export interface MoneyDepositedEventData {
  amount: number;
  description: string;
  transactionId: string;
}

export interface MoneyWithdrawnEventData {
  amount: number;
  description: string;
  transactionId: string;
}

export interface AccountClosedEventData {
  reason: string;
}

export interface AccountCreatedEvent extends BaseEvent {
  eventType: 'AccountCreated';
  eventData: AccountCreatedEventData;
}

export interface MoneyDepositedEvent extends BaseEvent {
  eventType: 'MoneyDeposited';
  eventData: MoneyDepositedEventData;
}

export interface MoneyWithdrawnEvent extends BaseEvent {
  eventType: 'MoneyWithdrawn';
  eventData: MoneyWithdrawnEventData;
}

export interface AccountClosedEvent extends BaseEvent {
  eventType: 'AccountClosed';
  eventData: AccountClosedEventData;
}

export type DomainEvent =
  | AccountCreatedEvent
  | MoneyDepositedEvent
  | MoneyWithdrawnEvent
  | AccountClosedEvent;
