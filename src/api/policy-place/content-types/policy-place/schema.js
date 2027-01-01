'use strict';

/**
 * A schema.js, not .json: the choices of `rule` are the fields of Store Policy, so a field added
 * there can be picked here at once. Edit this file by hand, not in the Content-Type Builder.
 */

const { FIELDS } = require('../../../../policy-hub/fields');

module.exports = {
  kind: 'collectionType',
  collectionName: 'policy_places',
  info: {
    singularName: 'policy-place',
    pluralName: 'policy-places',
    displayName: 'Policy Place',
    description:
      'Staff only. One entry per place a Store Policy value appears. textNow is the exact text there today. textShouldBe may hold a placeholder such as {{policy.returns.labelFee}}; left empty, it is the value itself.',
  },
  options: { draftAndPublish: false },
  pluginOptions: {},
  attributes: {
    name: { type: 'string', required: true, unique: true },
    rule: { type: 'enumeration', enum: [...Object.keys(FIELDS), 'other'], required: true },
    matches: {
      type: 'enumeration',
      enum: ['Yes', 'No', 'To decide', 'Not checked'],
      default: 'Not checked',
      required: true,
    },
    updates: {
      type: 'enumeration',
      enum: ['By hand', 'Automatic'],
      default: 'By hand',
      required: true,
    },
    link: { type: 'text' },
    textNow: { type: 'text' },
    textShouldBe: { type: 'text' },
    lastChecked: { type: 'date' },
    notes: { type: 'text' },
  },
};
