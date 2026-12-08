export class ApiClientError extends Error {
  constructor(message, status, code, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = details.retryAfter;
  }
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function apiRequest(endpoint, { method = 'GET', body, headers = {} } = {}) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const response = await fetch(endpoint, {
    method,
    credentials: 'include',
    headers: {
      ...(body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body && !isFormData && typeof body === 'object' ? JSON.stringify(body) : body,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data.error?.message || data.message || 'Request failed';
    const code = data.error?.code || data.code || 'REQUEST_FAILED';
    const details = data.error?.details || data.details || {};
    throw new ApiClientError(message, response.status, code, details);
  }

  return data;
}

export const referenceApi = {
  bootstrap: () => apiRequest('/api/reference/bootstrap'),
  cities: () => apiRequest('/api/reference/cities'),
  areas: (city = 'pune') => apiRequest(`/api/reference/areas${buildQuery({ city })}`),
  instruments: () => apiRequest('/api/reference/instruments'),
  genres: () => apiRequest('/api/reference/genres'),
};

export const authApi = {
  checkAvailability: (params) => apiRequest(`/api/auth/check-availability${buildQuery(params)}`),
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  verifyRegistrationOtp: (payload) => apiRequest('/api/auth/verify-registration-otp', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  requestOtp: (payload) => apiRequest('/api/auth/request-otp', { method: 'POST', body: payload }),
  verifyOtp: (payload) => apiRequest('/api/auth/verify-otp', { method: 'POST', body: payload }),
  forgotPassword: (payload) => apiRequest('/api/auth/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (payload) => apiRequest('/api/auth/reset-password', { method: 'POST', body: payload }),
  resendOtp: (payload) => apiRequest('/api/auth/resend-otp', { method: 'POST', body: payload }),
  me: () => apiRequest('/api/auth/me'),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
  logoutAll: () => apiRequest('/api/auth/logout-all', { method: 'POST' }),
  listSessions: () => apiRequest('/api/auth/sessions'),
  revokeSession: (sessionId) => apiRequest(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' }),
  deactivate: (payload) => apiRequest('/api/auth/deactivate', { method: 'POST', body: payload }),
  reactivate: (payload) => apiRequest('/api/auth/reactivate', { method: 'POST', body: payload }),
};

export const profileApi = {
  getMe: () => apiRequest('/api/profile/me'),
  updateMe: (payload) => apiRequest('/api/profile/me', { method: 'PUT', body: payload }),
  listMusicians: (params) => apiRequest(`/api/profile/musicians${buildQuery(params)}`),
  getMusician: (idOrUsername) => apiRequest(`/api/profile/musicians/${encodeURIComponent(idOrUsername)}`),
};

export const studiosApi = {
  list: (params) => apiRequest(`/api/studios${buildQuery(params)}`),
  getById: (id) => apiRequest(`/api/studios/${id}`),
  create: (payload) => apiRequest('/api/studios', { method: 'POST', body: payload }),
  updateAvailability: (id, slots) => apiRequest(`/api/studios/${id}/availability`, { method: 'POST', body: { slots } }),
  book: (id, payload) => apiRequest(`/api/studios/${id}/bookings`, { method: 'POST', body: payload }),
  cancelBooking: (bookingId, reason) => apiRequest(`/api/studios/bookings/${bookingId}/cancel`, { method: 'POST', body: { reason } }),
  completeBooking: (bookingId) => apiRequest(`/api/studios/bookings/${bookingId}/complete`, { method: 'POST' }),
  myBookings: () => apiRequest('/api/studios/my/bookings'),
  myManaged: () => apiRequest('/api/studios/my/managed'),
};

export const jamsApi = {
  list: (params) => apiRequest(`/api/jams${buildQuery(params)}`),
  getById: (id) => apiRequest(`/api/jams/${id}`),
  create: (payload) => apiRequest('/api/jams', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/api/jams/${id}`, { method: 'PATCH', body: payload }),
  cancel: (id, reason) => apiRequest(`/api/jams/${id}/cancel`, { method: 'POST', body: { reason } }),
  complete: (id) => apiRequest(`/api/jams/${id}/complete`, { method: 'POST' }),
  apply: (id, payload) => apiRequest(`/api/jams/${id}/apply`, { method: 'POST', body: payload }),
  listApplications: (id) => apiRequest(`/api/jams/${id}/applications`),
  reviewApplication: (id, applicationId, decision) =>
    apiRequest(`/api/jams/${id}/applications/${applicationId}/review`, { method: 'POST', body: { decision } }),
  myJams: () => apiRequest('/api/jams/my/list'),
};

export const tutorsApi = {
  list: (params) => apiRequest(`/api/tutors${buildQuery(params)}`),
  getById: (id) => apiRequest(`/api/tutors/${id}`),
  upsert: (payload) => apiRequest('/api/tutors', { method: 'POST', body: payload }),
  updateAvailability: (id, slots) => apiRequest(`/api/tutors/${id}/availability`, { method: 'POST', body: { slots } }),
  book: (id, payload) => apiRequest(`/api/tutors/${id}/bookings`, { method: 'POST', body: payload }),
  cancelBooking: (bookingId) => apiRequest(`/api/tutors/bookings/${bookingId}/cancel`, { method: 'POST' }),
  rescheduleBooking: (bookingId, payload) => apiRequest(`/api/tutors/bookings/${bookingId}/reschedule`, { method: 'POST', body: payload }),
  completeBooking: (bookingId) => apiRequest(`/api/tutors/bookings/${bookingId}/complete`, { method: 'POST' }),
  myBookings: () => apiRequest('/api/tutors/my/bookings'),
};

export const bandsApi = {
  list: (params) => apiRequest(`/api/bands${buildQuery(params)}`),
  getById: (id) => apiRequest(`/api/bands/${id}`),
  create: (payload) => apiRequest('/api/bands', { method: 'POST', body: payload }),
  sendContactRequest: (id, payload) => apiRequest(`/api/bands/${id}/contact-requests`, { method: 'POST', body: payload }),
  listContactRequests: (id) => apiRequest(`/api/bands/${id}/contact-requests`),
  reviewContactRequest: (id, requestId, decision) =>
    apiRequest(`/api/bands/${id}/contact-requests/${requestId}/review`, { method: 'POST', body: { decision } }),
};

export const cafesApi = {
  listGigs: (params) => apiRequest(`/api/cafes/gigs${buildQuery(params)}`),
  getGig: (gigId) => apiRequest(`/api/cafes/gigs/${gigId}`),
  createCafe: (payload) => apiRequest('/api/cafes', { method: 'POST', body: payload }),
  createGig: (cafeId, payload) => apiRequest(`/api/cafes/${cafeId}/gigs`, { method: 'POST', body: payload }),
  bookTable: (gigId, payload) => apiRequest(`/api/cafes/gigs/${gigId}/bookings`, { method: 'POST', body: payload }),
  cancelBooking: (bookingId) => apiRequest(`/api/cafes/bookings/${bookingId}/cancel`, { method: 'POST' }),
  completeGig: (gigId) => apiRequest(`/api/cafes/gigs/${gigId}/complete`, { method: 'POST' }),
  myBookings: () => apiRequest('/api/cafes/my/bookings'),
};

export const paymentsApi = {
  createOrder: (payload) => apiRequest('/api/payments/orders', { method: 'POST', body: payload }),
  verify: (payload) => apiRequest('/api/payments/verify', { method: 'POST', body: payload }),
  markFailed: (payload) => apiRequest('/api/payments/mark-failed', { method: 'POST', body: payload }),
  mockComplete: (payload) => apiRequest('/api/payments/mock-complete', { method: 'POST', body: payload }),
  refund: (paymentId, reason) => apiRequest(`/api/payments/${paymentId}/refund`, { method: 'POST', body: { reason } }),
  myPayments: () => apiRequest('/api/payments/my'),
};

export const reviewsApi = {
  listForTarget: (targetType, targetId) => apiRequest(`/api/reviews/${targetType}/${targetId}`),
  create: (payload) => apiRequest('/api/reviews', { method: 'POST', body: payload }),
};

export const notificationsApi = {
  list: (params) => apiRequest(`/api/notifications${buildQuery(params)}`),
  markRead: (id) => apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/api/notifications/read-all', { method: 'PATCH' }),
};

export const uploadsApi = {
  uploadFile: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest('/api/uploads', { method: 'POST', body: fd });
  },
};
