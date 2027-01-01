"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  DeletePropertyDocument,
  DeleteSchemaDocument,
  SchemaDetailDocument,
} from "@/graphql/operations/schema";
import type { SchemaPropertyFieldsFragment } from "@/gql/graphql";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { SchemaForm } from "@/components/schemaBuilder/SchemaForm";
import { PropertyForm } from "@/components/schemaBuilder/PropertyForm";
import { PROPERTY_TYPE_LABELS, VISIBILITY_LABELS } from "@/lib/schemaBuilder/constants";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

export default function SchemaDetailPage() {
  const params = useParams<{ internalName: string }>();
  const { internalName } = params;
  const router = useRouter();

  const [editSchemaOpen, setEditSchemaOpen] = useState(false);
  const [schemaSubmitting, setSchemaSubmitting] = useState(false);
  const [propertyModal, setPropertyModal] = useState<
    { mode: "create" } | { mode: "edit"; property: SchemaPropertyFieldsFragment } | null
  >(null);
  const [propertySubmitting, setPropertySubmitting] = useState(false);

  const { data, loading, refetch } = useQuery(SchemaDetailDocument, {
    variables: { internalName },
  });
  const [deleteSchema] = useMutation(DeleteSchemaDocument);
  const [deleteProperty] = useMutation(DeletePropertyDocument);

  const schema = data?.schema;

  async function handleDeleteSchema() {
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
      router.push("/setup/schemas");
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  async function handleDeleteProperty(propertyInternalName: string) {
    const { confirmed } = await confirmDialog({
      title: "Delete field",
      message: `Delete the "${propertyInternalName}" field? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await deleteProperty({ variables: { schemaInternalName: internalName, internalName: propertyInternalName } });
      toast.success("Field deleted.");
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  if (loading || !schema) return <LoadingSpinner />;

  return (
    <div>
      <Link href="/setup/schemas" className="text-sm font-medium text-brand-600 hover:text-brand-700">
        &larr; Back to Object Manager
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{schema.displayName}</h1>
          <p className="font-mono text-xs text-slate-500">{schema.internalName}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditSchemaOpen(true)}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDeleteSchema}
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </div>
      {schema.summary && <p className="mt-2 text-sm text-slate-500">{schema.summary}</p>}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Fields</h2>
        <button
          type="button"
          onClick={() => setPropertyModal({ mode: "create" })}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Field
        </button>
      </div>

      <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Display Name</th>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Internal Name</th>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Type</th>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Visibility</th>
              <th className="px-4 py-2 text-left font-medium text-slate-500">Required</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {schema.properties.map((property) => (
              <tr key={property.internalName} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-medium text-slate-900">{property.displayName}</td>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">{property.internalName}</td>
                <td className="px-4 py-2 text-slate-700">
                  {PROPERTY_TYPE_LABELS[property.propertyType]}
                  {property.propertyType === "CALCULATED" && property.resultType && (
                    <span
                      title={property.formulaExpression ?? undefined}
                      className="ml-2 rounded bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700"
                    >
                      {PROPERTY_TYPE_LABELS[property.resultType]}
                    </span>
                  )}
                </td>
                <td className="px-4 py-2 text-slate-700">{VISIBILITY_LABELS[property.visibility]}</td>
                <td className="px-4 py-2 text-slate-700">{property.required ? "Yes" : "No"}</td>
                <td className="px-4 py-2 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setPropertyModal({ mode: "edit", property })}
                    className="mr-3 text-sm font-medium text-brand-600 hover:text-brand-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProperty(property.internalName)}
                    className="text-sm font-medium text-red-600 hover:text-red-700"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {schema.properties.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No fields yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={editSchemaOpen}
        title={`Edit ${schema.displayName}`}
        onClose={() => !schemaSubmitting && setEditSchemaOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditSchemaOpen(false)}
              disabled={schemaSubmitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="schema-edit-form"
              disabled={schemaSubmitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Save
            </button>
          </>
        }
      >
        <SchemaForm
          formId="schema-edit-form"
          mode="edit"
          schema={schema}
          onSubmittingChange={setSchemaSubmitting}
          onSaved={() => {
            setEditSchemaOpen(false);
            refetch();
          }}
        />
      </Modal>

      <Modal
        open={propertyModal !== null}
        title={propertyModal?.mode === "edit" ? `Edit ${propertyModal.property.displayName}` : "New Field"}
        onClose={() => !propertySubmitting && setPropertyModal(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPropertyModal(null)}
              disabled={propertySubmitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="property-form"
              disabled={propertySubmitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {propertyModal?.mode === "edit" ? "Save" : "Create"}
            </button>
          </>
        }
      >
        {propertyModal && (
          <PropertyForm
            formId="property-form"
            mode={propertyModal.mode}
            schemaInternalName={internalName}
            siblingProperties={schema.properties}
            property={propertyModal.mode === "edit" ? propertyModal.property : undefined}
            onSubmittingChange={setPropertySubmitting}
            onSaved={() => {
              setPropertyModal(null);
              refetch();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
