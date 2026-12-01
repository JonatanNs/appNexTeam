import { generateEmail } from './generate-email';

describe('generateEmail', () => {
  // mêmes cas que UserServiceTest.createUser_emailNormalized côté back
  it.each([
    ['Émilie', 'Le Gall', 'emilie.le-gall@nexteam.com'],
    ['jean-PIERRE', "d'Arcy", 'jean-pierre.darcy@nexteam.com'],
    ['  Zoë ', 'Müller', 'zoe.muller@nexteam.com'],
    ['Chloé', 'O’Neil', 'chloe.oneil@nexteam.com'],
    ['Pierre', 'Feuille', 'pierre.feuille@nexteam.com'],
    ['Jean  -  Luc', 'Cœur', 'jean-luc.coeur@nexteam.com'],
  ])('%s %s → %s', (firstname, lastname, expected) => {
    expect(generateEmail(firstname, lastname)).toBe(expected);
  });

  it('renvoie une chaîne vide tant que le prénom ou le nom manque', () => {
    expect(generateEmail('Jean', '')).toBe('');
    expect(generateEmail(null, 'Dupont')).toBe('');
    expect(generateEmail('   ', 'Dupont')).toBe('');
  });
});
