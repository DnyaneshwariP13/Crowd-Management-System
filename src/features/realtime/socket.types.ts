export type SocketConnectionStatus =
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'disconnected'
  | 'offline'
  | 'stale'
  | 'error';

export interface LiveOccupancyEvent {
  eventId?: string;
  tenantId?: string;
  siteId?: string;
  zoneId?: string;
  zoneName?: string;
  floor?: string;
  occupancy: number;
  timestampUtc: number;
}

export interface AlertEvent {
  eventId?: string;
  tenantId?: string;
  siteId?: string;
  zoneId?: string;
  zoneName?: string;
  action: 'entry' | 'exit' | string;
  severity?: string;
  personName?: string;
  timestampUtc: number;
}
