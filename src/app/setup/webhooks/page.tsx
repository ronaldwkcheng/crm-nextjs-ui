"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { SchemaOptionsDocument } from "@/graphql/operations/schema";
import { DeleteWebhookDocument, WebhookListDocument } from "@/graphql/operations/webhook";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { Paginator } from "@/components/ui/Paginator";
import { WEBHOOK_EVENT_TYPE_LABELS, WebhookForm } from "@/components/schemaBuilder/WebhookForm";
import { confirmDialog } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";

export default function WebhookListPage() {
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: schemaOptionsData } = useQuery(SchemaOptionsDocument);
  const schemaNameByInternalName = new Map(
    (schemaOptionsData?.schemas.content ?? []).map((schema) => [
      schema.internalName,
      schema.displayName,
    ])
  );

  const { data, loading, refetch } = useQuery(WebhookListDocument, {
    variables: { page, size: 20 },
  });
  const [deleteWebhook] = useMutation(DeleteWebhookDocument);

  async function handleDelete(id: string) {
    const { confirmed } = await confirmDialog({
      title: "Delete webhook",
      message: "Delete this webhook subscription? This cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await deleteWebhook({ variables: { id } });
      toast.success("Webhook deleted.");
      refetch();
    } catch {
      // Surfaced globally by the Apollo error link.
    }
  }

  const webhooks = data?.webhooks.content ?? [];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Webhooks</h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New Webhook
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {loading && !data ? (
          <LoadingSpinner />
        ) : (
          <>
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Event Type</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Scope</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Target URL</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Last Updated</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {webhooks.map((webhook) => (
                  <tr key={webhook.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium text-slate-900">
                      {WEBHOOK_EVENT_TYPE_LABELS[webhook.eventType]}
                    </td>
                    <td className="px-4 py-2 text-slate-700">
                      {webhook.schemaInternalName
                        ? schemaNameByInternalName.get(webhook.schemaInternalName) ??
                          webhook.schemaInternalName
                        : "All objects"}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-500">{webhook.url}</td>
                    <td className="px-4 py-2 text-slate-700">
                      {new Date(webhook.lastUpdatedDate).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(webhook.id)}
                        className="text-sm font-medium text-red-600 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {webhooks.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No webhooks yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {data && (
              <Paginator
                page={data.webhooks.number}
                size={data.webhooks.size}
                totalElements={data.webhooks.totalElements}
                totalPages={data.webhooks.totalPages}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>

      <Modal
        open={createOpen}
        title="New Webhook"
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
              form="webhook-create-form"
              disabled={submitting}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Create
            </button>
          </>
        }
      >
        <WebhookForm
          formId="webhook-create-form"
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
