"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@apollo/client/react";
import { CreateSchemaDocument, UpdateSchemaDocument } from "@/graphql/operations/schema";
import type { SchemaDetailQuery } from "@/gql/graphql";
import { INTERNAL_NAME_PATTERN } from "@/lib/schemaBuilder/constants";
import { FormField, FORM_INPUT_CLASS } from "@/components/ui/FormField";
import { toast } from "@/lib/ui/toast";

type Schema = NonNullable<SchemaDetailQuery["schema"]>;

interface SchemaFormValues {
  displayName: string;
  internalName: string;
  summary: string;
  description: string;
}

interface SchemaFormProps {
  formId: string;
  mode: "create" | "edit";
  schema?: Schema;
  onSaved: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function SchemaForm({ formId, mode, schema, onSaved, onSubmittingChange }: SchemaFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SchemaFormValues>({
    defaultValues: {
      displayName: schema?.displayName ?? "",
      internalName: schema?.internalName ?? "",
      summary: schema?.summary ?? "",
      description: schema?.description ?? "",
    },
  });

  const [createSchema, { loading: creating }] = useMutation(CreateSchemaDocument);
  const [updateSchema, { loading: updating }] = useMutation(UpdateSchemaDocument);
  const submitting = creating || updating;

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: SchemaFormValues) {
    try {
      if (mode === "create") {
        await createSchema({
          variables: {
            input: {
              displayName: values.displayName,
              internalName: values.internalName,
              summary: values.summary || null,
              description: values.description || null,
            },
          },
        });
        toast.success("Object created.");
      } else if (schema) {
        await updateSchema({
          variables: {
            internalName: schema.internalName,
            input: {
              displayName: values.displayName,
              summary: values.summary || null,
              description: values.description || null,
              version: schema.version,
            },
          },
        });
        toast.success("Object saved.");
      }
      onSaved();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormField label="Display Name" required error={errors.displayName?.message}>
        <input
          {...register("displayName", { required: "Display name is required." })}
          className={FORM_INPUT_CLASS}
        />
      </FormField>
      <FormField label="Internal Name" required error={errors.internalName?.message}>
        <input
          {...register("internalName", {
            required: "Internal name is required.",
            pattern: {
              value: INTERNAL_NAME_PATTERN,
              message: "Must start with a letter and contain only letters, numbers and underscores.",
            },
          })}
          disabled={mode === "edit"}
          className={FORM_INPUT_CLASS}
        />
      </FormField>
      <FormField label="Summary">
        <input {...register("summary")} className={FORM_INPUT_CLASS} />
      </FormField>
      <FormField label="Description">
        <textarea {...register("description")} rows={3} className={FORM_INPUT_CLASS} />
      </FormField>
    </form>
  );
}
