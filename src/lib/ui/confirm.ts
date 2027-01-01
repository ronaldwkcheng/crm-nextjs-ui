export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  optionLabel?: string;
  optionDefault?: boolean;
}

export interface ConfirmResult {
  confirmed: boolean;
  optionChecked: boolean;
}

interface ConfirmState {
  options: ConfirmOptions;
  optionChecked: boolean;
  resolve: (result: ConfirmResult) => void;
}

let current: ConfirmState | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export const confirmStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    return current;
  },
  setOptionChecked(checked: boolean) {
    if (!current) return;
    current = { ...current, optionChecked: checked };
    emit();
  },
  resolve(confirmed: boolean) {
    if (!current) return;
    const { resolve, optionChecked } = current;
    current = null;
    emit();
    resolve({ confirmed, optionChecked });
  },
};

export function confirmDialog(options: ConfirmOptions): Promise<ConfirmResult> {
  return new Promise((resolve) => {
    current = {
      options,
      optionChecked: options.optionDefault ?? false,
      resolve,
    };
    emit();
  });
}
