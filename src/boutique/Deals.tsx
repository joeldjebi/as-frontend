import { useCallback, useEffect, useState } from 'react';
import { api, dateTime, errText, photoUrl } from '../api';
import { formatMoney } from '../countries';
import { useDealsRefresh } from '../live';
import { Badge, Card, Empty, Field, Modal, PageHeader, Segmented, useToast } from '../ui';
import { MyShop, ShopDeal } from './types';

type Tab = 'todo' | 'live' | 'done';
const alive = (d: ShopDeal) => new Date(d.expiresAt).getTime() > Date.now();
export const isPending = (d: ShopDeal) => d.status === 'PENDING' && alive(d);
const inTab = (d: ShopDeal, t: Tab) => t === 'todo' ? isPending(d) : t === 'live' ? ['COUNTERED', 'ACCEPTED'].includes(d.status) && alive(d) : !isPending(d) && !(['COUNTERED', 'ACCEPTED'].includes(d.status) && alive(d));

function left(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3600_000);
  return h >= 1 ? `${h} h` : `${Math.max(1, Math.ceil(ms / 60_000))} min`;
}
const off = (price: number, list: number) => Math.round((1 - price / list) * 100);

function status(d: ShopDeal): [string, string] {
  if (isPending(d)) return ['À répondre', 'yellow'];
  if (d.status === 'COUNTERED' && alive(d)) return ['Contre-proposition envoyée', 'accent'];
  if (d.status === 'ACCEPTED' && alive(d)) return ['Accepté · le client peut commander', 'green'];
  if (d.status === 'USED') return ['Commandé', 'green'];
  if (d.status === 'REJECTED') return ['Sans suite', 'gray'];
  return [d.agreedPrice != null ? 'Réservation terminée' : 'Sans réponse à temps', 'gray'];
}

/** Offres des clients : accepter, refuser ou proposer son prix, comme au marché */
export default function ShopDeals({ shop }: { shop: MyShop }) {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('todo');
  const [rows, setRows] = useState<ShopDeal[] | null>(null);
  const [counter, setCounter] = useState<ShopDeal | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, tick] = useState(0);
  const load = useCallback(() => api<ShopDeal[]>(`/deals/shop?shopId=${shop.id}`).then(setRows).catch(() => setRows((cur) => cur ?? [])), [shop.id]);
  useEffect(() => {
    setRows(null);
    if (shop.status !== 'APPROVED') { setRows([]); return; }
    load();
    // Le temps restant avance tout seul ; filet de sécurité lent pour la liste
    const t = window.setInterval(() => tick((n) => n + 1), 60_000);
    const r = window.setInterval(load, 5 * 60_000);
    return () => { window.clearInterval(t); window.clearInterval(r); };
  }, [load, shop.status]);
  useDealsRefresh(() => { if (shop.status === 'APPROVED') load(); }, (p) => !p.shopId || p.shopId === shop.id);

  const run = async (d: ShopDeal, action: 'accept' | 'decline' | 'counter', msg: string, body?: unknown) => {
    setBusy(d.id);
    try {
      await api(`/deals/shop/${d.id}/${action}`, { method: 'POST', body });
      toast(msg);
      setCounter(null);
      load();
      window.dispatchEvent(new Event('deals:changed'));
    } catch (e) {
      toast(errText(e));
      load();
    } finally {
      setBusy(null);
    }
  };

  const all = rows ?? [];
  const count = (t: Tab) => all.filter((d) => inTab(d, t)).length;
  const list = all.filter((d) => inTab(d, tab));
  const todo = count('todo');
  return (
    <>
      <PageHeader title="Offres" subtitle={todo ? `${todo} offre(s) attendent votre réponse` : 'Les clients proposent leur prix sur vos produits « Prix à débattre ». Répondez vite : le client est souvent prêt à commander.'} />
      <div className="toolbar">
        <Segmented<Tab> value={tab} onChange={setTab} options={[['todo', `À répondre (${todo})`], ['live', `En cours (${count('live')})`], ['done', `Historique (${count('done')})`]]} />
      </div>
      <Card>
        {!rows ? <Empty icon="tag">Chargement…</Empty> : list.length === 0 ? (
          <Empty icon="tag">{shop.status !== 'APPROVED' ? 'Les offres arrivent une fois la boutique en ligne.' : tab === 'todo' ? 'Aucune offre en attente. Activez « Accepte les offres » sur vos produits pour attirer les clients qui aiment marchander.' : 'Rien pour le moment'}</Empty>
        ) : (
          <div className="table-scroll">
            <table className="list">
              <thead><tr><th>Produit</th><th className="num">Qté</th><th className="num">Proposé</th><th className="num">Affiché</th><th>Statut</th><th /></tr></thead>
              <tbody>
                {list.map((d) => {
                  const [label, color] = status(d);
                  const l = alive(d) && ['PENDING', 'COUNTERED', 'ACCEPTED'].includes(d.status) ? left(d.expiresAt) : null;
                  return (
                    <tr key={d.id}>
                      <td>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          {d.photo ? <img src={`${photoUrl(d.photo)}?w=240`} alt="" style={{ width: 40, height: 40, borderRadius: 9, objectFit: 'cover' }} /> : <span style={{ width: 40, height: 40, borderRadius: 9, background: 'var(--fill)' }} />}
                          <div>
                            {d.productName}
                            <span className="sub">{[d.variantLabel, dateTime(d.createdAt)].filter(Boolean).join(' · ')}</span>
                            {d.note && <span className="sub">« {d.note} »</span>}
                          </div>
                        </div>
                      </td>
                      <td className="num">{d.qty}</td>
                      <td className="num">
                        <strong>{formatMoney(d.price)}</strong>
                        <span className="sub">−{off(d.price, d.listPrice)} % · total {formatMoney(d.price * d.qty)}</span>
                        {d.counterPrice != null && <span className="sub">votre prix : {formatMoney(d.counterPrice)}</span>}
                        {d.agreedPrice != null && <span className="sub">convenu : {formatMoney(d.agreedPrice)}</span>}
                      </td>
                      <td className="num">{formatMoney(d.listPrice)}</td>
                      <td><Badge color={color}>{label}</Badge>{l && <span className="sub">{d.status === 'PENDING' ? `encore ${l} pour répondre` : d.status === 'COUNTERED' ? `le client a ${l} pour répondre` : `réservé encore ${l}`}</span>}</td>
                      <td>
                        {isPending(d) && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button className="btn" disabled={busy === d.id} onClick={() => run(d, 'accept', 'Marché conclu ! Le client est prévenu.')}>Accepter</button>
                            <button className="btn secondary" disabled={busy === d.id || d.listPrice - d.price < 2} onClick={() => setCounter(d)}>Contre-proposer</button>
                            <button className="btn secondary" disabled={busy === d.id} onClick={() => run(d, 'decline', 'C’est noté. Le client garde la possibilité de refaire une offre.')}>Refuser</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {counter && <CounterModal d={counter} busy={busy === counter.id} onClose={() => setCounter(null)} onSend={(price) => run(counter, 'counter', 'Votre prix est envoyé au client', { price })} />}
    </>
  );
}

function CounterModal({ d, busy, onClose, onSend }: { d: ShopDeal; busy: boolean; onClose: () => void; onSend: (price: number) => void }) {
  const min = d.price + 1;
  const max = d.listPrice - 1;
  const middle = Math.min(max, Math.max(min, Math.round((d.price + d.listPrice) / 2 / 50) * 50));
  const [value, setValue] = useState(String(middle));
  const n = parseInt(value.replace(/\D/g, ''), 10) || 0;
  const ok = n >= min && n <= max;
  return (
    <Modal title="Votre prix" subtitle={`${d.qty} × ${d.productName}${d.variantLabel ? ` (${d.variantLabel})` : ''} : le client propose ${formatMoney(d.price)}, votre prix affiché est ${formatMoney(d.listPrice)}.`} onClose={onClose}
      footer={<><button className="btn secondary" onClick={onClose}>Retour</button><button className="btn" disabled={!ok || busy} onClick={() => onSend(n)}>Envoyer mon prix</button></>}>
      <Field label="Prix à l’unité (F)" hint={`Entre ${formatMoney(min)} et ${formatMoney(max)}. Le client a 24 h pour accepter.`}>
        <input autoFocus inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} />
      </Field>
      {middle !== n && <button type="button" className="btn secondary" onClick={() => setValue(String(middle))}>Couper la poire en deux · {formatMoney(middle)}</button>}
      {ok && <p className="muted" style={{ margin: 0 }}>Total pour le client : {formatMoney(n * d.qty)}.</p>}
    </Modal>
  );
}
