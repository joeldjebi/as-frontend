import { PHOTO_CREDITS, PHOTOS } from '../adjame';

/** Crédits photos : auteurs et licences des photos d'Adjamé (Wikimedia Commons) */
export default function Credits() {
  const src = (file: string) => Object.values(PHOTOS).find((p) => p.includes(file.replace('.jpg', ''))) ?? '';
  return (
    <>
      <h1 className="page-title">Crédits photos</h1>
      <p className="muted" style={{ maxWidth: 640 }}>Les photos d’Adjamé viennent de Wikimedia Commons, sous licences libres. Merci à leurs auteurs. Les photos des produits sont celles des boutiques.</p>
      <div className="credits">
        {PHOTO_CREDITS.map((c) => (
          <a key={c.file} className="credit" href={c.source} target="_blank" rel="noreferrer">
            <img src={src(c.file)} alt="" loading="lazy" />
            <div><b>{c.title.replace(/\.(jpe?g|png)$/i, '')}</b><small>{c.author} · {c.license} · Wikimedia Commons</small></div>
          </a>
        ))}
      </div>
    </>
  );
}
