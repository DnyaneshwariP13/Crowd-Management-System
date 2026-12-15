import { describe, expect, it } from 'vitest';
import { queryKeys } from '@/lib/queryKeys';

describe('queryKeys factory', () => {
  it('produces deterministic site and analytics keys with parameters', () => {
    expect(queryKeys.sites.all()).toEqual(['sites']);
    expect(queryKeys.sites.detail('SITE-1')).toEqual(['sites', 'SITE-1']);

    const range = { siteId: 'SITE-1', fromUtc: 1000, toUtc: 2000 };
    expect(queryKeys.analytics.dwell(range)).toEqual([
      'analytics',
      'dwell',
      range,
    ]);
    expect(queryKeys.analytics.footfall(range)).toEqual([
      'analytics',
      'footfall',
      range,
    ]);
    expect(queryKeys.analytics.occupancy(range)).toEqual([
      'analytics',
      'occupancy',
      range,
    ]);
    expect(queryKeys.analytics.demographics(range)).toEqual([
      'analytics',
      'demographics',
      range,
    ]);

    const paged = { ...range, pageNumber: 2, pageSize: 50 };
    expect(queryKeys.analytics.entryExit(paged)).toEqual([
      'analytics',
      'entry-exit',
      paged,
    ]);
  });
});
