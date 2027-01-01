"use client";

import { useEffect, useState } from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type UseFieldArrayRemove,
  type UseFormRegister,
} from "react-hook-form";
import { useApolloClient, useMutation, useQuery } from "@apollo/client/react";
import {
  CreatePropertyDocument,
  UpdatePropertyDocument,
  SchemaDetailDocument,
} from "@/graphql/operations/schema";
import { EnumTypeOptionsDocument } from "@/graphql/operations/enumType";
import { AssociationListDocument } from "@/graphql/operations/association";
import type {
  AssociationFieldsFragment,
  FormulaDependencyType,
  PropertyType,
  PropertyVisibility,
  SchemaPropertyFieldsFragment,
} from "@/gql/graphql";
import {
  CALCULATED_RESULT_TYPES,
  INTERNAL_NAME_PATTERN,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  VISIBILITY_LABELS,
  VISIBILITY_OPTIONS,
} from "@/lib/schemaBuilder/constants";
import { FormField, FORM_INPUT_CLASS } from "@/components/ui/FormField";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { toast } from "@/lib/ui/toast";

interface DependencyFormValue {
  type: FormulaDependencyType;
  propertyInternalName: string;
  associationInternalName: string;
  farSidePropertyInternalName: string;
}

interface PropertyFormValues {
  displayName: string;
  internalName: string;
  summary: string;
  description: string;
  propertyType: PropertyType;
  visibility: PropertyVisibility;
  enumTypeInternalName: string;
  currencyCode: string;
  required: boolean;
  resultType: PropertyType | "";
  formulaExpression: string;
  formulaDependencies: DependencyFormValue[];
}

interface PropertyFormProps {
  formId: string;
  mode: "create" | "edit";
  schemaInternalName: string;
  siblingProperties: SchemaPropertyFieldsFragment[];
  property?: SchemaPropertyFieldsFragment;
  onSaved: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
}

function effectiveType(propertyType: PropertyType, resultType: PropertyType | ""): PropertyType | "" {
  return propertyType === "CALCULATED" ? resultType : propertyType;
}

export function PropertyForm({
  formId,
  mode,
  schemaInternalName,
  siblingProperties,
  property,
  onSaved,
  onSubmittingChange,
}: PropertyFormProps) {
  const client = useApolloClient();
  const { data: enumTypeData } = useQuery(EnumTypeOptionsDocument);
  const { data: associationData, loading: associationsLoading } = useQuery(AssociationListDocument, {
    variables: { page: 0, size: 200 },
  });

  const enumTypes = enumTypeData?.enumTypes.content ?? [];
  const oneToOneAssociations = (associationData?.associations.content ?? []).filter(
    (a) =>
      a.cardinality === "ONE_TO_ONE" &&
      (a.sourceSchemaInternalName === schemaInternalName || a.targetSchemaInternalName === schemaInternalName)
  );

  function farSchemaOf(associationInternalName: string): string | undefined {
    const association = oneToOneAssociations.find((a) => a.internalName === associationInternalName);
    if (!association) return undefined;
    return association.sourceSchemaInternalName === schemaInternalName
      ? association.targetSchemaInternalName
      : association.sourceSchemaInternalName;
  }

  const [farPropsByAssociation, setFarPropsByAssociation] = useState<
    Record<string, SchemaPropertyFieldsFragment[]>
  >({});

  async function loadFarProperties(associationInternalName: string) {
    if (!associationInternalName || farPropsByAssociation[associationInternalName]) return;
    const farSchema = farSchemaOf(associationInternalName);
    if (!farSchema) return;
    const result = await client.query({
      query: SchemaDetailDocument,
      variables: { internalName: farSchema },
      fetchPolicy: "cache-first",
    });
    const props = (result.data?.schema?.properties ?? []).filter((p) => p.propertyType !== "CALCULATED");
    setFarPropsByAssociation((prev) => ({ ...prev, [associationInternalName]: props }));
  }

  const existingDependencies: DependencyFormValue[] = (property?.formulaDependencies ?? []).map((d) => ({
    type: d.type,
    propertyInternalName: d.propertyInternalName ?? "",
    associationInternalName: d.associationInternalName ?? "",
    farSidePropertyInternalName: d.farSidePropertyInternalName ?? "",
  }));

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<PropertyFormValues>({
    defaultValues: {
      displayName: property?.displayName ?? "",
      internalName: property?.internalName ?? "",
      summary: property?.summary ?? "",
      description: property?.description ?? "",
      propertyType: property?.propertyType ?? "STRING",
      visibility: property?.visibility ?? "VISIBLE",
      enumTypeInternalName: property?.enumTypeInternalName ?? "",
      currencyCode: property?.currencyCode ?? "",
      required: property?.required ?? false,
      resultType: property?.resultType ?? "",
      formulaExpression: property?.formulaExpression ?? "",
      formulaDependencies: existingDependencies,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "formulaDependencies" });

  // Preload far-side property options for any existing association dependencies.
  useEffect(() => {
    existingDependencies
      .filter((d) => d.type === "ASSOCIATION" && d.associationInternalName)
      .forEach((d) => loadFarProperties(d.associationInternalName));
    // Only run once, for the record being edited.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property?.internalName]);

  const propertyType = useWatch({ control, name: "propertyType" });
  const resultType = useWatch({ control, name: "resultType" });
  const isCalculated = propertyType === "CALCULATED";
  const effective = effectiveType(propertyType, resultType);
  const isPicklist = propertyType === "SELECT_SINGLE" || propertyType === "SELECT_MULTIPLE";

  useEffect(() => {
    if (isCalculated) {
      setValue("visibility", "READ_ONLY");
      setValue("required", false);
    }
  }, [isCalculated, setValue]);

  const [createProperty, { loading: creating }] = useMutation(CreatePropertyDocument);
  const [updateProperty, { loading: updating }] = useMutation(UpdatePropertyDocument);
  const submitting = creating || updating;

  useEffect(() => {
    onSubmittingChange?.(submitting);
  }, [submitting, onSubmittingChange]);

  async function onSubmit(values: PropertyFormValues) {
    try {
      if (mode === "create") {
        await createProperty({
          variables: {
            schemaInternalName,
            input: {
              displayName: values.displayName,
              internalName: values.internalName,
              summary: values.summary || null,
              description: values.description || null,
              propertyType: values.propertyType,
              visibility: values.visibility,
              required: values.required,
              enumTypeInternalName: isPicklist ? values.enumTypeInternalName : null,
              currencyCode: effective === "CURRENCY" ? values.currencyCode || null : null,
              resultType: isCalculated ? (values.resultType || null) : null,
              formulaExpression: isCalculated ? values.formulaExpression : null,
              formulaDependencies: isCalculated
                ? values.formulaDependencies.map((d) => ({
                    type: d.type,
                    propertyInternalName: d.type === "PROPERTY" ? d.propertyInternalName : null,
                    associationInternalName: d.type === "ASSOCIATION" ? d.associationInternalName : null,
                    farSidePropertyInternalName:
                      d.type === "ASSOCIATION" ? d.farSidePropertyInternalName : null,
                  }))
                : null,
            },
          },
        });
        toast.success("Field created.");
      } else if (property) {
        await updateProperty({
          variables: {
            schemaInternalName,
            internalName: property.internalName,
            input: {
              displayName: values.displayName,
              summary: values.summary || null,
              description: values.description || null,
              visibility: values.visibility,
              required: values.required,
              version: property.version,
            },
          },
        });
        toast.success("Field saved.");
      }
      onSaved();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  const propertyDependencyOptions = siblingProperties.filter(
    (p) => p.propertyType !== "CALCULATED" && p.internalName !== property?.internalName
  );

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

      <FormField label="Field Type" required>
        <select {...register("propertyType")} disabled={mode === "edit"} className={FORM_INPUT_CLASS}>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </FormField>

      {isPicklist && (
        <FormField label="Picklist" required error={errors.enumTypeInternalName?.message}>
          <select
            {...register("enumTypeInternalName", { required: "Choose a picklist." })}
            disabled={mode === "edit"}
            className={FORM_INPUT_CLASS}
          >
            <option value="">&mdash; Select &mdash;</option>
            {enumTypes.map((et) => (
              <option key={et.internalName} value={et.internalName}>
                {et.displayName}
              </option>
            ))}
          </select>
        </FormField>
      )}

      {effective === "CURRENCY" && (
        <FormField label="Currency Code" hint='Three-letter ISO code, e.g. "USD".'>
          <input
            {...register("currencyCode")}
            disabled={mode === "edit"}
            placeholder="USD"
            className={`${FORM_INPUT_CLASS} uppercase`}
          />
        </FormField>
      )}

      <FormField label="Visibility">
        <select {...register("visibility")} disabled={isCalculated} className={FORM_INPUT_CLASS}>
          {VISIBILITY_OPTIONS.map((v) => (
            <option key={v} value={v}>
              {VISIBILITY_LABELS[v]}
            </option>
          ))}
        </select>
      </FormField>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" {...register("required")} disabled={isCalculated} className="h-4 w-4 rounded border-slate-300" />
        Required
      </label>

      <FormField label="Summary">
        <input {...register("summary")} className={FORM_INPUT_CLASS} />
      </FormField>
      <FormField label="Description">
        <textarea {...register("description")} rows={2} className={FORM_INPUT_CLASS} />
      </FormField>

      {isCalculated && mode === "create" && (
        <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-700">Calculation</h3>

          <FormField label="Result Type" required error={errors.resultType?.message}>
            <select
              {...register("resultType", { required: "Choose a result type." })}
              className={FORM_INPUT_CLASS}
            >
              <option value="">&mdash; Select &mdash;</option>
              {CALCULATED_RESULT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PROPERTY_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Formula Expression"
            required
            error={errors.formulaExpression?.message}
            hint="SpEL expression. Use prop('internalName') or assocProp('associationInternalName','farSideProperty')."
          >
            <textarea
              {...register("formulaExpression", { required: "Enter a formula expression." })}
              rows={3}
              className={`${FORM_INPUT_CLASS} font-mono`}
            />
          </FormField>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Dependencies</span>
              <button
                type="button"
                onClick={() =>
                  append({
                    type: "PROPERTY",
                    propertyInternalName: "",
                    associationInternalName: "",
                    farSidePropertyInternalName: "",
                  })
                }
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                + Dependency
              </button>
            </div>
            {errors.formulaDependencies && (
              <p className="mt-1 text-xs text-red-600">At least one dependency is required.</p>
            )}

            <div className="mt-2 space-y-2">
              {fields.map((field, index) => (
                <DependencyRow
                  key={field.id}
                  index={index}
                  control={control}
                  register={register}
                  remove={remove}
                  propertyDependencyOptions={propertyDependencyOptions}
                  oneToOneAssociations={oneToOneAssociations}
                  associationsLoading={associationsLoading}
                  farPropsByAssociation={farPropsByAssociation}
                  loadFarProperties={loadFarProperties}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {isCalculated && mode === "edit" && property && (
        <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <h3 className="font-semibold">Calculation (read-only)</h3>
          <p>
            Result type: <span className="font-mono">{property.resultType}</span>
          </p>
          <p className="font-mono whitespace-pre-wrap">{property.formulaExpression}</p>
          <ul className="list-disc space-y-1 pl-5">
            {(property.formulaDependencies ?? []).map((d, i) => (
              <li key={i}>
                {d.type === "PROPERTY"
                  ? `Field: ${d.propertyInternalName}`
                  : `Association: ${d.associationInternalName} \u2192 ${d.farSidePropertyInternalName}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {associationsLoading && isCalculated && mode === "create" && <LoadingSpinner label="Loading associations..." />}
    </form>
  );
}

interface DependencyRowProps {
  index: number;
  control: Control<PropertyFormValues>;
  register: UseFormRegister<PropertyFormValues>;
  remove: UseFieldArrayRemove;
  propertyDependencyOptions: SchemaPropertyFieldsFragment[];
  oneToOneAssociations: AssociationFieldsFragment[];
  associationsLoading: boolean;
  farPropsByAssociation: Record<string, SchemaPropertyFieldsFragment[]>;
  loadFarProperties: (associationInternalName: string) => void;
}

function DependencyRow({
  index,
  control,
  register,
  remove,
  propertyDependencyOptions,
  oneToOneAssociations,
  associationsLoading,
  farPropsByAssociation,
  loadFarProperties,
}: DependencyRowProps) {
  const depType = useWatch({ control, name: `formulaDependencies.${index}.type` });
  const depAssociation = useWatch({
    control,
    name: `formulaDependencies.${index}.associationInternalName`,
  });

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md bg-white p-2">
      <select {...register(`formulaDependencies.${index}.type`)} className={FORM_INPUT_CLASS}>
        <option value="PROPERTY">Property</option>
        <option value="ASSOCIATION">Association</option>
      </select>

      {depType === "PROPERTY" ? (
        <select
          {...register(`formulaDependencies.${index}.propertyInternalName`, { required: true })}
          className={FORM_INPUT_CLASS}
        >
          <option value="">&mdash; Field &mdash;</option>
          {propertyDependencyOptions.map((p) => (
            <option key={p.internalName} value={p.internalName}>
              {p.displayName}
            </option>
          ))}
        </select>
      ) : (
        <>
          <select
            {...register(`formulaDependencies.${index}.associationInternalName`, {
              required: true,
              onChange: (e) => loadFarProperties(e.target.value),
            })}
            disabled={associationsLoading}
            className={FORM_INPUT_CLASS}
          >
            <option value="">&mdash; Association &mdash;</option>
            {oneToOneAssociations.map((a) => (
              <option key={a.internalName} value={a.internalName}>
                {a.displayName}
              </option>
            ))}
          </select>
          <select
            {...register(`formulaDependencies.${index}.farSidePropertyInternalName`, { required: true })}
            className={FORM_INPUT_CLASS}
          >
            <option value="">&mdash; Far-side Field &mdash;</option>
            {(farPropsByAssociation[depAssociation] ?? []).map((p) => (
              <option key={p.internalName} value={p.internalName}>
                {p.displayName}
              </option>
            ))}
          </select>
        </>
      )}

      <button
        type="button"
        onClick={() => remove(index)}
        aria-label="Remove dependency"
        className="text-slate-400 hover:text-red-600"
      >
        &times;
      </button>
    </div>
  );
}
