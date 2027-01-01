"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client/react";
import { DeleteEnumTypeDocument, EnumTypeListDocument } from "@/graphql/operations/enumType";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { EnumTypeForm } from "@/components/schemaBuilder/EnumTypeForm";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

export default function EnumTypeListPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, refetch } = useQuery(EnumTypeListDocument, {
    variables: { page: 0, size: 100 },
  });
  const [deleteEnumType] = useMutation(DeleteEnumTypeDocument);

  const enumTypes = data?.enumTypes.content ?? [];

  async function handleDelete(internalName: string) {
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
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Picklists</h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Picklist
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Display Name</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Internal Name</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Values</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Last Updated</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {enumTypes.map((enumType) => (
                <tr key={enumType.internalName} className="hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <Link
                      href={`/setup/enum-types/${enumType.internalName}`}
                      className="font-medium text-brand-600 hover:underline"
                    >
                      {enumType.displayName}
                    </Link>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-slate-500">{enumType.internalName}</td>
                  <td className="px-4 py-2 text-slate-700">{enumType.values.length}</td>
                  <td className="px-4 py-2 text-slate-700">
                    {new Date(enumType.lastUpdatedDate).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(enumType.internalName)}
                      className="text-sm font-medium text-red-600 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {enumTypes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No picklists yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={createOpen}
        title="New Picklist"
        onClose={() => !submitting && setCreateOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              disabled={submitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="enum-type-create-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Create
            </button>
          </>
        }
      >
        <EnumTypeForm
          formId="enum-type-create-form"
          mode="create"
          onSubmittingChange={setSubmitting}
          onSaved={() => {
            setCreateOpen(false);
            refetch();
          }}
        />
      </Modal>
    </div>
  );
}
