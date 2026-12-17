import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { LeadForm } from './LeadForm';

/* Página pública de um documento: /d/:slug
   Registra o acesso, pede cadastro se o documento for protegido e entrega o arquivo
   por links que contam leitura e download. */
const DocPage = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const canal = (params.get('c') || '').toLowerCase();
  const storageKey = `pac_unlock_${slug}`;

  const [state, setState] = useState('loading'); // loading | ok | missing
  const [doc, setDoc] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(storageKey) || '');

  useEffect(() => {
    let alive = true;
    api.getShare(slug, { canal, ref: document.referrer })
      .then(r => {
        if (!alive) return;
        if (r.ok) { setDoc(r); setState('ok'); } else setState('missing');
      })
      .catch(() => alive && setState('missing'));
    return () => { alive = false; };
  }, [slug, canal]);

  if (state === 'loading') {
    return <section className="page-header"><div className="inner"><div className="eyebrow">CARREGANDO</div><h1>&nbsp;</h1></div></section>;
  }

  if (state === 'missing') {
    return (
      <section className="page-header">
        <div className="inner">
          <div className="eyebrow">DOCUMENTO</div>
          <h1>Não encontramos este documento.</h1>
          <p>O link pode estar incompleto ou o material foi retirado. Fale com o escritório que enviou o link.</p>
        </div>
      </section>
    );
  }

  const unlocked = !doc.gate || Boolean(token);
  const fileUrl = (mode) => api.shareFileUrl(slug, mode, { canal, token });
  const isPdf = doc.tipo === 'pdf';

  return (
    <>
      <section className="page-header">
        <div className="inner">
          <div className="eyebrow">{isPdf ? 'MATERIAL EM PDF' : 'APRESENTAÇÃO'}</div>
          <h1>{doc.titulo}</h1>
          {doc.descricao && <p>{doc.descricao}</p>}
        </div>
      </section>
      <section className="section alt">
        <div className="inner lead-wrap">
          {unlocked ? (
            <div className="doc-actions">
              <a className="btn-primary" href={fileUrl('download')}>{isPdf ? 'Baixar PDF' : 'Baixar arquivo'} ↓</a>
              <a className="btn-navy" href={fileUrl('open')} target="_blank" rel="noopener noreferrer">{isPdf ? 'Ler online' : 'Abrir apresentação'} →</a>
            </div>
          ) : (
            <>
              <p className="doc-gate-intro">Para liberar o material, informe seus dados. É rápido.</p>
              <LeadForm
                origem={slug}
                silent
                onDone={(r) => {
                  if (r?.token) { localStorage.setItem(storageKey, r.token); setToken(r.token); }
                }}
              />
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default DocPage;
