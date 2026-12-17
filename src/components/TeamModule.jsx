import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { inputStyle, btnNavy, btnGhost, btnSmall, errorBox, th, td, tagStyle, Field, card } from './adminUi';

const fmtDate = (v) => (v ? new Date(v.replace(' ', 'T')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Nunca entrou');

/* ─── Botão "Minha senha" (qualquer usuário) ───────────────────── */
export const ChangePassword = () => {
  const [open, setOpen]   = useState(false);
  const [f, setF]         = useState({ atual: '', nova: '' });
  const [msg, setMsg]     = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const close = () => { setOpen(false); setF({ atual: '', nova: '' }); setMsg({ type: '', text: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg({ type: '', text: '' });
    const r = await api.changePassword(f.atual, f.nova);
    setSaving(false);
    if (r.ok) { setMsg({ type: 'ok', text: 'Senha alterada.' }); setF({ atual: '', nova: '' }); }
    else setMsg({ type: 'err', text: r.error || 'Não foi possível alterar.' });
  };

  return (
    <>
      <button onClick={() => setOpen(true)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,.3)', color: '#fff', padding: '6px 14px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Minha senha</button>
      {open && (
        <div onClick={close} style={{ position: 'fixed', inset: 0, background: 'rgba(13,13,107,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <form onClick={e => e.stopPropagation()} onSubmit={submit} style={{ ...card, width: 380, padding: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ margin: 0, color: 'var(--pac-navy)' }}>Alterar minha senha</h3>
            {msg.type === 'err' && <div style={errorBox}>{msg.text}</div>}
            {msg.type === 'ok' && <div style={{ ...errorBox, background: '#efffe0', borderColor: '#bde58a', color: '#2a6b00' }}>{msg.text}</div>}
            <Field label="Senha atual"><input type="password" required style={inputStyle} value={f.atual} onChange={e => setF({ ...f, atual: e.target.value })} /></Field>
            <Field label="Nova senha (mínimo 8 caracteres)"><input type="password" required minLength={8} style={inputStyle} value={f.nova} onChange={e => setF({ ...f, nova: e.target.value })} /></Field>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={close} style={btnGhost}>Fechar</button>
              <button type="submit" disabled={saving} style={btnNavy}>{saving ? 'Salvando…' : 'Salvar'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

/* ─── Aba Equipe (administrador) ───────────────────────────────── */
const TeamModule = ({ me }) => {
  const [users, setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm]     = useState({ nome: '', email: '', password: '', role: 'member' });
  const [error, setError]   = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await api.getUsers();
    setUsers(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    const r = await api.createUser(form);
    setSaving(false);
    if (r.error) { setError(r.error); return; }
    setForm({ nome: '', email: '', password: '', role: 'member' });
    load();
  };

  const toggle = async (u) => { await api.updateUser(u.id, { active: !Number(u.active) }); load(); };
  const reset = async (u) => {
    const p = prompt(`Nova senha para ${u.nome} (mínimo 8 caracteres):`);
    if (!p) return;
    const r = await api.updateUser(u.id, { password: p });
    alert(r.error || 'Senha redefinida. Avise a pessoa.');
  };
  const remove = async (u) => {
    if (!confirm(`Excluir o acesso de ${u.nome}? Os documentos que ela enviou continuam no site.`)) return;
    await api.deleteUser(u.id); load();
  };

  return (
    <>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: 0, color: 'var(--pac-navy)', fontSize: 26 }}>Equipe</h1>
        <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13 }}>
          Quem pode entrar no painel com e-mail e senha. <strong>Membros</strong> enviam documentos, geram links e veem o desempenho. <strong>Administradores</strong> também gerenciam esta lista.
        </p>
      </div>

      <form onSubmit={create} style={{ ...card, marginBottom: 24 }}>
        <div style={{ fontWeight: 700, color: 'var(--pac-navy)', marginBottom: 16, fontSize: 14 }}>Adicionar pessoa</div>
        {error && <div style={errorBox}>{error}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 150px auto', gap: 12, alignItems: 'end' }}>
          <Field label="Nome"><input required style={inputStyle} value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} /></Field>
          <Field label="E-mail"><input required type="email" style={inputStyle} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Senha inicial"><input required type="text" minLength={8} placeholder="mín. 8 caracteres" style={inputStyle} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Perfil">
            <select style={inputStyle} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              <option value="member">Membro</option>
              <option value="admin">Administrador</option>
            </select>
          </Field>
          <button type="submit" disabled={saving} style={{ ...btnNavy, height: 42 }}>{saving ? '…' : 'Adicionar'}</button>
        </div>
      </form>

      <div style={card}>
        {loading ? <p>Carregando…</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--pac-navy)', textAlign: 'left' }}>
                {['Nome', 'E-mail', 'Perfil', 'Último acesso', 'Situação', ''].map(h => <th key={h} style={th}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ ...td, fontWeight: 600, color: 'var(--pac-navy)' }}>Administrador principal</td>
                <td style={td}>definido no servidor</td>
                <td style={td}><span style={tagStyle}>Administrador</span></td>
                <td style={td}>—</td><td style={td}>Ativo</td><td style={td}></td>
              </tr>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #eee', opacity: Number(u.active) ? 1 : .5 }}>
                  <td style={{ ...td, fontWeight: 600, color: 'var(--pac-navy)' }}>{u.nome}{u.email === me?.email && ' (você)'}</td>
                  <td style={td}>{u.email}</td>
                  <td style={td}><span style={tagStyle}>{u.role === 'admin' ? 'Administrador' : 'Membro'}</span></td>
                  <td style={{ ...td, color: '#666' }}>{fmtDate(u.last_login)}</td>
                  <td style={td}>{Number(u.active) ? 'Ativo' : 'Desativado'}</td>
                  <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button onClick={() => reset(u)} style={{ ...btnSmall, marginRight: 6 }}>Nova senha</button>
                    {u.email !== me?.email && <>
                      <button onClick={() => toggle(u)} style={{ ...btnSmall, marginRight: 6 }}>{Number(u.active) ? 'Desativar' : 'Reativar'}</button>
                      <button onClick={() => remove(u)} style={{ ...btnSmall, color: '#c00', borderColor: 'rgba(200,0,0,.25)' }}>Excluir</button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

export default TeamModule;
