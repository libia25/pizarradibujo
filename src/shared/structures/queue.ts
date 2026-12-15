// Historia H3.3 - Cola FIFO (primero en entrar, primero en salir).
// La implemente a mano con nodos enlazados y dos punteros: head (frente) y tail (final).
// enqueue pone al final y dequeue saca del frente. Ambas son O(1) porque no hay que
// recorrer ni mover elementos (a diferencia de Array.shift(), que si recorre).

type QueueNode<T> = {
  value: T;
  next: QueueNode<T> | null;
};

export class Queue<T> {
  #head: QueueNode<T> | null = null; // siguiente en salir
  #tail: QueueNode<T> | null = null; // ultimo que entro
  #size = 0;

  /** Entra al final de la cola. O(1). */
  enqueue(value: T): void {
    const node: QueueNode<T> = { value, next: null };
    if (this.#tail === null) {
      // Cola vacia: el nuevo nodo es frente y final.
      this.#head = node;
      this.#tail = node;
    } else {
      // El que era ultimo ahora apunta al nuevo, y tail avanza.
      this.#tail.next = node;
      this.#tail = node;
    }
    this.#size++;
  }

  /** Saca y devuelve el primero. O(1). Si esta vacia, undefined. */
  dequeue(): T | undefined {
    if (this.#head === null) return undefined;
    const node = this.#head;
    this.#head = node.next;
    // Si se vacio, tail tambien debe quedar en null.
    if (this.#head === null) this.#tail = null;
    node.next = null; // soltar referencia
    this.#size--;
    return node.value;
  }

  /** Mira el primero sin sacarlo. O(1). */
  peek(): T | undefined {
    return this.#head?.value;
  }

  get size(): number {
    return this.#size;
  }

  isEmpty(): boolean {
    return this.#size === 0;
  }

  /** Vacia la cola. */
  clear(): void {
    this.#head = null;
    this.#tail = null;
    this.#size = 0;
  }

  /** Devuelve los valores en orden FIFO (sin modificar la cola). */
  toArray(): T[] {
    const values: T[] = [];
    let current = this.#head;
    while (current !== null) {
      values.push(current.value);
      current = current.next;
    }
    return values;
  }
}
