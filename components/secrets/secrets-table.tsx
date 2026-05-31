"use client";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo } from "react";
import type { SecretSummary } from "@/lib/api/types";
import { StatusPill, statusOf } from "./status-pill";
import { useUiStore } from "@/lib/store/ui";

const col = createColumnHelper<SecretSummary>();

function fmt(d: string | null) {
  return d ? new Date(d).toLocaleDateString() : "—";
}

export function SecretsTable({ data }: { data: SecretSummary[] }) {
  const { selected, toggleSelected, openDetail } = useUiStore();

  const columns = useMemo(
    () => [
      col.display({
        id: "select",
        header: () => null,
        cell: (ctx) => (
          <input
            type="checkbox"
            checked={selected.has(ctx.row.original.name)}
            onChange={(e) => {
              e.stopPropagation();
              toggleSelected(ctx.row.original.name);
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ),
      }),
      col.accessor("name", { header: "Name", cell: (c) => <span className="font-medium text-on-dark">{c.getValue()}</span> }),
      col.display({ id: "status", header: "Status", cell: (c) => <StatusPill secret={c.row.original} /> }),
      col.accessor("updatedOn", { header: "Updated", cell: (c) => <span className="text-muted">{fmt(c.getValue())}</span> }),
      col.accessor("expiresOn", { header: "Expires", cell: (c) => <span className="text-muted">{fmt(c.getValue())}</span> }),
      col.accessor("contentType", { header: "Content-Type", cell: (c) => <span className="text-muted">{c.getValue() ?? "—"}</span> }),
    ],
    [selected, toggleSelected],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table's known React Compiler incompatibility
  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <div className="overflow-x-auto rounded-xl bg-surface-card-dark p-6">
      <table className="w-full text-left text-sm">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="text-muted">
              {hg.headers.map((h) => (
                <th key={h.id} className="pb-3 font-medium">
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => openDetail(row.original.name)}
              className="cursor-pointer border-t border-hairline-dark hover:bg-surface-elevated-dark"
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="py-3 pr-4">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && <p className="py-8 text-center text-muted">No secrets match.</p>}
    </div>
  );
}

export { statusOf };
