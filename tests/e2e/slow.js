/**
 * Margen para lo que avanza con la animación. El motor limita cada fotograma a 0,1 s, así que en un servidor sin GPU
 * (menos de dos fotogramas por segundo) la simulación va más lenta que el reloj. Es un máximo: la prueba sigue en cuanto se cumple la condición.
 */
export const SLOW = 180_000;
