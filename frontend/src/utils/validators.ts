import type { AxiosError } from "axios";
import type { ApiEnvelope } from "@/types/ctms";

export function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

export function extractApiErrorMessage(err: unknown): string {
  if (!err) return "An unexpected error occurred.";
  if (typeof err === "string") return err;

  const maybeAxios = err as AxiosError<ApiEnvelope<unknown> & { detail?: string }>;
  const data = maybeAxios?.response?.data;
  if (data) {
    if (data.fieldErrors && typeof data.fieldErrors === "object") {
      const firstField = Object.entries(data.fieldErrors)[0];
      if (firstField) return `${firstField[0]}: ${firstField[1]}`;
    }
    if (typeof data.message === "string" && data.message.trim()) return data.message;
    if (typeof data.detail === "string" && data.detail.trim()) return data.detail;
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Unable to complete request.";
}
