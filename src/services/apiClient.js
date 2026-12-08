export class ApiClientError extends Error {
  constructor(message, status, code, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = details.retryAfter;
  }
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

export const authApi = {
  // Registration
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  verifyRegistrationOtp: (payload) => apiRequest('/api/auth/verify-registration-otp', { method: 'POST', body: payload }),

  // Password Login
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),

  // OTP Login
  requestOtp: (payload) => apiRequest('/api/auth/request-otp', { method: 'POST', body: payload }),
  verifyOtp: (payload) => apiRequest('/api/auth/verify-otp', { method: 'POST', body: payload }),

  // Forgot & Reset Password
  forgotPassword: (payload) => apiRequest('/api/auth/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (payload) => apiRequest('/api/auth/reset-password', { method: 'POST', body: payload }),

  // OTP Resend
  resendOtp: (payload) => apiRequest('/api/auth/resend-otp', { method: 'POST', body: payload }),

  // Session
  me: () => apiRequest('/api/auth/me', { method: 'GET' }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
};

