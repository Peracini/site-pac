import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { inputStyle, btnNavy, btnGhost, btnSmall, errorBox, th, td, tagStyle, Field, card, slugify } from './adminUi';

const CANAIS = [
  { id: '',          label: 'Link geral' },
  { id: 'whatsapp',  label: 'WhatsApp' },
  { id: 'email',     label: 'E-mail' },
  { id: 'linkedin',  label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
];

const shareLink = (slug, canal = '') => `${window.location.origin}/d/${slug}${canal ? `?c=${canal}` : ''}`;
const n = (v) => Number(v || 0);
const fmt = (v) => n(v).toLocaleString('pt-BR');
const fmtDateTime = (v) => (v ? new Date(v.replace(' ', 'T')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const pct = (a, b) => (b ? `${Math.min(100, Math.round((a / b) * 100))}%` : '—');

/* ─── Botões de copiar link (geral + por canal) ────────────────── */
const CopyLinks = ({ slug }) => {
  const [copied, setCopied] = useState('');
  const copy = async (canal) => {
    try { await navigator.clipboard.writeText(shareLink(slug, canal)); } catch { /* sem permissão: ignora */ }
    setCopied(canal || 'geral');
    setTimeout(() => setCopied(''), 1800);
  };
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {CANAIS.map(c => (
        <button key={c.id} type="button" onClick={() => copy(c.id)} style={btnSmall}>
          {copied === (c.id || 'geral') ? '✅ Copiado' : c.label}
        </button>
      ))}
    </div>
  );
};

const Kpi = ({ label, value, hint }) => (
  <div style={{ ...card, padding: '18px 22px' }}>
    <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em', color: '#888', fontWeight: 700 }}>{label}</div>
    <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--pac-navy)', lineHeight: 1.1, marginTop: 6 }}>{value}</div>
    {hint && <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>{hint}</div>}
  </div>
);

const Bars = ({ rows, total }) => (
  rows.length === 0 ? <div style={{ color: '#aaa', fontSize: 13 }}>Sem dados ainda.</div> :
  rows.map(r => {
    const p = total ? (r.value / total) * 100 : 0;
    return (
      <div key={r.label} style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
          <span style={{ color: 'var(--pac-navy)' }}>{r.label}</span>
          <span style={{ color: '#666' }}>{fmt(r.value)} · {Math.round(p)}%</span>
        </div>
        <div style={{ background: 'var(--pac-off-white)', height: 6, borderRadius: 4 }}>
          <div style={{ background: 'var(--pac-navy)', height: 6, borderRadius: 4, width: `${p}%` }} />
        </div>
      </div>
    );
  })
);

/* ─── Upload ───────────────────────────────────────────────────── */
const Uploader = ({ onDone, onCancel }) => {
  const [form, setForm] = useState({ titulo: '', slug: '', descricao: '', gate: false });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!file) { setError('Selecione um arquivo PDF ou HTML'); return; }
    setSaving(true); setError('');
    const fd = new FormData();
    fd.append('arquivo', file);
    fd.append('titulo', form.titulo);
    fd.append('slug', form.slug);
    fd.append('descricao', form.descricao);
    fd.append('gate', form.gate ? '1' : '0');
    const res = await api.uploadDoc(fd).catch(() => ({ error: 'Falha de conexão. Tente novamente.' }));
    setSaving(false);
    if (res.error) { setError(res.error); return; }
    setResult({ slug: form.slug.replace(/[^a-z0-9-]/g, ''), titulo: form.titulo });
    onDone();
  };

  if (result) {
    return (
      <div style={{ ...card, padding: '40px 36px', textAlign: 'center' }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
        <h2 style={{ color: 'var(--pac-navy)', margin: '0 0 8px' }}>Documento publicado</h2>
        <p style={{ color: '#666', margin: '0 0 20px' }}>Este é o link para compartilhar. Quem abrir verá a página do documento, e cada acesso e download será contabilizado.</p>
        <div style={{ background: 'var(--pac-off-white)', padding: '14px 20px', borderRadius: 6, fontFamily: 'monospace', fontSize: 15, marginBottom: 20, wordBreak: 'break-all' }}>
          {shareLink(result.slug)}
        </div>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>Copie o link do canal em que vai enviar, para saber depois de onde vieram os acessos:</div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}><CopyLinks slug={result.slug} /></div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <a href={`/d/${result.slug}`} target="_blank" rel="noopener noreferrer" style={{ ...btnGhost, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>Ver a página ↗</a>
          <button onClick={onCancel} style={btnNavy}>Voltar à lista</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ ...card, padding: '32px 36px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, color: 'var(--pac-navy)' }}>Enviar documento</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={onCancel} style={btnGhost}>Cancelar</button>
          <button type="submit" disabled={saving} style={btnNavy}>{saving ? 'Enviando…' : 'Publicar e gerar link'}</button>
        </div>
      </div>
      {error && <div style={errorBox}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Field label="Título">
          <input style={inputStyle} required value={form.titulo} placeholder="Ex: E-book Acordo de Sócios"
            onChange={e => { set('titulo', e.target.value); set('slug', slugify(e.target.value)); }} />
        </Field>
        <Field label="Final do link">
          <input style={inputStyle} required value={form.slug} placeholder="ebook-acordo-de-socios" onChange={e => set('slug', e.target.value)} />
          <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>{window.location.origin}/d/<strong>{form.slug || '…'}</strong></div>
        </Field>
      </div>
      <Field label="Descrição (aparece na página do documento)" style={{ marginBottom: 16 }}>
        <input style={inputStyle} value={form.descricao} onChange={e => set('descricao', e.target.value)} placeholder="Uma frase sobre o conteúdo" />
      </Field>

      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '14px 16px', background: 'var(--pac-off-white)', borderRadius: 6, marginBottom: 16, cursor: 'pointer' }}>
        <input type="checkbox" checked={form.gate} onChange={e => set('gate', e.target.checked)} style={{ marginTop: 3 }} />
        <span style={{ fontSize: 13 }}>
          <strong style={{ color: 'var(--pac-navy)' }}>Pedir nome e e-mail antes de liberar o arquivo</strong>
          <span style={{ display: 'block', color: '#666', marginTop: 2 }}>Cada cadastro entra na aba “Contatos captados” e é ligado a este documento.</span>
        </span>
      </label>

      <Field label="Arquivo (PDF ou HTML)">
        <div style={{ border: '2px dashed rgba(13,13,107,.2)', borderRadius: 6, padding: 32, textAlign: 'center', background: file ? 'rgba(200,255,0,.06)' : '#fafafa', cursor: 'pointer' }}
          onClick={() => document.getElementById('doc-file-input').click()}>
          <input id="doc-file-input" type="file" accept=".html,.htm,.pdf" style={{ display: 'none' }} onChange={e => setFile(e.target.files[0] || null)} />
          {file ? (
            <div>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{file.name.toLowerCase().endsWith('.pdf') ? '📄' : '🌐'}</div>
              <div style={{ fontWeight: 700, color: 'var(--pac-navy)' }}>{file.name}</div>
              <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{(file.size / 1024).toFixed(0)} KB · clique para trocar</div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📁</div>
              <div style={{ color: '#666' }}>Clique para selecionar o arquivo</div>
              <div style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>PDF ou HTML</div>
            </div>
          )}
        </div>
      </Field>
    </form>
  );
};

/* ─── Detalhe de um documento ──────────────────────────────────── */
const Detail = ({ doc, onBack, onChanged, onDelete }) => {
  const [d, setD] = useState(null);
  const [gate, setGate] = useState(Boolean(n(doc.gate)));

  useEffect(() => {
    let alive = true;
    api.getDocDetail(doc.id).then(r => { if (alive) setD(r); });
    return () => { alive = false; };
  }, [doc.id]);

  const toggleGate = async (v) => { setGate(v); await api.updateDoc(doc.id, { gate: v }); onChanged(); };

  const views = n(doc.views), opens = n(doc.opens), downloads = n(doc.downloads), leads = n(doc.leads);

  const exportLeads = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = d.leads.map(l => [l.created_at, l.nome, l.empresa, l.email, l.telefone].map(esc).join(';'));
    const csv = '\uFEFF' + [['Data', 'Nome', 'Empresa', 'E-mail', 'Telefone'].map(esc).join(';'), ...rows].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `contatos-${doc.slug}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  const maxDay = d ? Math.max(1, ...d.daily.map(x => x.views + x.downloads)) : 1;
  const devLabel = { mobile: 'Celular', desktop: 'Computador', tablet: 'Tablet' };
  const totalDev = d ? d.devices.reduce((s, x) => s + n(x.total), 0) : 0;
  const totalCan = d ? d.canais.reduce((s, x) => s + n(x.total), 0) : 0;

  return (
    <>
      <button onClick={onBack} style={{ ...btnGhost, marginBottom: 20 }}>← Voltar à lista</button>

      <div style={{ ...card, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 24 }}>{doc.titulo}</h1>
            <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
              {doc.tipo === 'pdf' ? '📄 PDF' : '🌐 HTML'} · enviado em {doc.created_at?.split(' ')[0]}{doc.created_by && ` por ${doc.created_by}`}
            </div>
          </div>
          <a href={`/d/${doc.slug}`} target="_blank" rel="noopener noreferrer" style={{ ...btnGhost, textDecoration: 'none', alignSelf: 'flex-start' }}>Ver a página ↗</a>
        </div>
        <div style={{ background: 'var(--pac-off-white)', padding: '12px 16px', borderRadius: 6, fontFamily: 'monospace', fontSize: 14, margin: '18px 0 12px', wordBreak: 'break-all' }}>{shareLink(doc.slug)}</div>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Copiar link por canal (para medir de onde vem cada acesso):</div>
        <CopyLinks slug={doc.slug} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 18, fontSize: 13, cursor: 'pointer' }}>
          <input type="checkbox" checked={gate} onChange={e => toggleGate(e.target.checked)} />
          Pedir nome e e-mail antes de liberar o arquivo
        </label>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14, marginBottom: 20 }}>
        <Kpi label="Acessos" value={fmt(views)} hint="abriram a página" />
        <Kpi label="Pessoas únicas" value={fmt(doc.uniq)} hint="aparelhos diferentes" />
        <Kpi label="Leituras online" value={fmt(opens)} hint={`${pct(opens, views)} dos acessos`} />
        <Kpi label="Downloads" value={fmt(downloads)} hint={`${pct(downloads, views)} dos acessos`} />
        <Kpi label="Contatos captados" value={fmt(leads)} hint={gate ? `${pct(leads, views)} dos acessos` : 'cadastro desligado'} />
      </div>

      {!d ? <p>Carregando…</p> : (
        <>
          <div style={{ ...card, marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontWeight: 700, color: 'var(--pac-navy)', fontSize: 14 }}>Últimos 30 dias</div>
              <div style={{ fontSize: 12, color: '#666', display: 'flex', gap: 14 }}>
                <span><i style={{ display: 'inline-block', width: 10, height: 10, background: 'var(--pac-navy)', marginRight: 5 }} />Acessos</span>
                <span><i style={{ display: 'inline-block', width: 10, height: 10, background: 'var(--pac-neon)', border: '1px solid #9b0', marginRight: 5 }} />Downloads</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 130 }}>
              {d.daily.map(x => (
                <div key={x.d} title={`${x.d.split('-').reverse().join('/')}: ${x.views} acessos, ${x.opens} leituras, ${x.downloads} downloads`}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                  <div style={{ background: 'var(--pac-neon)', height: `${(x.downloads / maxDay) * 100}%`, minHeight: x.downloads ? 3 : 0 }} />
                  <div style={{ background: 'var(--pac-navy)', height: `${(x.views / maxDay) * 100}%`, minHeight: x.views ? 3 : 0, opacity: .85 }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#999', marginTop: 6 }}>
              <span>{d.daily[0].d.split('-').reverse().slice(0, 2).join('/')}</span>
              <span>hoje</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            <div style={card}>
              <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 16, fontSize: 14 }}>De onde vieram os acessos</div>
              <Bars rows={d.canais.map(c => ({ label: c.canal, value: n(c.total) }))} total={totalCan} />
              <div style={{ fontSize: 11, color: '#aaa', marginTop: 8 }}>“Direto” = link colado sem canal. Use os botões de cópia por canal para distinguir.</div>
            </div>
            <div style={card}>
              <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 16, fontSize: 14 }}>Aparelhos</div>
              <Bars rows={d.devices.map(x => ({ label: devLabel[x.device] || x.device, value: n(x.total) }))} total={totalDev} />
            </div>
          </div>

          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontWeight: 700, color: 'var(--pac-navy)', fontSize: 14 }}>Contatos captados neste documento ({d.leads.length})</div>
              {d.leads.length > 0 && <button onClick={exportLeads} style={btnSmall}>↓ Exportar CSV</button>}
            </div>
            {d.leads.length === 0 ? <div style={{ color: '#aaa', fontSize: 13 }}>Ninguém se cadastrou por este documento ainda.</div> : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead><tr style={{ borderBottom: '2px solid var(--pac-navy)', textAlign: 'left' }}>
                  {['Data', 'Nome', 'Empresa', 'E-mail', 'Telefone'].map(h => <th key={h} style={th}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {d.leads.map(l => (
                    <tr key={l.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ ...td, color: '#666', whiteSpace: 'nowrap' }}>{fmtDateTime(l.created_at)}</td>
                      <td style={{ ...td, fontWeight: 600, color: 'var(--pac-navy)' }}>{l.nome}</td>
                      <td style={td}>{l.empresa || '—'}</td>
                      <td style={td}><a href={`mailto:${l.email}`} style={{ color: 'var(--pac-navy)' }}>{l.email}</a></td>
                      <td style={td}>{l.telefone || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      <div style={{ textAlign: 'right', marginTop: 24 }}>
        <button onClick={() => onDelete(doc)} style={{ ...btnSmall, color: '#c00', borderColor: 'rgba(200,0,0,.25)' }}>Excluir documento</button>
      </div>
    </>
  );
};

/* ─── Módulo principal ─────────────────────────────────────────── */
const DocsModule = () => {
  const [docs, setDocs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView]       = useState('list');   // list | new | detail
  const [selId, setSelId]     = useState(null);

  const load = useCallback(async () => {
    const data = await api.getDocs().catch(() => []);
    setDocs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const remove = async (doc) => {
    if (!confirm(`Excluir "${doc.titulo}"? O arquivo, o link e todo o histórico de acessos serão apagados.`)) return;
    await api.deleteDoc(doc.id);
    setView('list'); load();
  };

  const sel = docs.find(x => x.id === selId);
  if (view === 'new') return <Uploader onDone={load} onCancel={() => { setView('list'); load(); }} />;
  if (view === 'detail' && sel) return <Detail doc={sel} onBack={() => setView('list')} onChanged={load} onDelete={remove} />;

  const sum = (k) => docs.reduce((s, x) => s + n(x[k]), 0);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 26 }}>Apresentações &amp; Ebooks</h1>
          <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>Envie o arquivo, copie o link e acompanhe quem acessou e baixou.</p>
        </div>
        <button onClick={() => setView('new')} style={btnNavy}>+ Enviar documento</button>
      </div>

      {loading ? <p>Carregando…</p> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14, marginBottom: 20 }}>
            <Kpi label="Documentos" value={fmt(docs.length)} />
            <Kpi label="Acessos" value={fmt(sum('views'))} />
            <Kpi label="Leituras online" value={fmt(sum('opens'))} />
            <Kpi label="Downloads" value={fmt(sum('downloads'))} />
            <Kpi label="Contatos captados" value={fmt(sum('leads'))} />
          </div>

          <div style={card}>
            {!docs.length ? <p style={{ opacity: .5, textAlign: 'center', padding: 24 }}>Nenhum documento enviado ainda.</p> : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--pac-navy)', textAlign: 'left' }}>
                    <th style={th}>Documento</th>
                    {['Acessos', 'Únicos', 'Leituras', 'Downloads', 'Contatos'].map(h => <th key={h} style={{ ...th, textAlign: 'right' }}>{h}</th>)}
                    <th style={th}>Último acesso</th>
                    <th style={th}></th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map(x => (
                    <tr key={x.id} onClick={() => { setSelId(x.id); setView('detail'); }}
                      style={{ borderBottom: '1px solid #eee', cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--pac-off-white)')}
                      onMouseLeave={e => (e.currentTarget.style.background = '')}>
                      <td style={td}>
                        <span style={{ fontWeight: 600, color: 'var(--pac-navy)' }}>{x.titulo}</span>
                        <div style={{ marginTop: 4, display: 'flex', gap: 6 }}>
                          <span style={tagStyle}>{x.tipo === 'pdf' ? 'PDF' : 'HTML'}</span>
                          {n(x.gate) ? <span style={{ ...tagStyle, background: 'rgba(200,255,0,.35)' }}>🔒 pede cadastro</span> : null}
                        </div>
                      </td>
                      {['views', 'uniq', 'opens', 'downloads', 'leads'].map(k => <td key={k} style={{ ...td, textAlign: 'right', fontWeight: 600 }}>{fmt(x[k])}</td>)}
                      <td style={{ ...td, color: '#666', whiteSpace: 'nowrap' }}>{fmtDateTime(x.last_at)}</td>
                      <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                        <button style={btnSmall} onClick={async () => { try { await navigator.clipboard.writeText(shareLink(x.slug)); } catch { /* ignora */ } }}
                          title={shareLink(x.slug)}>Copiar link</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <p style={{ fontSize: 12, color: '#999', marginTop: 12 }}>
            Clique em um documento para ver o gráfico dos últimos 30 dias, os canais, os aparelhos e os contatos. Seus próprios acessos (logado no painel) e os robôs de pré-visualização do WhatsApp e do LinkedIn não são contados.
          </p>
        </>
      )}
    </>
  );
};

export default DocsModule;
