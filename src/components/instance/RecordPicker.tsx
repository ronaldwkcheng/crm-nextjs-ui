"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import type { SchemaDetailQuery } from "@/gql/graphql";
import { InstanceListDocument } from "@/graphql/operations/instance";
import { Modal } from "@/components/ui/Modal";
import { InstanceTable } from "./InstanceTable";
import { Paginator } from "@/components/ui/Paginator";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

type RelatedSchema = NonNullable<SchemaDetailQuery["schema"]>;

interface RecordPickerProps {
  open: boolean;
  relatedSchema: RelatedSchema;
  excludedIds: string[];
  onClose: () => void;
  onPicked: (targetId: string) => void;
}

const PAGE_SIZE = 10;

export function RecordPicker({
  open,
  relatedSchema,
  excludedIds,
  onClose,
  onPicked,
}: RecordPickerProps) {
  // The parent remounts this component (via a changing `key`) each time the
  // picker opens, so page always starts fresh without an extra reset effect.
  const [page, setPage] = useState(0);

  const { data, loading } = useQuery(InstanceListDocument, {
    variables: { schemaInternalName: relatedSchema.internalName, page, size: PAGE_SIZE },
    skip: !open,
  });

  const instancePage = data?.searchInstances;
  const excluded = new Set(excludedIds);

  return (
    <Modal
      open={open}
      title={`Link ${relatedSchema.displayName}`}
      widthClass="max-w-3xl"
      onClose={onClose}
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <InstanceTable
            properties={relatedSchema.properties}
            instances={instancePage?.content ?? []}
            maxColumns={3}
            rowAction={(instance) =>
              excluded.has(instance.id) ? (
                <span className="text-sm text-slate-400">Linked</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onPicked(instance.id)}
                  className="text-sm font-medium text-brand-600 hover:text-brand-700"
                >
                  Select
                </button>
              )
            }
          />
          {instancePage && (
            <Paginator
              page={instancePage.number}
              size={instancePage.size}
              totalElements={instancePage.totalElements}
              totalPages={instancePage.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </Modal>
  );
}
