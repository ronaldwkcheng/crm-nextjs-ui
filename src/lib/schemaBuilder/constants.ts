import type { PropertyType, PropertyVisibility, WebhookEventType } from "@/gql/graphql";

export const INTERNAL_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;

export const PROPERTY_TYPES: PropertyType[] = [
  "STRING",
  "NUMBER",
  "DATE",
  "TIME",
  "DATETIME",
  "EMAIL",
  "PHONE_NUMBER",
  "CURRENCY",
  "SELECT_SINGLE",
  "SELECT_MULTIPLE",
  "CALCULATED",
];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  STRING: "Text",
  NUMBER: "Number",
  DATE: "Date",
  TIME: "Time",
  DATETIME: "Date/Time",
  EMAIL: "Email",
  PHONE_NUMBER: "Phone Number",
  CURRENCY: "Currency",
  SELECT_SINGLE: "Picklist (Single)",
  SELECT_MULTIPLE: "Picklist (Multiple)",
  CALCULATED: "Calculated",
};

export const CALCULATED_RESULT_TYPES: PropertyType[] = PROPERTY_TYPES.filter(
  (t) => t !== "SELECT_SINGLE" && t !== "SELECT_MULTIPLE" && t !== "CALCULATED"
);

export const VISIBILITY_OPTIONS: PropertyVisibility[] = ["VISIBLE", "READ_ONLY", "HIDDEN"];

export const VISIBILITY_LABELS: Record<PropertyVisibility, string> = {
  VISIBLE: "Visible",
  READ_ONLY: "Read-only",
  HIDDEN: "Hidden",
};

export const WEBHOOK_EVENT_TYPES: WebhookEventType[] = [
  "INSTANCE_CREATED",
  "INSTANCE_UPDATED",
  "INSTANCE_DELETED",
  "PROPERTY_VALUE_CHANGED",
];

export const WEBHOOK_EVENT_TYPE_LABELS: Record<WebhookEventType, string> = {
  INSTANCE_CREATED: "Instance Created",
  INSTANCE_UPDATED: "Instance Updated",
  INSTANCE_DELETED: "Instance Deleted",
  PROPERTY_VALUE_CHANGED: "Property Value Changed",
};
