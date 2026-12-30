// How the app tells the answers to a save apart (3.2.2, line 6 and the online version): saveErr(e, online) and refusedWhy(e).
const test = require('node:test');
const assert = require('node:assert/strict');
const { saveErr, refusedWhy } = require('../rules_core.js');
const E = (message, x) => Object.assign(new Error(message), x);
const rows = (list) => list.forEach(([e, want, online]) => assert.equal(saveErr(e, online !== false), want, JSON.stringify([e && e.message || e, e && e.status, e && e.code])));

test('no signal, in the words of each browser (no status)', () => rows([
  // Chrome, Edge
  [new TypeError('Failed to fetch'), 'net'], [E('The user aborted a request.', { name: 'AbortError' }), 'net'], [E('signal is aborted without reason', { name: 'AbortError' }), 'net'], [E('signal timed out', { name: 'TimeoutError' }), 'net'], [E('net::ERR_INTERNET_DISCONNECTED'), 'net'],
  // Safari
  [new TypeError('Load failed'), 'net'], [new TypeError('Load failed (example.supabase.co)'), 'net'], [E('Fetch is aborted', { name: 'AbortError' }), 'net'], [E('The network connection was lost.'), 'net'], [E('The Internet connection appears to be offline.'), 'net'], [E('The request timed out.'), 'net'], [E('cancelled'), 'net'],
  // Firefox
  [new TypeError('NetworkError when attempting to fetch resource.'), 'net'], [E('The operation was aborted. ', { name: 'AbortError' }), 'net'], [E('The operation timed out.', { name: 'TimeoutError' }), 'net'],
  // the app's own time limit, and the storage of the full app
  [E('timeout'), 'net'], [E('Service unavailable'), 'net'], [E('The client is disconnected', { code: 'unavailable' }), 'net'], [E('503'), 'net']]));

test('status 0 and 408 are "no signal", whatever the words', () => rows([
  [E('TypeError: Load failed', { status: 0, code: '' }), 'net'], [E('permission denied', { status: 0 }), 'net'], [E('FetchError: something new', { status: 0 }), 'net'], [E('Request Timeout: invalid', { status: 408 }), 'net']]));

test('a busy server is "no signal": the change stays and is tried again', () => rows([
  [E('Too many requests', { status: 429 }), 'net'], [E('canceling statement due to statement timeout', { status: 500, code: '57014' }), 'net'], [E('Could not query the database for the schema cache. Retrying.', { status: 503, code: 'PGRST002' }), 'net'],
  [E('invalid response was received from the upstream server', { status: 502 }), 'net'], [E('permission denied', { status: 504 }), 'net'], [E('', { status: 522 }), 'net']]));

test('401 = the sign-in is gone; 403 with the same words = refused', () => rows([
  [E('permission denied for table documents', { status: 401, code: '42501' }), 'signin'], [E('permission denied for table documents', { status: 403, code: '42501' }), 'refused'],
  [E('new row violates row-level security policy for table "documents"', { status: 403, code: '42501' }), 'refused'], [E('JWT expired', { status: 401, code: 'PGRST303' }), 'signin'], [E('', { code: 'PGRST301' }), 'signin'], [E('', { code: 'PGRST302' }), 'signin'],
  [E('Auth session missing!', { status: 400, name: 'AuthSessionMissingError' }), 'signin'], [E('"exp" claim timestamp check failed', { status: 401 }), 'signin']]));

test('a status that is not an error says nothing', () => rows([[E('Load failed', { status: 200 }), 'net'], [E('x', { status: 200 }), 'refused']]));

test('another person is signed in', () => rows([
  [E('new row for relation "documents" violates check constraint "documents_path_owner"', { status: 400, code: '23514' }), 'other'], [E('owner_mismatch', { status: 403 }), 'other']]));

test('any other answer is a refusal, even when its words sound like a lost signal or the phone is offline by now', () => rows([
  [E('value too long', { status: 400 }), 'refused'], [E('Payload too large', { status: 413 }), 'refused'], [E('network name is invalid', { status: 400 }), 'refused'], [E('connection list not found', { status: 404 }), 'refused'], [E('permission denied', { status: 403 }), 'refused', false], [E('duplicate key', { status: 409 }), 'refused']]));

test('the full app has no status: its texts decide', () => rows([
  [E('PERMISSION_DENIED: Missing or insufficient permissions.'), 'refused'], [E('PERMISSION_DENIED: Missing or insufficient permissions.'), 'refused', false], [E('not_granted'), 'refused'], [E('Document too large'), 'refused'], [E('Quota exceeded'), 'refused'], [E('invalid argument'), 'refused'],
  [E('Request had no credentials', { code: 'unauthenticated' }), 'signin'], [E('UNAUTHENTICATED'), 'signin'], [E('You are not signed in'), 'signin'], [E('Session expired'), 'signin'], [E('session expired'), 'signin', false],
  [E('something nobody has seen'), 'refused'], [E('something nobody has seen'), 'net', false], ['Failed to fetch', 'net'], [null, 'refused'], [undefined, 'refused']]));

test('why a change was refused', () => [
  [E('PERMISSION_DENIED: Missing or insufficient permissions.'), 'permission'], [E('new row violates row-level security policy', { status: 403, code: '42501' }), 'permission'], [E('', { status: 403 }), 'permission'], [E('forbidden'), 'permission'], [E('not_granted'), 'permission'],
  [E('Payload', { status: 413 }), 'content'], [E('x', { status: 400 }), 'content'], [E('Document too large'), 'content'], [E('invalid argument'), 'content'], [E('Quota exceeded'), 'content'], [E('maximum size exceeded'), 'content'],
  [E('no such function', { status: 404 }), 'other'], [E('something nobody has seen'), 'other']].forEach(([e, want]) => assert.equal(refusedWhy(e), want, e.message)));
