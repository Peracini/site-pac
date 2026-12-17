import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';

const maskPhone = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

/* Formulário de captação. Uso:
   <LeadForm origem="ebook-acordo-de-socios" />
   Na página /material, o parâmetro ?origem=nome-do-material é gravado junto. */
export const LeadForm = ({ origem = '', onDone, silent = false }) => {
  const [f, setF] = useState({ nome: '', empresa: '', email: '', telefone: '', website: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | done
  const [error, setError] = useState('');
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('sending');
    try {
      const r = await api.sendLead({ ...f, origem });
      if (!r.ok) throw new Error(r.error || 'Erro ao enviar.');
      setStatus('done');
      onDone?.(r);
    } catch (err) {
      setError(err.message || 'Erro ao enviar. Tente novamente.');
      setStatus('idle');
    }
  };

  if (status === 'done') {
    if (silent) return null;
    return (
      <div className="lead-done">
        <div className="lead-done-check">✓</div>
        <h3>Recebemos seus dados.</h3>
        <p>Obrigado, {f.nome.split(' ')[0]}. Em breve você recebe o material no e-mail informado.</p>
      </div>
    );
  }

  return (
    <form className="lead-form" onSubmit={submit} noValidate>
      <label>
        <span>Nome *</span>
        <input type="text" value={f.nome} onChange={e => set('nome', e.target.value)}
          autoComplete="name" required />
      </label>
      <label>
        <span>Empresa <em>(se tiver)</em></span>
        <input type="text" value={f.empresa} onChange={e => set('empresa', e.target.value)}
          autoComplete="organization" />
      </label>
      <label>
        <span>E-mail *</span>
        <input type="email" value={f.email} onChange={e => set('email', e.target.value)}
          autoComplete="email" required />
      </label>
      <label>
        <span>Telefone <em>(opcional)</em></span>
        <input type="tel" inputMode="tel" placeholder="(16) 99999-9999" value={f.telefone}
          onChange={e => set('telefone', maskPhone(e.target.value))} autoComplete="tel" />
      </label>

      {/* armadilha para robôs: humanos não veem */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={f.website} onChange={e => set('website', e.target.value)}
        style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0 }} />

      {error && <div className="lead-error" role="alert">{error}</div>}

      <button type="submit" className="btn-primary" disabled={status === 'sending'}>
        {status === 'sending' ? 'Enviando…' : 'Receber material →'}
      </button>
      <p className="lead-fine">Usamos seus dados apenas para enviar o material e, se você quiser, conversar sobre ele.</p>
    </form>
  );
};

/* Página pública /material */
export const MaterialPage = () => {
  const [params] = useSearchParams();
  const origem = params.get('origem') || params.get('utm_source') || 'site';
  return (
    <>
      <section className="page-header">
        <div className="inner">
          <div className="eyebrow">MATERIAL GRATUITO</div>
          <h1>Receba o seu material.</h1>
          <p>Preencha os campos abaixo e enviamos o conteúdo para o seu e-mail.</p>
        </div>
      </section>
      <section className="section alt">
        <div className="inner lead-wrap">
          <LeadForm origem={origem} />
        </div>
      </section>
    </>
  );
};

export default LeadForm;
