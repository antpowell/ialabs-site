// Shared form types for FormBlock.astro and the pages that render it (§6.3, §10).
export interface FormFieldOption {
  value: string;
  label?: string;
}

export interface FormField {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "textarea" | "select";
  required?: boolean;
  options?: Array<string | FormFieldOption>;
  maxlength?: number;
  placeholder?: string;
  autocomplete?: string;
  rows?: number;
  /** Rendered instead of the control when options is empty (events empty state, §10.2). */
  emptyState?: string;
}
