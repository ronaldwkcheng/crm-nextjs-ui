"use client";

import type { EnumValueFieldsFragment } from "@/gql/graphql";
import type { SearchableField } from "@/lib/search/fields";
import { isoToLocalInputValue, localInputValueToIso } from "@/lib/format";

const INPUT_CLASS = "rounded-md border border-slate-300 px-2 py-1 text-sm";

interface SearchValueInputProps {
  field: SearchableField;
  value: unknown;
  enumValues: EnumValueFieldsFragment[];
  onChange: (value: unknown) => void;
}

export function SearchValueInput({ field, value, enumValues, onChange }: SearchValueInputProps) {
  const type = field.property.propertyType;

  if (type === "SELECT_SINGLE") {
    return (
      <select
        value={(value as string | null) ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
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

  if (type === "NUMBER" || type === "CURRENCY") {
    return (
      <input
        type="number"
        value={(value as number | string | null) ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className={`${INPUT_CLASS} w-32`}
      />
    );
  }

  if (type === "DATE") {
    return (
      <input
        type="date"
        value={(value as string | null) ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className={INPUT_CLASS}
      />
    );
  }

  if (type === "TIME") {
    return (
      <input
        type="time"
        step={1}
        value={(value as string | null) ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className={INPUT_CLASS}
      />
    );
  }

  if (type === "DATETIME") {
    return (
      <input
        type="datetime-local"
        value={isoToLocalInputValue(value as string | null)}
        onChange={(e) => onChange(localInputValueToIso(e.target.value))}
        className={INPUT_CLASS}
      />
    );
  }

  return (
    <input
      type="text"
      value={(value as string | null) ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      className={INPUT_CLASS}
    />
  );
}
