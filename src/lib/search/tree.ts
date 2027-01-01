import type { LogicalOperator, SearchCriteriaInput, SearchOperator } from "@/gql/graphql";

export interface ConditionNode {
  kind: "condition";
  id: string;
  property: string | null;
  operator: SearchOperator;
  value: unknown;
}

export interface GroupNode {
  kind: "group";
  id: string;
  operator: LogicalOperator;
  children: CriteriaNode[];
}

export type CriteriaNode = ConditionNode | GroupNode;

export const SEARCH_OPERATORS: { value: SearchOperator; label: string }[] = [
  { value: "EQ", label: "is" },
  { value: "NEQ", label: "is not" },
  { value: "GT", label: "is greater than" },
  { value: "GTE", label: "is greater than or equal to" },
  { value: "LT", label: "is less than" },
  { value: "LTE", label: "is less than or equal to" },
  { value: "CONTAINS", label: "contains" },
  { value: "NOT_CONTAINS", label: "does not contain" },
  { value: "IS_KNOWN", label: "is known" },
  { value: "IS_NOT_KNOWN", label: "is not known" },
];

export function searchOperatorNeedsValue(operator: SearchOperator): boolean {
  return operator !== "IS_KNOWN" && operator !== "IS_NOT_KNOWN";
}

let nextId = 0;
function genId(): string {
  nextId += 1;
  return `n${nextId}`;
}

export function newCondition(): ConditionNode {
  return { kind: "condition", id: genId(), property: null, operator: "EQ", value: null };
}

export function newGroup(operator: LogicalOperator = "AND"): GroupNode {
  return { kind: "group", id: genId(), operator, children: [newCondition()] };
}

export function updateNode(
  root: CriteriaNode,
  id: string,
  updater: (node: CriteriaNode) => CriteriaNode
): CriteriaNode {
  if (root.id === id) return updater(root);
  if (root.kind === "group") {
    return { ...root, children: root.children.map((child) => updateNode(child, id, updater)) };
  }
  return root;
}

export function addChild(root: CriteriaNode, groupId: string, child: CriteriaNode): CriteriaNode {
  if (root.kind === "group") {
    if (root.id === groupId) return { ...root, children: [...root.children, child] };
    return { ...root, children: root.children.map((c) => addChild(c, groupId, child)) };
  }
  return root;
}

export function removeChild(root: CriteriaNode, groupId: string, childId: string): CriteriaNode {
  if (root.kind === "group") {
    if (root.id === groupId) {
      return { ...root, children: root.children.filter((c) => c.id !== childId) };
    }
    return { ...root, children: root.children.map((child) => removeChild(child, groupId, childId)) };
  }
  return root;
}

export function validateCriteria(node: CriteriaNode): string[] {
  if (node.kind === "condition") {
    const errors: string[] = [];
    if (!node.property) errors.push("Choose a field for every condition.");
    if (
      searchOperatorNeedsValue(node.operator) &&
      (node.value === null || node.value === undefined || node.value === "")
    ) {
      errors.push("Enter a value for every condition that requires one.");
    }
    return errors;
  }

  const errors: string[] = [];
  if (node.children.length === 0) errors.push("A group needs at least one condition.");
  if (node.operator === "NOT" && node.children.length !== 1) {
    errors.push("A NOT group must have exactly one condition.");
  }
  node.children.forEach((child) => errors.push(...validateCriteria(child)));
  return errors;
}

export function criteriaToRequest(node: CriteriaNode): SearchCriteriaInput {
  if (node.kind === "condition") {
    return {
      type: "CONDITION",
      property: node.property,
      comparisonOperator: node.operator,
      value: searchOperatorNeedsValue(node.operator) ? node.value : undefined,
    };
  }
  return {
    type: "GROUP",
    logicalOperator: node.operator,
    children: node.children.map(criteriaToRequest),
  };
}

export type SearchAction =
  | { type: "setProperty"; id: string; property: string }
  | { type: "setOperator"; id: string; operator: SearchOperator }
  | { type: "setValue"; id: string; value: unknown }
  | { type: "setGroupOperator"; id: string; operator: LogicalOperator }
  | { type: "addCondition"; groupId: string }
  | { type: "addGroup"; groupId: string }
  | { type: "removeChild"; groupId: string; childId: string }
  | { type: "reset" };

export function searchReducer(root: CriteriaNode, action: SearchAction): CriteriaNode {
  switch (action.type) {
    case "setProperty":
      return updateNode(root, action.id, (n) =>
        n.kind === "condition" ? { ...n, property: action.property, value: null } : n
      );
    case "setOperator":
      return updateNode(root, action.id, (n) =>
        n.kind === "condition" ? { ...n, operator: action.operator } : n
      );
    case "setValue":
      return updateNode(root, action.id, (n) =>
        n.kind === "condition" ? { ...n, value: action.value } : n
      );
    case "setGroupOperator":
      return updateNode(root, action.id, (n) =>
        n.kind === "group" ? { ...n, operator: action.operator } : n
      );
    case "addCondition":
      return addChild(root, action.groupId, newCondition());
    case "addGroup":
      return addChild(root, action.groupId, newGroup());
    case "removeChild":
      return removeChild(root, action.groupId, action.childId);
    case "reset":
      return newGroup("AND");
  }
}
