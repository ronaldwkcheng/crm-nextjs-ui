"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { SchemaDetailDocument } from "@/graphql/operations/schema";
import { DeleteInstanceDocument, InstanceListDocument } from "@/graphql/operations/instance";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Paginator } from "@/components/ui/Paginator";
import { Modal } from "@/components/ui/Modal";
import { InstanceTable, type InstanceSort } from "@/components/instance/InstanceTable";
import { RecordForm } from "@/components/instance/RecordForm";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

const PAGE_SIZE = 20;

export default function RecordListPage() {
  const params = useParams<{ schema: string }>();
  const schemaInternalName = params.schema;
  const router = useRouter();

  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<InstanceSort | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: schemaData, loading: schemaLoading } = useQuery(SchemaDetailDocument, {
    variables: { internalName: schemaInternalName },
  });

  const {
    data: listData,
    loading: listLoading,
    refetch,
  } = useQuery(InstanceListDocument, {
    variables: {
      schemaInternalName,
      sort: sort ? [sort] : undefined,
      page,
      size: PAGE_SIZE,
    },
  });

  const [deleteInstance] = useMutation(DeleteInstanceDocument);

  const schema = schemaData?.schema;
  const instancePage = listData?.searchInstances;

  function toggleSort(propertyInternalName: string) {
    setSort((current) =>
      current?.property === propertyInternalName
        ? { property: propertyInternalName, direction: current.direction === "ASC" ? "DESC" : "ASC" }
        : { property: propertyInternalName, direction: "ASC" }
    );
    setPage(0);
  }

  async function handleDelete(id: string) {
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
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  if (schemaLoading || !schema) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{schema.displayName}</h1>
          {schema.summary && <p className="mt-1 text-sm text-slate-500">{schema.summary}</p>}
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/data/${schemaInternalName}/search`}
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Advanced Search
          </Link>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            + New {schema.displayName}
          </button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {listLoading ? (
          <LoadingSpinner />
        ) : (
          <>
            <InstanceTable
              properties={schema.properties}
              instances={instancePage?.content ?? []}
              sort={sort}
              onSortChange={toggleSort}
              onRowClick={(instance) => router.push(`/data/${schemaInternalName}/${instance.id}`)}
              rowAction={(instance) => (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(instance.id);
                  }}
                  className="text-sm font-medium text-red-600 hover:text-red-700"
                >
                  Delete
                </button>
              )}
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
      </div>

      <Modal
        open={createOpen}
        title={`New ${schema.displayName}`}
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
              form="record-create-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Create
            </button>
          </>
        }
      >
        <RecordForm
          formId="record-create-form"
          schemaInternalName={schemaInternalName}
          properties={schema.properties}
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
