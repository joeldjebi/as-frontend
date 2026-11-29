/**
 * Photos réelles d'Adjamé (Wikimedia Commons, licences libres) — auteurs et licences dans credits.json,
 * affichés sur la page « Crédits photos » (#/credits), comme les licences CC BY / CC BY-SA l'exigent.
 */
import adjameMarket from './adjame-market.jpg';
import adjamemarche1 from './adjamemarche1.jpg';
import blackMarket from './black-market.jpg';
import epicesGouro from './epices-gouro.jpg';
import etaleVendeuse from './etale-vendeuse.jpg';
import forum011 from './forum-011.jpg';
import forum19 from './forum-19.jpg';
import gouro from './gouro.jpg';
import marcheAdjame from './marche-adjame.jpg';
import credits from './credits.json';

export const PHOTOS = { adjameMarket, adjamemarche1, blackMarket, epicesGouro, etaleVendeuse, forum011, forum19, gouro, marcheAdjame };

/** Héros : la foule et les allées du marché */
export const HERO_PHOTOS = [marcheAdjame, adjamemarche1, blackMarket, forum19, adjameMarket, gouro];

/** Bande « Le marché en vrai » : lieux et étals */
export const STRIP = [
  { src: blackMarket, label: 'Black Market', href: '#/marche/Black%20Market%20(Roxy)' },
  { src: forum19, label: 'Forum des marchés', href: `#/marche/${encodeURIComponent('Forum des marchés')}` },
  { src: gouro, label: 'Marché Gouro', href: `#/marche/${encodeURIComponent('Marché Gouro')}` },
  { src: epicesGouro, label: 'Les étals', href: '#/rayons' },
  { src: etaleVendeuse, label: 'Au plus près des vendeurs', href: '#/boutiques' },
];

/** Photo d'en-tête d'un marché (à défaut, une allée d'Adjamé) */
export const marketPhoto = (name: string) =>
  ({ 'Black Market (Roxy)': blackMarket, 'Forum des marchés': forum011, 'Marché Gouro': gouro } as Record<string, string>)[name] ?? marcheAdjame;

export const PHOTO_CREDITS = credits as { file: string; title: string; author: string; license: string; source: string }[];
