import {
  defaultHtmlPreset,
  defaultMarkdownPreset,
  setPluginConfig,
} from '@_sh/strapi-plugin-ckeditor';

/**
 * How the storefront draws the markup a CMS Page may hold beyond plain text, so the editor shows it
 * the same way: an accordion panel (<details><summary>), blocks side by side (.cms-columns) and the
 * placeholder of a widget (data-cms-widget). Mirrors CmsPageBody.styles.ts in the storefront.
 *
 * A panel is always shown open here, whatever the page does: a closed one could not be edited.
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
    content: '+';
    position: absolute;
    top: 50%;
    right: 25px;
    transform: translateY(-50%);
    font-size: 28px;
    font-weight: 300;
    line-height: 1;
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

export default {
  register() {
    // Both of the plugin's presets are named: a list replaces the default one.
    setPluginConfig({
      presets: [{ ...defaultHtmlPreset, styles: CMS_PAGE_STYLES }, defaultMarkdownPreset],
    });
  },
};
