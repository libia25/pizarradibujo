// Pantalla de la funcionalidad "pizarras": lista, crea, edita y elimina pizarras.
// Es la pantalla principal de Lumina y compone las demás funcionalidades:
// usuarios (selector de dueño), etiquetas (selector), trazos (lienzo) y board_tags (relación).
import { syncBoardTags } from '../board_tags/board-tag.view.ts';
import { createStrokeEditor, type StrokeEditor } from '../strokes/stroke.view.ts';
import { tagApi } from '../tags/tag.api.ts';
import type { Tag } from '../tags/tag.model.ts';
import { readSelectedTagIds, renderTagPicker } from '../tags/tag.view.ts';
import { userApi } from '../users/user.api.ts';
import type { User } from '../users/user.model.ts';
import { renderUserOptions } from '../users/user.view.ts';
import { boardApi } from './board.api.ts';
import type { Board } from './board.model.ts';

const BACKGROUNDS = ['#FFFFFF', '#FFF7E6', '#F3F0FF', '#EAF7F2', '#101426'];

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`No existe el elemento #${id}`);
  return element as T;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'sin fecha';
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}


export function startBoardView(): void {
  const ownerFilter = byId<HTMLSelectElement>('owner-filter');
  const searchInput = byId<HTMLInputElement>('board-search');
  const grid = byId<HTMLUListElement>('board-grid');
  const status = byId<HTMLParagraphElement>('board-status');
  const emptyState = byId<HTMLDivElement>('empty-state');

  const form = byId<HTMLFormElement>('board-form');
  const newTitle = byId<HTMLInputElement>('new-board-title');
  const newOwner = byId<HTMLSelectElement>('new-board-owner');
  const newBackground = byId<HTMLSelectElement>('new-board-background');
  const newTags = byId<HTMLDivElement>('new-board-tags');
  const formError = byId<HTMLParagraphElement>('form-error');

  const tagForm = byId<HTMLFormElement>('tag-form');
  const tagName = byId<HTMLInputElement>('new-tag-name');
  const tagColor = byId<HTMLInputElement>('new-tag-color');
  const tagError = byId<HTMLParagraphElement>('tag-error');

  const editorSection = byId<HTMLElement>('editor');
  const editorTitle = byId<HTMLHeadingElement>('editor-title');
  const editorMeta = byId<HTMLParagraphElement>('editor-meta');
  const saveStatus = byId<HTMLParagraphElement>('save-status');
  const boardTitle = byId<HTMLInputElement>('board-title');
  const boardBackground = byId<HTMLSelectElement>('board-background');
  const editorTags = byId<HTMLDivElement>('editor-tags');
  const canvas = byId<HTMLCanvasElement>('drawing-canvas');

  const statBoards = byId<HTMLElement>('stat-boards');
  const statUsers = byId<HTMLElement>('stat-users');
  const statTags = byId<HTMLElement>('stat-tags');

  let users: User[] = [];
  let tags: Tag[] = [];
  let boards: Board[] = [];
  let activeBoard: Board | null = null;
  let searchTimer: number | undefined;

  const editor: StrokeEditor = createStrokeEditor({
    canvas,
    boardId: 0,
    background: '#FFFFFF',
    onError: (message) => setSaveStatus(message, true),
    onCountChange: () => updateEditorMeta(),
    onHistoryChange: (canUndo, canRedo) => {
      const undo = document.querySelector<HTMLButtonElement>('[data-action="undo"]');
      const redo = document.querySelector<HTMLButtonElement>('[data-action="redo"]');
      if (undo) undo.disabled = !canUndo;
      if (redo) redo.disabled = !canRedo;
    },
  });

  function setSaveStatus(message: string, isError = false): void {
    saveStatus.textContent = message;
    saveStatus.classList.toggle('is-error', isError);
  }

  function updateEditorMeta(): void {
    if (!activeBoard) return;
    editorMeta.textContent = `${activeBoard.ownerName} · ${activeBoard.tags.length} etiquetas · ${editor.strokeCount()} trazos · actualizada ${formatDate(activeBoard.updatedAt)}`;
  }

  function fillBackgroundSelect(select: HTMLSelectElement): void {
    select.replaceChildren(
      ...BACKGROUNDS.map((color) => {
        const option = document.createElement('option');
        option.value = color;
        option.textContent = color === '#101426' ? `${color} (oscuro)` : color;
        return option;
      }),
    );
  }

  function fillOwnerFilter(): void {
    ownerFilter.replaceChildren();
    const all = document.createElement('option');
    all.value = '';
    all.textContent = 'Todos los usuarios';
    ownerFilter.append(all);
    users.forEach((user) => {
      const option = document.createElement('option');
      option.value = String(user.id);
      option.textContent = user.name;
      ownerFilter.append(option);
    });
  }

  function loadBoardIntoForm(board: Board | null): void {
    const selected = board ? board.tags.map((tag) => tag.id) : [];
    renderTagPicker(editorTags, tags, selected);
  }

  function showFormError(message: string): void {
    formError.textContent = message;
  }

  function renderBoards(): void {
    grid.replaceChildren();
    emptyState.hidden = boards.length > 0;
    statBoards.textContent = String(boards.length);
    status.textContent =
      boards.length === 0
        ? 'No hay pizarras con ese filtro.'
        : `${boards.length} ${boards.length === 1 ? 'pizarra' : 'pizarras'} encontradas.`;

    boards.forEach((board) => {
      const item = document.createElement('li');
      item.className = 'board-card';

      const preview = document.createElement('div');
      preview.className = 'board-preview';
      preview.style.background = board.background;
      const initial = document.createElement('span');
      initial.textContent = board.title.charAt(0).toLocaleUpperCase('es') || 'L';
      initial.className = 'board-initial';
      preview.append(initial);

      const body = document.createElement('div');
      body.className = 'board-body';

      const title = document.createElement('h3');
      title.textContent = board.title;
      const meta = document.createElement('p');
      meta.className = 'muted small';
      meta.textContent = `${board.ownerName} · ${board.strokeCount} trazos · ${formatDate(board.updatedAt)}`;

      const tagRow = document.createElement('div');
      tagRow.className = 'tag-row';
      board.tags.forEach((tag) => {
        const chip = document.createElement('span');
        chip.className = 'tag-chip is-static';
        chip.style.setProperty('--tag-color', tag.color);
        chip.textContent = tag.name;
        tagRow.append(chip);
      });

      const actions = document.createElement('div');
      actions.className = 'board-actions';
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'button button-primary';
      open.textContent = 'Abrir';
      open.addEventListener('click', () => void openBoard(board));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'button button-danger';
      remove.textContent = 'Eliminar';
      remove.addEventListener('click', () => void deleteBoard(board));
      actions.append(open, remove);

      body.append(title, meta, tagRow, actions);
      item.append(preview, body);
      grid.append(item);
    });
  }

  async function loadBoards(): Promise<void> {
    try {
      status.textContent = 'Cargando pizarras…';
      const ownerId = ownerFilter.value ? Number(ownerFilter.value) : undefined;
      boards = await boardApi.list({
        search: searchInput.value.trim() || undefined,
        ownerId,
        limit: 100,
      });
      renderBoards();
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'No se pudieron cargar las pizarras';
    }
  }

  async function loadUsers(): Promise<void> {
    users = await userApi.list();
    fillOwnerFilter();
    renderUserOptions(newOwner, users);
    statUsers.textContent = String(users.length);
  }

  async function loadTags(): Promise<void> {
    tags = await tagApi.list();
    statTags.textContent = String(tags.length);
    const newSelected = readSelectedTagIds(newTags);
    renderTagPicker(newTags, tags, newSelected);
    loadBoardIntoForm(activeBoard);
  }

  async function openBoard(board: Board): Promise<void> {
    try {
      activeBoard = board;
      editorSection.hidden = false;
      editorTitle.textContent = board.title;
      boardTitle.value = board.title;
      boardBackground.value = board.background;
      renderTagPicker(editorTags, tags, board.tags.map((tag) => tag.id));
      setSaveStatus('Cargando trazos…');
      await editor.open(board.id, board.background);
      updateEditorMeta();
      setSaveStatus(`${editor.strokeCount()} trazos guardados`);
      editorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      setSaveStatus(error instanceof Error ? error.message : 'No se pudo abrir la pizarra', true);
    }
  }

  async function deleteBoard(board: Board): Promise<void> {
    if (!window.confirm(`¿Eliminar la pizarra "${board.title}"?`)) return;
    try {
      await boardApi.remove(board.id);
      if (activeBoard?.id === board.id) {
        activeBoard = null;
        editorSection.hidden = true;
      }
      await loadBoards();
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'No se pudo eliminar';
    }
  }

  async function saveBoard(): Promise<void> {
    if (!activeBoard) return;
    const title = boardTitle.value.trim();
    if (!title) {
      setSaveStatus('El título no puede estar vacío', true);
      return;
    }

    try {
      setSaveStatus('Guardando…');
      await boardApi.update(activeBoard.id, { title, background: boardBackground.value });
      await syncBoardTags(activeBoard.id, readSelectedTagIds(editorTags));
      const updated = await boardApi.find(activeBoard.id);
      activeBoard = updated;
      editorTitle.textContent = updated.title;
      editor.setBackground(updated.background);
      loadBoardIntoForm(updated);
      updateEditorMeta();
      setSaveStatus(`Guardado · ${formatDate(updated.updatedAt)}`);
      await loadBoards();
    } catch (error) {
      setSaveStatus(error instanceof Error ? error.message : 'No se pudo guardar', true);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void (async () => {
      showFormError('');
      const title = newTitle.value.trim();
      const ownerId = Number(newOwner.value);
      if (!title) {
        showFormError('El título es obligatorio');
        return;
      }
      if (!ownerId) {
        showFormError('Selecciona un usuario dueño de la pizarra');
        return;
      }
      try {
        const created = await boardApi.create({
          title,
          ownerId,
          background: newBackground.value,
          tagIds: readSelectedTagIds(newTags),
        });
        newTitle.value = '';
        await loadBoards();
        await openBoard(created);
      } catch (error) {
        showFormError(error instanceof Error ? error.message : 'No se pudo crear la pizarra');
      }
    })();
  });

  tagForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void (async () => {
      tagError.textContent = '';
      const name = tagName.value.trim();
      if (!name) {
        tagError.textContent = 'El nombre de la etiqueta es obligatorio';
        return;
      }
      try {
        await tagApi.create({ name, color: tagColor.value });
        tagName.value = '';
        await loadTags();
      } catch (error) {
        tagError.textContent = error instanceof Error ? error.message : 'No se pudo crear la etiqueta';
      }
    })();
  });

  searchInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => void loadBoards(), 250);
  });
  ownerFilter.addEventListener('change', () => void loadBoards());

  document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((button) => {
    button.addEventListener('click', () => {
      const tool = button.dataset.tool;
      if (!tool) return;
      editor.setTool(tool as Parameters<StrokeEditor['setTool']>[0]);
      document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((other) => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((button) => {
    button.addEventListener('click', () => {
      const color = button.dataset.color;
      if (!color) return;
      editor.setColor(color);
      document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((other) => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
    });
  });

  const sizeInput = byId<HTMLInputElement>('brush-size');
  const sizeOutput = byId<HTMLOutputElement>('size-output');
  sizeInput.addEventListener('input', () => {
    const width = Number(sizeInput.value);
    editor.setWidth(width);
    sizeOutput.textContent = `${width} px`;
  });

  byId<HTMLButtonElement>('save-board').addEventListener('click', () => void saveBoard());
  byId<HTMLButtonElement>('delete-board').addEventListener('click', () => {
    if (activeBoard) void deleteBoard(activeBoard);
  });
  boardBackground.addEventListener('change', () => editor.setBackground(boardBackground.value));

  // H5.3: exportar pizarras a CSV (descarga desde la API).
  byId<HTMLButtonElement>('export-csv').addEventListener('click', () => {
    window.location.href = '/api/boards/export.csv';
  });

  // H5.3: importar CSV desde un archivo local y enviarlo a la API.
  const importInput = byId<HTMLInputElement>('import-csv-file');
  byId<HTMLButtonElement>('import-csv').addEventListener('click', () => {
    void (async () => {
      const file = importInput.files?.[0];
      if (!file) {
        status.textContent = 'Selecciona un archivo .csv para importar.';
        return;
      }
      try {
        status.textContent = 'Importando CSV…';
        const text = await file.text();
        const result = await boardApi.importCsv(text);
        status.textContent = `Importación lista: ${result.imported} de ${result.total} filas.${result.errors.length > 0 ? ` Errores: ${result.errors.slice(0, 2).join(' | ')}` : ''}`;
        importInput.value = '';
        await loadBoards();
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'No se pudo importar el CSV';
      }
    })();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      if (action === 'undo') void editor.undo();
      if (action === 'redo') void editor.redo();
      if (action === 'clear') void editor.clear();
      if (action === 'export') editor.exportPng(boardTitle.value || 'lumina-pizarra');
      if (action === 'save') void saveBoard();
    });
  });

  // H3.2: atajos de teclado para deshacer/rehacer (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z).
  window.addEventListener('keydown', (event) => {
    if (editorSection.hidden) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
    const ctrl = event.ctrlKey || event.metaKey;
    if (!ctrl) return;
    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault();
      void editor.undo();
    } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
      event.preventDefault();
      void editor.redo();
    }
  });

  fillBackgroundSelect(newBackground);
  fillBackgroundSelect(boardBackground);
  editor.setTool('pencil');
  editor.setColor('#101426');
  editor.setWidth(Number(sizeInput.value));

  void (async () => {
    try {
      fillOwnerFilter();
      await Promise.all([loadUsers(), loadTags()]);
      await loadBoards();
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'No se pudo iniciar Lumina';
    }
  })();
}



