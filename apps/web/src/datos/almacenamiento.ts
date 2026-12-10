/**
 * `protegido`: Chrome no borra los datos por su cuenta aunque falte lugar en el disco.
 * `sin_proteger`: Chrome podría borrarlos si se llena el disco. `no_disponible`: navegador sin esta función.
 */
export type EstadoAlmacenamiento = 'protegido' | 'sin_proteger' | 'no_disponible';

/** Pide a Chrome que proteja los datos de la app (si ya estaban protegidos, no pregunta nada). */
export async function protegerAlmacenamiento(
  // Algunos navegadores (y jsdom) no tienen `navigator.storage`.
  almacen: Partial<StorageManager> = storageDelNavegador() ?? {},
): Promise<EstadoAlmacenamiento> {
  if (typeof almacen.persist !== 'function' || typeof almacen.persisted !== 'function') return 'no_disponible';
  const protegido = (await almacen.persisted.call(almacen)) || (await almacen.persist.call(almacen));
  return protegido ? 'protegido' : 'sin_proteger';
}

function storageDelNavegador(): StorageManager | undefined {
  return (navigator as { storage?: StorageManager }).storage;
}
