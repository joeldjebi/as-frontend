import { lazy, Suspense, useEffect, useState } from 'react';
import { api, money, session, thumb, useApi, useStore } from '../core';
import type { MapShop } from '../AdjameMap';
import { HERO_PHOTOS, STRIP } from '../adjame';
import viteLogo from '../adjame/vite-logo.svg';
import { catIcon, GridSkeleton, Icon, Product, ProductCard, ShopCard, ShopTile, TINTS } from '../ui';

export interface Category { id: string; name: string; icon: string | null; parentId: string | null; children?: Category[] }
interface HomeData {
  newProducts: Product[]; popularProducts: Product[]; cheapProducts: Product[]; wholesaleProducts: Product[];
  featuredShops: ShopCard[]; newShops: ShopCard[]; markets: { name: string; shops: number }[];
  categoryCounts: Record<string, number>; totals: { products: number; shops: number };
  mapShops?: MapShop[];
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
          <div className="strip">
            {STRIP.map((p) => (
              <a key={p.label} href={p.href} className="strip-item"><img src={p.src} alt={p.label} loading="lazy" /><span>{p.label}</span></a>
            ))}
          </div>
          <div className="mmap">
            <Suspense fallback={<div className="am-map skel" />}>
              <AdjameMap markets={h.markets} shops={h.mapShops ?? []} />
            </Suspense>
            <div className="mm-list">
              {h.markets.map((m) => (
                <a key={m.name} className="chip" href={`#/marche/${encodeURIComponent(m.name)}`}>{m.name}<span className="muted">{m.shops}</span></a>
              ))}
            </div>
          </div>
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
        <div className="section-head"><h2>Acheter à Adjamé, sans bouger</h2></div>
        <div className="promise">
          <div className="promise-card">
            <div className="pv pv-vite">
              <div className="pv-brand"><img src={viteLogo} alt="" /><b>VITE</b><span>La livraison d’Abidjan</span></div>
              <div className="pv-route"><span className="pv-stop">Boutique</span><span className="pv-line"><i className="pv-moto"><Icon name="moto" size={16} /></i></span><span className="pv-stop end">Chez vous</span></div>
            </div>
            <div className="promise-body">
              <h3>Livré par VITE</h3>
              <ul><li>Le livreur récupère le colis à la boutique</li><li>Vous suivez sa route en direct</li><li>Partout à Abidjan</li></ul>
            </div>
          </div>
          <div className="promise-card">
            <div className="pv pv-pay">
              <div className="pv-phone">
                <span className="pv-ok"><Icon name="check" size={18} stroke={2.4} /></span>
                <b>Paiement envoyé</b>
                <span className="pv-amount">12 500 F</span>
                <small>Référence reçue par SMS</small>
              </div>
            </div>
            <div className="promise-body">
              <h3>Payé par Mobile Money</h3>
              <ul><li>En entier ou avec un acompte</li><li>Le reste se règle à la livraison</li><li>Paiement confirmé avant l’envoi</li></ul>
              <div className="pv-methods"><span>PI-SPI</span><span>Orange Money</span><span>MTN MoMo</span><span>Moov Money</span><span>Wave</span></div>
            </div>
          </div>
          <div className="promise-card">
            <div className="pv pv-shop">
              <div className="pv-vitrine">
                <span className="pv-badge"><Icon name="shield" size={14} stroke={2.2} />Vérifiée</span>
                <b>Konaté Mobile</b>
                <small>Rangée 4, magasin 12 · Black Market</small>
              </div>
            </div>
            <div className="promise-body">
              <h3>Des boutiques vérifiées</h3>
              <ul><li>Identité du vendeur contrôlée</li><li>Emplacement réel à Adjamé</li><li>Suspendue en cas d’abus</li></ul>
            </div>
          </div>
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
    <section className="hero2 photo">
      <HeroPhotos />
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
      {picks.length > 0 && <div className="hero2-show" aria-hidden="true">
        {[2, 1, 0].map((k) => {
          const p = card(k);
          return (
            <a key={k} className={`float f${k}`} href={p ? `#/produit/${p.id}` : '#/'} tabIndex={-1}>
              {/* Le cadre n'apparaît qu'une fois la photo chargée (jamais de cadre vide) */}
              {p && <img key={p.id} src={thumb(p.photos[0], 480)} alt="" onLoad={(e) => e.currentTarget.parentElement?.classList.add('ready')} />}
            </a>
          );
        })}
        {live && (
          <div className="live" key={live.id}>
            <span className="dot" />
            <div><b>{live.name}</b><small>{[live.shop?.name, money(live.price)].filter(Boolean).join(' · ')}</small></div>
          </div>
        )}
      </div>}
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

/** Vraie carte d'Adjamé (Leaflet chargé seulement quand la section s'affiche) */
const AdjameMap = lazy(() => import('../AdjameMap'));

/** Fond du héros : vraies photos d'Adjamé qui se succèdent en fondu, avec un léger zoom lent */
function HeroPhotos() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % HERO_PHOTOS.length), 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hero-photos" aria-hidden="true">
      {HERO_PHOTOS.map((src, k) => (
        <img key={src} src={src} alt="" className={k === i ? 'on' : ''} loading={k === 0 ? 'eager' : 'lazy'} />
      ))}
      <div className="scrim" />
    </div>
  );
}
