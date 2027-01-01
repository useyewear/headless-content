'use strict';

/**
 * What the policy hub knows about Store Policy values. The list of rules is read from the Store
 * Policy schema, so a field added there is offered in the hub without a change here.
 */

const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..');
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(SRC, ...parts), 'utf8'));

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const formatOf = (name, type) => {
  if (type === 'decimal') return /percent/i.test(name) ? 'number' : 'money';
  if (type === 'integer') return 'number';
  return type === 'date' || type === 'boolean' ? type : 'text';
};

/** `{ 'contact.hours': 'text', 'returns.labelFee': 'money', … }` in the order of the schema. */
const policyFields = () => {
  const { attributes } = readJson('api/store-policy/content-types/store-policy/schema.json');
  const fields = {};
  Object.entries(attributes).forEach(([group, { type, component }]) => {
    if (type !== 'component') return;
    const [folder, file] = component.split('.');
    Object.entries(readJson('components', folder, `${file}.json`).attributes).forEach(
      ([name, attribute]) => {
        fields[`${group}.${name}`] = formatOf(name, attribute.type);
      }
    );
  });
  return fields;
};

const FIELDS = policyFields();

/** A value as the storefront writes it (storePolicy.ts there), or null when it is empty. */
const formatValue = (value, format) => {
  if (value === null || value === undefined || value === '') return null;
  if (format === 'boolean') return value ? 'Yes' : 'No';
  if (format === 'text') return String(value).replace(/\r\n/g, '\n').trim() || null;
  if (format === 'date') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(
      value instanceof Date ? value.toISOString() : String(value)
    );
    return match ? `${MONTHS[Number(match[2]) - 1]} ${Number(match[3])}, ${match[1]}` : null;
  }
  // PostgreSQL may hand a decimal back as text.
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  if (format === 'number') return number.toLocaleString('en-US');
  return `$${number.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(number) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

/** Every rule of a Store Policy entry as readable text: `{ 'contact.hours': '…' | null }`. */
const valuesOf = (entry) =>
  Object.fromEntries(
    Object.entries(FIELDS).map(([rule, format]) => {
      const [group, name] = rule.split('.');
      return [rule, formatValue(entry?.[group]?.[name], format)];
    })
  );

const changesBetween = (before, after) =>
  Object.keys(FIELDS)
    .filter((rule) => (before[rule] ?? null) !== (after[rule] ?? null))
    .map((rule) => ({ rule, oldValue: before[rule] ?? null, newValue: after[rule] ?? null }));

// The storefront's placeholder: {{policy.contact.hours}}, with optional spaces inside the braces.
const PLACEHOLDER = /\{\{\s{0,5}policy\.([A-Za-z]{1,30}\.[A-Za-z]{1,30})\s{0,5}\}\}/g;

const rulesIn = (text) => [...String(text ?? '').matchAll(PLACEHOLDER)].map((match) => match[1]);

/** The text with its values filled in, or null when a value is empty or the name is unknown. */
const fill = (text, values) => {
  if (String(text).replace(PLACEHOLDER, '').includes('{{')) return null;
  let complete = true;
  const filled = String(text).replace(PLACEHOLDER, (_match, rule) => {
    if (!values[rule]) complete = false;
    return values[rule] ?? '';
  });
  return complete ? filled : null;
};

module.exports = { FIELDS, valuesOf, changesBetween, rulesIn, fill };
