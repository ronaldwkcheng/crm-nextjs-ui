"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { SchemaDetailDocument } from "@/graphql/operations/schema";
import { AssociationListDocument } from "@/graphql/operations/association";
import { DeleteInstanceDocument, InstanceDetailDocument } from "@/graphql/operations/instance";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { RecordForm } from "@/components/instance/RecordForm";
import { AssociationPanel } from "@/components/instance/AssociationPanel";
import { visibleProperties } from "@/lib/properties";
import { formatPropertyValue } from "@/lib/format";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

export default function RecordDetailPage() {
  const params = useParams<{ schema: string; id: string }>();
  const { schema: schemaInternalName, id } = params;
  const router = useRouter();

  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: schemaData, loading: schemaLoading } = useQuery(SchemaDetailDocument, {
    variables: { internalName: schemaInternalName },
  });

  const {
    data: instanceData,
    loading: instanceLoading,
    refetch,
  } = useQuery(InstanceDetailDocument, {
    variables: { schemaInternalName, id },
  });

  const { data: associationData } = useQuery(AssociationListDocument, {
    variables: { page: 0, size: 200 },
  });

  const [deleteInstance] = useMutation(DeleteInstanceDocument);

  const schema = schemaData?.schema;
  const instance = instanceData?.instance;
  const associations = associationData?.associations.content ?? [];

  async function handleDelete() {
    const { confirmed, optionChecked } = await confirmDialog({
      title: "Delete record",
      message: `Delete record #${id}? This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
      optionLabel: "Also remove its associations",
    });
    if (!confirmed) return;
    try {
      await deleteInstance({
        variables: { schemaInternalName, id, cascade: optionChecked },
      });
      toast.success("Record deleted.");
      router.push(`/data/${schemaInternalName}`);
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  if (schemaLoading || instanceLoading || !schema || !instance) return <LoadingSpinner />;

  const properties = instance.properties as Record<string, unknown>;
  const forwardAssociations = associations.filter(
    (a) => a.sourceSchemaInternalName === schemaInternalName
  );
  const inverseAssociations = associations.filter(
    (a) => a.bidirectional && a.targetSchemaInternalName === schemaInternalName
  );

  return (
    <div>
      <Link
        href={`/data/${schemaInternalName}`}
        className="text-sm font-medium text-brand-600 hover:text-brand-700"
      >
        &larr; Back to {schema.displayName}
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">
          {schema.displayName} #{id}
        </h1>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {visibleProperties(schema.properties).map((property) => (
            <div key={property.internalName}>
              <dt className="text-xs font-medium tracking-wide text-slate-400 uppercase">
                {property.displayName}
              </dt>
              <dd className="mt-1 text-sm text-slate-900">
                {formatPropertyValue(property, properties[property.internalName])}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6 space-y-6">
        {forwardAssociations.map((association) => (
          <AssociationPanel
            key={association.internalName}
            schemaInternalName={schemaInternalName}
            instanceId={id}
            associationInternalName={association.internalName}
            direction="FORWARD"
            label={association.forwardLabel}
            relatedSchemaInternalName={association.targetSchemaInternalName}
          />
        ))}
        {inverseAssociations.map((association) => (
          <AssociationPanel
            key={association.internalName}
            schemaInternalName={schemaInternalName}
            instanceId={id}
            associationInternalName={association.internalName}
            direction="INVERSE"
            label={association.inverseLabel || association.forwardLabel}
            relatedSchemaInternalName={association.sourceSchemaInternalName}
          />
        ))}
      </div>

      <Modal
        open={editOpen}
        title={`Edit ${schema.displayName} #${id}`}
        onClose={() => !submitting && setEditOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              disabled={submitting}
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="record-edit-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Save
            </button>
          </>
        }
      >
        <RecordForm
          formId="record-edit-form"
          schemaInternalName={schemaInternalName}
          properties={schema.properties}
          mode="edit"
          instance={instance}
          onSubmittingChange={setSubmitting}
          onSaved={() => {
            setEditOpen(false);
            refetch();
          }}
        />
      </Modal>
    </div>
  );
}
