import { graphql } from "@/gql";

export const WebhookListDocument = graphql(`
  query WebhookList($eventType: WebhookEventType, $schemaInternalName: String, $page: Int, $size: Int) {
    webhooks(eventType: $eventType, schemaInternalName: $schemaInternalName, page: $page, size: $size) {
      content {
        ...WebhookFields
      }
      totalElements
      totalPages
      number
      size
    }
  }
`);

export const CreateWebhookDocument = graphql(`
  mutation CreateWebhook($input: WebhookCreateInput!) {
    createWebhook(input: $input) {
      ...WebhookFields
    }
  }
`);

export const DeleteWebhookDocument = graphql(`
  mutation DeleteWebhook($id: ID!) {
    deleteWebhook(id: $id)
  }
`);
