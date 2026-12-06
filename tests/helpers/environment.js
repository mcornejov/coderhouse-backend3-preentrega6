// Resguardo del entorno de pruebas: lo usa tests/setup.js antes de conectar a una base propia.

const DATABASE_NAME = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?]+)/;

/**
 * La suite vacía las colecciones antes de cada grupo de tests y elimina la base al terminar:
 * solo acepta una base cuyo nombre diga que es de pruebas.
 * @param {string} uri cadena de conexión recibida en MONGODB_URI_TEST
 * @returns {string} la misma URI, si es segura
 * @throws {Error} si el nombre de la base no contiene "test"
 */
export function assertTestDatabase(uri) {
  const nombre = uri.match(DATABASE_NAME)?.[1] ?? '';
  if (!/test/i.test(nombre)) {
    throw new Error(
      'MONGODB_URI_TEST debe indicar una base cuyo nombre contenga "test" ' +
        '(por ejemplo, mongodb://127.0.0.1:27017/shipnow_test): la suite borra todos sus datos.',
    );
  }
  return uri;
}
