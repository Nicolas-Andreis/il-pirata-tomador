/**
 * Descarga un archivo de texto a la carpeta de descargas del Chrome de la app (C:\IlPirata\respaldos).
 * Se arma en la misma PC: nada sale a internet. Se puede reemplazar en las pruebas.
 */
export const descargas = {
  descargar(nombre: string, contenido: string): void {
    const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  },
};
