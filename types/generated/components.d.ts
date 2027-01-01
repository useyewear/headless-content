import type { Schema, Struct } from '@strapi/strapi';

export interface CmsHelpLink extends Struct.ComponentSchema {
  collectionName: 'components_cms_help_links';
  info: {
    description: 'A related page shown under a help answer.';
    displayName: 'Help Link';
    icon: 'link';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    url: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
  };
}

export interface CmsPageStyle extends Struct.ComponentSchema {
  collectionName: 'components_cms_page_styles';
  info: {
    description: "This page's own look. A field left empty takes the value of the shared CMS Page Style entry.";
    displayName: 'Page Style';
    icon: 'brush';
  };
  attributes: {
    accentColor: Schema.Attribute.String;
    accordionMarker: Schema.Attribute.Enumeration<['caret', 'plus']>;
    accordionStart: Schema.Attribute.Enumeration<['collapsed', 'asWritten']>;
    accordionStyle: Schema.Attribute.Enumeration<['cards', 'lines']>;
    contentWidth: Schema.Attribute.Enumeration<
      ['full', 'threeQuarters', 'twoThirds', 'half']
    >;
  };
}

export interface ConfigurationLayout extends Struct.ComponentSchema {
  collectionName: 'components_configuration_layouts';
  info: {
    displayName: 'layout';
  };
  attributes: {
    hideGallery: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hidePrice: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideRxHero: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideSpecs: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    hideVariantSelection: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>;
  };
}

export interface PolicyContact extends Struct.ComponentSchema {
  collectionName: 'components_policy_contact';
  info: {
    description: 'How to reach support.';
    displayName: 'Policy: Contact';
    icon: 'phone';
  };
  attributes: {
    email: Schema.Attribute.Email;
    hours: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
    phone: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
  };
}

export interface PolicyEzRefill extends Struct.ComponentSchema {
  collectionName: 'components_policy_ez_refill';
  info: {
    description: 'The EZ Refill subscription offer.';
    displayName: 'Policy: EZ Refill';
    icon: 'repeat';
  };
  attributes: {
    discountPercent: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 100;
          min: 0;
        },
        number
      >;
  };
}

export interface PolicyFreeShipping extends Struct.ComponentSchema {
  collectionName: 'components_policy_free_shipping';
  info: {
    description: 'The free shipping offer.';
    displayName: 'Policy: Free Shipping';
    icon: 'gift';
  };
  attributes: {
    country: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    deliveryTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    exclusions: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 1000;
      }>;
    minimumOrder: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    shortText: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
  };
}

export interface PolicyPayment extends Struct.ComponentSchema {
  collectionName: 'components_policy_payment';
  info: {
    description: 'Payment methods accepted today.';
    displayName: 'Policy: Payment';
    icon: 'priceTag';
  };
  attributes: {
    fsaHsa: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 500;
      }>;
    methods: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 500;
      }>;
  };
}

export interface PolicyPriceMatch extends Struct.ComponentSchema {
  collectionName: 'components_policy_price_match';
  info: {
    description: 'The price match guarantee. The page, the form and the answer read from here.';
    displayName: 'Policy: Price Match';
    icon: 'check';
  };
  attributes: {
    claimDays: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 3650;
          min: 0;
        },
        number
      >;
    excludedPrices: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
    excludedStores: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
    extraPercent: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 100;
          min: 0;
        },
        number
      >;
    extraPercentOf: Schema.Attribute.Enumeration<
      ['the difference', 'their total price']
    >;
    freeShipping: Schema.Attribute.Boolean;
    priceIncludes: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    refundTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    replyTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    requestsBeforeOrder: Schema.Attribute.Boolean;
  };
}

export interface PolicyReturns extends Struct.ComponentSchema {
  collectionName: 'components_policy_returns';
  info: {
    description: 'Return window, fees and refund time. Leave a fee empty when it is not charged.';
    displayName: 'Policy: Returns';
    icon: 'refresh';
  };
  attributes: {
    contactLensDays: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 3650;
          min: 0;
        },
        number
      >;
    contactLensLateExchangeFee: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    days: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 3650;
          min: 0;
        },
        number
      >;
    defectDays: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 3650;
          min: 0;
        },
        number
      >;
    exchangeTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    holidayDays: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 3650;
          min: 0;
        },
        number
      >;
    holidayOrdersFrom: Schema.Attribute.Date;
    holidayOrdersTo: Schema.Attribute.Date;
    labCancellationFee: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    labelFee: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    nonReturnable: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 1000;
      }>;
    refundTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    restockingFee: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    whoPays: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
  };
}

export interface PolicyRewards extends Struct.ComponentSchema {
  collectionName: 'components_policy_rewards';
  info: {
    description: 'What points are worth and when they or their coupons expire.';
    displayName: 'Policy: EZ Points';
    icon: 'star';
  };
  attributes: {
    couponMinimumOrder: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    couponValidity: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    couponValue: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    dollarsPerPoint: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          max: 10000;
          min: 0;
        },
        number
      >;
    pointsActiveAfterDays: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 3650;
          min: 0;
        },
        number
      >;
    pointsExpiry: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    pointsForCoupon: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 100000;
          min: 0;
        },
        number
      >;
  };
}

export interface PolicyShipping extends Struct.ComponentSchema {
  collectionName: 'components_policy_shipping';
  info: {
    description: 'Where we ship and how long orders take to leave. Describes the site admin settings; it does not change them.';
    displayName: 'Policy: Shipping';
    icon: 'globe';
  };
  attributes: {
    contactLensProcessingTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    longText: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 1000;
      }>;
    orderCutoff: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    processingTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    rxProcessingTime: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    shipsWorldwide: Schema.Attribute.Boolean;
    shortText: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
  };
}

export interface PolicyWarranty extends Struct.ComponentSchema {
  collectionName: 'components_policy_warranty';
  info: {
    description: 'How long the warranty lasts and what it covers.';
    displayName: 'Policy: Warranty';
    icon: 'shield';
  };
  attributes: {
    coverage: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 1000;
      }>;
    period: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
  };
}

export interface SectionsDescription extends Struct.ComponentSchema {
  collectionName: 'components_sections_descriptions';
  info: {
    displayName: 'description';
  };
  attributes: {
    body: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        'plugin::ckeditor5.CKEditor',
        {
          preset: 'defaultHtml';
        }
      >;
    defaultExpanded: Schema.Attribute.Boolean;
    source: Schema.Attribute.Enumeration<
      ['product', 'cms', 'cmsWithProductFallback']
    > &
      Schema.Attribute.DefaultTo<'product'>;
  };
}

export interface SectionsHeroBanner extends Struct.ComponentSchema {
  collectionName: 'components_sections_hero_banners';
  info: {
    displayName: 'heroBanner';
  };
  attributes: {
    disclaimer: Schema.Attribute.Text;
    heightPx: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 900;
          min: 120;
        },
        number
      > &
      Schema.Attribute.DefaultTo<380>;
    image: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'>;
    ImageUrl: Schema.Attribute.Text;
    links: Schema.Attribute.Component<'shared.links', true>;
    mobileHeightPx: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 900;
          min: 120;
        },
        number
      > &
      Schema.Attribute.DefaultTo<350>;
    mobileImage: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios'
    >;
    mobileImageUrl: Schema.Attribute.Text;
    subtitle: Schema.Attribute.Text;
    title: Schema.Attribute.String;
  };
}

export interface SharedGallery extends Struct.ComponentSchema {
  collectionName: 'components_shared_galleries';
  info: {
    displayName: 'gallery';
  };
  attributes: {
    images: Schema.Attribute.Media<
      'images' | 'files' | 'videos' | 'audios',
      true
    >;
    source: Schema.Attribute.Enumeration<
      ['product', 'cms', 'cmsWithProductFallback']
    >;
  };
}

export interface SharedLinks extends Struct.ComponentSchema {
  collectionName: 'components_shared_links';
  info: {
    displayName: 'links';
  };
  attributes: {
    action: Schema.Attribute.Enumeration<['openLenses', 'anchor', 'url']> &
      Schema.Attribute.DefaultTo<'anchor'>;
    href: Schema.Attribute.Text;
    label: Schema.Attribute.String;
  };
}

export interface SharedMedia extends Struct.ComponentSchema {
  collectionName: 'components_shared_media';
  info: {
    displayName: 'Media';
    icon: 'file-video';
  };
  attributes: {
    file: Schema.Attribute.Media<'images' | 'files' | 'videos'>;
  };
}

export interface SharedQuote extends Struct.ComponentSchema {
  collectionName: 'components_shared_quotes';
  info: {
    displayName: 'Quote';
    icon: 'indent';
  };
  attributes: {
    body: Schema.Attribute.Text;
    title: Schema.Attribute.String;
  };
}

export interface SharedRichText extends Struct.ComponentSchema {
  collectionName: 'components_shared_rich_texts';
  info: {
    description: '';
    displayName: 'Rich text';
    icon: 'align-justify';
  };
  attributes: {
    body: Schema.Attribute.RichText;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    description: '';
    displayName: 'Seo';
    icon: 'allergies';
    name: 'Seo';
  };
  attributes: {
    metaDescription: Schema.Attribute.Text & Schema.Attribute.Required;
    metaTitle: Schema.Attribute.String & Schema.Attribute.Required;
    shareImage: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedSlider extends Struct.ComponentSchema {
  collectionName: 'components_shared_sliders';
  info: {
    description: '';
    displayName: 'Slider';
    icon: 'address-book';
  };
  attributes: {
    files: Schema.Attribute.Media<'images', true>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'cms.help-link': CmsHelpLink;
      'cms.page-style': CmsPageStyle;
      'configuration.layout': ConfigurationLayout;
      'policy.contact': PolicyContact;
      'policy.ez-refill': PolicyEzRefill;
      'policy.free-shipping': PolicyFreeShipping;
      'policy.payment': PolicyPayment;
      'policy.price-match': PolicyPriceMatch;
      'policy.returns': PolicyReturns;
      'policy.rewards': PolicyRewards;
      'policy.shipping': PolicyShipping;
      'policy.warranty': PolicyWarranty;
      'sections.description': SectionsDescription;
      'sections.hero-banner': SectionsHeroBanner;
      'shared.gallery': SharedGallery;
      'shared.links': SharedLinks;
      'shared.media': SharedMedia;
      'shared.quote': SharedQuote;
      'shared.rich-text': SharedRichText;
      'shared.seo': SharedSeo;
      'shared.slider': SharedSlider;
    }
  }
}
