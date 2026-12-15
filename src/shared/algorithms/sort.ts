// Algoritmos de ordenamiento (Unidad 2 · épica E4).
// Todos reciben una función de comparación, igual que Array.prototype.sort:
//   compare(a, b) < 0  → a va antes que b
//   compare(a, b) > 0  → b va antes que a
//   compare(a, b) = 0  → da igual
// Y todos devuelven un arreglo NUEVO: no modifican el original.

export type Compare<T> = (a: T, b: T) => number;

/**
 * EJEMPLO RESUELTO · Burbuja. O(n²). Sirve como línea base en el benchmark (H4.3).
 * Recorre el arreglo intercambiando vecinos desordenados; si en una pasada no hubo
 * intercambios, ya está ordenado y se detiene antes.
 */
export function bubbleSort<T>(items: readonly T[], compare: Compare<T>): T[] {
  const result = [...items];
  for (let end = result.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (compare(result[i] as T, result[i + 1] as T) > 0) {
        [result[i], result[i + 1]] = [result[i + 1] as T, result[i] as T];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return result;
}

/** Historia H4.1 · Mergesort. O(n log n) y estable. */
export function mergeSort<T>(items: readonly T[], compare: Compare<T>): T[] {
  // Caso base: un arreglo de 0 o 1 elemento ya está ordenado.
  if (items.length <= 1) return [...items];

  const mid = Math.floor(items.length / 2);
  const left = mergeSort(items.slice(0, mid), compare);
  const right = mergeSort(items.slice(mid), compare);

  // Mezcla (merge): combina dos mitades ordenadas en una sola ordenada.
  const merged: T[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    const a = left[i] as T;
    const b = right[j] as T;
    // <= mantiene la estabilidad: si son iguales, sale primero el de la izquierda.
    if (compare(a, b) <= 0) {
      merged.push(a);
      i++;
    } else {
      merged.push(b);
      j++;
    }
  }
  // Agrega lo que sobró (solo una de las dos mitades todavía tiene elementos).
  while (i < left.length) merged.push(left[i++] as T);
  while (j < right.length) merged.push(right[j++] as T);
  return merged;
}

/** Historia H4.1 · Quicksort. O(n log n) en promedio. */
export function quickSort<T>(items: readonly T[], compare: Compare<T>): T[] {
  // Trabajamos sobre una copia para no modificar el original.
  const result = [...items];

  function swap(a: number, b: number): void {
    const tmp = result[a] as T;
    result[a] = result[b] as T;
    result[b] = tmp;
  }

  function partition(lo: number, hi: number): number {
    // Pivote: elijo el del medio para evitar el peor caso en arreglos ya ordenados.
    const pivotIndex = Math.floor((lo + hi) / 2);
    const pivot = result[pivotIndex] as T;
    // Muevo el pivote al final temporalmente.
    swap(pivotIndex, hi);
    let store = lo;
    for (let i = lo; i < hi; i++) {
      if (compare(result[i] as T, pivot) < 0) {
        swap(i, store);
        store++;
      }
    }
    // Pongo el pivote en su posición final.
    swap(store, hi);
    return store;
  }

  function sort(lo: number, hi: number): void {
    if (lo >= hi) return;
    const p = partition(lo, hi);
    sort(lo, p - 1);
    sort(p + 1, hi);
  }

  sort(0, result.length - 1);
  return result;
}
