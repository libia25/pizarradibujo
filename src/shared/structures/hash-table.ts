// Historia H3.4 - Tabla hash con manejo de colisiones (encadenamiento).
// No uso Map ni objetos como diccionario por dentro: la estructura es mia.
// Idea: convierto la clave a un numero (hash), lo llevo a un indice del arreglo de cubetas,
// y en esa cubeta guardo una lista de pares [clave, valor]. Si dos claves caen en la misma
// cubeta (colision), conviven en la misma lista y las distingo comparando la clave.

type Entry<V> = { key: string; value: V };

export class HashTable<V> {
  // Arreglo de cubetas. Cada cubeta es una lista (arreglo) de entradas.
  #buckets: Array<Entry<V>[]>;
  #size = 0;
  // Factor de carga maximo antes de hacer rehash.
  #maxLoad = 0.75;

  constructor(initialCapacity = 64) {
    const capacity = Math.max(4, Math.floor(initialCapacity));
    this.#buckets = Array.from({ length: capacity }, () => []);
  }

  /**
   * Funcion hash: convierte un texto en un indice valido de la tabla.
   * Uso el algoritmo djb2 (multiplica por 33 y suma el codigo del caracter)
   * y luego aplico modulo para caer dentro del arreglo.
   */
  #hash(key: string): number {
    let hash = 5381;
    for (let i = 0; i < key.length; i++) {
      // hash * 33 + codigo del caracter (|0 fuerza entero de 32 bits)
      hash = ((hash << 5) + hash + key.charCodeAt(i)) | 0;
    }
    // Modulo positivo para obtener un indice entre 0 y buckets.length-1.
    return Math.abs(hash) % this.#buckets.length;
  }

  /** Guarda o reemplaza el valor de una clave. O(1) promedio. */
  set(key: string, value: V): void {
    // Si al insertar vamos a pasar el factor de carga, agrandamos primero.
    if ((this.#size + 1) / this.#buckets.length > this.#maxLoad) {
      this.#rehash(this.#buckets.length * 2);
    }

    const bucket = this.#buckets[this.#hash(key)] as Entry<V>[];
    // Si la clave ya existe, actualizo su valor (no duplico).
    for (const entry of bucket) {
      if (entry.key === key) {
        entry.value = value;
        return;
      }
    }
    // Clave nueva: la agrego a la cubeta (encadenamiento).
    bucket.push({ key, value });
    this.#size++;
  }

  /** Devuelve el valor asociado a la clave, o undefined si no existe. O(1) promedio. */
  get(key: string): V | undefined {
    const bucket = this.#buckets[this.#hash(key)] as Entry<V>[];
    for (const entry of bucket) {
      if (entry.key === key) return entry.value;
    }
    return undefined;
  }

  /** Indica si la clave existe. O(1) promedio. */
  has(key: string): boolean {
    const bucket = this.#buckets[this.#hash(key)] as Entry<V>[];
    for (const entry of bucket) {
      if (entry.key === key) return true;
    }
    return false;
  }

  /** Elimina una clave. Devuelve true si existia. O(1) promedio. */
  delete(key: string): boolean {
    const bucket = this.#buckets[this.#hash(key)] as Entry<V>[];
    for (let i = 0; i < bucket.length; i++) {
      if ((bucket[i] as Entry<V>).key === key) {
        bucket.splice(i, 1); // quita la entrada de la cubeta
        this.#size--;
        return true;
      }
    }
    return false;
  }

  get size(): number {
    return this.#size;
  }

  /** Cantidad de cubetas (util para pruebas/medicion). */
  get capacity(): number {
    return this.#buckets.length;
  }

  /**
   * Rehash: crea un arreglo mas grande y reubica TODAS las entradas.
   * Es necesario porque el indice depende de buckets.length (por el modulo).
   */
  #rehash(newCapacity: number): void {
    const oldBuckets = this.#buckets;
    this.#buckets = Array.from({ length: newCapacity }, () => []);
    this.#size = 0;
    for (const bucket of oldBuckets) {
      for (const entry of bucket) {
        // Reinsertamos calculando el nuevo indice.
        const newBucket = this.#buckets[this.#hash(entry.key)] as Entry<V>[];
        newBucket.push(entry);
        this.#size++;
      }
    }
  }
}
