// EJEMPLO RESUELTO · Pila (LIFO: el último en entrar es el primero en salir).
//
// Está hecha con nodos enlazados, no con un arreglo: cada `push` crea un nodo nuevo
// en memoria (asignación dinámica) y cada `pop` lo suelta para que el recolector de
// basura lo libere. Es el equivalente en JavaScript de malloc/free en C (Unidad 5).
//
// Se usa como modelo para las estructuras de la épica E3 y también en el editor
// para el historial de rehacer (H3.2).

type StackNode<T> = {
  value: T;
  next: StackNode<T> | null;
};

export class Stack<T> {
  #top: StackNode<T> | null = null;
  #size = 0;

  /** Agrega un elemento arriba. O(1). */
  push(value: T): void {
    this.#top = { value, next: this.#top };
    this.#size++;
  }

  /** Quita y devuelve el elemento de arriba, o undefined si está vacía. O(1). */
  pop(): T | undefined {
    if (this.#top === null) return undefined;
    const { value, next } = this.#top;
    this.#top = next;
    this.#size--;
    return value;
  }

  /** Mira el elemento de arriba sin quitarlo. O(1). */
  peek(): T | undefined {
    return this.#top?.value;
  }

  get size(): number {
    return this.#size;
  }

  isEmpty(): boolean {
    return this.#size === 0;
  }

  /** Vacía la pila. */
  clear(): void {
    this.#top = null;
    this.#size = 0;
  }

  /** Devuelve los valores del tope a la base (sin modificar la pila). */
  toArray(): T[] {
    const values: T[] = [];
    let current = this.#top;
    while (current !== null) {
      values.push(current.value);
      current = current.next;
    }
    return values;
  }
}
