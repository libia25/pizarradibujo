import { describe, expect, it } from 'vitest';
import { bubbleSort, mergeSort, quickSort } from '../../src/shared/algorithms/sort.ts';
import { binarySearch } from '../../src/shared/algorithms/search.ts';

const byNumber = (a: number, b: number) => a - b;

describe('bubbleSort (ejemplo resuelto)', () => {
  it('ordena números de menor a mayor', () => {
    expect(bubbleSort([5, 3, 8, 1, 9, 2], byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
  });

  it('no modifica el arreglo original', () => {
    const original = [3, 1, 2];
    bubbleSort(original, byNumber);
    expect(original).toEqual([3, 1, 2]);
  });

  it('maneja arreglos vacíos, de un elemento y con repetidos', () => {
    expect(bubbleSort([], byNumber)).toEqual([]);
    expect(bubbleSort([7], byNumber)).toEqual([7]);
    expect(bubbleSort([2, 1, 2, 1], byNumber)).toEqual([1, 1, 2, 2]);
  });

  it('ordena objetos por cualquier criterio', () => {
    const people = [
      { name: 'Ana', age: 30 },
      { name: 'Luis', age: 21 },
    ];
    expect(bubbleSort(people, (a, b) => a.age - b.age).map((p) => p.name)).toEqual(['Luis', 'Ana']);
  });
});

describe('mergeSort (H4.1)', () => {
  it('ordena números de menor a mayor', () => {
    expect(mergeSort([5, 3, 8, 1, 9, 2], byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
  });

  it('es estable: los elementos iguales conservan su orden original', () => {
    const items = [
      { name: 'Ana', grade: 80 },
      { name: 'Luis', grade: 90 },
      { name: 'Mia', grade: 80 },
      { name: 'Leo', grade: 90 },
    ];
    const sorted = mergeSort(items, (a, b) => a.grade - b.grade);
    expect(sorted.map((p) => p.name)).toEqual(['Ana', 'Mia', 'Luis', 'Leo']);
  });

  it('da el mismo resultado que Array.prototype.sort con 10.000 números al azar', () => {
    const data = Array.from({ length: 10_000 }, () => Math.floor(Math.random() * 100_000));
    const expected = [...data].sort(byNumber);
    expect(mergeSort(data, byNumber)).toEqual(expected);
  });
});

describe('quickSort (H4.1)', () => {
  it('ordena números de menor a mayor', () => {
    expect(quickSort([5, 3, 8, 1, 9, 2], byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
  });

  it('no se degrada con un arreglo ya ordenado de 10.000 elementos', () => {
    const data = Array.from({ length: 10_000 }, (_, i) => i);
    const start = performance.now();
    const sorted = quickSort(data, byNumber);
    const elapsed = performance.now() - start;
    expect(sorted[0]).toBe(0);
    expect(sorted[sorted.length - 1]).toBe(9_999);
    // Con pivote medio no debe explotar en un arreglo ordenado.
    expect(elapsed).toBeLessThan(2000);
  });
});

describe('binarySearch (H4.2)', () => {
  it('encuentra el índice de un elemento existente', () => {
    const data = [1, 3, 5, 7, 9, 11, 13];
    expect(binarySearch(data, 7, byNumber)).toBe(3);
    expect(binarySearch(data, 1, byNumber)).toBe(0);
    expect(binarySearch(data, 13, byNumber)).toBe(6);
  });

  it('devuelve -1 si el elemento no está', () => {
    const data = [1, 3, 5, 7, 9];
    expect(binarySearch(data, 4, byNumber)).toBe(-1);
    expect(binarySearch(data, 0, byNumber)).toBe(-1);
    expect(binarySearch(data, 10, byNumber)).toBe(-1);
    expect(binarySearch([], 1, byNumber)).toBe(-1);
  });
});
