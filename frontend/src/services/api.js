const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'tutoros_token';

let unauthorizedHandler = null;

export function getToken() {
    try {
        return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
        return '';
    }
}

export function setToken(token) {
    try {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
    } catch {
        // Ignore storage errors in restricted contexts
    }
}

export function clearToken() {
    try {
        localStorage.removeItem(TOKEN_KEY);
    } catch {
        // Ignore storage errors
    }
}

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

function buildUrl(path, params) {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${API_BASE}${cleanPath}`, window.location.origin);
    if (params && typeof params === 'object') {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                url.searchParams.set(key, String(value));
            }
        });
    }
    return url.toString();
}

export async function apiRequest(path, { method = 'GET', body, params, signal } = {}) {
    const url = buildUrl(path, params);
    const headers = {};
    const token = getToken();
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
        response = await fetch(url, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            signal,
        });
    } catch (err) {
        if (err?.name === 'AbortError') throw err;
        throw new Error('Không thể kết nối tới máy chủ API. Vui lòng kiểm tra backend đã khởi chạy chưa.');
    }

    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
        try {
            payload = await response.json();
        } catch {
            payload = null;
        }
    }

    if (!response.ok) {
        const isLoginPath = path === '/auth/login' || path.startsWith('/auth/login?');
        if (response.status === 401 && !isLoginPath) {
            clearToken();
            if (unauthorizedHandler) unauthorizedHandler();
        }

        const safePayload = payload && typeof payload === 'object' ? payload : null;
        const detailMsg = Array.isArray(safePayload?.details)
            ? safePayload.details.map((d) => d?.message).filter(Boolean).join('; ')
            : '';
        const message =
            (detailMsg ? `${safePayload?.message || 'Dữ liệu không hợp lệ'}: ${detailMsg}` : null) ||
            safePayload?.message ||
            safePayload?.error ||
            `Yêu cầu thất bại (HTTP ${response.status})`;

        const error = new Error(message);
        error.status = response.status;
        error.code = safePayload?.error;
        error.details = safePayload?.details;
        throw error;
    }

    return payload;
}

export const authApi = {
    login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: credentials }),
    me: () => apiRequest('/auth/me'),
    changePassword: (data) => apiRequest('/auth/change-password', { method: 'POST', body: data }),
    logout: () => apiRequest('/auth/logout', { method: 'POST' }),
};

export const searchApi = {
    search: (q, signal) => apiRequest('/search', { params: { q }, signal }),
};

export const dashboardApi = {
    getOverview: () => apiRequest('/dashboard'),
};

export const classesApi = {
    list: (params) => apiRequest('/classes', { params }),
    getById: (id) => apiRequest(`/classes/${encodeURIComponent(id)}`),
    create: (data) => apiRequest('/classes', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/classes/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: (id) => apiRequest(`/classes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const schedulesApi = {
    list: (params) => apiRequest('/schedules', { params }),
    create: (data) => apiRequest('/schedules', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/schedules/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: (id) => apiRequest(`/schedules/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const studentsApi = {
    list: (params) => apiRequest('/students', { params }),
    getById: (id) => apiRequest(`/students/${encodeURIComponent(id)}`),
    create: (data) => apiRequest('/students', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/students/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    remove: (id) => apiRequest(`/students/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const attendanceApi = {
    getByClassAndDate: (classId, date, search) =>
        apiRequest('/attendance', { params: { classId, date, search } }),
    saveBulk: (data) => apiRequest('/attendance/bulk', { method: 'PUT', body: data }),
};

export const assignmentsApi = {
    list: (params) => apiRequest('/assignments', { params }),
    getById: (id) => apiRequest(`/assignments/${encodeURIComponent(id)}`),
    create: (data) => apiRequest('/assignments', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/assignments/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    updateStatus: (id, status) =>
        apiRequest(`/assignments/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
    gradeSubmission: (assignmentId, studentId, data) =>
        apiRequest(
            `/assignments/${encodeURIComponent(assignmentId)}/submissions/${encodeURIComponent(studentId)}`,
            { method: 'PUT', body: data }
        ),
    remove: (id) => apiRequest(`/assignments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const feedbacksApi = {
    list: (params) => apiRequest('/feedbacks', { params }),
    create: (data) => apiRequest('/feedbacks', { method: 'POST', body: data }),
    remove: (id) => apiRequest(`/feedbacks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const tuitionApi = {
    listAccounts: (params) => apiRequest('/tuition/accounts', { params }),
    listTransactions: (params) => apiRequest('/tuition/transactions', { params }),
    recordPayment: (data) => apiRequest('/tuition/payments', { method: 'POST', body: data }),
    processRefund: (data) => apiRequest('/tuition/refund', { method: 'POST', body: data }),
    applyClassCancelCredit: (data) =>
        apiRequest('/tuition/class-cancel-credit', { method: 'POST', body: data }),
};

export const teachersApi = {
    list: (params) => apiRequest('/teachers', { params }),
    getById: (id) => apiRequest(`/teachers/${encodeURIComponent(id)}`),
    create: (data) => apiRequest('/teachers', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/teachers/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }),
    checkin: (id, data = {}) =>
        apiRequest(`/teachers/${encodeURIComponent(id)}/checkin`, { method: 'POST', body: data }),
};

export const reportsApi = {
    getReport: (period = '6m', ledgerType = 'all') =>
        apiRequest('/reports', { params: { period, ledgerType } }),
    createLedger: (data) => apiRequest('/reports/ledger', { method: 'POST', body: data }),
};

export const settingsApi = {
    get: () => apiRequest('/settings'),
    update: (data) => apiRequest('/settings', { method: 'PUT', body: data }),
};

export const parentApi = {
    listChildren: () => apiRequest('/parent/children'),
    getChild: (studentId) => apiRequest(`/parent/children/${encodeURIComponent(studentId)}`),
    payTuition: (studentId, data) =>
        apiRequest(`/parent/children/${encodeURIComponent(studentId)}/pay`, {
            method: 'POST',
            body: data,
        }),
};

