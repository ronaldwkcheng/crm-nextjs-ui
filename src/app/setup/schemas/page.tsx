"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client/react";
import { DeleteSchemaDocument, SchemaListDocument } from "@/graphql/operations/schema";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { SchemaForm } from "@/components/schemaBuilder/SchemaForm";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

export default function SchemaListPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, refetch } = useQuery(SchemaListDocument, {
    variables: { page: 0, size: 100 },
  });
  const [deleteSchema] = useMutation(DeleteSchemaDocument);

  const schemas = data?.schemas.content ?? [];

  async function handleDelete(internalName: string) {
    const { confirmed, optionChecked } = await confirmDialog({
      title: "Delete object",
      message: `Delete the "${internalName}" object and all of its records? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
      optionLabel: "Also delete relationships that reference this object",
    });
    if (!confirmed) return;
    try {
      await deleteSchema({ variables: { internalName, cascade: optionChecked } });
      toast.success("Object deleted.");
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Object Manager</h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Object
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
                <th className="px-4 py-2 text-left font-medium text-slate-500">Fields</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Last Updated</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {schemas.map((schema) => (
                <tr key={schema.internalName} className="hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <Link
                      href={`/setup/schemas/${schema.internalName}`}
                      className="font-medium text-brand-600 hover:underline"
                    >
                      {schema.displayName}
                    </Link>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-slate-500">{schema.internalName}</td>
                  <td className="px-4 py-2 text-slate-700">{schema.properties.length}</td>
                  <td className="px-4 py-2 text-slate-700">
                    {new Date(schema.lastUpdatedDate).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(schema.internalName)}
                      className="text-sm font-medium text-red-600 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {schemas.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No objects yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={createOpen}
        title="New Object"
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
              form="schema-create-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Create
            </button>
          </>
        }
      >
        <SchemaForm
          formId="schema-create-form"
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
