"use client";

import type { Dispatch } from "react";
import type { EnumValueFieldsFragment, LogicalOperator } from "@/gql/graphql";
import type { GroupNode, SearchAction } from "@/lib/search/tree";
import type { SearchableField } from "@/lib/search/fields";
import { SearchConditionRow } from "./SearchConditionRow";

// Color encodes what a group means (AND/OR/NOT) rather than its nesting depth. Nested groups
// stack their own spine inside their parent's, so depth reads through indentation instead.
const OPERATOR_ACCENT: Record<LogicalOperator, { spine: string; select: string }> = {
  AND: { spine: "border-brand-300", select: "border-brand-300 bg-brand-50 text-brand-800 focus:ring-brand-500" },
  OR: { spine: "border-amber-300", select: "border-amber-300 bg-amber-50 text-amber-800 focus:ring-amber-500" },
  NOT: { spine: "border-rose-300", select: "border-rose-300 bg-rose-50 text-rose-800 focus:ring-rose-500" },
};

interface SearchGroupBlockProps {
  node: GroupNode;
  removable: boolean;
  fields: SearchableField[];
  enumValuesByType: Record<string, EnumValueFieldsFragment[]>;
  dispatch: Dispatch<SearchAction>;
  onRemove?: () => void;
}

export function SearchGroupBlock({
  node,
  removable,
  fields,
  enumValuesByType,
  dispatch,
  onRemove,
}: SearchGroupBlockProps) {
  const childLimitReached = node.operator === "NOT" && node.children.length >= 1;
  const accent = OPERATOR_ACCENT[node.operator];

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="text-sm text-slate-500">Match</span>
        <select
          value={node.operator}
          onChange={(e) =>
            dispatch({
              type: "setGroupOperator",
              id: node.id,
              operator: e.target.value as LogicalOperator,
            })
          }
          className={`rounded-md border px-2.5 py-1 text-sm font-medium shadow-sm focus:outline-none focus:ring-1 ${accent.select}`}
        >
          <option value="AND">all (AND)</option>
          <option value="OR">any (OR)</option>
          <option value="NOT">none (NOT)</option>
        </select>
        <span className="text-sm text-slate-500">of the following:</span>
        {removable && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove group"
            className="ml-auto rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            &times;
          </button>
        )}
      </div>

      <div className={`mt-4 flex flex-col gap-4 border-l-2 pl-5 ${accent.spine}`}>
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
              removable
              fields={fields}
              enumValuesByType={enumValuesByType}
              dispatch={dispatch}
              onRemove={() => dispatch({ type: "removeChild", groupId: node.id, childId: child.id })}
            />
          )
        )}

        {!childLimitReached && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: "addCondition", groupId: node.id })}
              className="rounded-md border border-dashed border-slate-300 px-2.5 py-1 text-sm text-slate-600 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900"
            >
              + Condition
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "addGroup", groupId: node.id })}
              className="rounded-md border border-dashed border-slate-300 px-2.5 py-1 text-sm text-slate-600 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900"
            >
              + Group
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
