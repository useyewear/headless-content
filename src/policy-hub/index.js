'use strict';

/**
 * The policy hub. When Store Policy is published with a changed value, in the same transaction:
 *   - a reason is required (the entry's `changeReason`), and each changed value is added to the
 *     Policy Change history with who, when and why;
 *   - every Policy Place updated by hand that shows the value gets a Policy Task with the link, the
 *     old text and the new text. A place has one open task at most: a second change updates it.
 * Ticking a task's `done` records on its place that the text now matches.
 *
 * The three types have no routes, so no public role or API token can read them: admin login only.
 */

const { AsyncLocalStorage } = require('node:async_hooks');
const { errors } = require('@strapi/utils');

const { FIELDS, valuesOf, changesBetween, rulesIn, fill } = require('./fields');

const POLICY = 'api::store-policy.store-policy';
const PLACE = 'api::policy-place.policy-place';
const TASK = 'api::policy-task.policy-task';
const CHANGE = 'api::policy-change.policy-change';

const NO_VALUE = 'Remove this text: the rule no longer has a value in Store Policy.';
const WRITES = ['create', 'update', 'delete', 'clone'];

// Set while the hub itself writes, so its own writes are not treated as an editor's.
const internal = new AsyncLocalStorage();

const sameText = (a, b) =>
  String(a ?? '').replace(/\s+/g, ' ').trim() === String(b ?? '').replace(/\s+/g, ' ').trim();

const currentUser = () => {
  const user = strapi.requestContext.get()?.state?.user;
  if (!user) return 'Unknown (not an admin user)';
  return [user.firstname, user.lastname].filter(Boolean).join(' ') || user.username || user.email;
};

const today = () => new Date().toISOString().slice(0, 10);

const publishedPolicy = () =>
  strapi.db.query(POLICY).findOne({ where: { publishedAt: { $notNull: true } }, populate: true });

// The values last published, kept for the time Store Policy is unpublished: publishing it again is
// then compared with them, and does not look like every value changed.
const lastValues = () => strapi.store({ type: 'core', name: 'policy-hub', key: 'last-values' });

const templateOf = (place) =>
  place.textShouldBe?.trim() || (FIELDS[place.rule] ? `{{policy.${place.rule}}}` : null);

const openTaskOf = (place) =>
  strapi.documents(TASK).findFirst({
    filters: { place: { documentId: place.documentId }, done: { $ne: true } },
  });

const updatePlace = (documentId, data) => strapi.documents(PLACE).update({ documentId, data });

/** Brings a hand-updated place's open task in line with the values. Returns whether one is open. */
const syncTask = async (place, { values, before, reason }) => {
  const template = templateOf(place);
  if (!template) return false;

  const newText = fill(template, values) ?? NO_VALUE;
  const oldText = place.textNow?.trim() || fill(template, before) || '';
  const open = await openTaskOf(place);

  if (sameText(oldText, newText)) {
    if (open) {
      await strapi.documents(TASK).update({
        documentId: open.documentId,
        data: {
          done: true,
          doneBy: 'Policy hub',
          doneAt: new Date(),
          note: 'Not needed any more: the value changed back to what this place says.',
        },
      });
    }
    await updatePlace(place.documentId, { matches: 'Yes' });
    return false;
  }

  const data = {
    link: place.link,
    rule: place.rule,
    oldText,
    newText,
    reason,
    note: place.notes,
  };
  if (open) await strapi.documents(TASK).update({ documentId: open.documentId, data });
  else {
    await strapi
      .documents(TASK)
      .create({ data: { ...data, title: place.name, done: false, place: place.documentId } });
  }
  await updatePlace(place.documentId, { matches: 'No', textNow: oldText });
  return true;
};

const placesShowing = async (rules) => {
  const places = await strapi.documents(PLACE).findMany({
    filters: { updates: 'By hand' },
    limit: -1,
  });
  return places.filter((place) =>
    [place.rule, ...rulesIn(place.textShouldBe)].some((rule) => rules.has(rule))
  );
};

const onPublish = (next) =>
  strapi.db.transaction(async () => {
    const previous = await publishedPolicy();
    const before = previous ? valuesOf(previous) : await lastValues().get();
    const result = await next();
    const entry = await publishedPolicy();
    const values = valuesOf(entry);

    // The very first publish has nothing to compare with.
    const changes = before ? changesBetween(before, values) : [];
    const reason = entry?.changeReason?.trim();
    if (changes.length && !reason) {
      throw new errors.ApplicationError(
        `Fill in "changeReason" before publishing. Changed: ${changes.map(({ rule }) => rule).join(', ')}.`
      );
    }

    await internal.run(true, async () => {
      const changedBy = currentUser();
      const changedAt = new Date();
      for (const change of changes) {
        await strapi.documents(CHANGE).create({ data: { ...change, reason, changedBy, changedAt } });
      }
      const places = changes.length
        ? await placesShowing(new Set(changes.map(({ rule }) => rule)))
        : [];
      for (const place of places) await syncTask(place, { values, before, reason });
    });

    // The next change needs its own reason. Written without touching updatedAt: otherwise the entry
    // would show as modified right after it was published.
    if (entry?.changeReason) {
      await strapi.db
        .queryBuilder(POLICY)
        .where({ documentId: entry.documentId })
        .update({ changeReason: null })
        .execute();
    }
    return result;
  });

const onUnpublish = (next) =>
  strapi.db.transaction(async () => {
    const entry = await publishedPolicy();
    if (entry) await lastValues().set({ value: valuesOf(entry) });
    return next();
  });

/** A place marked "No" by an editor gets its task at once, without waiting for a change. */
const onPlaceSaved = (next) =>
  strapi.db.transaction(async () => {
    const result = await next();
    if (result?.matches !== 'No' || result.updates !== 'By hand') return result;
    const policy = await publishedPolicy();
    const template = templateOf(result);
    const values = valuesOf(policy);
    // Nothing to write there until Store Policy has the value.
    if (!template || !fill(template, values)) return result;
    await internal.run(true, () =>
      // No `before`: with an empty textNow the old text is unknown, not the current value.
      syncTask(result, { values, before: {}, reason: 'This place does not match Store Policy.' })
    );
    return result;
  });

/** Ticking or unticking a task also updates its place. */
const onTaskSaved = (context, next) =>
  strapi.db.transaction(async () => {
    const { documentId, data } = context.params;
    const task = await strapi.documents(TASK).findOne({ documentId, populate: ['place'] });
    const wasDone = task?.done === true;
    if (!task || typeof data?.done !== 'boolean' || data.done === wasDone) return next();

    context.params = {
      ...context.params,
      data: {
        ...data,
        doneBy: data.done ? currentUser() : null,
        doneAt: data.done ? new Date() : null,
      },
    };
    const result = await next();
    const { place } = task;
    if (!place) return result;

    await internal.run(true, async () => {
      if (data.done) {
        await updatePlace(place.documentId, {
          textNow: task.newText === NO_VALUE ? null : task.newText,
          matches: 'Yes',
          lastChecked: today(),
        });
      } else if (sameText(place.textNow, task.newText)) {
        // A tick taken back. Skipped when the place has moved on since.
        await updatePlace(place.documentId, { textNow: task.oldText, matches: 'No' });
      }
    });
    return result;
  });

const register = () => {
  strapi.documents.use((context, next) => {
    const { uid, action, params } = context;
    if (uid === POLICY) {
      const publishes =
        action === 'publish' ||
        (['create', 'update'].includes(action) && params?.status === 'published');
      if (publishes) return onPublish(next);
      if (action === 'unpublish' || action === 'delete') return onUnpublish(next);
    }
    if (internal.getStore()) return next();
    if (uid === CHANGE && WRITES.includes(action)) {
      throw new errors.ForbiddenError('The policy history is written by the hub and cannot be edited.');
    }
    if (uid === PLACE && ['create', 'update'].includes(action)) return onPlaceSaved(next);
    if (uid === TASK && action === 'update') return onTaskSaved(context, next);
    return next();
  });
};

module.exports = { register };
