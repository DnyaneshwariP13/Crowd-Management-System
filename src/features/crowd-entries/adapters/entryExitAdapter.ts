import type {
  EntryExitRecord,
  EntryExitResponse,
} from '@/features/crowd-entries/schemas/entryExitSchema';

export interface CrowdEntryRowViewModel {
  personId: string;
  personName: string;
  gender: string;
  zoneId: string;
  zoneName: string;
  severity: string;
  entryUtc: number;
  entryLocal: string;
  exitUtc: number | null;
  exitLocal: string;
  isInside: boolean;
  statusLabel: 'Inside' | 'Exited';
  dwellMinutes: number | null;
  formattedDwell: string;
}

export interface CrowdEntriesPageViewModel {
  siteId: string;
  totalRecords: number;
  totalPages: number;
  pageNumber: number;
  pageSize: number;
  records: CrowdEntryRowViewModel[];
}

export function adaptEntryExitRecord(
  record: EntryExitRecord,
): CrowdEntryRowViewModel {
  const isInside = record.exitUtc === null;
  const formattedDwell =
    typeof record.dwellMinutes === 'number' &&
    Number.isFinite(record.dwellMinutes)
      ? `${record.dwellMinutes.toFixed(1)} min`
      : '—';

  const rawGender =
    typeof record.gender === 'string' && record.gender.trim().length > 0
      ? record.gender.trim()
      : '—';

  return {
    personId: record.personId,
    personName: record.personName.trim() || 'Unknown',
    gender: rawGender,
    zoneId: record.zoneId,
    zoneName: record.zoneName || '—',
    severity: record.severity || 'unknown',
    entryUtc: record.entryUtc,
    entryLocal: record.entryLocal || '—',
    exitUtc: record.exitUtc,
    exitLocal: record.exitLocal ?? '—',
    isInside,
    statusLabel: isInside ? 'Inside' : 'Exited',
    dwellMinutes: record.dwellMinutes,
    formattedDwell,
  };
}

export function adaptEntryExitResponse(
  response: EntryExitResponse,
): CrowdEntriesPageViewModel {
  return {
    siteId: response.siteId,
    totalRecords: Math.max(0, response.totalRecords),
    totalPages: Math.max(0, response.totalPages),
    pageNumber: response.pageNumber,
    pageSize: response.pageSize,
    records: response.records.map(adaptEntryExitRecord),
  };
}
