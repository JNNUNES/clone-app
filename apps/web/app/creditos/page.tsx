import type { Metadata } from 'next';
import { CATALOG } from '@/lib/catalog';
import { artUrl, dataUrl, MEDIA, SOURCES } from '@/lib/media';

export const metadata: Metadata = { title: 'Créditos · IF-APP' };
export default function Creditos() {
  const list = CATALOG.filter((e) => MEDIA[e.id]).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return (
    <main className="page">
      <header><a className="muted back" href="/">← Entrada</a><h1>Créditos</h1></header>
      <p className="muted">Nomes e instruções em português são textos próprios do IF-APP. Os autores abaixo não têm ligação com o app nem o endossam.</p>
      {Object.values(SOURCES).map((s) => (
        <section key={s.name} className="card">
          <h2>{s.name}</h2>
          <p>{s.use}</p>
          <p className="muted">Autor: {s.author}<br />Licença: <a className="underline" href={s.licenseUrl}>{s.license}</a><br />Fonte: <a className="underline break-all" href={s.url}>{s.url.replace('https://', '')}</a></p>
        </section>
      ))}
      <section className="card">
        <h2>Por exercício</h2>
        {list.map((e) => {
          const { art, data, video } = MEDIA[e.id];
          return (
            <div key={e.id} className="day">
              <span>{e.name}</span>
              <span className="muted" style={{ textAlign: 'right' }}>
                {art && <><a className="underline" href={artUrl(art)}>desenho {art}</a>: Everkinetic, CC BY-SA 4.0<br /></>}
                {data && <><a className="underline" href={dataUrl(data)}>dados</a>: Free Exercise DB, Unlicense</>}
                {video && <><br />vídeo: IF-APP</>}
              </span>
            </div>
          );
        })}
      </section>
    </main>
  );
}
