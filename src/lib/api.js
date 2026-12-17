const BASE = '/api';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('pac_token') || ''}`,
});

export const api = {
  // ── Posts públicos ──────────────────────────────────────────
  getPosts: (category) => {
    const q = category && category !== 'Todos' ? `?category=${encodeURIComponent(category)}` : '';
    return fetch(`${BASE}/posts.php${q}`).then(r => r.json());
  },
  getPostsPreview: (limit = 6) =>
    fetch(`${BASE}/posts.php?limit=${limit}`).then(r => r.json()),
  getPost: (slug) =>
    fetch(`${BASE}/posts.php?slug=${slug}`).then(r => r.json()),

  // ── Auth ────────────────────────────────────────────────────
  login: (email, password) =>
    fetch(`${BASE}/auth.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(r => r.json()),

  verifyToken: () =>
    fetch(`${BASE}/auth.php`, { headers: authHeaders() }).then(r => r.json()),

  // ── Admin: CRUD ─────────────────────────────────────────────
  adminGetPosts: () =>
    fetch(`${BASE}/posts.php`, { headers: authHeaders() }).then(r => r.json()),

  createPost: (data) =>
    fetch(`${BASE}/posts.php`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  updatePost: (slug, data) =>
    fetch(`${BASE}/posts.php?slug=${slug}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  deletePost: (slug) =>
    fetch(`${BASE}/posts.php?slug=${slug}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(r => r.json()),

  // ── Documentos (apresentações / ebooks) ─────────────────────
  getDocs: () =>
    fetch(`${BASE}/documents.php`, { headers: authHeaders() }).then(r => r.json()),

  getDocDetail: (id) =>
    fetch(`${BASE}/documents.php?detail=${id}`, { headers: authHeaders() }).then(r => r.json()),

  updateDoc: (id, data) =>
    fetch(`${BASE}/documents.php?id=${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }).then(r => r.json()),

  uploadDoc: (formData) =>
    fetch(`${BASE}/documents.php`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${localStorage.getItem('pac_token') || ''}` },
      body: formData,
    }).then(r => r.json()),

  deleteDoc: (id) =>
    fetch(`${BASE}/documents.php?id=${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(r => r.json()),

  // ── Leads (formulário de captação) ──────────────────────────
  sendLead: (data) =>
    fetch(`${BASE}/leads.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(async r => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) })),

  getLeads: () =>
    fetch(`${BASE}/leads.php`, { headers: authHeaders() }).then(r => r.json()),

  deleteLead: (id) =>
    fetch(`${BASE}/leads.php?id=${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => r.json()),

  // ── Equipe (usuários do painel) ─────────────────────────────
  getUsers: () =>
    fetch(`${BASE}/users.php`, { headers: authHeaders() }).then(r => r.json()),

  createUser: (data) =>
    fetch(`${BASE}/users.php`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json()),

  updateUser: (id, data) =>
    fetch(`${BASE}/users.php?id=${id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(data) }).then(r => r.json()),

  deleteUser: (id) =>
    fetch(`${BASE}/users.php?id=${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => r.json()),

  changePassword: (atual, nova) =>
    fetch(`${BASE}/users.php?action=password`, {
      method: 'POST', headers: authHeaders(), body: JSON.stringify({ atual, nova }),
    }).then(r => r.json()),

  // ── Página pública de documento (/d/:slug) ──────────────────
  getShare: (slug, { canal = '', ref = '' } = {}) => {
    const internal = localStorage.getItem('pac_token') ? '&p=1' : '';   // equipe logada não conta nas métricas
    return fetch(`${BASE}/share.php?slug=${encodeURIComponent(slug)}&c=${encodeURIComponent(canal)}&ref=${encodeURIComponent(ref)}${internal}`)
      .then(async r => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) }));
  },
  shareFileUrl: (slug, mode, { canal = '', token = '' } = {}) => {
    const internal = localStorage.getItem('pac_token') ? '&p=1' : '';
    return `${BASE}/share.php?slug=${encodeURIComponent(slug)}&mode=${mode}&c=${encodeURIComponent(canal)}&t=${encodeURIComponent(token)}${internal}`;
  },

  // ── Analytics ───────────────────────────────────────────────
  getAnalytics: () =>
    fetch(`${BASE}/analytics.php`, { headers: authHeaders() }).then(r => r.json()),
};
