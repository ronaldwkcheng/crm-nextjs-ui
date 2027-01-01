"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import type { AssociationDirection } from "@/gql/graphql";
import { SchemaDetailDocument } from "@/graphql/operations/schema";
import {
  LinkInstancesDocument,
  LinkedInstancesDocument,
  UnlinkInstancesDocument,
} from "@/graphql/operations/instance";
import { InstanceTable } from "./InstanceTable";
import { RecordPicker } from "./RecordPicker";
import { Paginator } from "@/components/ui/Paginator";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

interface AssociationPanelProps {
  schemaInternalName: string;
  instanceId: string;
  associationInternalName: string;
  direction: AssociationDirection;
  label: string;
  relatedSchemaInternalName: string;
}

const PAGE_SIZE = 10;

export function AssociationPanel({
  schemaInternalName,
  instanceId,
  associationInternalName,
  direction,
  label,
  relatedSchemaInternalName,
}: AssociationPanelProps) {
  const [page, setPage] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerKey, setPickerKey] = useState(0);

  const { data: relatedSchemaData } = useQuery(SchemaDetailDocument, {
    variables: { internalName: relatedSchemaInternalName },
  });

  const {
    data: linkedData,
    loading,
    refetch,
  } = useQuery(LinkedInstancesDocument, {
    variables: {
      schemaInternalName,
      id: instanceId,
      associationInternalName,
      direction,
      page,
      size: PAGE_SIZE,
    },
  });

  const [linkInstances] = useMutation(LinkInstancesDocument);
  const [unlinkInstances] = useMutation(UnlinkInstancesDocument);

  const relatedSchema = relatedSchemaData?.schema;
  const linkedPage = linkedData?.linkedInstances;

  async function handlePicked(targetId: string) {
    try {
      await linkInstances({
        variables: {
          schemaInternalName,
          id: instanceId,
          associationInternalName,
          targetInstanceId: targetId,
          direction,
        },
      });
      toast.success("Relationship added.");
      setPickerOpen(false);
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  async function handleUnlink(targetId: string) {
    const { confirmed } = await confirmDialog({
      title: "Remove relationship",
      message: `Unlink record #${targetId}?`,
      confirmLabel: "Unlink",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await unlinkInstances({
        variables: {
          schemaInternalName,
          id: instanceId,
          associationInternalName,
          targetInstanceId: targetId,
          direction,
        },
      });
      toast.success("Relationship removed.");
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  if (!relatedSchema) return <LoadingSpinner />;

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h3 className="font-semibold text-slate-900">{label}</h3>
        <button
          type="button"
          onClick={() => {
            setPickerKey((k) => k + 1);
            setPickerOpen(true);
          }}
          className="text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          + Link {relatedSchema.displayName}
        </button>
      </div>
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <InstanceTable
            properties={relatedSchema.properties}
            instances={linkedPage?.content ?? []}
            maxColumns={3}
            idHref={(instance) => `/data/${relatedSchemaInternalName}/${instance.id}`}
            rowAction={(instance) => (
              <button
                type="button"
                onClick={() => handleUnlink(instance.id)}
                className="text-sm font-medium text-red-600 hover:text-red-700"
              >
                Unlink
              </button>
            )}
            emptyMessage="No linked records yet."
          />
          {linkedPage && (
            <Paginator
              page={linkedPage.number}
              size={linkedPage.size}
              totalElements={linkedPage.totalElements}
              totalPages={linkedPage.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <RecordPicker
        key={pickerKey}
        open={pickerOpen}
        relatedSchema={relatedSchema}
        excludedIds={(linkedPage?.content ?? []).map((i) => i.id)}
        onClose={() => setPickerOpen(false)}
        onPicked={handlePicked}
      />
    </div>
  );
}
