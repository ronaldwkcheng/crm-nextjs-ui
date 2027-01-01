import { restClient } from "./client";

export const WEBHOOK_EVENT_TYPES = [
  "INSTANCE_CREATED",
  "INSTANCE_UPDATED",
  "INSTANCE_DELETED",
  "PROPERTY_VALUE_CHANGED",
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export interface WebhookResponse {
  id: number;
  eventType: WebhookEventType;
  url: string;
  schemaInternalName: string | null;
  createdDate: string;
  lastUpdatedDate: string;
  version: number;
}

export interface WebhookCreateRequest {
  eventType: WebhookEventType;
  url: string;
  schemaInternalName?: string | null;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface ListWebhooksParams {
  eventType?: WebhookEventType;
  schemaInternalName?: string;
  page?: number;
  size?: number;
}

export function listWebhooks(
  params: ListWebhooksParams = {}
): Promise<SpringPage<WebhookResponse>> {
  const search = new URLSearchParams();
  if (params.eventType) search.set("eventType", params.eventType);
  if (params.schemaInternalName)
    search.set("schemaInternalName", params.schemaInternalName);
  search.set("page", String(params.page ?? 0));
  search.set("size", String(params.size ?? 20));
  return restClient.get<SpringPage<WebhookResponse>>(
    `/api/webhooks?${search.toString()}`
  );
}

export function getWebhook(id: number): Promise<WebhookResponse> {
  return restClient.get<WebhookResponse>(`/api/webhooks/${id}`);
}

export function createWebhook(
  input: WebhookCreateRequest
): Promise<WebhookResponse> {
  return restClient.post<WebhookResponse>("/api/webhooks", input);
}

export function deleteWebhook(id: number): Promise<void> {
  return restClient.delete(`/api/webhooks/${id}`);
}
