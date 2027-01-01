'use strict';

/** Runs the policy hub on a real Strapi with a throwaway SQLite database. `npm test` */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');

const root = path.resolve(__dirname, '..');
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'policy-hub-'));
Object.assign(process.env, {
  NODE_ENV: 'test',
  HOST: '127.0.0.1',
  PORT: '0',
  APP_KEYS: 'a,b',
  API_TOKEN_SALT: 'test',
  ADMIN_JWT_SECRET: 'test',
  TRANSFER_TOKEN_SALT: 'test',
  JWT_SECRET: 'test',
  DATABASE_CLIENT: 'sqlite',
  DATABASE_FILENAME: path.relative(root, path.join(folder, 'data.db')),
  STRAPI_TELEMETRY_DISABLED: 'true',
});

const POLICY = 'api::store-policy.store-policy';
const PLACE = 'api::policy-place.policy-place';
const TASK = 'api::policy-task.policy-task';
const CHANGE = 'api::policy-change.policy-change';

let app;
let policyId;
const asEditor = (work) =>
  app.requestContext.run({ state: { user: { firstname: 'Test', lastname: 'Editor' } } }, work);
const all = (uid, params = {}) => app.documents(uid).findMany({ limit: -1, ...params });
const placeNamed = (name) => app.documents(PLACE).findFirst({ filters: { name } });
const tasksFor = (name) =>
  all(TASK, { filters: { place: { name } }, sort: 'id:asc' });
const tick = (task, done = true) =>
  asEditor(() => app.documents(TASK).update({ documentId: task.documentId, data: { done } }));

/** Saves and publishes, as the admin does. Components are replaced, so each call gives them whole. */
const publish = (data) =>
  asEditor(async () => {
    await app.documents(POLICY).update({ documentId: policyId, data });
    return app.documents(POLICY).publish({ documentId: policyId });
  });

before(async () => {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  app = await createStrapi(await compileStrapi({ appDir: root })).load();
  app.log.level = 'error';
  const entry = await app.documents(POLICY).create({
    data: {
      contact: { email: 'help@example.com', hours: '9 to 6' },
      returns: { labelFee: 12.95, days: 30 },
    },
  });
  policyId = entry.documentId;
  await app.documents(POLICY).publish({ documentId: policyId });
});

after(async () => {
  await app.destroy();
  fs.rmSync(folder, { recursive: true, force: true });
});

test('the first publish records nothing', async () => {
  assert.equal((await all(CHANGE)).length, 0);
});

test('places: one by hand, one in a sentence, one automatic', async () => {
  const create = (data) => app.documents(PLACE).create({ data });
  await create({ name: 'Old page', rule: 'contact.hours', textNow: '9 to 5', link: 'https://example.com/a' });
  await create({
    name: 'Macro',
    rule: 'returns.labelFee',
    textNow: 'A $12.95 label fee',
    textShouldBe: 'A {{policy.returns.labelFee}} label fee',
  });
  await create({ name: 'Help Center', rule: 'contact.hours', updates: 'Automatic' });
  assert.equal((await all(TASK)).length, 0);
});

test('a changed value without a reason is not published', async () => {
  await assert.rejects(publish({ contact: { email: 'help@example.com', hours: '8 to 6' } }), /contact\.hours/);
  const live = await app.documents(POLICY).findFirst({ status: 'published', populate: ['contact'] });
  assert.equal(live.contact.hours, '9 to 6');
  assert.equal((await all(CHANGE)).length, 0);
});

test('the same through update with status "published" (the REST way)', async () => {
  await assert.rejects(
    app.documents(POLICY).update({ documentId: policyId, status: 'published', data: {} }),
    /changeReason/
  );
  const live = await app.documents(POLICY).findFirst({ status: 'published', populate: ['contact'] });
  assert.equal(live.contact.hours, '9 to 6');
});

test('with a reason: history, and a task only for the place updated by hand', async () => {
  await publish({ changeReason: 'Longer mornings' });
  const [change, ...others] = await all(CHANGE);
  assert.equal(others.length, 0);
  assert.deepEqual(
    [change.rule, change.oldValue, change.newValue, change.reason, change.changedBy],
    ['contact.hours', '9 to 6', '8 to 6', 'Longer mornings', 'Test Editor']
  );
  const tasks = await all(TASK);
  assert.equal(tasks.length, 1);
  assert.deepEqual(
    [tasks[0].title, tasks[0].oldText, tasks[0].newText, tasks[0].link, tasks[0].done],
    ['Old page', '9 to 5', '8 to 6', 'https://example.com/a', false]
  );
  assert.equal((await placeNamed('Old page')).matches, 'No');
});

test('the reason is cleared and the entry does not look modified', async () => {
  const [draft, live] = await Promise.all(
    ['draft', 'published'].map((status) => app.documents(POLICY).findFirst({ status }))
  );
  assert.equal(draft.changeReason, null);
  assert.equal(live.changeReason, null);
  const metadata = app.plugin('content-manager').service('document-metadata');
  assert.equal(metadata.getStatus(draft, [live]), 'published');
  await publish({}); // nothing changed, so no reason is needed
  assert.equal((await all(CHANGE)).length, 1);
});

test('a second change updates the open task and keeps the text that is really there', async () => {
  await publish({ contact: { email: 'help@example.com', hours: '8 to 7' }, changeReason: 'Again' });
  const tasks = await tasksFor('Old page');
  assert.equal(tasks.length, 1);
  assert.deepEqual([tasks[0].oldText, tasks[0].newText], ['9 to 5', '8 to 7']);
});

test('ticking a task updates its place, and unticking takes that back', async () => {
  const [task] = await tasksFor('Old page');
  const done = await tick(task);
  assert.equal(done.doneBy, 'Test Editor');
  let place = await placeNamed('Old page');
  assert.deepEqual([place.textNow, place.matches], ['8 to 7', 'Yes']);
  assert.ok(place.lastChecked);
  await tick(task, false);
  place = await placeNamed('Old page');
  assert.deepEqual([place.textNow, place.matches], ['9 to 5', 'No']);
  await tick(task);
});

test('a value inside a sentence is written as the storefront writes it', async () => {
  await publish({ returns: { labelFee: 13, days: 30 }, changeReason: 'Carrier price' });
  const [task] = await tasksFor('Macro');
  assert.deepEqual([task.oldText, task.newText], ['A $12.95 label fee', 'A $13 label fee']);
});

test('a value that changes back closes the task', async () => {
  await publish({ returns: { labelFee: 12.95, days: 30 }, changeReason: 'Undo' });
  const [task, ...others] = await tasksFor('Macro');
  assert.equal(others.length, 0);
  assert.equal(task.done, true);
  assert.equal((await placeNamed('Macro')).matches, 'Yes');
});

test('an emptied value asks to remove the text', async () => {
  await publish({ returns: { labelFee: null, days: 30 }, changeReason: 'Free labels' });
  const task = (await tasksFor('Macro')).at(-1);
  assert.match(task.newText, /^Remove this text/);
  await publish({ returns: { labelFee: 12.95, days: 30 }, changeReason: 'Undo' });
});

test('a place marked "No" gets its task at once, also when its text is unknown', async () => {
  const create = (data) => app.documents(PLACE).create({ data: { matches: 'No', ...data } });
  await create({ name: 'Footer', rule: 'contact.email', textNow: 'info@example.com' });
  await create({ name: 'Unknown text', rule: 'contact.email' });
  await create({ name: 'No value yet', rule: 'returns.restockingFee', textNow: '$25' });
  const [footer] = await tasksFor('Footer');
  assert.deepEqual([footer.oldText, footer.newText], ['info@example.com', 'help@example.com']);
  const [unknown] = await tasksFor('Unknown text');
  assert.deepEqual([unknown.oldText, unknown.newText], ['', 'help@example.com']);
  assert.equal((await placeNamed('Unknown text')).matches, 'No');
  assert.equal((await tasksFor('No value yet')).length, 0);
});

test('unpublishing and publishing again is not a change', async () => {
  const count = (await all(CHANGE)).length;
  await app.documents(POLICY).unpublish({ documentId: policyId });
  await publish({});
  assert.equal((await all(CHANGE)).length, count);
});

test('the history cannot be edited or deleted', async () => {
  const [{ documentId }] = await all(CHANGE);
  await assert.rejects(async () => app.documents(CHANGE).update({ documentId, data: { reason: 'x' } }));
  await assert.rejects(async () => app.documents(CHANGE).delete({ documentId }));
  await assert.rejects(async () => app.documents(CHANGE).create({ data: { rule: 'x' } }));
});

test('over the web: Store Policy without its reason, and nothing else of the hub', async () => {
  const role = await app.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  await app.db
    .query('plugin::users-permissions.permission')
    .create({ data: { action: `${POLICY}.find`, role: role.id } });
  await app
    .documents(POLICY)
    .update({ documentId: policyId, data: { changeReason: 'Staff only text' } });

  app.server.mount();
  await new Promise((resolve) => app.server.httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.httpServer.address();
  const get = (route) => fetch(`http://127.0.0.1:${port}/api/${route}`);
  for (const query of ['populate=*', 'populate=*&status=draft']) {
    const response = await get(`store-policy?${query}`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.ok(body.includes('"ezRefill"'));
    assert.ok(!/changeReason|Staff only/.test(body));
  }
  for (const type of ['policy-places', 'policy-tasks', 'policy-changes']) {
    assert.equal((await get(type)).status, 404);
  }
});
