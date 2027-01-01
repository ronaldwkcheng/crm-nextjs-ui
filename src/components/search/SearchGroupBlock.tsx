"use client";

import type { Dispatch } from "react";
import type { EnumValueFieldsFragment, LogicalOperator } from "@/gql/graphql";
import type { GroupNode, SearchAction } from "@/lib/search/tree";
import type { SearchableField } from "@/lib/search/fields";
import { SearchConditionRow } from "./SearchConditionRow";

interface SearchGroupBlockProps {
  node: GroupNode;
  depth: number;
  removable: boolean;
  fields: SearchableField[];
  enumValuesByType: Record<string, EnumValueFieldsFragment[]>;
  dispatch: Dispatch<SearchAction>;
  onRemove?: () => void;
}

export function SearchGroupBlock({
  node,
  depth,
  removable,
  fields,
  enumValuesByType,
  dispatch,
  onRemove,
}: SearchGroupBlockProps) {
  const childLimitReached = node.operator === "NOT" && node.children.length >= 1;

  return (
    <div
      className={`rounded-md border border-slate-200 p-4 ${depth % 2 === 0 ? "bg-white" : "bg-slate-50"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span>Match</span>
          <select
            value={node.operator}
            onChange={(e) =>
              dispatch({
                type: "setGroupOperator",
                id: node.id,
                operator: e.target.value as LogicalOperator,
              })
            }
            className="rounded-md border border-slate-300 px-2 py-1 text-sm"
          >
            <option value="AND">all (AND)</option>
            <option value="OR">any (OR)</option>
            <option value="NOT">none (NOT)</option>
          </select>
          <span>of the following:</span>
        </div>
        {removable && (
          <button
            type="button"
            onClick={onRemove}
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            Remove group
          </button>
        )}
      </div>

      <div className="mt-3 space-y-3">
        {node.children.map((child) =>
          child.kind === "condition" ? (
            <SearchConditionRow
              key={child.id}
              node={child}
              fields={fields}
              enumValuesByType={enumValuesByType}
              dispatch={dispatch}
              onRemove={() => dispatch({ type: "removeChild", groupId: node.id, childId: child.id })}
            />
          ) : (
            <SearchGroupBlock
              key={child.id}
              node={child}
              depth={depth + 1}
              removable
              fields={fields}
              enumValuesByType={enumValuesByType}
              dispatch={dispatch}
              onRemove={() => dispatch({ type: "removeChild", groupId: node.id, childId: child.id })}
            />
          )
        )}
      </div>

      {!childLimitReached && (
        <div className="mt-3 flex gap-4">
          <button
            type="button"
            onClick={() => dispatch({ type: "addCondition", groupId: node.id })}
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            + Condition
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "addGroup", groupId: node.id })}
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            + Group
          </button>
        </div>
      )}
    </div>
  );
}
