"use client";

import { Controller, type Control } from "react-hook-form";
import type { EnumValueFieldsFragment, SchemaPropertyFieldsFragment } from "@/gql/graphql";
import type { InstanceFormValues } from "@/lib/properties";
import {
  effectivePropertyType,
  formatPropertyValue,
  isoToLocalInputValue,
  localInputValueToIso,
} from "@/lib/format";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface DynamicFieldProps {
  property: SchemaPropertyFieldsFragment;
  control: Control<InstanceFormValues>;
  enumValues?: EnumValueFieldsFragment[];
}

export function DynamicField({ property, control, enumValues = [] }: DynamicFieldProps) {
  const disabled = property.visibility === "READ_ONLY" || property.propertyType === "CALCULATED";

  return (
    <Controller
      name={property.internalName}
      control={control}
      rules={{
        required: property.required ? "This field is required." : false,
        ...(property.propertyType === "EMAIL"
          ? { pattern: { value: EMAIL_PATTERN, message: "Enter a valid email address." } }
          : {}),
      }}
      render={({ field, fieldState }) => (
        <div>
          <label className="block text-sm font-medium text-slate-700">
            {property.displayName}
            {property.required && <span className="text-red-600"> *</span>}
          </label>
          <div className="mt-1">
            <FieldControl
              property={property}
              field={field}
              disabled={disabled}
              enumValues={enumValues}
            />
          </div>
          {property.description && (
            <p className="mt-1 text-xs text-slate-500">{property.description}</p>
          )}
          {fieldState.error && (
            <p className="mt-1 text-xs text-red-600">{fieldState.error.message}</p>
          )}
        </div>
      )}
    />
  );
}

interface FieldControlProps {
  property: SchemaPropertyFieldsFragment;
  field: {
    value: unknown;
    onChange: (value: unknown) => void;
    onBlur: () => void;
    name: string;
  };
  disabled: boolean;
  enumValues: EnumValueFieldsFragment[];
}

const INPUT_CLASS =
  "block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:ring-brand-500 disabled:bg-slate-100 disabled:text-slate-500";

function FieldControl({ property, field, disabled, enumValues }: FieldControlProps) {
  if (property.propertyType === "CALCULATED") {
    return (
      <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
        {formatPropertyValue(property, field.value)}
      </p>
    );
  }

  if (property.propertyType === "SELECT_SINGLE") {
    const value = (field.value as string | null | undefined) ?? "";
    return (
      <select
        name={field.name}
        value={value}
        disabled={disabled}
        onChange={(e) => field.onChange(e.target.value || null)}
        onBlur={field.onBlur}
        className={INPUT_CLASS}
      >
        <option value="">&mdash; Select &mdash;</option>
        {enumValues.map((ev) => (
          <option key={ev.itemValue} value={ev.itemValue}>
            {ev.itemLabel}
          </option>
        ))}
      </select>
    );
  }

  if (property.propertyType === "SELECT_MULTIPLE") {
    const values = new Set((field.value as string[] | null | undefined) ?? []);
    return (
      <div className="space-y-1">
        {enumValues.map((ev) => (
          <label key={ev.itemValue} className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              disabled={disabled}
              checked={values.has(ev.itemValue)}
              onChange={(e) => {
                const next = new Set(values);
                if (e.target.checked) next.add(ev.itemValue);
                else next.delete(ev.itemValue);
                field.onChange([...next]);
              }}
              className="h-4 w-4 rounded border-slate-300"
            />
            {ev.itemLabel}
          </label>
        ))}
      </div>
    );
  }

  const effectiveType = effectivePropertyType(property);

  if (effectiveType === "CURRENCY") {
    return (
      <div className="flex items-center gap-2">
        {property.currencyCode && (
          <span className="text-sm text-slate-500">{property.currencyCode}</span>
        )}
        <input
          type="number"
          step="0.01"
          name={field.name}
          disabled={disabled}
          value={(field.value as number | string | null | undefined) ?? ""}
          onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
          onBlur={field.onBlur}
          className={INPUT_CLASS}
        />
      </div>
    );
  }

  if (property.propertyType === "NUMBER") {
    return (
      <input
        type="number"
        name={field.name}
        disabled={disabled}
        value={(field.value as number | string | null | undefined) ?? ""}
        onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
        onBlur={field.onBlur}
        className={INPUT_CLASS}
      />
    );
  }

  if (property.propertyType === "DATE") {
    return (
      <input
        type="date"
        name={field.name}
        disabled={disabled}
        value={(field.value as string | null | undefined) ?? ""}
        onChange={(e) => field.onChange(e.target.value || null)}
        onBlur={field.onBlur}
        className={INPUT_CLASS}
      />
    );
  }

  if (property.propertyType === "TIME") {
    return (
      <input
        type="time"
        step={1}
        name={field.name}
        disabled={disabled}
        value={(field.value as string | null | undefined) ?? ""}
        onChange={(e) => field.onChange(e.target.value || null)}
        onBlur={field.onBlur}
        className={INPUT_CLASS}
      />
    );
  }

  if (property.propertyType === "DATETIME") {
    return (
      <input
        type="datetime-local"
        name={field.name}
        disabled={disabled}
        value={isoToLocalInputValue(field.value as string | null | undefined)}
        onChange={(e) => field.onChange(localInputValueToIso(e.target.value))}
        onBlur={field.onBlur}
        className={INPUT_CLASS}
      />
    );
  }

  const inputType =
    property.propertyType === "EMAIL"
      ? "email"
      : property.propertyType === "PHONE_NUMBER"
        ? "tel"
        : "text";

  return (
    <input
      type={inputType}
      name={field.name}
      disabled={disabled}
      value={(field.value as string | null | undefined) ?? ""}
      onChange={(e) => field.onChange(e.target.value || null)}
      onBlur={field.onBlur}
      className={INPUT_CLASS}
    />
  );
}
