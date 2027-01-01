"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@apollo/client/react";
import { CreateEnumValueDocument, UpdateEnumValueDocument } from "@/graphql/operations/enumType";
import type { EnumValueFieldsFragment } from "@/gql/graphql";
import { FormField, FORM_INPUT_CLASS } from "@/components/ui/FormField";
import { toast } from "@/lib/ui/toast";

interface EnumValueFormValues {
  itemLabel: string;
  itemValue: string;
  displayOrder: string;
}

interface EnumValueFormProps {
  formId: string;
  mode: "create" | "edit";
  enumTypeInternalName: string;
  enumValue?: EnumValueFieldsFragment;
  onSaved: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

export function EnumValueForm({
  formId,
  mode,
  enumTypeInternalName,
  enumValue,
  onSaved,
  onSubmittingChange,
}: EnumValueFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EnumValueFormValues>({
    defaultValues: {
      itemLabel: enumValue?.itemLabel ?? "",
      itemValue: enumValue?.itemValue ?? "",
      displayOrder: enumValue?.displayOrder != null ? String(enumValue.displayOrder) : "",
    },
  });

  const [createEnumValue, { loading: creating }] = useMutation(CreateEnumValueDocument);
  const [updateEnumValue, { loading: updating }] = useMutation(UpdateEnumValueDocument);
  const submitting = creating || updating;

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: EnumValueFormValues) {
    const displayOrder = values.displayOrder === "" ? null : Number(values.displayOrder);
    try {
      if (mode === "create") {
        await createEnumValue({
          variables: {
            enumTypeInternalName,
            input: {
              itemLabel: values.itemLabel,
              itemValue: values.itemValue,
              displayOrder,
            },
          },
        });
        toast.success("Value created.");
      } else if (enumValue) {
        await updateEnumValue({
          variables: {
            enumTypeInternalName,
            itemValue: enumValue.itemValue,
            input: {
              itemLabel: values.itemLabel,
              displayOrder,
              version: enumValue.version,
            },
          },
        });
        toast.success("Value saved.");
      }
      onSaved();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormField label="Label" required error={errors.itemLabel?.message}>
        <input
          {...register("itemLabel", { required: "Label is required." })}
          className={FORM_INPUT_CLASS}
        />
      </FormField>
      <FormField label="Stored Value" required error={errors.itemValue?.message}>
        <input
          {...register("itemValue", { required: "Stored value is required." })}
          disabled={mode === "edit"}
          className={FORM_INPUT_CLASS}
        />
      </FormField>
      <FormField label="Display Order">
        <input type="number" {...register("displayOrder")} className={FORM_INPUT_CLASS} />
      </FormField>
    </form>
  );
}
