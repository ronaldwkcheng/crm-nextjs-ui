"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@apollo/client/react";
import { CreateEnumTypeDocument, UpdateEnumTypeDocument } from "@/graphql/operations/enumType";
import type { EnumTypeDetailQuery } from "@/gql/graphql";
import { INTERNAL_NAME_PATTERN } from "@/lib/schemaBuilder/constants";
import { FormField, FORM_INPUT_CLASS } from "@/components/ui/FormField";
import { toast } from "@/lib/ui/toast";

type EnumType = NonNullable<EnumTypeDetailQuery["enumType"]>;

interface EnumTypeFormValues {
  displayName: string;
  internalName: string;
  summary: string;
  description: string;
}

interface EnumTypeFormProps {
  formId: string;
  mode: "create" | "edit";
  enumType?: EnumType;
  onSaved: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function EnumTypeForm({ formId, mode, enumType, onSaved, onSubmittingChange }: EnumTypeFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EnumTypeFormValues>({
    defaultValues: {
      displayName: enumType?.displayName ?? "",
      internalName: enumType?.internalName ?? "",
      summary: enumType?.summary ?? "",
      description: enumType?.description ?? "",
    },
  });

  const [createEnumType, { loading: creating }] = useMutation(CreateEnumTypeDocument);
  const [updateEnumType, { loading: updating }] = useMutation(UpdateEnumTypeDocument);
  const submitting = creating || updating;

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: EnumTypeFormValues) {
    try {
      if (mode === "create") {
        await createEnumType({
          variables: {
            input: {
              displayName: values.displayName,
              internalName: values.internalName,
              summary: values.summary || null,
              description: values.description || null,
            },
          },
        });
        toast.success("Picklist created.");
      } else if (enumType) {
        await updateEnumType({
          variables: {
            internalName: enumType.internalName,
            input: {
              displayName: values.displayName,
              summary: values.summary || null,
              description: values.description || null,
              version: enumType.version,
            },
          },
        });
        toast.success("Picklist saved.");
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
