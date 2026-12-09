import { apiClient } from './api';

export type ActivityStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface OnboardActivity {
  id: number;
  tourId: number;
  dayNumber: number;
  title: string;
  description?: string;
  category: string;
  location: string;
  activityDate: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
  currentParticipants: number;
  price: number;
  isIncluded: boolean;
  status: ActivityStatus;
  cancellationReason?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateActivityPayload {
  tourId: number;
  dayNumber?: number;
  title: string;
  description?: string;
  category?: string;
  location: string;
  activityDate: string;
  startTime: string;
  endTime: string;
  maxCapacity?: number;
  price?: number;
  isIncluded?: boolean;
  status?: ActivityStatus;
}

export interface UpdateActivityPayload {
  dayNumber?: number;
  title: string;
  description?: string;
  category?: string;
  location: string;
  activityDate: string;
  startTime: string;
  endTime: string;
  maxCapacity?: number;
  price?: number;
  isIncluded?: boolean;
  status?: ActivityStatus;
}

export interface ConfigureTimeAndLocationPayload {
  location: string;
  activityDate?: string;
  startTime: string;
  endTime: string;
}

export interface UpdateActivityStatusPayload {
  status: ActivityStatus;
  cancellationReason?: string;
}

export interface ActivityStatusBadgeConfig {
  cls: string;
  label: string;
  desc?: string;
}

export const ACTIVITY_STATUS_MAP: Record<ActivityStatus, ActivityStatusBadgeConfig> = {
  SCHEDULED: {
    cls: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    label: 'Lên lịch (SCHEDULED)',
    desc: 'Hoạt động đã được ấn định thời gian, địa điểm và đang mở tiếp nhận đăng ký.',
  },
  IN_PROGRESS: {
    cls: 'bg-amber-500/10 text-amber-300 border-amber-500/20 animate-pulse',
    label: 'Đang diễn ra (IN_PROGRESS)',
    desc: 'Chương trình đang diễn ra tại điểm tổ chức trên tàu. Đang tiến hành check-in.',
  },
  COMPLETED: {
    cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    label: 'Hoàn thành (COMPLETED)',
    desc: 'Hoạt động đã kết thúc thành công. Đã chốt danh sách tham gia.',
  },
  CANCELLED: {
    cls: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    label: 'Đã hủy (CANCELLED)',
    desc: 'Hoạt động đã bị hủy do lý do bất khả kháng (thời tiết hoặc vận hành).',
  },
};

export const getActivityStatusConfig = (status: ActivityStatus): ActivityStatusBadgeConfig => {
  return ACTIVITY_STATUS_MAP[status] || {
    cls: 'bg-slate-700 text-slate-300 border-slate-600',
    label: status,
    desc: '',
  };
};

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const INITIAL_ACTIVITIES: OnboardActivity[] = [];

let inMemoryActivities: OnboardActivity[] = [...INITIAL_ACTIVITIES];

export const fetchActivitiesByTour = async (tourId: number): Promise<OnboardActivity[]> => {
  try {
    const res = await apiClient.get<{ success: boolean; data: OnboardActivity[] }>(`/activities/tour/${tourId}`);
    if (res.data?.data) {
      return res.data.data;
    }
  } catch {
    // fallback to local mock
  }
  return inMemoryActivities.filter((a) => a.tourId === tourId && a.active);
};

export const fetchActivities = async (): Promise<OnboardActivity[]> => {
  try {
    const res = await apiClient.get<{ success: boolean; data: OnboardActivity[] | PageResponse<OnboardActivity> }>('/activities');
    if (res.data?.data) {
      if (Array.isArray(res.data.data)) {
        return res.data.data;
      }
      if ('content' in res.data.data && Array.isArray(res.data.data.content)) {
        return res.data.data.content;
      }
    }
  } catch {
    // fallback to local mock
  }
  return inMemoryActivities.filter((a) => a.active);
};

export const fetchActivitiesPaged = async (
  tourId: number,
  params: {
    dayNumber?: number;
    category?: string;
    keyword?: string;
    page?: number;
    size?: number;
  }
): Promise<PageResponse<OnboardActivity>> => {
  try {
    const res = await apiClient.get<{ success: boolean; data: PageResponse<OnboardActivity> }>(
      `/activities/tour/${tourId}/paged`,
      { params }
    );
    if (res.data?.data) {
      return res.data.data;
    }
  } catch {
    // fallback to local mock
  }

  const query = params.keyword?.toLowerCase().trim();
  const day = params.dayNumber;
  const categoryFilter = params.category && params.category !== 'ALL' ? params.category.toLowerCase() : null;

  const filtered = inMemoryActivities.filter((act) => {
    if (act.tourId !== tourId || !act.active) return false;
    if (day && day > 0 && act.dayNumber !== day) return false;
    if (categoryFilter && !act.category.toLowerCase().includes(categoryFilter)) return false;
    if (query) {
      const haystack = `${act.title} ${act.location} ${act.description ?? ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const page = params.page ?? 0;
  const size = params.size ?? 10;
  return {
    content: filtered.slice(page * size, (page + 1) * size),
    totalElements: filtered.length,
    totalPages: Math.max(1, Math.ceil(filtered.length / size)),
    size,
    number: page,
  };
};

export const fetchActivityById = async (id: number): Promise<OnboardActivity | null> => {
  try {
    const res = await apiClient.get<{ success: boolean; data: OnboardActivity }>(`/activities/${id}`);
    if (res.data?.data) {
      return res.data.data;
    }
  } catch {
    // fallback to local mock
  }
  return inMemoryActivities.find((a) => a.id === id && a.active) || null;
};

export const createActivity = async (payload: CreateActivityPayload): Promise<OnboardActivity> => {
  try {
    const res = await apiClient.post<{ success: boolean; data: OnboardActivity }>('/activities', payload);
    if (res.data?.data) {
      inMemoryActivities.push(res.data.data);
      return res.data.data;
    }
  } catch {
    // fallback to local mock
  }

  const newActivity: OnboardActivity = {
    id: Date.now(),
    tourId: payload.tourId,
    dayNumber: payload.dayNumber || 1,
    title: payload.title,
    description: payload.description,
    category: payload.category || 'General',
    location: payload.location,
    activityDate: payload.activityDate,
    startTime: payload.startTime,
    endTime: payload.endTime,
    maxCapacity: payload.maxCapacity || 50,
    currentParticipants: 0,
    price: payload.price || 0,
    isIncluded: payload.isIncluded !== undefined ? payload.isIncluded : true,
    status: payload.status || 'SCHEDULED',
    active: true,
    createdAt: new Date().toISOString(),
  };

  inMemoryActivities.push(newActivity);
  return newActivity;
};

export const updateActivity = async (id: number, payload: UpdateActivityPayload): Promise<OnboardActivity> => {
  try {
    const res = await apiClient.put<{ success: boolean; data: OnboardActivity }>(`/activities/${id}`, payload);
    if (res.data?.data) {
      inMemoryActivities = inMemoryActivities.map((a) => (a.id === id ? res.data.data : a));
      return res.data.data;
    }
  } catch {
    // fallback to local mock
  }

  const index = inMemoryActivities.findIndex((a) => a.id === id);
  if (index === -1) {
    throw new Error('Activity not found');
  }

  const updated: OnboardActivity = {
    ...inMemoryActivities[index],
    ...payload,
    category: payload.category || inMemoryActivities[index].category,
    price: payload.price !== undefined ? payload.price : inMemoryActivities[index].price,
    isIncluded: payload.isIncluded !== undefined ? payload.isIncluded : inMemoryActivities[index].isIncluded,
    updatedAt: new Date().toISOString(),
  };

  inMemoryActivities[index] = updated;
  return updated;
};

export const updateActivityStatus = async (
  id: number,
  payload: UpdateActivityStatusPayload
): Promise<OnboardActivity> => {
  try {
    const res = await apiClient.patch<{ success: boolean; data: OnboardActivity }>(`/activities/${id}/status`, payload);
    if (res.data?.data) {
      inMemoryActivities = inMemoryActivities.map((a) => (a.id === id ? res.data.data : a));
      return res.data.data;
    }
  } catch {
    // fallback to local mock
  }

  const index = inMemoryActivities.findIndex((a) => a.id === id);
  if (index === -1) {
    throw new Error('Activity not found');
  }

  inMemoryActivities[index].status = payload.status;
  if (payload.cancellationReason) {
    inMemoryActivities[index].cancellationReason = payload.cancellationReason;
  }
  return inMemoryActivities[index];
};

export const deleteActivity = async (id: number): Promise<void> => {
  try {
    await apiClient.delete(`/activities/${id}`);
  } catch {
    // fallback to local mock
  }
  inMemoryActivities = inMemoryActivities.map((a) =>
    a.id === id ? { ...a, active: false, status: 'CANCELLED' } : a
  );
};
