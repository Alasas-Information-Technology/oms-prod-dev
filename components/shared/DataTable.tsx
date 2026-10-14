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
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  Search,
} from "lucide-react";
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
  onClick: (row: T) => void;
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

  // Server-side / Manual Pagination Support
  manualPagination?: boolean;
  pageCount?: number;
  totalCount?: number;
  pageIndex?: number; // 0-indexed
  onPageChange?: (page: number) => void; // 1-indexed target page
  onPageSizeChange?: (pageSize: number) => void;
  hidePagination?: boolean;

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
  manualPagination = false,
  pageCount,
  totalCount,
  pageIndex,
  onPageChange,
  onPageSizeChange,
  hidePagination = false,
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
                <Button variant="ghost" size="icon" className="size-8 rounded-md cursor-pointer hover:bg-muted">
                  <MoreHorizontal size={14} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {rowActions.map((action, i) => (
                  <div key={typeof action.label === "string" ? action.label : i}>
                    {action.separator && i > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      onClick={() => action.onClick(row.original)}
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
    <div className={cn("flex flex-col gap-3.5", className)}>

      {/* Top Toolbar */}
      {hasToolbar && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs">
          {enableSearch ? (
            <div className="relative w-full sm:max-w-md">
              <Input
                placeholder={searchPlaceholder || "Search..."}
                value={globalFilter ?? ""}
                onChange={(e) => setGlobalFilter(e.target.value)}
                startIcon={<Search className="h-4 w-4 text-muted-foreground" />}
                className="h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
              />
            </div>
          ) : <div />}

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {enableExport && (
              <Button
                variant="outline"
                className="h-10 min-h-[40px] px-4 gap-2 cursor-pointer rounded-md font-medium text-sm shadow-2xs"
                onClick={() => handleExport(table.getFilteredRowModel().rows.map(r => r.original))}
              >
                <Download size={14} />
                Export CSV
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Table Container - matching Budget Master standard */}
      <div className="rounded-lg bg-card overflow-hidden shadow-2xs">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
                {headerGroup.headers.map((header, colIdx) => {
                  const meta = header.column.columnDef.meta as any;
                  const isFirst = colIdx === 0;
                  const isLast = colIdx === headerGroup.headers.length - 1;
                  return (
                    <TableHead
                      key={header.id}
                      style={{ width: meta?.width }}
                      className={cn(
                        "text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5",
                        isFirst ? "pl-6 pr-4" : isLast ? "pl-4 pr-6" : "px-4",
                        compact && "py-2.5",
                        meta?.align === "right" && "text-right",
                        meta?.align === "center" && "text-center"
                      )}
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "group inline-flex items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer select-none",
                            meta?.align === "right" && "justify-end w-full",
                            meta?.align === "center" && "justify-center w-full"
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span className="flex items-center">
                            {{
                              asc: <ChevronUp size={12} className="text-primary font-bold" />,
                              desc: <ChevronDown size={12} className="text-primary font-bold" />,
                            }[header.column.getIsSorted() as string] ?? (
                                <ChevronsUpDown size={12} className="opacity-0 group-hover:opacity-60 transition-opacity" />
                              )}
                          </span>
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
                  <div className="flex flex-col items-center justify-center gap-2.5 text-muted-foreground text-sm">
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
                    <TableRow key={row.id} className="bg-muted/50 hover:bg-muted/70 cursor-pointer font-medium border-b border-border/60" onClick={row.getToggleExpandedHandler()}>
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
                      "hover:bg-muted/30 transition-colors border-b border-border/60 select-none",
                      onRowClick && "cursor-pointer",
                      isSelected && "bg-primary/10 border-l-4 border-l-primary hover:bg-primary/15 font-medium"
                    )}
                  >
                    {row.getVisibleCells().map((cell, colIdx) => {
                      if (cell.getIsGrouped()) return null;
                      if (cell.getIsPlaceholder()) {
                        return <TableCell key={cell.id} />;
                      }
                      const meta = cell.column.columnDef.meta as any;
                      const isFirst = colIdx === 0;
                      const isLast = colIdx === row.getVisibleCells().length - 1;
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "text-sm text-foreground py-3.5",
                            isFirst ? "pl-6 pr-4" : isLast ? "pl-4 pr-6" : "px-4",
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
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-foreground">{emptyMessage}</p>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      {globalFilter
                        ? `No records matching "${globalFilter}". Try clearing your search.`
                        : "No records have been configured yet."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Footer row with record count & pagination matching Budget Master standard */}
        {!hidePagination && (
          <div className="px-6 py-3 border-t border-border/70 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              {pageSizeOptions.length > 1 && (
                <div className="flex items-center gap-2">
                  <span>Rows:</span>
                  <select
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
                    className="h-8 px-2.5 rounded-md border border-border/80 bg-card text-foreground text-xs shadow-2xs focus:outline-none cursor-pointer"
                  >
                    {pageSizeOptions.map(size => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="text-xs text-muted-foreground text-center sm:text-left">
                Showing {(() => {
                  const totalRows = manualPagination
                    ? (totalCount ?? data.length)
                    : (table.getFilteredRowModel()?.rows?.length ?? data.length);
                  if (totalRows === 0) return 0;
                  const start = activePageIndex * activePageSize + 1;
                  const end = Math.min((activePageIndex + 1) * activePageSize, totalRows);
                  return (
                    <>
                      <strong className="text-foreground font-semibold">{start}–{end}</strong> of{" "}
                      <strong className="text-foreground font-semibold">{totalRows}</strong>
                    </>
                  );
                })()} records
                {Object.keys(rowSelection).length > 0 && (
                  <span className="ml-2 text-primary font-medium">({Object.keys(rowSelection).length} selected)</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 w-full sm:w-auto justify-center sm:justify-end">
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
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (manualPagination) {
                          onPageChange?.(Math.max(1, activePageIndex));
                        } else {
                          table.previousPage();
                        }
                      }}
                      disabled={!canPrev}
                      className="h-8 px-2.5 text-xs font-medium rounded-md shadow-2xs cursor-pointer"
                    >
                      <ChevronLeft size={14} className="mr-1" />
                      Prev
                    </Button>

                    <span className="px-2 text-xs font-medium text-foreground">
                      Page {currentPage + 1} of {totalPgs}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (manualPagination) {
                          onPageChange?.(activePageIndex + 2);
                        } else {
                          table.nextPage();
                        }
                      }}
                      disabled={!canNext}
                      className="h-8 px-2.5 text-xs font-medium rounded-md shadow-2xs cursor-pointer"
                    >
                      Next
                      <ChevronRight size={14} className="ml-1" />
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
