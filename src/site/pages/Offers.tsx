import { useEffect } from 'react';
import { cart, dateTime, money, session, thumb, useStore } from '../core';
import { acceptCounter, addDealToCart, Deal, dealStatus, deals, declineDeal, isOpen, loadDeals, timeLeft } from '../deals';
import { Empty, Icon } from '../ui';

/** Mes offres : le marchandage en cours et passé, mis à jour en direct */
export default function Offers() {
  const { token } = useStore(session);
  const list = useStore(deals);
  useStore(cart);
  useEffect(() => { loadDeals(); }, [token]);
  if (!token) return <Empty icon="user" title="Connectez-vous" text="Vos offres de prix apparaissent ici." action={<a className="btn" href="#/compte">Se connecter</a>} />;
  const open = (list ?? []).filter(isOpen);
  const done = (list ?? []).filter((d) => !isOpen(d));
  return (
    <div style={{ maxWidth: 760 }}>
      <div className="crumbs"><a href="#/compte">Compte</a><span>›</span><span>Mes offres</span></div>
      <h1 className="page-title">Mes offres</h1>
      <p className="muted">Faites votre prix sur les produits « Prix à débattre » : la boutique accepte, refuse ou vous propose le sien.</p>
      {!list ? <div className="skel" style={{ height: 200, marginTop: 14 }} />
        : !list.length ? <Empty icon="tag" title="Pas encore d’offre" text="Repérez la pastille « Prix à débattre » et proposez votre prix, comme au marché." action={<a className="btn" href="#/">Découvrir</a>} />
        : (
          <>
            {open.length > 0 && <><div className="gtitle">En cours</div><div className="group on-bg">{open.map((d) => <Row key={d.id} d={d} />)}</div></>}
            {done.length > 0 && <><div className="gtitle">Historique</div><div className="group on-bg">{done.map((d) => <Row key={d.id} d={d} />)}</div></>}
          </>
        )}
    </div>
  );
}

function Row({ d }: { d: Deal }) {
  const [label, color] = dealStatus(d);
  const live = isOpen(d);
  const left = live ? timeLeft(d.expiresAt) : null;
  const shown = d.agreedPrice ?? (d.status === 'COUNTERED' ? d.counterPrice : null) ?? d.price;
  const already = cart.get().some((i) => i.dealId === d.id);
  return (
    <div className="cell" style={{ alignItems: 'flex-start' }}>
      <a href={`#/produit/${d.productId}`}>{d.photo ? <img src={thumb(d.photo, 240)} alt="" style={{ width: 56, height: 56, borderRadius: 12, objectFit: 'cover' }} /> : <span style={{ display: 'block', width: 56, height: 56, borderRadius: 12, background: 'var(--fill)' }} />}</a>
      <div className="grow">
        <a href={`#/produit/${d.productId}`}><b>{d.productName}</b></a>
        <small>{d.qty} pièce{d.qty > 1 ? 's' : ''}{d.variantLabel ? ` · ${d.variantLabel}` : ''} · {dateTime(d.createdAt)}</small>
        <small>
          {d.status === 'COUNTERED' && live ? <>Vous proposiez {money(d.price)} · la boutique propose <b style={{ display: 'inline', color: 'var(--ink)' }}>{money(d.counterPrice)}</b></>
            : <>Votre offre {money(d.price)}{d.agreedPrice != null && d.agreedPrice !== d.price ? ` · prix convenu ${money(d.agreedPrice)}` : ''}</>}
          {' '}<span className="was">{money(d.listPrice)}</span>
        </small>
        <small style={{ color, fontWeight: 600 }}>{label}{left ? ` · ${d.status === 'ACCEPTED' ? 'réservé encore' : d.status === 'COUNTERED' ? 'valable encore' : 'réponse d’ici'} ${left}` : ''}</small>
        {live && d.status === 'COUNTERED' && (
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <button className="btn sm" onClick={() => acceptCounter(d)}>Accepter {money(d.counterPrice)}</button>
            <button className="btn gray sm" onClick={() => declineDeal(d)}>Refuser</button>
          </div>
        )}
        {live && d.status === 'PENDING' && <button className="btn link" style={{ marginTop: 6 }} onClick={() => declineDeal(d)}>Retirer mon offre</button>}
        {live && d.status === 'ACCEPTED' && (already
          ? <a className="btn tinted sm" style={{ marginTop: 8 }} href="#/panier"><Icon name="bag" size={16} />Dans votre panier</a>
          : <button className="btn sm" style={{ marginTop: 8 }} onClick={() => addDealToCart(d)}>Ajouter au panier à {money(d.agreedPrice)}</button>)}
        {!live && d.status !== 'USED' && <a className="btn link" style={{ marginTop: 6, display: 'inline-block' }} href={`#/produit/${d.productId}`}>Refaire une offre</a>}
      </div>
      <span className="val" style={{ fontVariantNumeric: 'tabular-nums' }}>{money(shown * d.qty)}</span>
    </div>
  );
}
