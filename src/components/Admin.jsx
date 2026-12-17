import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const CATEGORIES = ['Societário', 'M&A', 'Trabalhista', 'Contratos', 'Família & Sucessões', 'Tributário', 'Digital'];

const slugify = (str) =>
  str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');

/* ─── Tela de Login ────────────────────────────────────────────── */
export const AdminLogin = ({ onLogin }) => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    const res = await api.login(form.email, form.password);
    setLoading(false);
    if (res.token) {
      localStorage.setItem('pac_token', res.token);
      onLogin();
    } else {
      setError(res.error || 'Credenciais inválidas');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pac-off-white)' }}>
      <form onSubmit={submit} style={{ background: '#fff', padding: 48, borderRadius: 8, width: 400, boxShadow: '0 8px 32px rgba(13,13,107,.1)' }}>
        <img src="/logo_navy.png" alt="PAC" style={{ height: 36, marginBottom: 32 }} />
        <h2 style={{ margin: '0 0 24px', fontSize: 22, color: 'var(--pac-navy)' }}>Painel de conteúdo</h2>
        {error && <div style={{ background: '#fee', border: '1px solid #fcc', padding: '10px 14px', borderRadius: 4, fontSize: 13, marginBottom: 16, color: '#c00' }}>{error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input type="email" required placeholder="E-mail" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            style={inputStyle} />
          <input type="password" required placeholder="Senha" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            style={inputStyle} />
          <button type="submit" disabled={loading}
            style={{ background: 'var(--pac-navy)', color: '#fff', border: 0, padding: '14px', borderRadius: 4, fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ─── Editor de Post ───────────────────────────────────────────── */
const PostEditor = ({ post, onSave, onCancel }) => {
  const isNew = !post;
  const [form, setForm] = useState({
    slug: post?.slug || '',
    title: post?.title || '',
    category: post?.category || 'Societário',
    excerpt: post?.excerpt || '',
    body: Array.isArray(post?.body) ? post.body.join('\n\n') : (post?.body || ''),
    date: post?.date || new Date().toISOString().split('T')[0],
    read_time: post?.read_time || post?.read || '5 min',
    meta_description: post?.meta_description || '',
    published: post?.published ?? 1,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleTitleChange = (v) => {
    set('title', v);
    if (isNew) set('slug', slugify(v));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    const data = {
      ...form,
      body: form.body.split(/\n\n+/).map(p => p.trim()).filter(Boolean),
      published: Number(form.published),
    };
    const res = isNew
      ? await api.createPost(data)
      : await api.updatePost(post.slug, data);
    setSaving(false);
    if (res.error) { setError(res.error); return; }
    onSave();
  };

  return (
    <form onSubmit={submit}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <h2 style={{ margin: 0, color: 'var(--pac-navy)' }}>{isNew ? 'Novo artigo' : 'Editar artigo'}</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={onCancel} style={btnGhost}>Cancelar</button>
          <button type="submit" disabled={saving} style={btnNavy}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </div>
      {error && <div style={errorBox}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Field label="Título">
          <input style={inputStyle} required value={form.title} onChange={e => handleTitleChange(e.target.value)} placeholder="Título do artigo" />
        </Field>
        <Field label="Slug (URL)">
          <input style={inputStyle} required value={form.slug} onChange={e => set('slug', e.target.value)} placeholder="titulo-do-artigo" />
        </Field>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Field label="Categoria">
          <select style={inputStyle} value={form.category} onChange={e => set('category', e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Data">
          <input style={inputStyle} type="date" value={form.date} onChange={e => set('date', e.target.value)} />
        </Field>
        <Field label="Tempo de leitura">
          <input style={inputStyle} value={form.read_time} onChange={e => set('read_time', e.target.value)} placeholder="5 min" />
        </Field>
      </div>

      <Field label="Resumo (excerpt)" style={{ marginBottom: 16 }}>
        <textarea style={{ ...inputStyle, resize: 'vertical' }} rows={2} value={form.excerpt}
          onChange={e => set('excerpt', e.target.value)} placeholder="Breve resumo para a listagem..." />
      </Field>

      <Field label="Meta description (SEO)" style={{ marginBottom: 16 }}>
        <input style={inputStyle} value={form.meta_description}
          onChange={e => set('meta_description', e.target.value)}
          placeholder="Descrição para Google (até 160 caracteres)" maxLength={160} />
        <small style={{ color: '#888', fontSize: 11 }}>{form.meta_description.length}/160</small>
      </Field>

      <Field label="Conteúdo (separe parágrafos com linha em branco)" style={{ marginBottom: 16 }}>
        <textarea style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace', fontSize: 13 }}
          rows={16} value={form.body} onChange={e => set('body', e.target.value)}
          placeholder="Escreva o artigo aqui.

Cada parágrafo separado por uma linha em branco.

Títulos de seção: escreva o título sem pontuação no final." />
      </Field>

      <Field label="Status">
        <select style={{ ...inputStyle, maxWidth: 200 }} value={form.published} onChange={e => set('published', Number(e.target.value))}>
          <option value={1}>✅ Publicado</option>
          <option value={0}>📝 Rascunho</option>
        </select>
      </Field>
    </form>
  );
};

/* ─── Lista de Posts ───────────────────────────────────────────── */
const PostList = ({ posts, onEdit, onDelete }) => {
  const [search, setSearch] = useState('');
  const filtered = posts.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <input style={{ ...inputStyle, marginBottom: 20, maxWidth: 360 }}
        placeholder="Buscar por título ou categoria..."
        value={search} onChange={e => setSearch(e.target.value)} />
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '2px solid var(--pac-navy)', textAlign: 'left' }}>
            <th style={th}>Título</th>
            <th style={th}>Categoria</th>
            <th style={th}>Data</th>
            <th style={th}>Status</th>
            <th style={th}></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(p => (
            <tr key={p.slug} style={{ borderBottom: '1px solid #eee' }}>
              <td style={td}>
                <span style={{ fontWeight: 600, color: 'var(--pac-navy)' }}>{p.title}</span>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>/blog/{p.slug}</div>
              </td>
              <td style={td}><span style={tagStyle}>{p.category}</span></td>
              <td style={td}>{p.date}</td>
              <td style={td}>{p.published ? '✅ Publicado' : '📝 Rascunho'}</td>
              <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                <button onClick={() => onEdit(p)} style={btnSmall}>Editar</button>
                <button onClick={() => onDelete(p.slug)} style={{ ...btnSmall, color: '#c00', marginLeft: 8 }}>Excluir</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!filtered.length && <p style={{ opacity: .5, marginTop: 24 }}>Nenhum post encontrado.</p>}
    </>
  );
};

/* ─── Módulo de Apresentações & Ebooks ────────────────────────── */
const DocUploader = ({ onSave, onCancel }) => {
  const [form, setForm] = useState({ titulo: '', slug: '', descricao: '' });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleTitulo = (v) => {
    set('titulo', v);
    set('slug', slugify(v));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file) { setError('Selecione um arquivo HTML ou PDF'); return; }
    setSaving(true); setError('');
    const fd = new FormData();
    fd.append('arquivo', file);
    fd.append('titulo', form.titulo);
    fd.append('slug', form.slug);
    fd.append('descricao', form.descricao);
    const res = await api.uploadDoc(fd);
    setSaving(false);
    if (res.error) { setError(res.error); return; }
    onSave(res.url);
  };

  return (
    <form onSubmit={submit}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <h2 style={{ margin: 0, color: 'var(--pac-navy)' }}>Novo documento</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={onCancel} style={btnGhost}>Cancelar</button>
          <button type="submit" disabled={saving} style={btnNavy}>{saving ? 'Enviando...' : 'Fazer upload'}</button>
        </div>
      </div>
      {error && <div style={errorBox}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Field label="Título">
          <input style={inputStyle} required value={form.titulo} onChange={e => handleTitulo(e.target.value)} placeholder="Ex: Apresentação PAC 2026" />
        </Field>
        <Field label="Slug (aparece na URL)">
          <input style={inputStyle} required value={form.slug} onChange={e => set('slug', e.target.value)} placeholder="apresentacao-pac-2026" />
        </Field>
      </div>

      <Field label="Descrição (opcional)" style={{ marginBottom: 16 }}>
        <input style={inputStyle} value={form.descricao} onChange={e => set('descricao', e.target.value)} placeholder="Breve descrição do documento" />
      </Field>

      <Field label="Arquivo (HTML ou PDF)">
        <div style={{ border: '2px dashed rgba(13,13,107,.2)', borderRadius: 6, padding: 32, textAlign: 'center', background: file ? 'rgba(200,255,0,.06)' : '#fafafa', cursor: 'pointer' }}
          onClick={() => document.getElementById('file-input').click()}>
          <input id="file-input" type="file" accept=".html,.htm,.pdf" style={{ display: 'none' }}
            onChange={e => setFile(e.target.files[0])} />
          {file ? (
            <div>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{file.name.endsWith('.pdf') ? '📄' : '🌐'}</div>
              <div style={{ fontWeight: 700, color: 'var(--pac-navy)' }}>{file.name}</div>
              <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{(file.size / 1024).toFixed(0)} KB · clique para trocar</div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📁</div>
              <div style={{ color: '#666' }}>Clique para selecionar um arquivo</div>
              <div style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>HTML ou PDF</div>
            </div>
          )}
        </div>
      </Field>
    </form>
  );
};

const DocList = ({ docs, onDelete }) => {
  const [copied, setCopied] = useState('');

  const copy = (url) => {
    const full = window.location.origin + url;
    navigator.clipboard.writeText(full);
    setCopied(url);
    setTimeout(() => setCopied(''), 2000);
  };

  if (!docs.length) return <p style={{ opacity: .5, marginTop: 24 }}>Nenhum documento enviado ainda.</p>;

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
      <thead>
        <tr style={{ borderBottom: '2px solid var(--pac-navy)', textAlign: 'left' }}>
          <th style={th}>Título</th>
          <th style={th}>Tipo</th>
          <th style={th}>URL pública</th>
          <th style={th}>Data</th>
          <th style={th}></th>
        </tr>
      </thead>
      <tbody>
        {docs.map(d => {
          const url = '/docs/' + d.filename;
          return (
            <tr key={d.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={td}>
                <span style={{ fontWeight: 600, color: 'var(--pac-navy)' }}>{d.titulo}</span>
                {d.descricao && <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{d.descricao}</div>}
              </td>
              <td style={td}>
                <span style={tagStyle}>{d.tipo === 'pdf' ? '📄 PDF' : '🌐 HTML'}</span>
              </td>
              <td style={td}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <a href={url} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: 12, color: 'var(--pac-navy)', textDecoration: 'underline' }}>
                    {url}
                  </a>
                  <button onClick={() => copy(url)} style={{ ...btnSmall, fontSize: 11, padding: '3px 8px' }}>
                    {copied === url ? '✅ Copiado' : 'Copiar link'}
                  </button>
                </div>
              </td>
              <td style={td}>{d.created_at?.split(' ')[0]}</td>
              <td style={{ ...td, textAlign: 'right' }}>
                <button onClick={() => onDelete(d.id, d.titulo)} style={{ ...btnSmall, color: '#c00' }}>Excluir</button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

/* ─── Dashboard de Analytics ───────────────────────────────────── */
const Analytics = () => {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAnalytics().then(d => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <p style={{ marginTop: 32, opacity: .5 }}>Carregando dados...</p>;
  if (!data)   return <p style={{ marginTop: 32, color: '#c00' }}>Erro ao carregar analytics.</p>;

  const { totais, paginas, grafico, dispositivos, navegadores, origens } = data;

  // Máximo para escala do gráfico
  const maxVisitas = Math.max(...(grafico.map(d => Number(d.visitas))), 1);

  // Labels amigáveis para páginas
  const labelPagina = (p) => {
    if (p === '/')          return 'Início';
    if (p.startsWith('/blog/')) return '📝 ' + p.replace('/blog/', '');
    if (p.startsWith('/areas/')) return '⚖️ ' + p.replace('/areas/', '');
    const m = { '/blog': 'Blog', '/areas': 'Áreas', '/equipe': 'Sócios', '/sobre': 'Escritório' };
    return m[p] || p;
  };

  const card = { background: '#fff', borderRadius: 8, padding: '24px 28px', boxShadow: '0 2px 12px rgba(13,13,107,.06)' };

  return (
    <div>
      {/* Totais */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Hoje', valor: totais.hoje },
          { label: 'Últimos 7 dias', valor: totais.semana },
          { label: 'Últimos 30 dias', valor: totais.mes },
          { label: 'Total de visitas', valor: totais.total },
          { label: 'Visitantes únicos', valor: totais.unicos },
        ].map(({ label, valor }) => (
          <div key={label} style={{ ...card, textAlign: 'center' }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--pac-navy)', lineHeight: 1 }}>{Number(valor).toLocaleString('pt-BR')}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 8, textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Gráfico 30 dias */}
        <div style={card}>
          <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 20, fontSize: 14 }}>Visitas — últimos 30 dias</div>
          {grafico.length === 0 ? (
            <p style={{ opacity: .4, fontSize: 13 }}>Nenhuma visita registrada ainda.</p>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 120 }}>
              {grafico.map(d => {
                const pct = (Number(d.visitas) / maxVisitas) * 100;
                const date = new Date(d.dia + 'T12:00:00');
                const label = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                return (
                  <div key={d.dia} title={`${label}: ${d.visitas} visitas`}
                    style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                    <div style={{ width: '100%', background: 'var(--pac-navy)', borderRadius: '3px 3px 0 0', height: `${Math.max(pct, 4)}%`, opacity: .85, transition: 'all .3s', minHeight: 4 }} />
                  </div>
                );
              })}
            </div>
          )}
          {grafico.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: '#aaa' }}>
              <span>{new Date(grafico[0]?.dia + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
              <span>{new Date(grafico[grafico.length - 1]?.dia + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
            </div>
          )}
        </div>

        {/* Dispositivos */}
        <div style={card}>
          <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 20, fontSize: 14 }}>Dispositivos</div>
          {dispositivos.map(d => {
            const icons = { desktop: '🖥️', mobile: '📱', tablet: '📱' };
            const total = dispositivos.reduce((s, x) => s + Number(x.total), 0);
            const pct = total ? Math.round((Number(d.total) / total) * 100) : 0;
            return (
              <div key={d.device} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                  <span>{icons[d.device] || '💻'} {d.device}</span>
                  <span style={{ fontWeight: 700 }}>{pct}%</span>
                </div>
                <div style={{ background: '#eee', borderRadius: 4, height: 6 }}>
                  <div style={{ background: 'var(--pac-navy)', height: 6, borderRadius: 4, width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
          <div style={{ marginTop: 24, fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 14, fontSize: 14 }}>Navegadores</div>
          {navegadores.slice(0, 4).map(n => {
            const total = navegadores.reduce((s, x) => s + Number(x.total), 0);
            const pct = total ? Math.round((Number(n.total) / total) * 100) : 0;
            return (
              <div key={n.browser} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                <span>{n.browser}</span>
                <span style={{ fontWeight: 700, color: '#888' }}>{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 20 }}>
        {/* Páginas mais visitadas */}
        <div style={card}>
          <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 16, fontSize: 14 }}>Páginas mais visitadas</div>
          {paginas.length === 0 ? <p style={{ opacity: .4, fontSize: 13 }}>Nenhuma visita ainda.</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--pac-navy)' }}>
                  <th style={{ ...th, textAlign: 'left' }}>Página</th>
                  <th style={th}>Visitas</th>
                  <th style={th}>Únicos</th>
                </tr>
              </thead>
              <tbody>
                {paginas.map((p, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ ...td, color: 'var(--pac-navy)', fontWeight: 500 }}>{labelPagina(p.page)}</td>
                    <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{Number(p.visitas).toLocaleString('pt-BR')}</td>
                    <td style={{ ...td, textAlign: 'center', color: '#888' }}>{Number(p.unicos).toLocaleString('pt-BR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Origens */}
        <div style={card}>
          <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 16, fontSize: 14 }}>De onde vieram</div>
          {origens.length === 0 ? (
            <p style={{ opacity: .4, fontSize: 13 }}>Nenhuma origem externa registrada ainda.<br />Visitas diretas ou sem referrer não aparecem aqui.</p>
          ) : (
            origens.map((o, i) => {
              let label = o.referrer;
              try { label = new URL(o.referrer).hostname.replace('www.', ''); } catch {}
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: 13 }}>
                  <span style={{ color: '#444', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>{label}</span>
                  <span style={{ fontWeight: 700, color: 'var(--pac-navy)', flexShrink: 0 }}>{o.total}</span>
                </div>
              );
            })
          )}
          <p style={{ fontSize: 11, color: '#bbb', marginTop: 16, lineHeight: 1.5 }}>
            IPs não são armazenados — apenas hash anônimo diário para contagem de únicos.
          </p>
        </div>
      </div>
    </div>
  );
};

/* ─── Shell do Admin ───────────────────────────────────────────── */
export const AdminPanel = () => {
  const navigate = useNavigate();
  const [section, setSection] = useState('posts');   // posts | docs | leads | analytics
  const [view, setView]       = useState('list');     // list | new | edit
  const [posts, setPosts]     = useState([]);
  const [docs, setDocs]       = useState([]);
  const [leads, setLeads]     = useState([]);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadedUrl, setUploadedUrl] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    const data = await api.adminGetPosts();
    setPosts(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  const loadDocs = async () => {
    setLoading(true);
    const data = await api.getDocs();
    setDocs(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  const loadLeads = async () => {
    setLoading(true);
    const data = await api.getLeads();
    setLeads(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  const exportLeads = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Data', 'Nome', 'Empresa', 'E-mail', 'Telefone', 'Origem'];
    const lines = leads.map(l => [l.created_at, l.nome, l.empresa, l.email, l.telefone, l.origem].map(esc).join(';'));
    const csv = '\uFEFF' + [head.map(esc).join(';'), ...lines].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `contatos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleDeleteLead = async (id, nome) => {
    if (!confirm(`Excluir o contato de "${nome}"?`)) return;
    await api.deleteLead(id);
    loadLeads();
  };

  useEffect(() => {
    if (section === 'posts') loadPosts();
    else if (section === 'leads') loadLeads();
    else if (section === 'docs') loadDocs();
    setView('list');
  }, [section]);

  const logout = () => { localStorage.removeItem('pac_token'); navigate('/admin'); };

  const handleDeletePost = async (slug) => {
    if (!confirm(`Excluir "${slug}"? Esta ação não pode ser desfeita.`)) return;
    await api.deletePost(slug);
    loadPosts();
  };

  const handleDeleteDoc = async (id, titulo) => {
    if (!confirm(`Excluir "${titulo}"? O arquivo também será removido do servidor.`)) return;
    await api.deleteDoc(id);
    loadDocs();
  };

  const card = { background: '#fff', borderRadius: 8, padding: '24px 28px', boxShadow: '0 2px 12px rgba(13,13,107,.06)' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pac-off-white)' }}>
      {/* Header */}
      <div style={{ background: 'var(--pac-navy)', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <img src="/logo_white.png" alt="PAC" style={{ height: 28 }} />
          <span style={{ color: 'rgba(255,255,255,.6)', fontSize: 13 }}>Painel de conteúdo</span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <a href="/" style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, textDecoration: 'none' }}>← Ver site</a>
          <button onClick={logout} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,.3)', color: '#fff', padding: '6px 14px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Sair</button>
        </div>
      </div>

      {/* Navegação por seção */}
      <div style={{ background: '#fff', borderBottom: '1px solid rgba(13,13,107,.1)', padding: '0 40px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', gap: 0 }}>
          {[
            { id: 'posts',     label: '📝  Artigos do blog' },
            { id: 'docs',      label: '📁  Apresentações & Ebooks' },
            { id: 'leads',     label: '👥  Contatos captados' },
            { id: 'analytics', label: '📊  Visitas ao site' },
          ].map(s => (
            <button key={s.id} onClick={() => setSection(s.id)}
              style={{ background: 'transparent', border: 'none', borderBottom: section === s.id ? '3px solid var(--pac-navy)' : '3px solid transparent',
                padding: '16px 24px', fontWeight: section === s.id ? 700 : 400, color: section === s.id ? 'var(--pac-navy)' : '#888',
                cursor: 'pointer', fontSize: 14, fontFamily: 'inherit', marginBottom: -1 }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conteúdo */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 40 }}>

        {/* ── ARTIGOS ── */}
        {section === 'posts' && view === 'list' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
              <div>
                <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 26 }}>Artigos</h1>
                <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>{posts.length} artigos no banco</p>
              </div>
              <button onClick={() => setView('new')} style={btnNavy}>+ Novo artigo</button>
            </div>
            {loading ? <p>Carregando...</p> : (
              <div style={card}>
                <PostList posts={posts}
                  onEdit={(p) => { setEditing(p); setView('edit'); }}
                  onDelete={handleDeletePost} />
              </div>
            )}
          </>
        )}

        {section === 'posts' && (view === 'new' || view === 'edit') && (
          <div style={{ ...card, padding: '32px 36px' }}>
            <PostEditor
              post={view === 'edit' ? editing : null}
              onSave={() => { loadPosts(); setView('list'); }}
              onCancel={() => setView('list')} />
          </div>
        )}

        {/* ── DOCUMENTOS ── */}
        {section === 'docs' && view === 'list' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
              <div>
                <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 26 }}>Apresentações & Ebooks</h1>
                <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>{docs.length} documento(s) enviado(s)</p>
              </div>
              <button onClick={() => { setUploadedUrl(''); setView('new'); }} style={btnNavy}>+ Enviar documento</button>
            </div>
            {loading ? <p>Carregando...</p> : (
              <div style={card}>
                <DocList docs={docs} onDelete={handleDeleteDoc} />
              </div>
            )}
          </>
        )}

        {/* ── LEADS ── */}
        {section === 'leads' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
              <div>
                <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 26 }}>Contatos captados</h1>
                <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>
                  Quem preencheu o formulário em <strong>/material</strong>. Para identificar o material, use <code>/material?origem=nome-do-ebook</code>.
                </p>
              </div>
              <button onClick={exportLeads} disabled={!leads.length} style={btnNavy}>↓ Exportar CSV</button>
            </div>
            <div style={card}>
              {loading ? <p>Carregando…</p> : leads.length === 0 ? (
                <p style={{ color: '#888', textAlign: 'center', padding: 24 }}>Nenhum contato ainda.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--pac-navy)', textAlign: 'left' }}>
                      {['Data', 'Nome', 'Empresa', 'E-mail', 'Telefone', 'Origem', ''].map(h => <th key={h} style={th}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map(l => (
                      <tr key={l.id} style={{ borderBottom: '1px solid rgba(13,13,107,.08)' }}>
                        <td style={{ ...td, whiteSpace: 'nowrap', color: '#666' }}>{new Date(l.created_at.replace(' ', 'T')).toLocaleDateString('pt-BR')}</td>
                        <td style={{ ...td, fontWeight: 600, color: 'var(--pac-navy)' }}>{l.nome}</td>
                        <td style={td}>{l.empresa || '—'}</td>
                        <td style={td}><a href={`mailto:${l.email}`} style={{ color: 'var(--pac-navy)' }}>{l.email}</a></td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{l.telefone || '—'}</td>
                        <td style={td}>{l.origem ? <span style={tagStyle}>{l.origem}</span> : '—'}</td>
                        <td style={td}><button onClick={() => handleDeleteLead(l.id, l.nome)} style={{ ...btnSmall, color: '#c00', borderColor: 'rgba(200,0,0,.25)' }}>Excluir</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* ── ANALYTICS ── */}
        {section === 'analytics' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
              <div>
                <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 26 }}>Visitas ao site</h1>
                <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>Dados em tempo real — sem cookies, sem rastreamento externo</p>
              </div>
              <button onClick={() => window.location.reload()} style={btnGhost}>↻ Atualizar</button>
            </div>
            <Analytics />
          </>
        )}

        {section === 'docs' && view === 'new' && (
          <div style={{ ...card, padding: '32px 36px' }}>
            {!uploadedUrl ? (
              <DocUploader
                onSave={(url) => { setUploadedUrl(url); loadDocs(); }}
                onCancel={() => setView('list')} />
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
                <h2 style={{ color: 'var(--pac-navy)', margin: '0 0 12px' }}>Upload concluído!</h2>
                <p style={{ color: '#666', marginBottom: 24 }}>Seu documento está disponível em:</p>
                <div style={{ background: 'var(--pac-off-white)', padding: '14px 20px', borderRadius: 6, fontFamily: 'monospace', fontSize: 14, marginBottom: 24 }}>
                  {window.location.origin + uploadedUrl}
                </div>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                  <button onClick={() => navigator.clipboard.writeText(window.location.origin + uploadedUrl)} style={btnNavy}>
                    Copiar link
                  </button>
                  <a href={uploadedUrl} target="_blank" rel="noopener noreferrer" style={{ ...btnGhost, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
                    Abrir documento ↗
                  </a>
                  <button onClick={() => setView('list')} style={btnGhost}>Voltar à lista</button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

/* ─── Guard de autenticação ────────────────────────────────────── */
export const AdminRoute = () => {
  const [state, setState] = useState('checking'); // checking | auth | unauth
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('pac_token');
    if (!token) { setState('unauth'); return; }
    api.verifyToken().then(res => setState(res.valid ? 'auth' : 'unauth'));
  }, []);

  if (state === 'checking') return <div style={{ padding: 80, textAlign: 'center', color: '#888' }}>Verificando...</div>;
  if (state === 'unauth')   return <AdminLogin onLogin={() => setState('auth')} />;
  return <AdminPanel />;
};

/* ─── Estilos inline ───────────────────────────────────────────── */
const inputStyle = {
  fontFamily: 'inherit', fontSize: 14, padding: '11px 14px',
  border: '1px solid rgba(13,13,107,.2)', borderRadius: 4,
  color: '#000', outline: 'none', width: '100%', boxSizing: 'border-box',
  background: '#fff',
};
const btnNavy  = { background: 'var(--pac-navy)', color: '#fff', border: 0, padding: '11px 22px', borderRadius: 4, fontWeight: 700, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' };
const btnGhost = { background: 'transparent', color: 'var(--pac-navy)', border: '1px solid rgba(13,13,107,.3)', padding: '11px 22px', borderRadius: 4, fontWeight: 600, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' };
const btnSmall = { background: 'transparent', border: '1px solid rgba(13,13,107,.2)', color: 'var(--pac-navy)', padding: '5px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12 };
const errorBox = { background: '#fee', border: '1px solid #fcc', padding: '10px 14px', borderRadius: 4, fontSize: 13, marginBottom: 16, color: '#c00' };
const th       = { padding: '10px 12px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--pac-navy)', opacity: .7 };
const td       = { padding: '12px 12px', verticalAlign: 'middle' };
const tagStyle = { background: 'var(--pac-off-white)', color: 'var(--pac-navy)', padding: '3px 8px', borderRadius: 3, fontSize: 11, fontWeight: 700, textTransform: 'uppercase' };
const Field    = ({ label, children, style }) => (
  <div style={style}>
    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--pac-navy)', marginBottom: 6, opacity: .7 }}>{label}</label>
    {children}
  </div>
);
