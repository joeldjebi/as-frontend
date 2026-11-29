import { useEffect, useState } from 'react';
import { api, money, session, thumb, useApi, useStore } from '../core';
import { catIcon, GridSkeleton, Icon, Product, ProductCard, ShopCard, ShopTile, TINTS } from '../ui';

export interface Category { id: string; name: string; icon: string | null; parentId: string | null; children?: Category[] }
interface HomeData {
  newProducts: Product[]; popularProducts: Product[]; cheapProducts: Product[]; wholesaleProducts: Product[];
  featuredShops: ShopCard[]; newShops: ShopCard[]; markets: { name: string; shops: number }[];
  categoryCounts: Record<string, number>; totals: { products: number; shops: number };
}

/** Accueil de la boutique en ligne */
export default function Home() {
  const { user } = useStore(session);
  const home = useApi<HomeData>('/products/home');
  const cats = useApi<Category[]>('/categories');
  const h = home.data;
  useReveal();
  return (
    <>
      <Hero h={h} greeting={user ? `Akwaba, ${user.name.split(' ')[0]} !` : 'Akwaba !'} />
      <MarketPulse />

      {cats.data && cats.data.length > 0 && (
        <section className="section reveal">
          <div className="section-head"><h2>Rayons</h2><a href="#/rayons">Tout voir</a></div>
          <div className="depts">
            {cats.data.map((c, i) => (
              <a key={c.id} className="dept" href={`#/rayon/${c.id}`}>
                <span className="ic" style={{ background: `${TINTS[i % TINTS.length]}1F`, color: TINTS[i % TINTS.length] }}><Icon name={catIcon(c.icon)} size={22} /></span>
                <span>{c.name.split(' et ')[0]}</span>
                {h?.categoryCounts[c.id] ? <small>{h.categoryCounts[c.id]} produit{h.categoryCounts[c.id] > 1 ? 's' : ''}</small> : null}
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="section reveal">
        <div className="section-head"><h2>Sélections</h2></div>
        <div className="bento">
          <a className="tile big photo" href="#/selection/new" style={{ background: 'var(--fill)' }}>
            {h?.newProducts[0]?.photos[0] && <img src={thumb(h.newProducts[0].photos[0], 800)} alt="" />}
            <div className="glass-label"><h3>Nouveautés</h3><p>{h ? `${h.newProducts.length} ajoutés récemment` : 'Les derniers produits'}</p></div>
          </a>
          <a className="tile wax accent" href="#/selection/cheap"><h3>Petits prix</h3><p>Jusqu’à 5 000 F</p></a>
          <a className="tile wax teal" href="#/selection/wholesale"><h3>Vente en gros</h3><p>Prix revendeurs</p></a>
          <a className="tile wax" href="#/selection/popular"><h3>Les plus vus</h3><p>Ce que tout le monde regarde</p></a>
          <a className="tile" href="#/boutiques" style={{ background: 'var(--bg2)' }}><h3>Boutiques</h3><p className="muted">Par marché, boutique ou grossiste</p></a>
        </div>
      </section>

      <section className="section reveal">
        <div className="section-head"><h2>Nouveautés</h2><a href="#/selection/new">Tout voir</a></div>
        {!h ? <GridSkeleton n={5} /> : <div className="rail">{h.newProducts.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
      </section>

      {h && h.featuredShops.length > 0 && (
        <section className="section reveal">
          <div className="section-head"><h2>Boutiques à la une</h2><a href="#/boutiques">Toutes les boutiques</a></div>
          <div className="shops">{h.featuredShops.map((s) => <ShopTile key={s.id} s={s} />)}</div>
        </section>
      )}

      {h && h.markets.length > 0 && (
        <section className="section reveal">
          <div className="section-head"><h2>Promenez-vous dans Adjamé</h2></div>
          <MarketMap markets={h.markets} />
        </section>
      )}

      {h && h.cheapProducts.length > 0 && (
        <section className="section reveal">
          <div className="section-head"><h2>Petits prix</h2><a href="#/selection/cheap">Tout voir</a></div>
          <div className="rail">{h.cheapProducts.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {h && h.popularProducts.length > 0 && (
        <section className="section reveal">
          <div className="section-head"><h2>Les plus vus</h2><a href="#/selection/popular">Tout voir</a></div>
          <div className="grid">{h.popularProducts.slice(0, 10).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      <section className="section reveal">
        <div className="group on-bg" style={{ marginTop: 10 }}>
          <div className="cell"><span className="ico" style={{ background: 'var(--primary)' }}><Icon name="moto" size={17} /></span><div className="grow">Livré par VITE<small>Une course par boutique, frais payés au livreur</small></div></div>
          <div className="cell"><span className="ico" style={{ background: 'var(--accent)' }}><Icon name="card" size={17} /></span><div className="grow">Paiement Mobile Money<small>Le colis vous est remis une fois le paiement confirmé</small></div></div>
          <div className="cell"><span className="ico" style={{ background: 'var(--teal)' }}><Icon name="shield" size={17} /></span><div className="grow">Boutiques vérifiées<small>Chaque vendeur est contrôlé par notre équipe</small></div></div>
        </div>
      </section>
    </>
  );
}

/** Fait apparaître les sections en douceur quand elles entrent à l'écran (y compris celles chargées plus tard) */
function useReveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    const scan = () => document.querySelectorAll('.reveal:not(.in)').forEach((e) => io.observe(e));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
}

/** Héros : promesse, actions, chiffres, et vitrine vivante des derniers produits */
function Hero({ h, greeting }: { h: HomeData | null | undefined; greeting: string | null }) {
  const picks = (h ? [...h.newProducts, ...h.popularProducts] : []).filter((p, i, a) => p.photos[0] && a.findIndex((x) => x.id === p.id) === i).slice(0, 8);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (picks.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % picks.length), 3200);
    return () => clearInterval(t);
  }, [picks.length]);
  const card = (k: number) => picks.length ? picks[(i + k) % picks.length] : null;
  const live = card(0);
  return (
    <section className="hero2 wax">
      <div className="hero2-text">
        <div className="hero2-top">
          <span className="eyebrow">{greeting ?? 'Akwaba !'}</span>
          <span className={`mood${rhythm().open ? ' open' : ''}`}><span className="dot" />{rhythm().title}</span>
        </div>
        <h1>Tout Adjamé,<br />livré chez vous.</h1>
        <p>{rhythm().text}</p>
        <div className="hero2-cta">
          <a className="btn light" href="#/rayons">Découvrir les rayons</a>
          <a className="btn ghost" href="#/boutiques">Voir les boutiques</a>
        </div>
        <div className="hero2-stats">
          <div><b>{h?.totals.shops ?? '–'}</b><span>boutiques</span></div>
          <div><b>{h?.totals.products ?? '–'}</b><span>produits</span></div>
          <div><b>{h?.markets.length ?? '–'}</b><span>marchés</span></div>
        </div>
      </div>
      <div className="hero2-show" aria-hidden="true">
        {[2, 1, 0].map((k) => {
          const p = card(k);
          return (
            <a key={k} className={`float f${k}`} href={p ? `#/produit/${p.id}` : '#/'} tabIndex={-1}>
              {p ? <img key={p.id} src={thumb(p.photos[0], 480)} alt="" /> : <span className="ph" />}
            </a>
          );
        })}
        {live && (
          <div className="live" key={live.id}>
            <span className="dot" />
            <div><b>{live.name}</b><small>{[live.shop?.name, money(live.price)].filter(Boolean).join(' · ')}</small></div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Rythme du marché selon l'heure d'Abidjan (GMT) */
function rhythm() {
  const hr = new Date().getUTCHours();
  if (hr >= 5 && hr < 8) return { open: true, title: 'Le marché se réveille', text: 'Les boutiques déballent : vos commandes partent dès l’ouverture, livrées par VITE partout à Abidjan.' };
  if (hr >= 8 && hr < 12) return { open: true, title: 'Le marché bat son plein', text: 'Des centaines de boutiques d’Adjamé, payées par Mobile Money et livrées chez vous par VITE.' };
  if (hr >= 12 && hr < 14) return { open: true, title: 'Pause midi au marché', text: 'Les vendeurs restent là : commandez, votre colis est préparé et livré dans la journée.' };
  if (hr >= 14 && hr < 18) return { open: true, title: 'Les allées sont animées', text: 'Téléphones, pagnes, chaussures, maison : tout Adjamé, livré chez vous par VITE.' };
  if (hr >= 18 && hr < 20) return { open: true, title: 'Les boutiques ferment bientôt', text: 'Commandez maintenant : livraison ce soir si possible, sinon dès demain matin.' };
  return { open: false, title: 'Le marché se repose', text: 'Commandez ce soir : les boutiques préparent votre colis dès l’ouverture, demain matin.' };
}

interface Activity { events: { kind: 'ORDERED' | 'DELIVERED'; commune: string | null; product: string | null; more: number; shop: string; at: string }[]; today: { orders: number; delivered: number } }

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`;
};

/** « En ce moment à Adjamé » : vraies commandes récentes, rendues anonymes, qui défilent */
function MarketPulse() {
  const [a, setA] = useState<Activity | null>(null);
  const [i, setI] = useState(0);
  useEffect(() => {
    const load = () => api<Activity>('/orders/activity').then(setA).catch(() => {});
    load();
    const t = setInterval(load, 45000);
    return () => clearInterval(t);
  }, []);
  const lines = (a?.events ?? []).map((e) => {
    const where = e.commune ? `à ${e.commune}` : 'à Abidjan';
    const what = `${e.product ?? 'une commande'}${e.more ? ` et ${e.more} autre${e.more > 1 ? 's' : ''}` : ''}`;
    return e.kind === 'DELIVERED' ? `${what} livré ${where} · ${e.shop} · ${ago(e.at)}` : `Quelqu’un ${where} vient de prendre ${what} chez ${e.shop} · ${ago(e.at)}`;
  });
  useEffect(() => {
    if (lines.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => x + 1), 4500);
    return () => clearInterval(t);
  }, [lines.length]);
  if (!lines.length) return null;
  const line = lines[i % lines.length];
  return (
    <div className="pulse-bar" aria-live="polite">
      <span className="live-dot" />
      <b>En ce moment à Adjamé</b>
      <span className="pulse-line" key={line}>{line}</span>
      {a && a.today.orders > 1 && <span className="pulse-count">{a.today.orders} commandes aujourd’hui</span>}
    </div>
  );
}

/** Carte illustrée des marchés d'Adjamé : chaque lieu avec ses boutiques, un point qui vit quand il y a du monde */
const SPOTS: Record<string, [number, number]> = {
  'Gare routière (Adjamé Nord)': [330, 58],
  Williamsville: [128, 92],
  '220 Logements': [478, 104],
  'Black Market (Roxy)': [196, 186],
  'Adjamé Mosquée': [334, 168],
  'Forum des marchés': [300, 264],
  'Marché Liberté': [480, 220],
  'Marché Gouro': [232, 328],
  'Marché de Bracodi': [394, 326],
};

function MarketMap({ markets }: { markets: { name: string; shops: number }[] }) {
  // Tous les marchés d'Adjamé sur la carte ; ceux sans boutique encore restent en gris
  const placed = Object.keys(SPOTS).map((name) => ({ name, shops: markets.find((m) => m.name === name)?.shops ?? 0 }));
  const href = (n: string) => `#/marche/${encodeURIComponent(n)}`;
  return (
    <div className="mmap">
      <svg viewBox="0 0 600 390" role="img" aria-label="Carte des marchés d’Adjamé">
        <rect x="0" y="0" width="600" height="390" rx="24" className="mm-bg" />
        {/* grands axes, en trait doux */}
        <path d="M300 0 L292 390" className="mm-road big" />
        <path d="M0 140 C160 150 420 130 600 160" className="mm-road big" />
        <path d="M60 390 C140 280 200 230 300 214 C400 198 470 260 560 390" className="mm-road" />
        <path d="M120 0 C150 120 170 250 150 390" className="mm-road" />
        <path d="M470 0 C450 120 470 260 520 390" className="mm-road" />
        <path d="M0 300 C200 290 400 300 600 280" className="mm-road" />
        <text x="18" y="374" className="mm-hint">vers le Plateau</text>
        <text x="582" y="26" className="mm-hint" textAnchor="end">vers Abobo</text>
        {placed.map((m) => {
          const [x, y] = SPOTS[m.name];
          const busy = m.shops > 0;
          return (
            <a key={m.name} href={href(m.name)} className={`mm-spot${busy ? ' busy' : ''}`}>
              {busy && <circle cx={x} cy={y} r="10" className="mm-pulse" />}
              <circle cx={x} cy={y} r="9" className="mm-dot" />
              <text x={x} y={y - 18} textAnchor="middle" className="mm-name">{m.name.replace(' (Adjamé Nord)', '')}</text>
              <text x={x} y={y + 26} textAnchor="middle" className="mm-count">{busy ? `${m.shops} boutique${m.shops > 1 ? 's' : ''}` : 'Bientôt'}</text>
            </a>
          );
        })}
      </svg>
      <div className="mm-list">
        {markets.map((m) => (
          <a key={m.name} className="chip" href={href(m.name)}>{m.name}<span className="muted">{m.shops}</span></a>
        ))}
      </div>
    </div>
  );
}
