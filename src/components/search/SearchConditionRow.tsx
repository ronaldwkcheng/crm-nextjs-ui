"use client";

import type { Dispatch } from "react";
import type { EnumValueFieldsFragment } from "@/gql/graphql";
import { SEARCH_OPERATORS, searchOperatorNeedsValue, type ConditionNode, type SearchAction } from "@/lib/search/tree";
import type { SearchableField } from "@/lib/search/fields";
import { SearchValueInput } from "./SearchValueInput";

interface SearchConditionRowProps {
  node: ConditionNode;
  fields: SearchableField[];
  enumValuesByType: Record<string, EnumValueFieldsFragment[]>;
  dispatch: Dispatch<SearchAction>;
  onRemove: () => void;
}

export function SearchConditionRow({
  node,
  fields,
  enumValuesByType,
  dispatch,
  onRemove,
}: SearchConditionRowProps) {
  const field = fields.find((f) => f.path === node.property);
  const needsValue = searchOperatorNeedsValue(node.operator);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
      <select
        value={node.property ?? ""}
        onChange={(e) => dispatch({ type: "setProperty", id: node.id, property: e.target.value })}
        className="rounded-md border border-slate-300 px-2 py-1 text-sm"
      >
        <option value="">&mdash; Field &mdash;</option>
        {fields.map((f) => (
          <option key={f.path} value={f.path}>
            {f.label}
          </option>
        ))}
      </select>

      <select
        value={node.operator}
        onChange={(e) =>
          dispatch({
            type: "setOperator",
            id: node.id,
            operator: e.target.value as ConditionNode["operator"],
          })
        }
        className="rounded-md border border-slate-300 px-2 py-1 text-sm"
      >
        {SEARCH_OPERATORS.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>

      {needsValue && field && (
        <SearchValueInput
          field={field}
          value={node.value}
          enumValues={
            field.property.enumTypeInternalName
              ? enumValuesByType[field.property.enumTypeInternalName] ?? []
              : []
          }
          onChange={(value) => dispatch({ type: "setValue", id: node.id, value })}
        />
      )}

      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove condition"
        className="ml-auto shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
      >
        &times;
      </button>
    </div>
  );
}
