"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { InstanceFieldsFragment, SchemaPropertyFieldsFragment } from "@/gql/graphql";
import { listColumnProperties } from "@/lib/properties";
import { formatPropertyValue } from "@/lib/format";

export interface InstanceSort {
  property: string;
  direction: "ASC" | "DESC";
}

interface InstanceTableProps {
  properties: SchemaPropertyFieldsFragment[];
  instances: InstanceFieldsFragment[];
  maxColumns?: number;
  sort?: InstanceSort | null;
  onSortChange?: (propertyInternalName: string) => void;
  onRowClick?: (instance: InstanceFieldsFragment) => void;
  idHref?: (instance: InstanceFieldsFragment) => string;
  rowAction?: (instance: InstanceFieldsFragment) => ReactNode;
  emptyMessage?: string;
}

export function InstanceTable({
  properties,
  instances,
  maxColumns,
  sort,
  onSortChange,
  onRowClick,
  idHref,
  rowAction,
  emptyMessage = "No records found.",
}: InstanceTableProps) {
  const columns = listColumnProperties(properties, maxColumns);

  if (instances.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-slate-500">{emptyMessage}</p>;
  }

  return (
    <table className="min-w-full divide-y divide-slate-200 text-sm">
      <thead className="bg-slate-50">
        <tr>
          <th className="px-4 py-2 text-left font-medium text-slate-500">#ID</th>
          {columns.map((property) => {
            const active = sort?.property === property.internalName;
            return (
              <th
                key={property.internalName}
                className={`px-4 py-2 text-left font-medium text-slate-500 ${
                  onSortChange ? "cursor-pointer select-none hover:text-slate-700" : ""
                }`}
                onClick={onSortChange ? () => onSortChange(property.internalName) : undefined}
              >
                {property.displayName}
                {active && (
                  <span className="ml-1">{sort?.direction === "ASC" ? "\u2191" : "\u2193"}</span>
                )}
              </th>
            );
          })}
          {rowAction && <th className="px-4 py-2" />}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">
        {instances.map((instance) => {
          const properties = instance.properties as Record<string, unknown>;
          return (
            <tr
              key={instance.id}
              className={onRowClick ? "cursor-pointer hover:bg-slate-50" : ""}
            >
              <td className="px-4 py-2 text-slate-500" onClick={() => onRowClick?.(instance)}>
                {idHref ? (
                  <Link
                    href={idHref(instance)}
                    className="text-brand-600 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    #{instance.id}
                  </Link>
                ) : (
                  `#${instance.id}`
                )}
              </td>
              {columns.map((property) => (
                <td
                  key={property.internalName}
                  className="px-4 py-2 text-slate-700"
                  onClick={() => onRowClick?.(instance)}
                >
                  {formatPropertyValue(property, properties[property.internalName])}
                </td>
              ))}
              {rowAction && <td className="px-4 py-2 text-right">{rowAction(instance)}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
