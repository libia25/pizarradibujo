// Pantalla de la funcionalidad "usuarios": llena el selector de dueño de una pizarra.
import type { User } from './user.model.ts';

export function renderUserOptions(select: HTMLSelectElement, users: User[]): void {
  select.replaceChildren();
  if (users.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'No hay usuarios: ejecuta npm run seed';
    select.append(option);
    select.disabled = true;
    return;
  }

  select.disabled = false;
  users.forEach((user) => {
    const option = document.createElement('option');
    option.value = String(user.id);
    option.textContent = `${user.name} · ${user.email}`;
    select.append(option);
  });
}
