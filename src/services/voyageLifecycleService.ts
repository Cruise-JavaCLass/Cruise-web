import { apiClient } from './api';
import type {
  VoyageLifecycleState,
  CreateVoyageStateRequest,
  TransitionVoyagePhaseRequest,
  SyncPortTimezoneRequest,
  TimezoneShiftScheduleResponse,
} from './voyageLifecycleTypes';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

const shouldFallback = (err: unknown): boolean => {
  const status = (err as { response?: { status?: number } })?.response?.status;
  return status === undefined || [404, 405, 501, 502, 503, 504].includes(status);
};

let localVoyages: VoyageLifecycleState[] = [];

export const voyageLifecycleService = {
  async getActiveVoyages(): Promise<VoyageLifecycleState[]> {
    try {
      const res = await apiClient.get<ApiResponse<VoyageLifecycleState[]>>(
        '/admin/voyage-lifecycle'
      );
      return res.data.data;
    } catch (err) {
      if (shouldFallback(err)) return [...localVoyages];
      throw err;
    }
  },

  async getVoyageState(voyageNumber: string): Promise<VoyageLifecycleState> {
    try {
      const res = await apiClient.get<ApiResponse<VoyageLifecycleState>>(
        `/admin/voyage-lifecycle/${encodeURIComponent(voyageNumber)}`
      );
      return res.data.data;
    } catch (err) {
      if (shouldFallback(err)) {
        const found = localVoyages.find((v) => v.voyageNumber === voyageNumber);
        if (found) return { ...found };
      }
      throw err;
    }
  },

  async createVoyageState(request: CreateVoyageStateRequest): Promise<VoyageLifecycleState> {
    try {
      const res = await apiClient.post<ApiResponse<VoyageLifecycleState>>(
        '/admin/voyage-lifecycle',
        request
      );
      return res.data.data;
    } catch (err) {
      if (shouldFallback(err)) {
        const created: VoyageLifecycleState = {
          voyageNumber: request.voyageNumber,
          currentPhase: request.initialPhase ?? 'DOCKED',
          shipTimezone: request.shipTimezone ?? 'Asia/Ho_Chi_Minh',
          portTimezone: request.portTimezone ?? 'Asia/Ho_Chi_Minh',
          timezoneOffsetMinutes: 0,
          lastUpdated: new Date().toISOString(),
        } as VoyageLifecycleState;
        localVoyages = [created, ...localVoyages.filter((v) => v.voyageNumber !== created.voyageNumber)];
        return { ...created };
      }
      throw err;
    }
  },

  async transitionPhase(
    voyageNumber: string,
    request: TransitionVoyagePhaseRequest
  ): Promise<VoyageLifecycleState> {
    const res = await apiClient.post<ApiResponse<VoyageLifecycleState>>(
      `/admin/voyage-lifecycle/${encodeURIComponent(voyageNumber)}/transition`,
      request
    );
    return res.data.data;
  },

  async syncPortTimezone(
    voyageNumber: string,
    request: SyncPortTimezoneRequest
  ): Promise<VoyageLifecycleState> {
    const res = await apiClient.post<ApiResponse<VoyageLifecycleState>>(
      `/admin/voyage-lifecycle/${encodeURIComponent(voyageNumber)}/sync-timezone`,
      request
    );
    return res.data.data;
  },

  async getTimezoneSchedule(voyageNumber: string): Promise<TimezoneShiftScheduleResponse> {
    const res = await apiClient.get<ApiResponse<TimezoneShiftScheduleResponse>>(
      `/admin/voyage-lifecycle/${encodeURIComponent(voyageNumber)}/timezone-schedule`
    );
    return res.data.data;
  },
};
