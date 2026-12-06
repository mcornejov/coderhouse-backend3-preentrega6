import { expect } from 'chai';
import mongoose from 'mongoose';
import { config } from '../../src/config/index.js';
import { ENVIRONMENTS } from '../../src/constants/index.js';
import { assertTestDatabase } from '../helpers/environment.js';

describe('Entorno de pruebas', () => {
  it('la aplicación corre con NODE_ENV=test', () => {
    expect(config.nodeEnv).to.equal(ENVIRONMENTS.TEST);
  });

  it('la suite está conectada a una base de pruebas, no a la de desarrollo', () => {
    expect(mongoose.connection.readyState).to.equal(mongoose.ConnectionStates.connected);
    expect(mongoose.connection.name).to.match(/test/i);
    expect(config.mongoUri).to.include(mongoose.connection.name);
  });

  describe('base propia (MONGODB_URI_TEST)', () => {
    it('acepta una base cuyo nombre indica que es de pruebas', () => {
      for (const uri of [
        'mongodb://127.0.0.1:27017/shipnow_test',
        'mongodb://127.0.0.1:27017/shipnow-test?retryWrites=true',
        'mongodb+srv://usuario:clave@cluster.ejemplo.mongodb.net/shipnow_TEST',
      ]) {
        expect(assertTestDatabase(uri)).to.equal(uri);
      }
    });

    it('rechaza cualquier otra, porque la suite borra todos los datos de la base que usa', () => {
      for (const uri of [
        'mongodb://127.0.0.1:27017/shipnow',
        'mongodb://127.0.0.1:27017',
        'mongodb://127.0.0.1:27017/',
        // "test" aparece, pero no en el nombre de la base
        'mongodb://test-server:27017/shipnow',
        'mongodb://127.0.0.1:27017/?authSource=test',
        'mongodb://127.0.0.1:27017/shipnow?appName=test',
        'esto no es una URI',
      ]) {
        expect(() => assertTestDatabase(uri), uri).to.throw('MONGODB_URI_TEST debe indicar una base');
      }
    });
  });
});
