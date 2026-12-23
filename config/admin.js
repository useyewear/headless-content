// The storefront environments a CMS Page draft can be previewed on. Never production.
const PREVIEW_ORIGINS = [
  'https://dev.ezcontacts.com',
  'https://staging.ezcontacts.com',
  'https://preprod.ezcontacts.com',
];
const CMS_PAGE_UID = 'api::cms-page.cms-page';
// One path segment as the storefront accepts it: lowercase words joined by single hyphens.
const PATH_SEGMENT = /^[a-z0-9]+(-[a-z0-9]+)*$/;

module.exports = ({ env }) => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET'),
  },
  apiToken: {
    salt: env('API_TOKEN_SALT'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT'),
    },
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
  },
  /**
   * The Preview button of a CMS Page opens its draft on the storefront:
   *   <PREVIEW_ORIGIN>/data/cms-preview/<section>/<slug>?secret=<PREVIEW_SECRET>
   * The storefront turns the secret into a cookie at once and shows the draft, uncached, with links
   * to the same draft on the other environments.
   *
   * PREVIEW_SECRET  the storefront's CMS_PREVIEW_SECRET (the same on dev, staging and preprod).
   *                 Without it the button is not shown.
   * PREVIEW_ORIGIN  where the button opens first: one of the origins above, optionally with a
   *                 deployment prefix (https://staging.ezcontacts.com/p/aws). Default: staging.
   */
  preview: {
    enabled: true,
    config: {
      allowedOrigins: PREVIEW_ORIGINS,
      async handler(uid, { documentId, status }) {
        const secret = env('PREVIEW_SECRET');
        if (uid !== CMS_PAGE_UID || !secret) return null;

        const origin = env('PREVIEW_ORIGIN', 'https://staging.ezcontacts.com/p/cf').replace(/\/+$/, '');
        if (!PREVIEW_ORIGINS.some((allowed) => origin === allowed || origin.startsWith(`${allowed}/`))) {
          return null;
        }

        const entry = await strapi.documents(uid).findOne({
          documentId,
          status: 'draft',
          fields: ['section', 'slug'],
          populate: { prefix: { fields: ['path'] } },
        });
        // The chosen Content Prefix (/content/) decides; `section` is what older entries still carry.
        const first = String(entry?.prefix?.path ?? '').replace(/\//g, '') || entry?.section;
        const segments = [first, ...String(entry?.slug ?? '').split('/')].filter(Boolean);
        if (!first || !segments.every((segment) => PATH_SEGMENT.test(segment))) return null;
        const path = segments.join('/');

        // The Published tab shows the page as visitors get it.
        if (status === 'published') return `${origin}/${path}`;
        return `${origin}/data/cms-preview/${path}?secret=${encodeURIComponent(secret)}`;
      },
    },
  },
});
