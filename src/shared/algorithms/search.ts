// Historia H4.2 · Búsqueda binaria.
// Requisito: el arreglo debe estar ORDENADO con la misma función de comparación.
// Devuelve el índice del elemento o -1 si no está. O(log n): en cada paso descarta la mitad.
import type { Compare } from './sort.ts';

export function binarySearch<T>(sorted: readonly T[], target: T, compare: Compare<T>): number {
  let lo = 0;
  let hi = sorted.length - 1;

  while (lo <= hi) {
    // Índice del medio (entero).
    const mid = Math.floor((lo + hi) / 2);
    const value = sorted[mid] as T;
    const cmp = compare(value, target);

    if (cmp === 0) return mid; // encontrado
    if (cmp < 0) {
      // El valor del medio es menor que el objetivo: buscar en la mitad derecha.
      lo = mid + 1;
    } else {
      // Es mayor: buscar en la mitad izquierda.
      hi = mid - 1;
    }
  }

  return -1; // no está
}
