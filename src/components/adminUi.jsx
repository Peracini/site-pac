/* eslint-disable react-refresh/only-export-components */
// Estilos e peças visuais compartilhadas pelo painel admin
/* ─── Estilos inline ───────────────────────────────────────────── */
export const inputStyle = {
  fontFamily: 'inherit', fontSize: 14, padding: '11px 14px',
  border: '1px solid rgba(13,13,107,.2)', borderRadius: 4,
  color: '#000', outline: 'none', width: '100%', boxSizing: 'border-box',
  background: '#fff',
};
export const btnNavy  = { background: 'var(--pac-navy)', color: '#fff', border: 0, padding: '11px 22px', borderRadius: 4, fontWeight: 700, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' };
export const btnGhost = { background: 'transparent', color: 'var(--pac-navy)', border: '1px solid rgba(13,13,107,.3)', padding: '11px 22px', borderRadius: 4, fontWeight: 600, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' };
export const btnSmall = { background: 'transparent', border: '1px solid rgba(13,13,107,.2)', color: 'var(--pac-navy)', padding: '5px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12 };
export const errorBox = { background: '#fee', border: '1px solid #fcc', padding: '10px 14px', borderRadius: 4, fontSize: 13, marginBottom: 16, color: '#c00' };
export const th       = { padding: '10px 12px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--pac-navy)', opacity: .7 };
export const td       = { padding: '12px 12px', verticalAlign: 'middle' };
export const tagStyle = { background: 'var(--pac-off-white)', color: 'var(--pac-navy)', padding: '3px 8px', borderRadius: 3, fontSize: 11, fontWeight: 700, textTransform: 'uppercase' };
export const Field    = ({ label, children, style }) => (
  <div style={style}>
    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--pac-navy)', marginBottom: 6, opacity: .7 }}>{label}</label>
    {children}
  </div>
);

export const card = { background: '#fff', borderRadius: 8, padding: '24px 28px', boxShadow: '0 2px 12px rgba(13,13,107,.06)' };

export const slugify = (str) =>
  str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
