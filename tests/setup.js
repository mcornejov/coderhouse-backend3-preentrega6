// Entorno de pruebas. Mocha carga este archivo antes que cualquier test (.mocharc.json), así que
// las variables quedan definidas antes de que algún test importe la configuración de la app.
//
// La suite usa sus propias variables y nunca las de desarrollo: como las fija aquí, el archivo
// .env del proyecto no las reemplaza (dotenv no pisa lo que ya está definido).
//   NODE_ENV     test
//   PORT         8081 (los tests no lo abren: importan la app o piden un puerto libre al sistema)
//   MONGODB_URI  por defecto, un MongoDB en memoria que se crea y se descarta en cada ejecución;
//                si se define MONGODB_URI_TEST (en el entorno o en .env.test), esa base
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { assertTestDatabase } from './helpers/environment.js';

const TEST_ENV_FILE = fileURLToPath(new URL('../.env.test', import.meta.url));

dotenv.config({ path: TEST_ENV_FILE, quiet: true });

const externalUri = process.env.MONGODB_URI_TEST?.trim();
let mongod = null;
let mongoUri;

if (externalUri) {
  mongoUri = assertTestDatabase(externalUri);
} else {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  mongod = await MongoMemoryServer.create();
  mongoUri = mongod.getUri('shipnow_test');
}

process.env.NODE_ENV = 'test';
process.env.PORT = '8081';
process.env.MONGODB_URI = mongoUri;

export const mochaHooks = {
  async beforeAll() {
    const { connectDB } = await import('../src/config/index.js');
    await connectDB();
  },

  async afterAll() {
    const { default: mongoose } = await import('mongoose');
    const { disconnectDB } = await import('../src/config/index.js');
    // Nada de lo que generó la suite queda guardado, tampoco en una base propia
    await mongoose.connection.dropDatabase();
    await disconnectDB();
    await mongod?.stop();
  },
};
