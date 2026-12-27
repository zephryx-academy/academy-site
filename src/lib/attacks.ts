import { ATTACK_CATEGORIES, SCENES, type AttackCategory, type AttackInfo, type Scene } from './scenes';
import { getAllGuides } from './guides';
import { PRIMERS, type Primer } from './primers';

/**
 * The /attacks/ library is generated from the scene registry, never written by
 * hand: an attack appears here only if it has a scene, and a scene only exists
 * with a `verified` lab-capture record (enforced in scenes.ts). There is no way
 * to add a placeholder entry.
 */

export type Attack = {
  slug: string;
  scene: Scene;
  info: AttackInfo;
  /** Beginner background for this attack, if one has been written. */
  primer?: Primer;
  /** Resolved from the linked guide, if any. */
  guide?: { slug: string; title: string; chapter: string; href: string };
};

let cache: Attack[] | null = null;

function build(): Attack[] {
  const guides = getAllGuides();
  const out: Attack[] = [];
  for (const scene of Object.values(SCENES)) {
    const info = scene.attack;
    if (!info) continue;
    let guide: Attack['guide'];
    if (info.guide) {
      const g = guides.find((x) => x.slug === info.guide!.slug);
      if (!g) throw new Error(`attack "${scene.id}": guide "${info.guide.slug}" does not exist.`);
      const c = g.chapters.find((x) => x.slug === info.guide!.chapter);
      if (!c) throw new Error(`attack "${scene.id}": guide "${g.slug}" has no chapter "${info.guide.chapter}".`);
      const part = info.guide.part;
      if (part && !c.parts.some((p) => p.id === part)) {
        throw new Error(`attack "${scene.id}": chapter "${c.slug}" has no part "${part}".`);
      }
      guide = { slug: g.slug, title: g.title, chapter: c.title, href: `/guides/${g.slug}/${c.slug}/${part ? `#${part}` : ''}` };
    }
    out.push({ slug: scene.id, scene, info, guide, primer: PRIMERS[scene.id] });
  }
  for (const id of Object.keys(PRIMERS)) {
    if (!out.some((a) => a.slug === id)) throw new Error(`primer "${id}" has no attack with that id.`);
  }
  const order = (c: AttackCategory) => ATTACK_CATEGORIES.indexOf(c);
  return out.sort((a, b) => order(a.info.category) - order(b.info.category) || a.info.name.localeCompare(b.info.name));
}

export function getAllAttacks(): Attack[] {
  return (cache ??= build());
}

export function getAttack(slug: string): Attack | undefined {
  return getAllAttacks().find((a) => a.slug === slug);
}
