"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/components/ui/utils";
import {
  ExpandedState,
  FilterFn,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getGroupedRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  GroupingState,
  SortingState,
  ColumnDef as TanstackColumnDef,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet, MoreHorizontal, Search } from "lucide-react";
import { ReactNode, useEffect, useMemo, useState } from "react";

export interface ColumnDef<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  align?: "left" | "center" | "right";
  render?: (value: unknown, row: T) => ReactNode;
}

export interface RowAction<T = any> {
  label: string | ((row: T) => string);
  icon?: ReactNode;
  onClick: (row: T, anchor?: HTMLElement) => void;
  variant?: "default" | "destructive";
  separator?: boolean;
}

export interface DataTableProps<T = any> {
  columns: ColumnDef<T>[];
  data: T[];
  keyField: string;
  selectable?: boolean;
  onSelectionChange?: (selected: T[]) => void;
  rowActions?: RowAction<T>[];
  pageSize?: number;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
  compact?: boolean;
  onRowClick?: (row: T) => void;
  selectedRowKey?: string | null;
  isRowActive?: (row: T) => boolean;
  renderCard?: (row: T, cell: (key: string) => ReactNode) => ReactNode;

  // Server-side / Manual Pagination Support
  manualPagination?: boolean;
  pageCount?: number;
  totalCount?: number;
  pageIndex?: number; // 0-indexed
  onPageChange?: (page: number) => void; // 1-indexed target page
  onPageSizeChange?: (pageSize: number) => void;
  hidePagination?: boolean;
  embedded?: boolean;

  // High-Performance Features
  enableSearch?: boolean;
  searchPlaceholder?: string;
  globalFilterFields?: string[];
  enableExport?: boolean;
  exportFilename?: string;
  pageSizeOptions?: number[];
  groupBy?: string[];
}

export function DataTable<T = any>({
  columns,
  data,
  keyField,
  selectable = false,
  onSelectionChange,
  rowActions,
  pageSize: initialPageSize = 10,
  loading = false,
  emptyMessage = "No records found.",
  className,
  compact = false,
  onRowClick,
  selectedRowKey,
  isRowActive,
  renderCard,
  manualPagination = false,
  pageCount,
  totalCount,
  pageIndex,
  onPageChange,
  onPageSizeChange,
  hidePagination = false,
  embedded = false,
  enableSearch = false,
  searchPlaceholder = "Search records...",
  globalFilterFields,
  enableExport = false,
  exportFilename = "export",
  pageSizeOptions = [10, 20, 50, 100],
  groupBy,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState({});
  const [globalFilter, setGlobalFilter] = useState("");
  const [grouping, setGrouping] = useState<GroupingState>(groupBy || []);
  const [expanded, setExpanded] = useState<ExpandedState>(true);
  const [internalPagination, setInternalPagination] = useState({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const activePageIndex = manualPagination ? (pageIndex ?? 0) : internalPagination.pageIndex;
  const activePageSize = manualPagination ? (initialPageSize) : internalPagination.pageSize;

  // Export to CSV utility (all filtered rows, ignoring pagination)
  const handleExport = (filteredRows: T[]) => {
    if (filteredRows.length === 0) return;

    // Headers
    const exportHeaders = columns.map(c => c.header).join(",");

    // Rows
    const csvContent = [
      exportHeaders,
      ...filteredRows.map(row =>
        columns.map(col => {
          const val = (row as any)[col.key];
          const stringVal = typeof val === "string" ? val : String(val ?? "");
          return `"${stringVal.replace(/"/g, '""')}"`;
        }).join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${exportFilename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Map custom columns to TanStack columns
  const finalColumns = useMemo<TanstackColumnDef<T>[]>(() => {
    const cols: TanstackColumnDef<T>[] = [];

    if (selectable) {
      cols.push({
        id: "select",
        header: ({ table }) => (
          <div className="w-10 pl-6 flex items-center justify-center">
            <Checkbox
              checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
              onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
              aria-label="Select all"
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="w-10 pl-6 flex items-center justify-center">
            <Checkbox
              checked={row.getIsSelected()}
              onCheckedChange={(value) => row.toggleSelected(!!value)}
              aria-label="Select row"
            />
          </div>
        ),
        enableSorting: false,
        enableHiding: false,
      });
    }

    cols.push(
      ...columns.map((col, idx) => ({
        id: col.key,
        accessorFn: (row: T) => (row as any)[col.key],
        header: col.header,
        enableSorting: col.sortable ?? false,
        cell: (info) => {
          const val = info.getValue();
          return col.render ? col.render(val, info.row.original) : String(val ?? "");
        },
        meta: { align: col.align, width: col.width, isFirst: idx === 0 && !selectable, isLast: idx === columns.length - 1 && !rowActions?.length },
      } as TanstackColumnDef<T>))
    );

    if (rowActions?.length) {
      cols.push({
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className={cn("flex justify-end pr-6")}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button aria-label="Row actions" variant="ghost" size="icon" className="size-7 rounded-lg border border-slate-200 dark:border-border bg-white dark:bg-surface-2 text-slate-600 dark:text-slate-300 hover:border-blue-200 hover:bg-blue-50 dark:hover:bg-muted shadow-2xs transition-colors cursor-pointer">
                  <MoreHorizontal size={14} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {rowActions.map((action, i) => (
                  <div key={typeof action.label === "string" ? action.label : i}>
                    {action.separator && i > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      onClick={(event) => {
                        const triggerId = event.currentTarget.closest('[role="menu"]')?.getAttribute("aria-labelledby");
                        action.onClick(row.original, triggerId ? document.getElementById(triggerId) ?? undefined : undefined);
                      }}
                      className={cn(
                        "gap-2 text-sm cursor-pointer",
                        action.variant === "destructive" && "text-destructive focus:text-destructive"
                      )}
                    >
                      {action.icon}
                      {typeof action.label === "function" ? action.label(row.original) : action.label}
                    </DropdownMenuItem>
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      });
    }

    return cols;
  }, [columns, selectable, rowActions]);

  // Custom global filter function that respects globalFilterFields prop
  const customGlobalFilterFn: FilterFn<T> = (row, columnId, filterValue) => {
    const value = filterValue.toLowerCase();

    // If fields are explicitly specified, search only those
    if (globalFilterFields && globalFilterFields.length > 0) {
      return globalFilterFields.some((fieldKey) => {
        const itemValue = (row.original as any)[fieldKey];
        return String(itemValue ?? "").toLowerCase().includes(value);
      });
    }

    // Default: search all object values
    return Object.values((row.original as Record<string, unknown>) || {}).some((val) =>
      String(val ?? "").toLowerCase().includes(value)
    );
  };

  const table = useReactTable({
    data,
    columns: finalColumns,
    manualPagination: Boolean(manualPagination),
    pageCount: manualPagination ? (pageCount ?? -1) : undefined,
    rowCount: manualPagination ? totalCount : undefined,
    state: {
      sorting,
      rowSelection,
      globalFilter,
      pagination: {
        pageIndex: activePageIndex,
        pageSize: activePageSize,
      },
      grouping,
      expanded,
    },
    getRowId: (row) => String((row as any)[keyField]),
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: manualPagination ? undefined : setInternalPagination,
    onGroupingChange: setGrouping,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: manualPagination ? undefined : getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: manualPagination ? undefined : getFilteredRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    globalFilterFn: customGlobalFilterFn,
    autoResetPageIndex: false,
  });

  // Call the external onSelectionChange when internal selection changes
  useEffect(() => {
    if (onSelectionChange) {
      const selectedRows = table.getSelectedRowModel().rows.map(r => r.original);
      onSelectionChange(selectedRows);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowSelection]);

  const hasToolbar = enableSearch || enableExport;

  return (
    <div
      className={cn(
        "flex flex-col",
        embedded ? "h-full w-full gap-0 min-h-0" : "gap-3.5",
        className
      )}
    >
      {/* Top Toolbar */}
      {hasToolbar && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-card p-3.5 rounded-2xl border border-slate-200 dark:border-border shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.06)]">
          {enableSearch ? (
            <div className="relative w-full sm:max-w-md">
              <Input
                placeholder={searchPlaceholder || "Search..."}
                value={globalFilter ?? ""}
                onChange={(e) => setGlobalFilter(e.target.value)}
                startIcon={<Search className="h-4 w-4 text-slate-400" />}
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-xs font-medium text-[#252d55] outline-none transition-colors focus:border-blue-400 focus:bg-white dark:focus:bg-card focus:ring-2 focus:ring-blue-100 dark:border-border dark:bg-surface-2 dark:text-slate-100"
              />
            </div>
          ) : <div />}

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {enableExport && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-2 rounded-xl border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-2xs"
                onClick={() => handleExport(table.getFilteredRowModel().rows.map(r => r.original))}
              >
                <Download size={14} />
                Export CSV
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Table Container */}
      <div
        className={cn(
          "min-w-0 overflow-hidden",
          embedded
            ? "bg-transparent flex-1 flex flex-col justify-between"
            : "rounded-2xl border border-slate-200 bg-white shadow-[0_4px_0_rgba(30,41,75,.035),0_12px_24px_rgba(30,41,75,.06)] dark:border-border dark:bg-card"
        )}
      >
        {renderCard ? loading ? (
          <p role="status" className="py-10 text-center text-sm text-muted-foreground">Loading records…</p>
        ) : (
          <ul className="space-y-2.5" aria-label="Records">
            {table.getRowModel().rows.map((row) => (
              <li key={row.id}>
                {renderCard(row.original, (key) => {
                  const cell = row.getVisibleCells().find(({ column }) => column.id === key);
                  return cell && flexRender(cell.column.columnDef.cell, cell.getContext());
                })}
              </li>
            ))}
          </ul>
        ) : <Table className="w-full border-collapse text-left">
          <TableHeader className="bg-[#e9effb] dark:bg-muted/45 border-b border-slate-200 dark:border-border sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="border-b border-slate-200 dark:border-border hover:bg-transparent">
                {headerGroup.headers.map((header, colIdx) => {
                  const meta = header.column.columnDef.meta as any;
                  return (
                    <TableHead
                      key={header.id}
                      style={{ width: meta?.width }}
                      className={cn(
                        "whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none",
                        compact && "py-2.5",
                        meta?.align === "right" && "text-right",
                        meta?.align === "center" && "text-center"
                      )}
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "group inline-flex items-center gap-1.5 hover:text-[#252d55] dark:hover:text-slate-100 transition-colors cursor-pointer select-none",
                            meta?.align === "right" && "justify-end w-full",
                            meta?.align === "center" && "justify-center w-full"
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="size-3.5 text-slate-400 group-hover:text-[#252d55] dark:group-hover:text-slate-100 transition-colors shrink-0" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={finalColumns.length} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center gap-2.5 text-slate-500 text-sm">
                    <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Loading records...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                if (row.getIsGrouped()) {
                  const colId = row.groupingColumnId || "";
                  return (
                    <TableRow key={row.id} className="bg-slate-100/60 dark:bg-muted/50 hover:bg-slate-100 cursor-pointer font-medium border-b border-slate-200 dark:border-border" onClick={row.getToggleExpandedHandler()}>
                      <TableCell colSpan={finalColumns.length} className="py-2.5 px-6">
                        <div className="flex items-center gap-2 text-foreground">
                          {row.getIsExpanded() ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          <span>{colId}: {String(row.getValue(colId))} ({row.subRows.length})</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                }

                const rowKeyVal = String((row.original as any)[keyField]);
                const isActive = (selectedRowKey !== undefined && selectedRowKey !== null && rowKeyVal === String(selectedRowKey)) || (isRowActive?.(row.original) ?? false);
                const isSelected = row.getIsSelected() || isActive;
                return (
                  <TableRow
                    key={row.id}
                    data-state={isSelected ? "selected" : undefined}
                    onClick={() => onRowClick?.(row.original)}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={onRowClick ? (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onRowClick(row.original);
                      }
                    } : undefined}
                    role={onRowClick ? "button" : undefined}
                    className={cn(
                      "cursor-pointer border-b border-slate-100 dark:border-border/70 transition-colors select-none",
                      "hover:bg-blue-50/75 dark:hover:bg-muted/55",
                      "even:bg-slate-50/45 dark:even:bg-muted/15",
                      "focus-visible:bg-blue-50 dark:focus-visible:bg-blue-950/40 focus-visible:outline-blue-400",
                      isSelected && "bg-blue-50/90 dark:bg-primary/10 dark:hover:bg-primary/15 border-l-4 border-l-[#252d55] dark:border-l-primary font-medium hover:bg-blue-50/95"
                    )}
                  >
                    {row.getVisibleCells().map((cell, colIdx) => {
                      if (cell.getIsGrouped()) return null;
                      if (cell.getIsPlaceholder()) {
                        return <TableCell key={cell.id} />;
                      }
                      const meta = cell.column.columnDef.meta as any;
                      const isFirst = colIdx === 0 && !selectable;
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "px-4 py-3 text-xs text-slate-600 dark:text-slate-300 align-middle",
                            isFirst && "font-semibold text-[#252d55] dark:text-slate-200",
                            compact && "py-2.5",
                            meta?.align === "right" && "text-right",
                            meta?.align === "center" && "text-center"
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={finalColumns.length} className="text-center py-14 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-surface-2 text-slate-400">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-[#252d55] dark:text-slate-100">{emptyMessage}</p>
                    <p className="text-xs text-slate-500 max-w-sm">
                      {globalFilter
                        ? `No records matching "${globalFilter}". Try clearing your search.`
                        : "No records have been configured yet."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>}

        {/* Footer row with record count & pagination */}
        {!hidePagination && (
          <div
            className={cn(
              "px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-border flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400",
              renderCard ? "mt-3 px-0 [&_button]:size-11 [&_select]:h-11" :
                embedded ? "bg-transparent mt-auto" : "bg-white dark:bg-card"
            )}
          >
            <div className="flex flex-wrap items-center gap-3">
              {pageSizeOptions.length > 1 && (
                <div className="flex items-center gap-2">
                  <span>Rows:</span>
                  <select
                    aria-label="Rows per page"
                    value={activePageSize}
                    onChange={e => {
                      const newSize = Number(e.target.value);
                      if (manualPagination) {
                        onPageSizeChange?.(newSize);
                      } else {
                        table.setPageSize(newSize);
                        setInternalPagination(p => ({ ...p, pageSize: newSize, pageIndex: 0 }));
                      }
                    }}
                    className="h-8 px-2 rounded-lg border border-slate-200 dark:border-border bg-white dark:bg-surface-2 text-xs font-semibold text-[#252d55] dark:text-slate-200 shadow-sm focus:outline-none cursor-pointer"
                  >
                    {pageSizeOptions.map(size => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
                Showing {(() => {
                  const totalRows = manualPagination
                    ? (totalCount ?? data.length)
                    : (table.getFilteredRowModel()?.rows?.length ?? data.length);
                  if (totalRows === 0) return 0;
                  const start = activePageIndex * activePageSize + 1;
                  const end = Math.min((activePageIndex + 1) * activePageSize, totalRows);
                  return (
                    <>
                      <strong className="text-[#252d55] dark:text-slate-200 font-semibold">{start}–{end}</strong> of{" "}
                      <strong className="text-[#252d55] dark:text-slate-200 font-semibold">{totalRows}</strong>
                    </>
                  );
                })()} records
                {Object.keys(rowSelection).length > 0 && (
                  <span className="ml-2 text-blue-600 dark:text-blue-400 font-medium">({Object.keys(rowSelection).length} selected)</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 w-full sm:w-auto justify-center sm:justify-end">
              {(() => {
                const totalRows = manualPagination
                  ? (totalCount ?? data.length)
                  : (table.getFilteredRowModel()?.rows?.length ?? data.length);
                const totalPgs = manualPagination
                  ? (pageCount ?? Math.max(1, Math.ceil(totalRows / activePageSize)))
                  : Math.max(1, table.getPageCount());
                const currentPage = activePageIndex;
                const canPrev = activePageIndex > 0;
                const canNext = activePageIndex < totalPgs - 1;

                return (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Previous page"
                      disabled={!canPrev}
                      onClick={() => {
                        if (manualPagination) {
                          onPageChange?.(Math.max(1, activePageIndex));
                        } else {
                          table.previousPage();
                        }
                      }}
                      className="size-8 rounded-lg border-slate-200 dark:border-border bg-white dark:bg-surface-2 text-[#34416f] dark:text-slate-200 shadow-2xs hover:border-blue-200 hover:bg-slate-50 dark:hover:bg-muted"
                    >
                      <ChevronLeft className="size-4" />
                    </Button>

                    <span className="px-1 text-xs font-medium text-[#252d55] dark:text-slate-200">
                      Page {currentPage + 1} of {totalPgs}
                    </span>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Next page"
                      disabled={!canNext}
                      onClick={() => {
                        if (manualPagination) {
                          onPageChange?.(activePageIndex + 2);
                        } else {
                          table.nextPage();
                        }
                      }}
                      className="size-8 rounded-lg border-slate-200 dark:border-border bg-white dark:bg-surface-2 text-[#34416f] dark:text-slate-200 shadow-2xs hover:border-blue-200 hover:bg-slate-50 dark:hover:bg-muted"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
