/**
 * API client with credentials (session cookies) and CSRF for Django.
 * Uses relative /api so Vite proxy forwards to backend.
 */
const getCookie = (name) => {
  const match = document.cookie.match(new RegExp('(^|;\\s*)' + name + '=([^;]*)'));
  return match ? match[2].trim() : null;
};

const csrfToken = () => getCookie('csrftoken');

export const api = {
  async request(path, options = {}) {
    const { method = 'GET', body, ...rest } = options;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const token = csrfToken();
      if (token) headers['X-CSRFToken'] = token;
    }
    const res = await fetch(path, {
      method,
      credentials: 'include',
      headers,
      ...(body != null ? { body: JSON.stringify(body) } : {}),
      ...rest,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw { status: res.status, ...data };
    return data;
  },

  auth: {
    me: () => api.request('/api/auth/me/'),
    login: (username, password) => api.request('/api/auth/login/', { method: 'POST', body: { username, password } }),
    register: (username, password) => api.request('/api/auth/register/', { method: 'POST', body: { username, password } }),
    logout: () => api.request('/api/auth/logout/', { method: 'POST' }),
  },
  posts: {
    list: () => api.request('/api/posts/'),
    get: (id) => api.request(`/api/posts/${id}/`),
    create: (text) => api.request('/api/posts/', { method: 'POST', body: { text } }),
    comments: {
      create: (post, parent, text) => api.request('/api/posts/comments/', { method: 'POST', body: { post, parent, text } }),
    },
  },
  likes: {
    post: (postId) => api.request(`/api/likes/post/${postId}/`, { method: 'POST' }),
    unlikePost: (postId) => api.request(`/api/likes/post/${postId}/`, { method: 'DELETE' }),
    comment: (commentId) => api.request(`/api/likes/comment/${commentId}/`, { method: 'POST' }),
    unlikeComment: (commentId) => api.request(`/api/likes/comment/${commentId}/`, { method: 'DELETE' }),
  },
  leaderboard: () => api.request('/api/leaderboard/'),
};
