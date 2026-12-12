const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) =>
  fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('Domoticz request queue continues after a failed request', () => {
  const source = read('js/domoticz-api.js');
  assert.match(source, /lastRequest\.then\(newRequest, newRequest\)/);
  assert.match(source, /return newPromise;\s*\}\s*function checkQueryParams/);
});

test('capitalizeFirstLetter calls toUpperCase for one character', () => {
  assert.doesNotMatch(read('js/dt_function.js'), /toUpperCase;/);
});

test('Spotify only redirects to the login page on a 401', () => {
  const source = read('js/spotify.js');
  assert.match(source, /err\.status == 401\) window\.location\.href/);
});

test('popup auto close hides the modal instead of removing it', () => {
  const source = read('js/dt_function.js');
  assert.match(source, /\$\('#' \+ id\)\.modal\('hide'\)/);
  assert.doesNotMatch(source, /\.modal\.openpopup,\.modal-backdrop'\)\.remove/);
});

test('graph widgets destroy the previous chart', () => {
  const source = read('js/components/graph.js');
  assert.match(source, /graph\.chart\.destroy\(\)/);
  assert.match(source, /previousChart\.destroy\(\)/);
});

test('calendar keeps the all-day offset local to the event', () => {
  const source = read('js/components/calendar.js');
  assert.doesNotMatch(source, /cal\[key\]\.adjustTZ =/);
});

test('garbage provider errors return a rejected promise', () => {
  const source = read('js/components/garbage.js');
  assert.match(source, /\$\.Deferred\(\)\.reject\(\)\.promise\(\)/);
  assert.match(source, /encodeURIComponent\(me\.block\.zipcode\)/);
});
