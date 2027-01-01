"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@apollo/client/react";
import type { InstanceFieldsFragment, SchemaPropertyFieldsFragment } from "@/gql/graphql";
import { CreateInstanceDocument, UpdateInstanceDocument } from "@/graphql/operations/instance";
import { formProperties, enumTypeInternalNamesOf, type InstanceFormValues } from "@/lib/properties";
import { useEnumValuesByType } from "@/lib/useEnumValuesByType";
import { DynamicField } from "./DynamicField";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { toast } from "@/lib/ui/toast";

interface RecordFormProps {
  formId: string;
  schemaInternalName: string;
  properties: SchemaPropertyFieldsFragment[];
  mode: "create" | "edit";
  instance?: InstanceFieldsFragment;
  onSaved: (instance: InstanceFieldsFragment) => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

function defaultValueFor(property: SchemaPropertyFieldsFragment): unknown {
  return property.propertyType === "SELECT_MULTIPLE" ? [] : null;
}

function buildDefaults(
  fields: SchemaPropertyFieldsFragment[],
  mode: "create" | "edit",
  existing: Record<string, unknown>
): InstanceFormValues {
  return Object.fromEntries(
    fields.map((p) => [
      p.internalName,
      mode === "edit" && p.internalName in existing ? existing[p.internalName] : defaultValueFor(p),
    ])
  );
}

export function RecordForm({
  formId,
  schemaInternalName,
  properties,
  mode,
  instance,
  onSaved,
  onSubmittingChange,
}: RecordFormProps) {
  const fields = formProperties(properties);
  const enumTypeNames = enumTypeInternalNamesOf(fields);
  const { loading: enumLoading, valuesByType } = useEnumValuesByType(enumTypeNames);
  const existingProperties = (instance?.properties as Record<string, unknown> | undefined) ?? {};

  const { control, handleSubmit, reset } = useForm<InstanceFormValues>({
    defaultValues: buildDefaults(fields, mode, existingProperties),
  });

  useEffect(() => {
    reset(buildDefaults(fields, mode, existingProperties));
    // Only the identity of the record being edited should re-seed the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instance?.id]);

  const [createInstance, { loading: creating }] = useMutation(CreateInstanceDocument);
  const [updateInstance, { loading: updating }] = useMutation(UpdateInstanceDocument);
  const submitting = creating || updating;

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: InstanceFormValues) {
    const editableFields = fields.filter(
      (p) => p.visibility !== "READ_ONLY" && p.propertyType !== "CALCULATED"
    );
    const payload = Object.fromEntries(
      editableFields.map((p) => [p.internalName, values[p.internalName]])
    );

    try {
      if (mode === "create") {
        const result = await createInstance({
          variables: { schemaInternalName, properties: payload },
        });
        if (result.data?.createInstance) {
          toast.success("Record created.");
          onSaved(result.data.createInstance);
        }
      } else if (instance) {
        const result = await updateInstance({
          variables: {
            schemaInternalName,
            id: instance.id,
            properties: payload,
            version: instance.version,
          },
        });
        if (result.data?.updateInstance) {
          toast.success("Record saved.");
          onSaved(result.data.updateInstance);
        }
      }
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  if (enumLoading) return <LoadingSpinner label="Loading form..." />;

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {fields.map((property) => (
        <DynamicField
          key={property.internalName}
          property={property}
          control={control}
          enumValues={
            property.enumTypeInternalName ? valuesByType[property.enumTypeInternalName] ?? [] : []
          }
        />
      ))}
    </form>
  );
}
