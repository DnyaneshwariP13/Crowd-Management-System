import { useMemo } from 'react';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { CrowdEntryRowViewModel } from '@/features/crowd-entries/adapters/entryExitAdapter';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

interface CrowdEntriesTableProps {
  records: CrowdEntryRowViewModel[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  isFetching?: boolean;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function CrowdEntriesTable({
  records,
  pageNumber,
  pageSize,
  totalPages,
  totalRecords,
  isFetching = false,
  onPageChange,
  onPageSizeChange,
}: CrowdEntriesTableProps) {
  const columns = useMemo<ColumnDef<CrowdEntryRowViewModel>[]>(
    () => [
      {
        accessorKey: 'personName',
        header: 'Visitor Name',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <ProfileAvatar
              seed={row.original.personId || row.original.personName}
              name={row.original.personName}
              size="sm"
            />
            <span className="font-medium text-foreground">
              {row.original.personName}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'gender',
        header: 'Gender',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.gender}</span>
        ),
      },
      {
        accessorKey: 'statusLabel',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.statusLabel}
            tone={row.original.isInside ? 'success' : 'neutral'}
          />
        ),
      },
      {
        accessorKey: 'zoneName',
        header: 'Zone',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.zoneName}</span>
        ),
      },
      {
        accessorKey: 'entryLocal',
        header: 'Entry Time',
        cell: ({ row }) => (
          <span className="tabular-nums text-foreground">
            {row.original.entryLocal}
          </span>
        ),
      },
      {
        accessorKey: 'exitLocal',
        header: 'Exit Time',
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.exitLocal}
          </span>
        ),
      },
      {
        accessorKey: 'formattedDwell',
        header: 'Dwell Time',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium text-foreground">
            {row.original.formattedDwell}
          </span>
        ),
      },
    ],
    [],
  );

  const table = useReactTable({
    data: records,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.max(1, totalPages),
  });

  const safeTotalPages = Math.max(1, totalPages);
  const canPrevious = pageNumber > 1 && !isFetching;
  const canNext = pageNumber < safeTotalPages && !isFetching;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table aria-label="Visitor entry and exit records">
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="h-11 text-[11px]">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className="hover:bg-muted/40">
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className="py-3.5 text-[13px] sm:text-sm"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Server-side Pagination Footer */}
      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground tabular-nums">
          Total records:{' '}
          <span className="font-semibold text-foreground">
            {totalRecords.toLocaleString()}
          </span>
          {isFetching ? ' • Updating…' : ''}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Label
              htmlFor="entries-page-size"
              className="text-xs text-muted-foreground"
            >
              Rows
            </Label>
            <select
              id="entries-page-size"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-muted-foreground tabular-nums">
            Page{' '}
            <span className="font-semibold text-foreground">{pageNumber}</span>{' '}
            of{' '}
            <span className="font-semibold text-foreground">
              {safeTotalPages}
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canPrevious}
              onClick={() => onPageChange(pageNumber - 1)}
              aria-label="Previous page"
              className="h-8 rounded-lg"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canNext}
              onClick={() => onPageChange(pageNumber + 1)}
              aria-label="Next page"
              className="h-8 rounded-lg"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
