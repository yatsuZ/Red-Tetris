/** Plus grand entier 32 bits non signé : 2³² − 1 */
export const UINT32_MAX = 2 ** 32 - 1;

/**
 * Constante de mulberry32, ajoutée à l'entrée avant le mélange de bits.
 * Impaire : en l'ajoutant en boucle (modulo 2³²) on passe par les 2³² valeurs.
 * Bits bien répartis : l'ajouter modifie beaucoup de bits d'un coup.
 * Valeur en décimal : 1 831 565 813
 */
// Prettier force les hexadécimaux en minuscules, on garde les majuscules
// prettier-ignore
export const HASH_INCREMENT = 0x6D2B79F5;
