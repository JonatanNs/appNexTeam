const EMAIL_DOMAIN = '@nexteam.com';

/**
 * Aperçu de l'email professionnel `prenom.nom@nexteam.com`.
 *
 * ⚠️ Doit rester identique à `UserService.generateEmail` côté back (c'est le back qui fait foi) :
 * minuscules, accents retirés (œ → oe, æ → ae, ß → ss), apostrophes supprimées,
 * espaces et tirets remplacés par un seul tiret, autres caractères supprimés.
 *
 * @example generateEmail('Émilie', 'Le Gall') // 'emilie.le-gall@nexteam.com'
 * @returns l'email, ou `''` si le prénom ou le nom ne donne aucun caractère exploitable.
 */
export function generateEmail(firstname: string | null, lastname: string | null): string {
  const first = toEmailPart(firstname);
  const last = toEmailPart(lastname);
  return first && last ? `${first}.${last}${EMAIL_DOMAIN}` : '';
}

function toEmailPart(value: string | null): string {
  if (!value) return '';

  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/['’]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '');
}
