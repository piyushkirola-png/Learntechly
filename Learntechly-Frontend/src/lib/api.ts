const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");
const TOKEN_KEY = "learntechly.token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const absoluteUploadUrl = (p?: string | null) => {
  if (!p) return "";
  if (p.startsWith("http")) return p;
  return `${API_ORIGIN}${p.startsWith("/") ? "" : "/"}${p}`;
};

type ApiEnvelope<T> = {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!(options.body instanceof FormData))
    headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const json = (await res.json().catch(() => ({}))) as Partial<ApiEnvelope<T>>;
  if (!res.ok)
    throw new Error(json.message || `Request failed (${res.status})`);
  return (json.data as T) ?? ({} as T);
}

export type BackendUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "user" | "admin";
  avatar: string | null;
  isVerified: boolean;
};

export type CounsellingPlan = {
  id: number;
  durationMinutes: number;
  preAmount: number;
  totalAmount: number;
  remainingAmount: number;
  isActive: boolean;
};

export type CounsellingOption = {
  id: number;
  label: string;
  imageUrl: string | null;
};

export type CounsellingQuestion = {
  id: number;
  questionText: string;
  sortOrder: number;
  options: CounsellingOption[];
};

export type CounsellingOptions = CounsellingQuestion[];

export type CounsellingBooking = {
  id: number;
  bookingCode: string;
  userId: number;
  planId: number;
  durationMinutes: number;
  answers: Record<number, string>;
  preferredDate: string;
  preferredTime: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  preAmount: number;
  totalAmount: number;
  remainingAmount: number;
  status: "PENDING_PAYMENT" | "PRE_PAID" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
  userName?: string | null;
  userEmail?: string | null;
};

export type CounsellingPaymentInfo = {
  paymentId: number;
  type: "PRE" | "POST";
  amount: number;
  razorpayOrderId: string;
  razorpayKey: string;
  prefill: { name: string; email: string; contact: string };
  notes: Record<string, string>;
};

export type CreateCounsellingBookingInput = {
  planId: number;
  answers: Record<number, string>;
  preferredDate: string;
  preferredTime: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
};

export type BackendUserRow = BackendUser & {
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

export type BackendCategory = {
  id: number;
  name: string;
  shortHeading: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BackendCourse = {
  id: number;
  title: string;
  shortDescription: string;
  description: string | null;
  objectives: string | null;
  categoryId: number;
  categoryName: string;
  originalPrice: number;
  discountPrice: number;
  status: "draft" | "live" | "paused";
  imageUrl: string | null;
  videoUrl: string | null;
  offerText: string | null;
  courseLength: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BackendPath = {
  id: number;
  title: string;
  description: string;
  imageUrl: string | null;
  duration: string | null;
  level: string | null;
  skills: string[];
  outcomes: string;
  steps: string;
  categoryId: number;
  categoryName: string;
};

export type BackendEnrollment = {
  id: number;
  userId: number;
  courseId: number;
  progress: number;
  lastLesson: string | null;
  lastAccessedAt: string | null;
  completedAt: string | null;
  courseTitle: string;
  courseImage: string | null;
  courseLength: string | null;
  categoryId: number;
  categoryName: string | null;
};

export type BackendCourseVideo = {
  id: number;
  courseId: number;
  title: string;
  cloudinaryPublicId: string;
  durationSeconds: number | null;
  sortOrder: number;
  isPublished: boolean;
  price: number;
  createdAt: string;
  updatedAt: string;
};

export type BackendLearningVideo = {
  id: number;
  title: string;
  sortOrder: number;
  durationSeconds: number | null;
  price: number;
  locked: boolean;
  lastPositionSeconds: number;
  completedAt: string | null;
};

export type BackendLearningData = {
  course: BackendCourse;
  enrollment: BackendEnrollment;
  videos: BackendLearningVideo[];
};

export type BackendOrder = {
  id: number;
  userId: number;
  orderCode: string;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "refunded";
  paymentMethod: string | null;
  paymentRef: string | null;
  createdAt: string;
  itemCount: number;
  itemsSummary: string;
  items?: { id: number; courseId: number; title: string; price: number }[];
};

export type AdminStatsTotals = {
  revenue: number;
  paidOrders: number;
  activeLearners: number;
  liveCourses: number;
  totalCourses: number;
  totalEnrollments: number;
};

export type AdminStatsRevenueDay = { date: string; amount: number };
export type AdminStatsSignupDay = { date: string; count: number };
export type AdminStatsTopCourse = {
  id: number;
  title: string;
  enrollments: number;
};
export type AdminStatsRecentEnrollment = {
  userName: string;
  userEmail: string;
  courseTitle: string;
  createdAt: string;
};

export type AdminStats = {
  totals: AdminStatsTotals;
  revenueLast7Days: AdminStatsRevenueDay[];
  signupsLast30Days: AdminStatsSignupDay[];
  topCourses: AdminStatsTopCourse[];
  recentEnrollments: AdminStatsRecentEnrollment[];
};

export type AdminOrderRow = {
  id: number;
  order_code: string;
  total: number;
  payment_method: string | null;
  created_at: string;
  user_name: string;
  course_title: string;
};

export const api = {
  signup: (body: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) =>
    request<{ user: BackendUser; token: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ user: BackendUser; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: () => request<{ user: BackendUser }>("/auth/me"),

  listUsers: (
    params: {
      page?: number;
      limit?: number;
      search?: string;
      role?: "user" | "admin";
    } = {},
  ) => {
    const q = new URLSearchParams();
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));
    if (params.search) q.set("search", params.search);
    if (params.role) q.set("role", params.role);
    return request<{
      users: BackendUserRow[];
      total: number;
      page: number;
      limit: number;
    }>(`/users${q.toString() ? "?" + q.toString() : ""}`);
  },
  updateUserStatus: (id: number, isActive: boolean) =>
    request<{ user: BackendUserRow }>(`/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),

  listCategories: (includeInactive = false) =>
    request<{ categories: BackendCategory[] }>(
      `/categories?includeInactive=${includeInactive}`,
    ),
  createCategory: (body: {
    name: string;
    shortHeading?: string;
    description: string;
    sortOrder?: number;
  }) =>
    request<{ category: BackendCategory }>("/categories", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateCategory: (
    id: number,
    patch: Partial<{
      name: string;
      shortHeading: string;
      description: string;
      sortOrder: number;
      isActive: boolean;
    }>,
  ) =>
    request<{ category: BackendCategory }>(`/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteCategory: (id: number) =>
    request<{}>(`/categories/${id}`, { method: "DELETE" }),

  listCourses: (
    params: { includeAll?: boolean; categoryId?: number; search?: string } = {},
  ) => {
    const q = new URLSearchParams();
    if (params.includeAll) q.set("includeAll", "true");
    if (params.categoryId) q.set("categoryId", String(params.categoryId));
    if (params.search) q.set("search", params.search);
    return request<{ courses: BackendCourse[] }>(
      `/courses${q.toString() ? "?" + q.toString() : ""}`,
    );
  },
  getCourse: (id: number) =>
    request<{ course: BackendCourse }>(`/courses/${id}`),
  createCourse: (body: any) =>
    request<{ course: BackendCourse }>("/courses", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateCourse: (id: number, patch: any) =>
    request<{ course: BackendCourse }>(`/courses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteCourse: (id: number) =>
    request<{}>(`/courses/${id}`, { method: "DELETE" }),
  uploadCourseImage: async (file: File) => {
    const form = new FormData();
    form.append("image", file);
    const token = getToken();
    const res = await fetch(`${BASE_URL}/courses/upload-image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const json = (await res.json().catch(() => ({}))) as Partial<
      ApiEnvelope<{ imageUrl: string }>
    >;
    if (!res.ok) throw new Error(json.message || "Upload failed");
    return json.data as { imageUrl: string };
  },
  uploadCourseVideo: async (file: File) => {
    const form = new FormData();
    form.append("video", file);
    const token = getToken();
    const res = await fetch(`${BASE_URL}/courses/upload-video`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const json = (await res.json().catch(() => ({}))) as Partial<
      ApiEnvelope<{ videoUrl: string }>
    >;
    if (!res.ok) throw new Error(json.message || "Upload failed");
    return json.data as { videoUrl: string };
  },

  listCart: () => request<any>("/cart"),
  addToCart: (courseId: number) =>
    request<any>("/cart", {
      method: "POST",
      body: JSON.stringify({ courseId }),
    }),
  removeFromCart: (courseId: number) =>
    request<any>(`/cart/${courseId}`, { method: "DELETE" }),

  listWishlist: () => request<{ courseIds: number[] }>("/wishlist"),
  toggleWishlist: (courseId: number) =>
    request<{ added: boolean; courseIds: number[] }>("/wishlist/toggle", {
      method: "POST",
      body: JSON.stringify({ courseId }),
    }),

  listPaths: () => request<{ paths: BackendPath[] }>("/paths"),
  createPath: (body: any) =>
    request<{ path: BackendPath }>("/paths", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updatePath: (id: number, patch: any) =>
    request<{ path: BackendPath }>(`/paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deletePath: (id: number) => request<{}>(`/paths/${id}`, { method: "DELETE" }),

  listMyEnrollments: () =>
    request<{ enrollments: BackendEnrollment[] }>("/enrollments/mine"),
  enrollmentStats: () => request<any>("/enrollments/stats"),
  createEnrollment: (courseId: number) =>
    request<{ enrollment: BackendEnrollment }>("/enrollments", {
      method: "POST",
      body: JSON.stringify({ courseId }),
    }),
  updateEnrollmentProgress: (
    courseId: number,
    patch: { progress?: number; lastLesson?: string },
  ) =>
    request<{ enrollment: BackendEnrollment }>(
      `/enrollments/${courseId}/progress`,
      { method: "PATCH", body: JSON.stringify(patch) },
    ),
  listCourseVideos: (courseId: number) =>
    request<{ videos: { id: number; title: string; sortOrder: number }[] }>(
      `/enrollments/${courseId}/videos`,
    ),
  getVideoUrl: (videoId: number) =>
    request<{ url: string; expiresInSeconds: number }>(
      `/enrollments/videos/${videoId}/url`,
    ),
  getLearning: (courseId: number) =>
    request<BackendLearningData>(`/enrollments/${courseId}/learning`),
  updateVideoProgress: (videoId: number, position: number) =>
    request<{ access: any }>(`/enrollments/videos/${videoId}/progress`, {
      method: "PATCH",
      body: JSON.stringify({ position }),
    }),
  adminListCourseVideos: (courseId: number) =>
    request<{ videos: BackendCourseVideo[] }>(`/courses/${courseId}/videos`),
  adminUploadCourseVideo: async (
    courseId: number,
    file: File,
    title: string,
  ) => {
    const form = new FormData();
    form.append("video", file);
    form.append("title", title);
    const token = getToken();
    const res = await fetch(`${BASE_URL}/courses/${courseId}/videos/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const json = (await res.json().catch(() => ({}))) as Partial<
      ApiEnvelope<{
        cloudinaryPublicId: string;
        durationSeconds: number | null;
        title: string;
      }>
    >;
    if (!res.ok) throw new Error(json.message || "Upload failed");
    return json.data as {
      cloudinaryPublicId: string;
      durationSeconds: number | null;
      title: string;
    };
  },
  adminCreateCourseVideo: (
    courseId: number,
    body: {
      title: string;
      cloudinaryPublicId: string;
      durationSeconds?: number | null;
      sortOrder?: number;
      isPublished?: boolean;
      price?: number;
    },
  ) =>
    request<{ video: BackendCourseVideo }>(`/courses/${courseId}/videos`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  adminUpdateCourseVideo: (videoId: number, patch: any) =>
    request<{ video: BackendCourseVideo }>(`/courses/videos/${videoId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  adminDeleteCourseVideo: (videoId: number) =>
    request<{}>(`/courses/videos/${videoId}`, { method: "DELETE" }),

  listMyOrders: (limit?: number) =>
    request<{ orders: BackendOrder[] }>(
      `/orders/mine${limit ? `?limit=${limit}` : ""}`,
    ),
  getOrder: (id: number) => request<{ order: BackendOrder }>(`/orders/${id}`),
  createOrder: (body: any) =>
    request<{ order: BackendOrder }>("/orders", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getAdminStats: (params?: {
    range?: string;
    start?: string;
    end?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.range) q.set("range", params.range);
    if (params?.start) q.set("start", params.start);
    if (params?.end) q.set("end", params.end);
    return request<AdminStats>(`/admin/stats?${q.toString()}`);
  },
  getAdminOrders: (params: {
    page: number;
    limit: number;
    range?: string;
    start?: string;
    end?: string;
  }) => {
    const q = new URLSearchParams();
    q.set("page", String(params.page));
    q.set("limit", String(params.limit));
    if (params.range) q.set("range", params.range);
    if (params.start) q.set("start", params.start);
    if (params.end) q.set("end", params.end);
    return request<{
      orders: AdminOrderRow[];
      total: number;
      page: number;
      limit: number;
    }>(`/admin/orders?${q.toString()}`);
  },

  createRazorpayOrder: (body: any) =>
    request<any>("/payments/razorpay/create", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  verifyRazorpayPayment: (body: any) =>
    request<any>("/payments/razorpay/verify", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createLessonOrder: (videoId: number) =>
    request<{
      orderId: number;
      orderCode: string;
      razorpayOrderId: string;
      amount: number;
      currency: string;
      key: string;
      notes: Record<string, string>;
    }>("/payments/razorpay/create-lesson", {
      method: "POST",
      body: JSON.stringify({ videoId }),
    }),
  verifyLessonPayment: (body: {
    orderId: number;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ orderId: number; status: string; total: number }>(
      "/payments/razorpay/verify-lesson",
      { method: "POST", body: JSON.stringify(body) },
    ),

  counsellingPlans: () =>
    request<{ plans: CounsellingPlan[] }>("/counselling/plans"),
  counsellingOptions: () =>
    request<{ questions: CounsellingOptions }>("/counselling/options"),
  counsellingMyBookings: () =>
    request<{ bookings: CounsellingBooking[] }>("/counselling/my-bookings"),
  counsellingCreateBooking: (body: CreateCounsellingBookingInput) =>
    request<{ booking: CounsellingBooking; payment: CounsellingPaymentInfo }>(
      "/counselling/book",
      { method: "POST", body: JSON.stringify(body) },
    ),
  counsellingVerifyPre: (bookingId: number, body: any) =>
    request<{ booking: CounsellingBooking; alreadyPaid: boolean }>(
      `/counselling/${bookingId}/verify-pre`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  counsellingPayPost: (bookingId: number) =>
    request<any>(`/counselling/${bookingId}/pay-post`, { method: "POST" }),
  counsellingVerifyPost: (bookingId: number, body: any) =>
    request<{ booking: CounsellingBooking; alreadyPaid: boolean }>(
      `/counselling/${bookingId}/verify-post`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  /* COUNSELLING (admin) */
  adminCounsellingPlans: () =>
    request<{ plans: CounsellingPlan[] }>("/admin/counselling/plans"),
  adminCounsellingUpdatePlan: (
    duration: number,
    body: { preAmount: number; totalAmount: number; isActive?: boolean },
  ) =>
    request<{ plan: CounsellingPlan }>(`/admin/counselling/plans/${duration}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  adminCounsellingDeletePlan: (id: number) =>
    request<{}>(`/admin/counselling/plans/${id}`, { method: "DELETE" }),

  adminCounsellingQuestions: () =>
    request<{ questions: CounsellingQuestion[] }>(
      "/admin/counselling/questions",
    ),
  adminCounsellingCreateQuestion: (body: {
    questionText: string;
    sortOrder?: number;
  }) =>
    request<{ question: CounsellingQuestion }>("/admin/counselling/questions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  adminCounsellingUpdateQuestion: (
    id: number,
    body: { questionText: string; sortOrder?: number },
  ) =>
    request<{ question: CounsellingQuestion }>(
      `/admin/counselling/questions/${id}`,
      { method: "PUT", body: JSON.stringify(body) },
    ),
  adminCounsellingDeleteQuestion: (id: number) =>
    request<{}>(`/admin/counselling/questions/${id}`, { method: "DELETE" }),

  adminCounsellingCreateOption: (formData: FormData) =>
    request<{ option: CounsellingOption }>("/admin/counselling/options", {
      method: "POST",
      body: formData,
    }),
  adminCounsellingUpdateOption: (id: number, formData: FormData) =>
    request<{ option: CounsellingOption }>(`/admin/counselling/options/${id}`, {
      method: "PUT",
      body: formData,
    }),
  adminCounsellingDeleteOption: (id: number) =>
    request<{}>(`/admin/counselling/options/${id}`, { method: "DELETE" }),

  adminCounsellingBookings: (
    params: { range?: string; page?: number; limit?: number } = {},
  ) => {
    const q = new URLSearchParams();
    if (params.range) q.set("range", params.range);
    if (params.page) q.set("page", String(params.page));
    if (params.limit) q.set("limit", String(params.limit));
    return request<{
      bookings: CounsellingBooking[];
      total: number;
      page: number;
      limit: number;
    }>(`/admin/counselling/bookings?${q.toString()}`);
  },
  adminCounsellingStats: (range: string = "all") =>
    request<{ range: string; total: number }>(
      `/admin/counselling/stats?range=${range}`,
    ),
};

let razorpayScriptPromise: Promise<void> | null = null;
export function loadRazorpayScript(): Promise<void> {
  if (typeof window === "undefined")
    return Promise.reject(new Error("No window"));
  if ((window as any).Razorpay) return Promise.resolve();
  if (razorpayScriptPromise) return razorpayScriptPromise;
  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load Razorpay Checkout"));
    document.body.appendChild(s);
  });
  return razorpayScriptPromise;
}
