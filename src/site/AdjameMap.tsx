import L from 'leaflet';
import { useEffect, useRef } from 'react';

/**
 * Vraie carte d'Adjamé (OpenStreetMap) : les marchés à leur position réelle et chaque boutique à son emplacement.
 * Positions des marchés relevées sur OpenStreetMap (≈ : centre du quartier, à confirmer sur place).
 */
export const MARKET_SPOTS: Record<string, { lat: number; lng: number; approx?: boolean }> = {
  'Forum des marchés': { lat: 5.34522, lng: -4.02665 },
  'Marché Gouro': { lat: 5.34901, lng: -4.02307 },
  'Black Market (Roxy)': { lat: 5.35424, lng: -4.02477 },
  'Adjamé Mosquée': { lat: 5.35347, lng: -4.02649 },
  '220 Logements': { lat: 5.35162, lng: -4.01777 },
  Williamsville: { lat: 5.36866, lng: -4.02383 },
  'Marché de Bracodi': { lat: 5.3616, lng: -4.02522, approx: true },
  'Marché Liberté': { lat: 5.354, lng: -4.01651, approx: true },
  'Gare routière (Adjamé Nord)': { lat: 5.3534, lng: -4.01409, approx: true },
};

export interface MapShop { id: string; name: string; slug: string; lat: number; lng: number; market: string | null; isOpen: boolean }

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export default function AdjameMap({ markets, shops }: { markets: { name: string; shops: number }[]; shops: MapShop[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    const touch = matchMedia('(pointer: coarse)').matches;
    const m = L.map(el.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false, // la page continue de défiler ; zoom avec les boutons ou en pinçant
      dragging: !touch, // sur téléphone : un doigt fait défiler la page, deux doigts déplacent la carte
      touchZoom: true,
    }).setView([5.3555, -4.0225], 15);
    // Carte toujours claire (OpenStreetMap) : rues et repères lisibles, sans clé d'accès, même en mode sombre
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngExpression[] = [];
    // Boutiques : un point par boutique (vert ouverte, gris fermée)
    for (const s of shops) {
      pts.push([s.lat, s.lng]);
      L.circleMarker([s.lat, s.lng], { radius: 6, weight: 2, color: '#fff', fillColor: s.isOpen ? '#0B6B4F' : '#8A8A8E', fillOpacity: 1 })
        .bindPopup(`<b>${esc(s.name)}</b><br><span style="color:#8A8A8E">${s.isOpen ? 'Ouverte' : 'Fermée'}${s.market ? ` · ${esc(s.market)}` : ''}</span><br><a href="#/boutique/${encodeURIComponent(s.slug)}">Voir la boutique</a>`)
        .addTo(g);
    }
    // Marchés : étiquette avec le nombre de boutiques, point qui pulse quand il y a des boutiques
    for (const [name, p] of Object.entries(MARKET_SPOTS)) {
      const n = markets.find((x) => x.name === name)?.shops ?? 0;
      const label = name.replace(' (Adjamé Nord)', '');
      const icon = L.divIcon({
        className: 'am-market',
        // Étiquette en clair pour les marchés animés ; les autres, un point discret (nom au survol)
        html: n
          ? `<a href="#/marche/${encodeURIComponent(name)}" class="am-pin busy"><span class="am-dot"></span><span class="am-label"><b>${esc(label)}</b><small>${n} boutique${n > 1 ? 's' : ''}</small></span></a>`
          : `<a href="#/marche/${encodeURIComponent(name)}" class="am-pin" title="${esc(label)} · bientôt"><span class="am-dot"></span><span class="am-label am-hover"><b>${esc(label)}</b><small>Bientôt</small></span></a>`,
        iconSize: [0, 0],
      });
      L.marker([p.lat, p.lng], { icon, keyboard: false }).addTo(g);
      if (n) pts.push([p.lat, p.lng]);
    }
    if (pts.length > 1) m.fitBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 16 });
  }, [markets, shops]);

  return <div ref={el} className="am-map" aria-label="Carte d’Adjamé : marchés et boutiques" />;
}
