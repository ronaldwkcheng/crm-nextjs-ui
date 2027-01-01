"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  DeleteEnumTypeDocument,
  DeleteEnumValueDocument,
  EnumTypeDetailDocument,
} from "@/graphql/operations/enumType";
import type { EnumValueFieldsFragment } from "@/gql/graphql";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { EnumTypeForm } from "@/components/schemaBuilder/EnumTypeForm";
import { EnumValueForm } from "@/components/schemaBuilder/EnumValueForm";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

export default function EnumTypeDetailPage() {
  const params = useParams<{ internalName: string }>();
  const { internalName } = params;
  const router = useRouter();

  const [editEnumTypeOpen, setEditEnumTypeOpen] = useState(false);
  const [enumTypeSubmitting, setEnumTypeSubmitting] = useState(false);
  const [enumValueModal, setEnumValueModal] = useState<
    { mode: "create" } | { mode: "edit"; enumValue: EnumValueFieldsFragment } | null
  >(null);
  const [enumValueSubmitting, setEnumValueSubmitting] = useState(false);

  const { data, loading, refetch } = useQuery(EnumTypeDetailDocument, {
    variables: { internalName },
  });
  const [deleteEnumType] = useMutation(DeleteEnumTypeDocument);
  const [deleteEnumValue] = useMutation(DeleteEnumValueDocument);

  const enumType = data?.enumType;

  async function handleDeleteEnumType() {
    const { confirmed } = await confirmDialog({
      title: "Delete picklist",
      message: `Delete the "${internalName}" picklist and all of its values? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await deleteEnumType({ variables: { internalName } });
      toast.success("Picklist deleted.");
      router.push("/setup/enum-types");
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  async function handleDeleteEnumValue(itemValue: string) {
    const { confirmed } = await confirmDialog({
      title: "Delete value",
      message: `Delete the "${itemValue}" value? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await deleteEnumValue({ variables: { enumTypeInternalName: internalName, itemValue } });
      toast.success("Value deleted.");
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  if (loading || !enumType) return <LoadingSpinner />;

  return (
    <div>
      <Link href="/setup/enum-types" className="text-sm font-medium text-brand-600 hover:text-brand-700">
        &larr; Back to Picklists
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{enumType.displayName}</h1>
          <p className="font-mono text-xs text-slate-500">{enumType.internalName}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditEnumTypeOpen(true)}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDeleteEnumType}
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </div>
      {enumType.summary && <p className="mt-2 text-sm text-slate-500">{enumType.summary}</p>}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Values</h2>
        <button
          type="button"
          onClick={() => setEnumValueModal({ mode: "create" })}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Value
        </button>
      </div>

      <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Label</th>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Stored Value</th>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Display Order</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {enumType.values.map((value) => (
              <tr key={value.itemValue} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-medium text-slate-900">{value.itemLabel}</td>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">{value.itemValue}</td>
                <td className="px-4 py-2 text-slate-700">{value.displayOrder ?? ""}</td>
                <td className="px-4 py-2 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEnumValueModal({ mode: "edit", enumValue: value })}
                    className="mr-3 text-sm font-medium text-brand-600 hover:text-brand-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEnumValue(value.itemValue)}
                    className="text-sm font-medium text-red-600 hover:text-red-700"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {enumType.values.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No values yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={editEnumTypeOpen}
        title={`Edit ${enumType.displayName}`}
        onClose={() => !enumTypeSubmitting && setEditEnumTypeOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditEnumTypeOpen(false)}
              disabled={enumTypeSubmitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="enum-type-edit-form"
              disabled={enumTypeSubmitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Save
            </button>
          </>
        }
      >
        <EnumTypeForm
          formId="enum-type-edit-form"
          mode="edit"
          enumType={enumType}
          onSubmittingChange={setEnumTypeSubmitting}
          onSaved={() => {
            setEditEnumTypeOpen(false);
            refetch();
          }}
        />
      </Modal>

      <Modal
        open={enumValueModal !== null}
        title={enumValueModal?.mode === "edit" ? `Edit ${enumValueModal.enumValue.itemLabel}` : "New Value"}
        onClose={() => !enumValueSubmitting && setEnumValueModal(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEnumValueModal(null)}
              disabled={enumValueSubmitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="enum-value-form"
              disabled={enumValueSubmitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {enumValueModal?.mode === "edit" ? "Save" : "Create"}
            </button>
          </>
        }
      >
        {enumValueModal && (
          <EnumValueForm
            formId="enum-value-form"
            mode={enumValueModal.mode}
            enumTypeInternalName={internalName}
            enumValue={enumValueModal.mode === "edit" ? enumValueModal.enumValue : undefined}
            onSubmittingChange={setEnumValueSubmitting}
            onSaved={() => {
              setEnumValueModal(null);
              refetch();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
