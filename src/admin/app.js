import {
  defaultHtmlPreset,
  defaultMarkdownPreset,
  setPluginConfig,
} from '@_sh/strapi-plugin-ckeditor';
import { getFetchClient, useForm } from '@strapi/strapi/admin';
import * as React from 'react';

/**
 * How the storefront draws the markup a CMS Page may hold beyond plain text, so the editor shows it
 * the same way: an accordion panel (<details><summary>), blocks side by side (.cms-columns) and the
 * placeholder of a widget (data-cms-widget). Mirrors CmsPageBody.styles.ts in the storefront.
 *
 * A panel is always shown open here, whatever the page does: a closed one could not be edited
 * (on the storefront every panel starts closed). The accent colour and the accordion style come
 * from the CMS Page Style entry, read once when the admin loads (see bootstrap below).
 */
const CMS_PAGE_STYLES = `
  .ck-content details {
    display: block;
    margin: 0 0 12px;
    padding: 0 25px 15px;
    background: #fff;
    color: #313030;
    border: 1px solid #e6e6e6;
    border-radius: 4px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }
  [data-cms-accordion='lines'] .ck-content details {
    padding: 0 0 15px;
    background: none;
    border: 0;
    border-bottom: 1px solid #e6e6e6;
    border-radius: 0;
    box-shadow: none;
  }
  [data-cms-accordion='lines'] .ck-content details > summary {
    margin: 0;
    padding: 15px 40px 15px 0;
  }
  [data-cms-accordion='lines'] .ck-content details > summary::after {
    right: 5px;
  }
  .ck-content details > summary,
  .ck-content h3,
  .ck-content h4,
  .ck-content h5,
  .ck-content h6 {
    color: var(--cms-accent, inherit);
  }
  .ck-content details::details-content {
    display: block;
    content-visibility: visible;
    height: auto;
  }
  .ck-content details > summary {
    position: relative;
    display: block;
    margin: 0 -25px;
    padding: 15px 55px 15px 25px;
    font-size: 18px;
    line-height: 28px;
    list-style: none;
  }
  .ck-content details > summary::-webkit-details-marker {
    display: none;
  }
  .ck-content details > summary::after {
    content: '';
    position: absolute;
    top: 50%;
    right: 25px;
    width: 9px;
    height: 9px;
    border-left: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: translateY(-70%) rotate(-45deg);
  }
  .ck-content .cms-columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 24px;
    align-items: start;
    margin: 1em 0;
    padding: 8px;
    outline: 1px dashed #c8c8c8;
  }
  .ck-content [data-cms-widget] {
    margin: 1em 0;
    padding: 24px;
    text-align: center;
    color: #666;
    background: #f4f4f4;
    border: 1px dashed #c8c8c8;
    border-radius: 4px;
  }
  .ck-content [data-cms-widget]::before {
    content: 'Widget: ' attr(data-cms-widget);
  }
`;

/**
 * "Publish to…" beside Publish on a CMS Page: a tick-box per environment the published page is
 * served on (the entry's onDev, onStaging, onPreprod and onProduction fields). Apply writes the
 * choice into the open form, exactly as ticking the fields would; Save or Publish then stores it.
 * It never calls the server itself.
 *
 * Production is the strict one, as on the storefront: its box is ticked only when the entry says
 * so, and an entry that never chose is not on production. The test sites are ticked unless the
 * entry unticked them.
 */
const CMS_PAGE_UID = 'api::cms-page.cms-page';
const PUBLISH_ENVIRONMENTS = [
  ['onDev', 'Dev'],
  ['onStaging', 'Staging'],
  ['onPreprod', 'Preprod'],
  ['onProduction', 'Production'],
];

const PublishToForm = ({ onClose }) => {
  const values = useForm('PublishTo', (state) => state.values);
  const onChange = useForm('PublishTo', (state) => state.onChange);
  const [picked, setPicked] = React.useState(() =>
    Object.fromEntries(
      PUBLISH_ENVIRONMENTS.map(([field]) => [
        field,
        field === 'onProduction' ? values?.[field] === true : values?.[field] !== false,
      ])
    )
  );
  const h = React.createElement;
  return h(
    'div',
    { style: { padding: 24, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 } },
    h('p', null, 'A published page is served only on the environments ticked here. Production stays off until you tick it.'),
    ...PUBLISH_ENVIRONMENTS.map(([field, label]) =>
      h(
        'label',
        { key: field, style: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' } },
        h('input', {
          type: 'checkbox',
          checked: picked[field],
          onChange: (event) => setPicked({ ...picked, [field]: event.target.checked }),
        }),
        label
      )
    ),
    h(
      'div',
      { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 } },
      h('button', { type: 'button', onClick: onClose, style: { padding: '8px 16px' } }, 'Cancel'),
      h(
        'button',
        {
          type: 'button',
          style: { padding: '8px 16px', fontWeight: 600 },
          onClick: () => {
            PUBLISH_ENVIRONMENTS.forEach(([field]) => onChange(field, picked[field]));
            onClose();
          },
        },
        'Apply, then press Publish'
      )
    )
  );
};

const PublishToAction = ({ model }) => {
  if (model !== CMS_PAGE_UID) return null;
  return {
    label: 'Publish to…',
    position: 'panel',
    variant: 'secondary',
    dialog: { type: 'modal', title: 'Publish to', content: PublishToForm },
  };
};

/**
 * "Add from file" above the list of Policy Places: a JSON file with a list of places, each with the
 * fields of the type. A name that is already there is skipped, so a file can be loaded again.
 * It saves through the same address as the edit form, with the permissions of who is signed in.
 */
const POLICY_PLACE_UID = 'api::policy-place.policy-place';
const POLICY_PLACES_URL = `/content-manager/collection-types/${POLICY_PLACE_UID}`;

const loadPolicyPlaces = async (file) => {
  const places = JSON.parse(await file.text());
  if (!Array.isArray(places)) throw new Error('The file must hold a list of places.');
  const { get, post } = getFetchClient();
  const count = { added: 0, skipped: 0, failed: [] };
  const names = new Set();
  for (let page = 1, pages = 1; page <= pages; page += 1) {
    const { data } = await get(`${POLICY_PLACES_URL}?page=${page}&pageSize=100`);
    data.results.forEach(({ name }) => names.add(name));
    pages = data.pagination.pageCount;
  }
  for (const place of places) {
    try {
      if (names.has(place.name)) {
        count.skipped += 1;
        continue;
      }
      await post(POLICY_PLACES_URL, place);
      names.add(place.name);
      count.added += 1;
    } catch (error) {
      count.failed.push(`${place?.name ?? 'no name'}: ${error.message}`);
    }
  }
  return count;
};

const AddPlacesFromFile = () => {
  const input = React.useRef(null);
  const [busy, setBusy] = React.useState(false);
  const h = React.createElement;
  if (!window.location.pathname.includes(POLICY_PLACE_UID)) return null;
  const onChange = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const { added, skipped, failed } = await loadPolicyPlaces(file);
      window.alert(
        [`Added ${added}, already there ${skipped}, failed ${failed.length}.`, ...failed].join('\n')
      );
      if (added) window.location.reload();
    } catch (error) {
      window.alert(`The file could not be read. ${error.message}`);
    }
    setBusy(false);
  };
  return h(
    React.Fragment,
    null,
    h('input', { ref: input, type: 'file', accept: '.json', hidden: true, onChange }),
    h(
      'button',
      {
        type: 'button',
        disabled: busy,
        onClick: () => input.current.click(),
        style: { padding: '8px 12px', fontSize: 12, fontWeight: 600, color: '#4945ff', cursor: 'pointer' },
      },
      busy ? 'Adding…' : 'Add from file'
    )
  );
};

export default {
  register() {
    // Both of the plugin's presets are named: a list replaces the default one.
    setPluginConfig({
      presets: [{ ...defaultHtmlPreset, styles: CMS_PAGE_STYLES }, defaultMarkdownPreset],
    });
  },

  // The editor follows the CMS Page Style entry. Read once per load of the admin, so a change to
  // that entry shows in the editors after a reload. Any failure leaves the default look.
  async bootstrap(app) {
    try {
      app
        .getPlugin('content-manager')
        .apis.addDocumentAction((actions) => [...actions, PublishToAction]);
    } catch {
      // An admin without this API keeps working; the four fields stay editable in the form.
    }
    try {
      app
        .getPlugin('content-manager')
        .injectComponent('listView', 'actions', { name: 'policy-places-file', Component: AddPlacesFromFile });
    } catch {
      // Places can still be added one by one.
    }
    try {
      const { get } = getFetchClient();
      const { data } = await get('/content-manager/single-types/api::cms-page-style.cms-page-style');
      const style = data?.data ?? data ?? {};
      const root = document.documentElement;
      if (style.accordionStyle === 'lines' || style.accordionStyle === 'cards') {
        root.dataset.cmsAccordion = style.accordionStyle;
      }
      if (/^#[0-9a-fA-F]{6}$/.test(style.accentColor ?? '')) {
        root.style.setProperty('--cms-accent', style.accentColor);
      }
    } catch {
      // Not signed in yet, no permission, or the entry was never saved.
    }
  },
};
