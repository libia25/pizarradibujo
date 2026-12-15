// Historia H3.1 - Lista doblemente enlazada.
// La escribi a mano: cada nodo guarda su valor y dos referencias (prev/next).
// Eso permite recorrer en ambos sentidos y quitar un nodo reconectando a sus vecinos
// sin mover todo el arreglo. Aqui la uso como secuencia de trazos del editor.

type ListNode<T> = {
  value: T;
  prev: ListNode<T> | null;
  next: ListNode<T> | null;
};

export class DoublyLinkedList<T> {
  // "head" es el primer nodo y "tail" el ultimo. Tener ambos evita recorrer para insertar al final.
  #head: ListNode<T> | null = null;
  #tail: ListNode<T> | null = null;
  // Contador de elementos: permite saber size en O(1).
  #size = 0;

  /** Agrega al final. O(1) porque tail ya apunta al ultimo nodo. */
  append(value: T): void {
    const node: ListNode<T> = { value, prev: this.#tail, next: null };
    if (this.#tail === null) {
      // Lista vacia: el nuevo nodo es primero y ultimo a la vez.
      this.#head = node;
      this.#tail = node;
    } else {
      // Enlazamos el viejo ultimo con el nuevo y movemos tail.
      this.#tail.next = node;
      this.#tail = node;
    }
    this.#size++;
  }

  /** Agrega al inicio. O(1) por la misma idea, pero usando head. */
  prepend(value: T): void {
    const node: ListNode<T> = { value, prev: null, next: this.#head };
    if (this.#head === null) {
      this.#head = node;
      this.#tail = node;
    } else {
      this.#head.prev = node;
      this.#head = node;
    }
    this.#size++;
  }

  /**
   * Elimina el nodo en la posicion indicada (0 = primero).
   * Devuelve el valor eliminado, o undefined si el indice no existe.
   */
  removeAt(index: number): T | undefined {
    if (index < 0 || index >= this.#size) return undefined;

    // Elegimos desde que extremo recorrer para hacer menos pasos.
    let current: ListNode<T> | null;
    if (index < this.#size / 2) {
      current = this.#head;
      for (let i = 0; i < index; i++) current = current?.next ?? null;
    } else {
      current = this.#tail;
      for (let i = this.#size - 1; i > index; i--) current = current?.prev ?? null;
    }
    if (current === null) return undefined;

    // Reconectar vecinos: el anterior salta al siguiente y viceversa.
    if (current.prev) current.prev.next = current.next;
    else this.#head = current.next; // quitamos el primero

    if (current.next) current.next.prev = current.prev;
    else this.#tail = current.prev; // quitamos el ultimo

    // Ayuda a soltar referencias (el GC puede liberar este nodo).
    current.prev = null;
    current.next = null;
    this.#size--;
    return current.value;
  }

  /** Quita y devuelve el ultimo elemento. Util para deshacer. O(1). */
  removeLast(): T | undefined {
    if (this.#tail === null) return undefined;
    const node = this.#tail;
    this.#tail = node.prev;
    if (this.#tail) this.#tail.next = null;
    else this.#head = null;
    node.prev = null;
    node.next = null;
    this.#size--;
    return node.value;
  }

  /** Vacia la lista. */
  clear(): void {
    this.#head = null;
    this.#tail = null;
    this.#size = 0;
  }

  get size(): number {
    return this.#size;
  }

  /** Recorre de head a tail y devuelve un arreglo nuevo con los valores. */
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
