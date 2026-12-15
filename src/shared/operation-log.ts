// Historia H5.2 · Log de operaciones con descriptores de archivo (Unidad 3).
//
// Implementación: un log "append-only" (solo se agrega al final). Cada operación de
// escritura de la API deja una línea JSON. Se abre UNA vez y se cierra al apagar.
//
// Conceptos que defiendo en la evaluación:
// - Descriptor de archivo (fd): número que el sistema operativo asigna al abrir un archivo.
//   Es el "identificador" real del recurso; las escrituras van contra ese descriptor.
// - open(path, 'a'): pide el descriptor al SO. 'a' = append, crea el archivo si no existe.
// - handle.write(...): escribe bytes usando el descriptor abierto (no reabre el archivo).
// - handle.close(): devuelve el descriptor al SO. Si no se cierra, se filtra un recurso;
//   si el proceso muere sin cerrar, el SO lo recupera, pero se pueden perder datos en buffer.
import { mkdir, open } from 'node:fs/promises';
import path from 'node:path';

export type OperationEntry = {
  action: string;
  entity: string;
  id?: number;
  at?: string;
  detail?: string;
};

export type OperationLog = {
  /** Número del descriptor de archivo asignado por el SO (para evidenciar H5.2). */
  readonly fd: number;
  write(entry: OperationEntry): Promise<void>;
  close(): Promise<void>;
};

export async function openOperationLog(filePath: string): Promise<OperationLog> {
  // Me aseguro de que la carpeta exista (data/ está en .gitignore).
  await mkdir(path.dirname(filePath), { recursive: true });

  // Abro el archivo en modo append y me quedo con el FileHandle (descriptor).
  const handle = await open(filePath, 'a');
  const fd = handle.fd; // número de descriptor que asignó el sistema operativo

  let closed = false;
  // Cola de escrituras para que dos requests no mezclen líneas en el mismo descriptor.
  let pending: Promise<void> = Promise.resolve();

  return {
    fd,
    write(entry: OperationEntry): Promise<void> {
      // Encadenamos la escritura para mantener orden y evitar carreras.
      pending = pending.then(async () => {
        if (closed) return;
        const line = JSON.stringify({ ...entry, at: entry.at ?? new Date().toISOString() }) + '\n';
        // Escritura por descriptor de archivo (no fs.appendFile en cada llamada).
        await handle.write(line);
      });
      return pending;
    },
    async close(): Promise<void> {
      if (closed) return;
      // Espero a que termine la última escritura antes de cerrar el descriptor.
      await pending.catch(() => undefined);
      closed = true;
      await handle.close();
    },
  };
}
