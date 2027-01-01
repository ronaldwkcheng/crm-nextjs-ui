"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@apollo/client/react";
import { SchemaOptionsDocument } from "@/graphql/operations/schema";
import { CreateWebhookDocument } from "@/graphql/operations/webhook";
import type { WebhookEventType } from "@/gql/graphql";
import { WEBHOOK_EVENT_TYPE_LABELS, WEBHOOK_EVENT_TYPES } from "@/lib/schemaBuilder/constants";
import { FormField, FORM_INPUT_CLASS } from "@/components/ui/FormField";
import { toast } from "@/lib/ui/toast";

export { WEBHOOK_EVENT_TYPE_LABELS };

const URL_PATTERN = /^https?:\/\/.+/;

interface WebhookFormValues {
  eventType: WebhookEventType;
  schemaInternalName: string;
  url: string;
}

interface WebhookFormProps {
  formId: string;
  onSaved: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function WebhookForm({ formId, onSaved, onSubmittingChange }: WebhookFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WebhookFormValues>({
    defaultValues: {
      eventType: WEBHOOK_EVENT_TYPES[0],
      schemaInternalName: "",
      url: "",
    },
  });

  const { data } = useQuery(SchemaOptionsDocument);
  const schemas = data?.schemas.content ?? [];

  const [createWebhook, { loading: submitting }] = useMutation(CreateWebhookDocument);

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: WebhookFormValues) {
    try {
      await createWebhook({
        variables: {
          input: {
            eventType: values.eventType,
            url: values.url,
            schemaInternalName: values.schemaInternalName || null,
          },
        },
      });
      toast.success("Webhook created.");
      onSaved();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormField label="Event Type" required error={errors.eventType?.message}>
        <select
          {...register("eventType", { required: "Event type is required." })}
          className={FORM_INPUT_CLASS}
        >
          {WEBHOOK_EVENT_TYPES.map((eventType) => (
            <option key={eventType} value={eventType}>
              {WEBHOOK_EVENT_TYPE_LABELS[eventType]}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Scope" hint="Restrict this webhook to a single object, or leave blank to fire for all objects.">
        <select {...register("schemaInternalName")} className={FORM_INPUT_CLASS}>
          <option value="">All objects</option>
          {schemas.map((schema) => (
            <option key={schema.internalName} value={schema.internalName}>
              {schema.displayName}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Target URL" required error={errors.url?.message}>
        <input
          type="url"
          {...register("url", {
            required: "Target URL is required.",
            pattern: {
              value: URL_PATTERN,
              message: "Must be a valid http(s) URL.",
            },
          })}
          className={FORM_INPUT_CLASS}
        />
      </FormField>
    </form>
  );
}
