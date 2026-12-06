// Pantalla de la relación pizarra-etiqueta: sincroniza la tabla puente.
// Se usa al guardar una pizarra: compara lo que había con lo elegido y solo
// adjunta o separa lo que cambió.
import { boardTagApi } from './board-tag.api.ts';

export async function syncBoardTags(boardId: number, selectedIds: number[]): Promise<void> {
  const current = await boardTagApi.listByBoard(boardId);
  const currentIds = new Set(current.map((row) => row.tagId));
  const nextIds = new Set(selectedIds);

  const toRemove = [...currentIds].filter((tagId) => !nextIds.has(tagId));
  const toAdd = [...nextIds].filter((tagId) => !currentIds.has(tagId));

  await Promise.all(toRemove.map((tagId) => boardTagApi.detach(boardId, tagId)));
  for (const tagId of toAdd) {
    await boardTagApi.attach({ boardId, tagId });
  }
}
