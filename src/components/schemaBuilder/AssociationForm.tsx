"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  CreateAssociationDocument,
  UpdateAssociationDocument,
} from "@/graphql/operations/association";
import { SchemaOptionsDocument } from "@/graphql/operations/schema";
import type { AssociationCardinality, AssociationFieldsFragment } from "@/gql/graphql";
import { INTERNAL_NAME_PATTERN } from "@/lib/schemaBuilder/constants";
import { FormField, FORM_INPUT_CLASS } from "@/components/ui/FormField";
import { toast } from "@/lib/ui/toast";

const CARDINALITY_OPTIONS: AssociationCardinality[] = ["ONE_TO_ONE", "ONE_TO_MANY", "MANY_TO_MANY"];

const CARDINALITY_LABELS: Record<AssociationCardinality, string> = {
  ONE_TO_ONE: "One to One",
  ONE_TO_MANY: "One to Many",
  MANY_TO_MANY: "Many to Many",
};

interface AssociationFormValues {
  displayName: string;
  internalName: string;
  sourceSchemaInternalName: string;
  targetSchemaInternalName: string;
  cardinality: AssociationCardinality;
  bidirectional: boolean;
  forwardLabel: string;
  inverseLabel: string;
  summary: string;
  description: string;
}

interface AssociationFormProps {
  formId: string;
  mode: "create" | "edit";
  association?: AssociationFieldsFragment;
  onSaved: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function AssociationForm({
  formId,
  mode,
  association,
  onSaved,
  onSubmittingChange,
}: AssociationFormProps) {
  const { data: schemaOptionsData } = useQuery(SchemaOptionsDocument);
  const schemaOptions = schemaOptionsData?.schemas.content ?? [];

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssociationFormValues>({
    defaultValues: {
      displayName: association?.displayName ?? "",
      internalName: association?.internalName ?? "",
      sourceSchemaInternalName: association?.sourceSchemaInternalName ?? "",
      targetSchemaInternalName: association?.targetSchemaInternalName ?? "",
      cardinality: association?.cardinality ?? "ONE_TO_MANY",
      bidirectional: association?.bidirectional ?? false,
      forwardLabel: association?.forwardLabel ?? "",
      inverseLabel: association?.inverseLabel ?? "",
      summary: association?.summary ?? "",
      description: association?.description ?? "",
    },
  });

  const [createAssociation, { loading: creating }] = useMutation(CreateAssociationDocument);
  const [updateAssociation, { loading: updating }] = useMutation(UpdateAssociationDocument);
  const submitting = creating || updating;

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: AssociationFormValues) {
    try {
      if (mode === "create") {
        await createAssociation({
          variables: {
            input: {
              displayName: values.displayName,
              internalName: values.internalName,
              summary: values.summary || null,
              description: values.description || null,
              sourceSchemaInternalName: values.sourceSchemaInternalName,
              targetSchemaInternalName: values.targetSchemaInternalName,
              cardinality: values.cardinality,
              bidirectional: values.bidirectional,
              forwardLabel: values.forwardLabel,
              inverseLabel: values.inverseLabel || null,
            },
          },
        });
        toast.success("Relationship created.");
      } else if (association) {
        await updateAssociation({
          variables: {
            internalName: association.internalName,
            input: {
              displayName: values.displayName,
              summary: values.summary || null,
              description: values.description || null,
              forwardLabel: values.forwardLabel,
              inverseLabel: values.inverseLabel || null,
              version: association.version,
            },
          },
        });
        toast.success("Relationship saved.");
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
      <FormField label="Source Object" required error={errors.sourceSchemaInternalName?.message}>
        <select
          {...register("sourceSchemaInternalName", { required: "Choose a source object." })}
          disabled={mode === "edit"}
          className={FORM_INPUT_CLASS}
        >
          <option value="">&mdash; Select &mdash;</option>
          {schemaOptions.map((s) => (
            <option key={s.internalName} value={s.internalName}>
              {s.displayName}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Target Object" required error={errors.targetSchemaInternalName?.message}>
        <select
          {...register("targetSchemaInternalName", { required: "Choose a target object." })}
          disabled={mode === "edit"}
          className={FORM_INPUT_CLASS}
        >
          <option value="">&mdash; Select &mdash;</option>
          {schemaOptions.map((s) => (
            <option key={s.internalName} value={s.internalName}>
              {s.displayName}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Cardinality" required>
        <select {...register("cardinality")} disabled={mode === "edit"} className={FORM_INPUT_CLASS}>
          {CARDINALITY_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {CARDINALITY_LABELS[c]}
            </option>
          ))}
        </select>
      </FormField>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          {...register("bidirectional")}
          disabled={mode === "edit"}
          className="h-4 w-4 rounded border-slate-300"
        />
        Bidirectional
      </label>
      <FormField label="Forward Label" required error={errors.forwardLabel?.message}>
        <input
          {...register("forwardLabel", { required: "Forward label is required." })}
          className={FORM_INPUT_CLASS}
        />
      </FormField>
      <FormField label="Inverse Label">
        <input {...register("inverseLabel")} className={FORM_INPUT_CLASS} />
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
