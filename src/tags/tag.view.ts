// Pantalla de la funcionalidad "etiquetas": selector de etiquetas de una pizarra.
import type { Tag } from './tag.model.ts';

export function renderTagPicker(
  container: HTMLElement,
  tags: Tag[],
  selectedIds: number[] = [],
): void {
  container.replaceChildren();
  if (tags.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted small';
    empty.textContent = 'Todavía no hay etiquetas. Crea una abajo.';
    container.append(empty);
    return;
  }

  const selected = new Set(selectedIds);
  tags.forEach((tag) => {
    const label = document.createElement('label');
    label.className = 'tag-chip';
    label.style.setProperty('--tag-color', tag.color);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = String(tag.id);
    checkbox.checked = selected.has(tag.id);
    checkbox.dataset.tagId = String(tag.id);

    const text = document.createElement('span');
    text.textContent = tag.name;

    label.append(checkbox, text);
    container.append(label);
  });
}

export function readSelectedTagIds(container: HTMLElement): number[] {
  return [...container.querySelectorAll<HTMLInputElement>('input[data-tag-id]:checked')].map((input) =>
    Number(input.dataset.tagId),
  );
}
