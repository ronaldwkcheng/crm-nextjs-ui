"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { AssociationListDocument, DeleteAssociationDocument } from "@/graphql/operations/association";
import { SchemaOptionsDocument } from "@/graphql/operations/schema";
import type { AssociationCardinality, AssociationFieldsFragment } from "@/gql/graphql";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { AssociationForm } from "@/components/schemaBuilder/AssociationForm";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

const CARDINALITY_LABELS: Record<AssociationCardinality, string> = {
  ONE_TO_ONE: "One to One",
  ONE_TO_MANY: "One to Many",
  MANY_TO_MANY: "Many to Many",
};

export default function AssociationListPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AssociationFieldsFragment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, refetch } = useQuery(AssociationListDocument, {
    variables: { page: 0, size: 200 },
  });
  const { data: schemaOptionsData } = useQuery(SchemaOptionsDocument);
  const [deleteAssociation] = useMutation(DeleteAssociationDocument);

  const associations = data?.associations.content ?? [];
  const schemaOptions = schemaOptionsData?.schemas.content ?? [];

  function displayNameFor(internalName: string): string {
    return schemaOptions.find((s) => s.internalName === internalName)?.displayName ?? internalName;
  }

  async function handleDelete(association: AssociationFieldsFragment) {
    const { confirmed } = await confirmDialog({
      title: "Delete relationship",
      message: `Delete the "${association.displayName}" relationship? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await deleteAssociation({ variables: { internalName: association.internalName } });
      toast.success("Relationship deleted.");
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Relationships</h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Relationship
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
                <th className="px-4 py-2 text-left font-medium text-slate-500">Source &rarr; Target</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Cardinality</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Bidirectional</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {associations.map((association) => (
                <tr
                  key={association.internalName}
                  onClick={() => setEditTarget(association)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="px-4 py-2 font-medium text-slate-900">{association.displayName}</td>
                  <td className="px-4 py-2 text-slate-700">
                    {displayNameFor(association.sourceSchemaInternalName)} &rarr;{" "}
                    {displayNameFor(association.targetSchemaInternalName)}
                  </td>
                  <td className="px-4 py-2 text-slate-700">
                    {CARDINALITY_LABELS[association.cardinality]}
                  </td>
                  <td className="px-4 py-2 text-slate-700">
                    {association.bidirectional ? "Yes" : "No"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(association);
                      }}
                      className="text-sm font-medium text-red-600 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {associations.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No relationships yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={createOpen}
        title="New Relationship"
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
              form="association-create-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Create
            </button>
          </>
        }
      >
        <AssociationForm
          formId="association-create-form"
          mode="create"
          onSubmittingChange={setSubmitting}
          onSaved={() => {
            setCreateOpen(false);
            refetch();
          }}
        />
      </Modal>

      <Modal
        open={editTarget !== null}
        title="Edit Relationship"
        onClose={() => !submitting && setEditTarget(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              disabled={submitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="association-edit-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Save
            </button>
          </>
        }
      >
        {editTarget && (
          <AssociationForm
            formId="association-edit-form"
            mode="edit"
            association={editTarget}
            onSubmittingChange={setSubmitting}
            onSaved={() => {
              setEditTarget(null);
              refetch();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
