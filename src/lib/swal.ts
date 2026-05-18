'use client';
// SweetAlert2 glass theme utility
// Only import dynamically to avoid SSR issues

let Swal: any = null;

async function getSwal() {
  if (!Swal && typeof window !== 'undefined') {
    const mod = await import('sweetalert2');
    Swal = mod.default;
  }
  return Swal;
}

const glassConfig = {
  customClass: {
    popup: 'swal-glass-popup',
    confirmButton: 'swal-confirm-btn',
    cancelButton: 'swal-cancel-btn',
    denyButton: 'swal-deny-btn',
  },
  buttonsStyling: false,
  showClass: { popup: 'swal-show' },
  hideClass: { popup: 'swal-hide' },
};

export async function swalConfirm(options: {
  title: string;
  text?: string;
  icon?: 'warning' | 'question' | 'info';
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> {
  const S = await getSwal();
  if (!S) return false;
  const result = await S.fire({
    ...glassConfig,
    title: options.title,
    html: options.text || '',
    icon: options.icon || 'question',
    showCancelButton: true,
    confirmButtonText: options.confirmText || 'Yes, proceed',
    cancelButtonText: options.cancelText || 'Cancel',
    customClass: {
      ...glassConfig.customClass,
      confirmButton: options.danger ? 'swal-danger-btn' : 'swal-confirm-btn',
    },
  });
  return result.isConfirmed;
}

export async function swalSuccess(title: string, text?: string) {
  const S = await getSwal();
  if (!S) return;
  await S.fire({
    ...glassConfig,
    title,
    html: text || '',
    icon: 'success',
    timer: 2200,
    timerProgressBar: true,
    showConfirmButton: false,
  });
}

export async function swalError(title: string, text?: string) {
  const S = await getSwal();
  if (!S) return;
  await S.fire({
    ...glassConfig,
    title,
    html: text || '',
    icon: 'error',
    confirmButtonText: 'OK',
  });
}

export async function swalInput(options: {
  title: string;
  label?: string;
  placeholder?: string;
  inputType?: 'text' | 'select' | 'textarea';
  selectOptions?: Record<string, string>;
}): Promise<string | null> {
  const S = await getSwal();
  if (!S) return null;
  const result = await S.fire({
    ...glassConfig,
    title: options.title,
    input: options.inputType || 'text',
    inputLabel: options.label,
    inputPlaceholder: options.placeholder,
    inputOptions: options.selectOptions,
    showCancelButton: true,
    confirmButtonText: 'OK',
    cancelButtonText: 'Cancel',
    inputValidator: (value: string) => {
      if (!value) return 'This field is required';
    },
  });
  return result.isConfirmed ? result.value : null;
}

export async function swalToast(title: string, icon: 'success' | 'error' | 'info' | 'warning' = 'success') {
  const S = await getSwal();
  if (!S) return;
  const Toast = S.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
    customClass: { popup: 'swal-toast-popup' },
  });
  Toast.fire({ icon, title });
}
