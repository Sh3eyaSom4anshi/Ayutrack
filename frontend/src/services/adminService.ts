import { apiClient, buildQuery } from "./apiClient";
import type {
  AdminUserRecord,
  AuditLogEntry,
  PageResponse,
  RoleName,
  UserStatus,
} from "@/types/ctms";

export const adminService = {
  getBackendHealth(signal?: AbortSignal) {
    return apiClient.get<{ status: string }>("/actuator/health", { skipAuth: true, signal });
  },
  listUsers(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<AdminUserRecord>>(`/api/users${buildQuery(params)}`, {
      signal,
    });
  },
  createUser(payload: {
    username: string;
    email: string;
    fullName: string;
    password: string;
    roles: RoleName[];
  }) {
    return apiClient.post<AdminUserRecord>("/api/users", payload);
  },
  updateUser(
    id: number | string,
    payload: { email: string; fullName: string; roles: RoleName[] },
  ) {
    return apiClient.put<AdminUserRecord>(`/api/users/${id}`, payload);
  },
  updateUserStatus(id: number | string, payload: { status: UserStatus; enabled: boolean }) {
    return apiClient.patch<AdminUserRecord>(`/api/users/${id}/status`, payload);
  },
  listAuditLogs(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<AuditLogEntry>>(`/api/audit-logs${buildQuery(params)}`, {
      signal,
    });
  },
};
