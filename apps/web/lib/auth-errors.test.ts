import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authError } from './auth-errors.ts';

test('erro do servidor nao aparece como falta de internet', () => {
  assert.match(authError({ name: 'AuthRetryableFetchError', status: 500 }), /servidor/);
  assert.match(authError({ name: 'AuthRetryableFetchError', status: 504 }), /servidor/);
  assert.match(authError({ name: 'AuthRetryableFetchError', status: 0 }), /Sem conexão/);
  assert.match(authError({ name: 'AuthApiError', status: 400, code: 'invalid_credentials' }), /incorretos/);
});
