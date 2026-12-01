import { useState } from 'react';
import { addToCart, api, cart, errText, go, money, session, store, toast, useStore } from './core';
import { Icon, Modal, Product, Stepper } from './ui';

/** Marchandage, comme au marché : le client propose son prix, la boutique accepte, refuse ou fait le sien */
export interface Deal {
  id: string; productId: string; variantId: string | null; shopId: string; customerId: string;
  productName: string; variantLabel: string | null; photo: string | null; qty: number;
  listPrice: number; price: number; counterPrice: number | null; agreedPrice: number | null; note: string | null;
  status: 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'USED';
  expiresAt: string; createdAt: string; updatedAt: string;
}

// ---------- Offres du client (partagées entre la fiche produit, le panier et « Mes offres ») ----------
export const deals = store<Deal[] | null>(null);
export function loadDeals() {
  if (!session.get().token) { deals.set(null); return Promise.resolve(); }
  return api<Deal[]>('/deals/mine').then((d) => deals.set(d)).catch(() => { /* on garde la dernière liste connue */ });
}

/** Offre encore vivante (en attente, contre-proposition, prix réservé) */
export const isOpen = (d: Deal) => ['PENDING', 'COUNTERED', 'ACCEPTED'].includes(d.status) && new Date(d.expiresAt).getTime() > Date.now();

/** Temps restant lisible : « 5 h », « 25 min » */
export function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3600_000);
  return h >= 1 ? `${h} h` : `${Math.max(1, Math.ceil(ms / 60_000))} min`;
}

/** Statut lisible côté client */
export function dealStatus(d: Deal): [string, string] {
  const s = isOpen(d) || ['REJECTED', 'USED', 'EXPIRED'].includes(d.status) ? d.status : 'EXPIRED';
  if (s === 'PENDING') return ['La boutique étudie votre offre', 'var(--primary)'];
  if (s === 'COUNTERED') return ['La boutique vous fait un prix', 'var(--accent)'];
  if (s === 'ACCEPTED') return ['Marché conclu', 'var(--ok)'];
  if (s === 'USED') return ['Commandé', 'var(--ok)'];
  if (s === 'REJECTED') return ['Pas d’accord cette fois', 'var(--muted)'];
  return [d.agreedPrice != null ? 'Réservation terminée' : 'Sans réponse à temps', 'var(--muted)'];
}

const discount = (price: number, list: number) => Math.round((1 - price / list) * 100);

// ---------- Actions ----------
async function act(path: string, msg: string) {
  try {
    await api(path, { method: 'POST' });
    toast(msg, 3500);
    await loadDeals();
  } catch (e) {
    toast(errText(e), 4000);
    loadDeals();
  }
}
export const acceptCounter = (d: Deal) => act(`/deals/mine/${d.id}/accept`, 'Marché conclu ! Le prix vous est réservé 24 h.');
export const declineDeal = (d: Deal) => act(`/deals/mine/${d.id}/decline`, d.status === 'COUNTERED' ? 'C’est noté. Vous pouvez refaire une offre quand vous voulez.' : 'Offre retirée');

/** Ajoute au panier la ligne au prix convenu (quantité réservée) */
export async function addDealToCart(d: Deal, p?: Product | null) {
  try {
    const prod = p ?? (await api<Product>(`/products/${d.productId}`));
    if (!prod.shop || d.agreedPrice == null) return;
    addToCart({
      productId: d.productId, variantId: d.variantId, name: d.productName, variantLabel: d.variantLabel, photo: d.photo ?? prod.photos[0] ?? null,
      price: d.agreedPrice, shopId: prod.shop.id, shopName: prod.shop.name, qty: d.qty, prepayPercent: prod.prepayPercent ?? 100,
      dealId: d.id, listPrice: d.listPrice, maxQty: d.qty,
    });
    toast(`Bonne affaire ! Ajouté au panier à ${money(d.agreedPrice)}`, 3500);
  } catch (e) {
    toast(errText(e));
  }
}
export const inCart = (d: Deal) => cart.get().some((i) => i.dealId === d.id);

// ---------- Fenêtre « Proposer un prix » ----------
export function ProposeModal({ p, variantId, qty: qty0, onClose }: { p: Product; variantId: string | null; qty: number; onClose: () => void }) {
  const [variant, setVariant] = useState<string | null>(variantId);
  const [qty, setQty] = useState(qty0);
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const v = p.variants.find((x) => x.id === variant);
  const list = v?.price ?? p.price;
  const min = Math.ceil(list * 0.5);
  const max = list - 1;
  const n = parseInt(price.replace(/\D/g, ''), 10) || 0;
  const suggest = [5, 10, 15].map((k) => Math.max(min, Math.round((list * (100 - k)) / 100 / 50) * 50)).filter((x, i, a) => x < list && a.indexOf(x) === i);

  const send = async () => {
    if (p.variants.length && !v) return setErr('Choisissez d’abord une option');
    if (!n) return setErr('Indiquez votre prix à l’unité');
    if (n < min || n > max) return setErr(`Proposez entre ${money(min)} et ${money(max)} l’unité`);
    setBusy(true);
    setErr('');
    try {
      await api('/deals', { method: 'POST', body: { productId: p.id, ...(v ? { variantId: v.id } : {}), qty, price: n, ...(note.trim() ? { note: note.trim() } : {}) } });
      await loadDeals();
      toast('Offre envoyée ! La boutique vous répond au plus vite.', 4000);
      onClose();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
        <button className="btn link" onClick={onClose}>Annuler</button>
        <b style={{ flex: 1, textAlign: 'center', fontSize: 17 }}>Proposer un prix</b>
        <span style={{ width: 60 }} />
      </div>
      <p className="sub" style={{ textAlign: 'center' }}>Comme au marché : faites votre prix, la boutique vous répond sous 24 h.</p>
      <div className="group" style={{ marginTop: 14 }}>
        <div className="cell"><div className="grow">{p.name}<small>Prix affiché : {money(list)} l’unité</small></div></div>
      </div>
      {p.variants.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <b>{v ? `Option : ${v.label}` : 'Choisissez une option'}</b>
          <div className="options">
            {p.variants.map((x) => <button key={x.id} className={`opt${variant === x.id ? ' on' : ''}`} disabled={x.stock != null && x.stock <= 0} onClick={() => setVariant(x.id)}>{x.label}</button>)}
          </div>
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
        <b style={{ flex: 1 }}>Quantité</b>
        <Stepper value={qty} onChange={setQty} />
      </div>
      <div className="group" style={{ marginTop: 16 }}>
        <div className="field"><label htmlFor="dp">Votre prix</label><input id="dp" inputMode="numeric" autoFocus value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} placeholder={`Entre ${money(min)} et ${money(max)}`} /><span className="muted">F / unité</span></div>
        <div className="field"><label htmlFor="dn">Mot</label><input id="dn" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Un mot pour la boutique (facultatif)" /></div>
      </div>
      {suggest.length > 0 && (
        <div className="chips" style={{ marginTop: 10 }}>
          {suggest.map((x) => <button key={x} type="button" className={`chip${n === x ? ' on' : ''}`} onClick={() => setPrice(String(x))}>{money(x)} <small className="muted">−{discount(x, list)} %</small></button>)}
        </div>
      )}
      <p className="gfoot">
        {n >= min && n <= max ? <>Vous proposez <b style={{ display: 'inline' }}>{qty} × {money(n)} = {money(n * qty)}</b>, soit {discount(n, list)} % de moins. </> : `Entre ${money(min)} et ${money(max)} l’unité. `}
        Si la boutique accepte, le prix vous est réservé 24 h.
      </p>
      {err && <div className="banner orange"><Icon name="info" /><p>{err}</p></div>}
      <button className="btn block" style={{ marginTop: 16 }} disabled={busy} onClick={send}>{busy ? 'Un instant…' : 'Envoyer mon offre'}</button>
    </Modal>
  );
}

// ---------- État de l'offre sur la fiche produit ----------
export function DealPanel({ p, onPropose }: { p: Product; onPropose: () => void }) {
  const list = useStore(deals);
  const items = useStore(cart);
  const mine = (list ?? []).filter((d) => d.productId === p.id);
  const open = mine.find(isOpen);
  const last = mine[0];
  const recent = !open && last && ['REJECTED', 'EXPIRED', 'PENDING', 'COUNTERED', 'ACCEPTED'].includes(last.status) && Date.now() - new Date(last.updatedAt).getTime() < 48 * 3600_000 ? last : null;
  const what = (d: Deal) => `${d.qty} × ${d.productName}${d.variantLabel ? ` (${d.variantLabel})` : ''}`;

  if (open?.status === 'PENDING') {
    return (
      <div className="banner">
        <Icon name="clock" />
        <div style={{ flex: 1 }}>
          <b>Votre offre est entre les mains de la boutique</b>
          <p>{what(open)} à {money(open.price)} l’unité (au lieu de {money(open.listPrice)}). Réponse attendue d’ici {timeLeft(open.expiresAt)} ; nous vous prévenons dès qu’elle répond.</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className="btn gray sm" onClick={onPropose}>Changer mon offre</button>
            <button className="btn link" onClick={() => declineDeal(open)}>Retirer</button>
          </div>
        </div>
      </div>
    );
  }
  if (open?.status === 'COUNTERED') {
    return (
      <div className="banner orange">
        <Icon name="tag" />
        <div style={{ flex: 1 }}>
          <b>La boutique vous propose {money(open.counterPrice)} l’unité</b>
          <p>Vous proposiez {money(open.price)} pour {what(open)} (prix affiché {money(open.listPrice)}). Proposition valable encore {timeLeft(open.expiresAt)}.</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className="btn sm" onClick={() => acceptCounter(open)}>Accepter {money(open.counterPrice)}</button>
            <button className="btn gray sm" onClick={() => declineDeal(open)}>Refuser</button>
          </div>
        </div>
      </div>
    );
  }
  if (open?.status === 'ACCEPTED') {
    const already = items.some((i) => i.dealId === open.id);
    return (
      <div className="banner green">
        <Icon name="check" />
        <div style={{ flex: 1 }}>
          <b>Marché conclu à {money(open.agreedPrice)} l’unité !</b>
          <p>Prix réservé pour vous encore {timeLeft(open.expiresAt)}, jusqu’à {open.qty} pièce{open.qty > 1 ? 's' : ''}{open.variantLabel ? ` (${open.variantLabel})` : ''}.</p>
          {already
            ? <button className="btn tinted sm" style={{ marginTop: 10 }} onClick={() => go('/panier')}>Déjà dans votre panier · Voir le panier</button>
            : <button className="btn sm" style={{ marginTop: 10 }} onClick={() => addDealToCart(open, p)}>Ajouter au panier à {money(open.agreedPrice)}</button>}
        </div>
      </div>
    );
  }
  return (
    <>
      {recent && (
        <div className="banner">
          <Icon name="info" />
          <p>{recent.status === 'REJECTED' ? 'Pas d’accord cette fois : la boutique garde son prix. Vous pouvez refaire une offre.' : recent.agreedPrice != null ? 'Le prix négocié n’est plus réservé. Refaites une offre, la boutique vous connaît déjà !' : 'La boutique n’a pas pu répondre à temps. Tentez à nouveau votre chance.'}</p>
        </div>
      )}
      <button className="btn gray block" style={{ marginTop: 10 }} onClick={onPropose}><Icon name="tag" size={18} />Proposer un prix</button>
      <p className="gfoot" style={{ margin: '6px 4px 0' }}>Prix à débattre : faites votre offre, comme au marché.</p>
    </>
  );
}
