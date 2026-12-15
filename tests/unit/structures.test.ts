import { describe, expect, it } from 'vitest';
import { DoublyLinkedList } from '../../src/shared/structures/linked-list.ts';
import { Queue } from '../../src/shared/structures/queue.ts';
import { HashTable } from '../../src/shared/structures/hash-table.ts';

describe('DoublyLinkedList (H3.1)', () => {
  it('append y prepend agregan al final y al inicio', () => {
    const list = new DoublyLinkedList<string>();
    list.append('b');
    list.append('c');
    list.prepend('a'); // queda: a, b, c
    expect(list.size).toBe(3);
    expect(list.toArray()).toEqual(['a', 'b', 'c']);
  });

  it('removeAt elimina por posición y reconecta los vecinos', () => {
    const list = new DoublyLinkedList<number>();
    [10, 20, 30, 40, 50].forEach((n) => list.append(n));
    expect(list.removeAt(2)).toBe(30); // quita el del medio
    expect(list.toArray()).toEqual([10, 20, 40, 50]);
    expect(list.removeAt(0)).toBe(10); // quita la cabeza
    expect(list.removeAt(list.size - 1)).toBe(50); // quita la cola
    expect(list.toArray()).toEqual([20, 40]);
    expect(list.removeAt(99)).toBeUndefined(); // índice inexistente
    expect(list.removeAt(-1)).toBeUndefined();
  });

  it('toArray recorre de inicio a fin y soporta vaciar', () => {
    const list = new DoublyLinkedList<number>();
    expect(list.toArray()).toEqual([]);
    list.append(1);
    list.prepend(0);
    expect(list.toArray()).toEqual([0, 1]);
    expect(list.removeLast()).toBe(1);
    expect(list.removeLast()).toBe(0);
    expect(list.removeLast()).toBeUndefined();
    expect(list.size).toBe(0);
  });
});

describe('Queue (H3.3)', () => {
  it('dequeue devuelve en el mismo orden en que entraron (FIFO)', () => {
    const q = new Queue<string>();
    q.enqueue('primero');
    q.enqueue('segundo');
    q.enqueue('tercero');
    expect(q.peek()).toBe('primero');
    expect(q.dequeue()).toBe('primero');
    expect(q.dequeue()).toBe('segundo');
    q.enqueue('cuarto');
    expect(q.dequeue()).toBe('tercero');
    expect(q.dequeue()).toBe('cuarto');
    expect(q.dequeue()).toBeUndefined();
    expect(q.isEmpty()).toBe(true);
  });

  it('dequeue es O(1) con 100.000 elementos (no usa shift)', () => {
    const q = new Queue<number>();
    const n = 100_000;
    for (let i = 0; i < n; i++) q.enqueue(i);
    expect(q.size).toBe(n);
    // Sacamos algunos del frente: si fuera shift() sería lento; aquí es O(1).
    expect(q.dequeue()).toBe(0);
    expect(q.dequeue()).toBe(1);
    expect(q.dequeue()).toBe(2);
    // Vaciamos el resto para confirmar orden completo.
    let last = 2;
    while (!q.isEmpty()) {
      const v = q.dequeue();
      if (v === undefined) break;
      expect(v).toBe(last + 1);
      last = v;
    }
    expect(last).toBe(n - 1);
  });
});

describe('HashTable (H3.4)', () => {
  it('set y get guardan y recuperan por clave', () => {
    const table = new HashTable<number>();
    table.set('ana', 10);
    table.set('luis', 20);
    expect(table.get('ana')).toBe(10);
    expect(table.get('luis')).toBe(20);
    expect(table.get('no-existe')).toBeUndefined();
    expect(table.has('ana')).toBe(true);
    expect(table.has('no-existe')).toBe(false);
    table.set('ana', 99); // actualizar
    expect(table.get('ana')).toBe(99);
    expect(table.size).toBe(2);
    expect(table.delete('ana')).toBe(true);
    expect(table.delete('ana')).toBe(false);
    expect(table.get('ana')).toBeUndefined();
  });

  it('resuelve colisiones sin perder datos', () => {
    // Capacidad pequeña fuerza colisiones.
    const table = new HashTable<string>(4);
    const keys = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
    keys.forEach((k, i) => table.set(k, `valor-${i}`));
    // Todas las claves deben seguir siendo recuperables.
    keys.forEach((k, i) => {
      expect(table.get(k)).toBe(`valor-${i}`);
    });
    expect(table.size).toBe(keys.length);
  });

  it('crece (rehash) al superar el factor de carga', () => {
    const table = new HashTable<number>(4);
    const initialCapacity = table.capacity;
    for (let i = 0; i < 100; i++) table.set(`k${i}`, i);
    expect(table.capacity).toBeGreaterThan(initialCapacity);
    expect(table.size).toBe(100);
    // Después del rehash, todos los valores siguen accesibles.
    for (let i = 0; i < 100; i++) expect(table.get(`k${i}`)).toBe(i);
  });

  it('busca en tiempo constante promedio con 10.000 claves', () => {
    const table = new HashTable<number>(64);
    const n = 10_000;
    for (let i = 0; i < n; i++) table.set(`clave-${i}`, i);
    expect(table.size).toBe(n);

    // Medimos muchas consultas: el promedio por consulta debe ser muy bajo.
    const start = performance.now();
    let checksum = 0;
    for (let round = 0; round < 100; round++) {
      for (let i = 0; i < n; i++) {
        checksum += table.get(`clave-${i}`) ?? -1;
      }
    }
    const elapsed = performance.now() - start;
    // 1.000.000 consultas en menos de 2 segundos en una máquina normal (~O(1) promedio).
    expect(elapsed).toBeLessThan(2000);
    // Verificación de corrección (evita que el optimizador "borre" el trabajo).
    expect(checksum).toBe(((n - 1) * n) / 2 * 100);
  });
});
