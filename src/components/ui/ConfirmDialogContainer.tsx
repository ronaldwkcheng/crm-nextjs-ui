"use client";

import { useSyncExternalStore } from "react";
import { confirmStore } from "@/lib/ui/confirm";

function getServerSnapshot() {
  return null;
}

export function ConfirmDialogContainer() {
  const state = useSyncExternalStore(
    confirmStore.subscribe,
    confirmStore.getSnapshot,
    getServerSnapshot
  );

  if (!state) return null;
  const { options, optionChecked } = state;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => confirmStore.resolve(false)}
    >
      <div
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-slate-900">{options.title}</h2>
        <p className="mt-2 text-sm text-slate-600">{options.message}</p>
        {options.optionLabel && (
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={optionChecked}
              onChange={(e) => confirmStore.setOptionChecked(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            {options.optionLabel}
          </label>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => confirmStore.resolve(false)}
            className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {options.cancelLabel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => confirmStore.resolve(true)}
            className={`rounded-md px-4 py-2 text-sm font-medium text-white ${
              options.danger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-brand-600 hover:bg-brand-700"
            }`}
          >
            {options.confirmLabel ?? "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
