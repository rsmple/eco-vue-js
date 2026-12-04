import plugin from 'tailwindcss/plugin.js'

import {DARK_SELECTOR} from '../constants.js'

/**
 * The boxes that set a size the derived sizes below are made of: by an arbitrary property class
 * (`[--nav-bar-width:0px]`), a `w-input-*`, `w-button-*` or `w-modal-wrapper-*` utility, or an inline style of a size
 * whose name ends as theirs do (`--w-modal-header-height`).
 */
const SIZE_SETTER_SELECTOR = [
  '[class*="[--"]',
  ...['w-input-h-', 'w-input-gap-', 'w-input-rounded-', 'w-button-h-', 'w-button-rounded-', 'w-modal-wrapper-p-', 'w-modal-wrapper-w-'].map(name => `[class*="${ name }"]`),
  ...['margin', 'width', 'height', 'gap', 'inner', 'bleed', 'rounded', 'padding'].map(ending => `[style*="-${ ending }:"]`),
].join(', ')

/**
 * Where the derived sizes are worked out again: the root, the boxes the kit's rules set a size on, and the size setters.
 * Every other box inherits them worked out. On every box (`*`), each restyle worked out every formula again, which made
 * up most of a list row's style time.
 */
const DERIVED_SIZES_SELECTOR = `:where(:root, body, .surface-root, .w-list-page, .w-list-page-content, .w-tooltip-dropdown, .w-modal-wrapper > *, ${ SIZE_SETTER_SELECTOR })`

/** In a modal: its content, and the size setters in it. */
const MODAL_DERIVED_SIZES_SELECTOR = `.w-modal-wrapper > *, .w-modal-wrapper :where(${ SIZE_SETTER_SELECTOR })`

const pluginDefault = plugin(function ({addBase, addUtilities, theme}) {
  addBase({
    [DERIVED_SIZES_SELECTOR]: {
      // Space outside the frame: past `--w-content-max-width` the frame stops growing and centres itself. An app that
      // sets `--left-margin` and `--right-margin` itself, such as to a frame width of its own, overrides it.
      '--w-left-margin': 'var(--left-margin, max(0px, (100vw - var(--vw-scroll-bar-width, 0px) - var(--w-content-max-width, 100vw) - var(--nav-bar-width, 0px) - min(var(--nav-bar-width, 0px) * 1000, var(--w-chrome-gap, 0px)) - var(--actions-bar-width, 0px) - min(var(--actions-bar-width, 0px) * 1000, var(--w-chrome-gap, 0px)) - var(--w-chrome-gap, 0px) * 2 - var(--inner-margin, 0px) * 2) / 2))',
      '--w-right-margin': 'var(--right-margin, var(--w-left-margin))',
      // A floating bar adds the chrome gap on the screen side, and another between it and the page.
      '--w-left-inner': 'calc(var(--w-left-margin, 0px) + var(--w-chrome-gap, 0px) + var(--nav-bar-width, 0px) + min(var(--nav-bar-width, 0px) * 1000, var(--w-chrome-gap, 0px)) + var(--inner-margin, 0px))',
      '--w-right-inner': 'calc(var(--w-right-margin, 0px) + var(--w-chrome-gap, 0px) + var(--actions-bar-width, 0px) + min(var(--actions-bar-width, 0px) * 1000, var(--w-chrome-gap, 0px)) + var(--inner-margin, 0px))',
      '--w-width-inner': 'calc(100vw - var(--vw-scroll-bar-width, 0px) - var(--w-left-inner, 0px) - var(--w-right-inner, 0px))',

      '--w-header-inner': 'calc(var(--header-height, 0px) + var(--w-chrome-gap, 0px) * 2)',
      // Under a list toolbar, the gap a page list keeps above it counts too.
      '--w-top-inner': 'calc(var(--w-header-inner) + min(var(--infinite-list-header-height, 0px) * 1000, var(--w-list-header-gap, 0px)) + var(--infinite-list-header-height, 0px))',
      // In a page list, the section's bottom edge stuck to the bottom of the screen counts too.
      '--w-bottom-inner': 'var(--w-list-end-inner, 0px)',
      '--w-height-inner': 'calc(100vh - var(--w-top-inner, 0px) - var(--w-bottom-inner, 0px))',

      // The page box: where sections and cards sit, the content box less the gutter they reach into.
      '--w-page-top': 'var(--w-header-inner)',
      '--w-page-bottom': 'var(--w-chrome-gap, 0px)',
      '--w-page-left': 'calc(var(--w-left-inner) - var(--w-page-bleed, 0px))',
      '--w-page-right': 'calc(var(--w-right-inner) - var(--w-page-bleed, 0px))',
      '--w-page-width': 'calc(100vw - var(--vw-scroll-bar-width, 0px) - var(--w-page-left) - var(--w-page-right))',
      '--w-page-height': 'calc(100vh - var(--w-page-top) - var(--w-page-bottom))',
    },
    // On phones nothing is beside the page: sections span the screen and the content keeps the inner margin, even where
    // the bars float off the screen edges.
    '@media (width < 40rem)': {
      [DERIVED_SIZES_SELECTOR]: {
        '--w-left-inner': 'calc(var(--w-left-margin, 0px) + var(--nav-bar-width, 0px) + var(--inner-margin, 0px))',
        '--w-right-inner': 'calc(var(--w-right-margin, 0px) + var(--actions-bar-width, 0px) + var(--inner-margin, 0px))',
        '--w-page-left': '0px',
        '--w-page-right': '0px',
      },
    },
    [MODAL_DERIVED_SIZES_SELECTOR]: {
      '--w-left-inner': 'var(--w-modal-wrapper-padding, 0px)',
      '--w-right-inner': 'var(--w-modal-wrapper-padding, 0px)',
      // The box's width: its own, unless the screen is narrower, as the box's max width keeps it.
      '--w-width-inner-out': 'calc(min(var(--w-modal-wrapper-width, 35rem), var(--w-modal-wrapper-max-width, 100vw - var(--vw-scroll-bar-width, 0px) - var(--inner-margin, 2rem) * 2)) - var(--scroll-bar-width, 0px))',
      '--w-width-inner': 'calc(var(--w-width-inner-out) - var(--w-left-inner, 0px) - var(--w-right-inner, 0px))',

      '--w-top-inner': 'calc(var(--w-modal-header-height, 0px) + var(--infinite-list-header-height, 0px))',
      '--w-bottom-inner': 'calc(var(--w-modal-footer-height, 0px) + var(--scroll-bar-width, 0px))',
      '--w-height-inner': 'calc(var(--w-modal-content-height, 0px) - var(--w-top-inner, 0px) - var(--w-bottom-inner, 0px))',
    },
  })

  addBase({
    '.w-input': {
      outline: 'none',

      '--input-autofill-bg': 'var(--w-input-bg, light-dark(var(--color-default), var(--color-default-dark)))',
      '--input-autofull-text': 'light-dark(var(--color-black-default), var(--color-gray-100))',

      '&:focus-visible': {
        outline: 'none',
      },

      '&[autocomplete="off"]': {
        '&::-webkit-contacts-auto-fill-button, &::-webkit-credentials-auto-fill-button': {
          visibility: 'hidden',
          display: 'none !important',
          'pointer-events': 'none',
          height: '0',
          width: '0',
          margin: '0',
        },
      },

      '&::-webkit-outer-spin-button, &::-webkit-inner-spin-button': {
        '-webkit-appearance': 'none',
        appearance: 'none',
        margin: '0',
      },

      '&:-webkit-autofill': {
        '&, &:hover, &:focus, &:active': {
          '-webkit-box-shadow': '0 0 0 30px var(--input-autofill-bg) inset !important',
          '-webkit-text-fill-color': 'var(--input-autofull-text) !important;',
        },
      },

      '&[type=number]': {
        '-moz-appearance': 'textfield',
        appearance: 'textfield',
      },

      '&::-webkit-textfield-decoration-container, &:focus::-webkit-textfield-decoration-container': {
        visibility: 'hidden',
        'pointer-events': 'none',
      },
    },
  })

  addBase({
    '*::-webkit-resizer': {
      transform: 'scale(2)',
      'transform-origin': 'top left',
      'background-size': '7px 7px',
      'background-position': 'top',
      color: 'light-dark(var(--color-gray-300), var(--color-gray-700))',
      '--resizer-bg': 'light-dark(var(--color-default), var(--color-default-dark))',
      'background-image': 'linear-gradient(135deg, currentColor 10%, var(--resizer-bg) 10%, var(--resizer-bg) 50%, currentColor 50%, currentColor 60%, var(--resizer-bg) 60%, var(--resizer-bg) 100%)',
    },
    '*:focus-visible': {
      outline: 'none',
    },
  })

  addBase({
    html: {
      'scrollbar-gutter': 'stable',
      'scrollbar-width': 'thin',
    },
    '.w-option': {
      'min-height': 'var(--w-option-height)',
      'border-radius': 'var(--w-option-rounded)',

      '--skeleton-height': 'var(--w-option-height)',
      '--skeleton-margin-y': '0px',
      '--w-skeleton-rounded': 'var(--w-option-rounded)',
    },
    '.w-option-has-bg, *:has(.w-option-has-bg) + .w-option-has-bg-input, .w-option-has-bg + .w-option-has-bg-input': {
      'padding-left': 'var(--w-option-padding)',
      'padding-right': 'var(--w-option-padding)',
    },
    '.w-option-has-bg .w-option-button': {
      'margin-right': 'calc(var(--w-option-padding) * -0.5)',
    },
    '.w-select-option': {
      padding: 'calc(var(--w-select-option-padding) / 2) var(--w-select-option-padding)',
    },
    [DERIVED_SIZES_SELECTOR]: {
      '--w-option-height': 'calc(var(--w-input-height,2.75rem) - (var(--w-input-gap,0.25rem) * 2) - 2px)',
      '--w-option-rounded': 'calc(var(--w-input-rounded,0.75rem) - var(--w-input-gap,0.25rem) - 1px)',
      '--w-option-padding': 'min(max(0.5rem, var(--w-input-rounded, 0.75rem)), calc(var(--w-input-height, 2.75rem) / 2 - var(--w-input-gap, 0.25rem) - 2px))',
      '--w-option-padding-y': 'calc((var(--w-option-height) - 1.5em) / 2)',
      '--w-select-option-padding': 'calc(var(--w-option-padding) + var(--w-input-gap,0.25rem) + 1px)',
      '--w-button-padding': 'min(max(0.5rem, var(--w-button-rounded, 1rem)), calc(var(--w-button-height, 2.75rem) / 2 - 2px))',
    },
    '.w-option-padding-y': {
      'padding-top': 'var(--w-option-padding-y)',
      'padding-bottom': 'var(--w-option-padding-y)',
    },
  })

  addBase({
    // The shift is kept in `--w-tip-shift`, so the cut in the border under the tip (`w-tip-edge-*`) follows the tip, which stays on the anchor.
    // The cut's copy, `--w-tip-cut-shift`, is the same shift for a mask position, where `50%` is half the frame less the cut (`--spacing(4) - 2px`).
    '.w-tooltip-center-x': {
      '--w-tip-shift': 'calc(min(100vw - var(--dropdown-x, 0px) - 50% - 12px, max((var(--dropdown-x, 0px) - 50% - 12px) * -1, 0px)))',
      '--w-tip-cut-shift': 'calc(min(100vw - var(--dropdown-x, 0px) - (50% + 0.5rem - 1px) - 12px, max((var(--dropdown-x, 0px) - (50% + 0.5rem - 1px) - 12px) * -1, 0px)))',
      transform: 'translate(var(--w-tip-shift), 0)',
    },
    '.w-tooltip-center-y': {
      '--w-tip-shift': 'calc(min(100vh - var(--dropdown-y, 0px) - 50% - 12px, max((var(--dropdown-y, 0px) - 50% - 12px) * -1, 0px)))',
      '--w-tip-cut-shift': 'calc(min(100vh - var(--dropdown-y, 0px) - (50% + 0.5rem - 1px) - 12px, max((var(--dropdown-y, 0px) - (50% + 0.5rem - 1px) - 12px) * -1, 0px)))',
      transform: 'translate(0, var(--w-tip-shift))',
    },
  })

  addBase({
    '.w-shine': {},
    '.w-shine-hidden': {
      '.w-shine': {display: 'none'},
    },
  })

  addBase({
    '.w-progress-striped': {
      '&::before': {
        content: '""',
        'background-image': 'linear-gradient(135deg, hsla(0,0%,100%,.125) 25%, transparent 0, transparent 50%, hsla(0,0%,100%,.125) 0, hsla(0,0%,100%,.125) 75%, transparent 0, transparent)',
        position: 'absolute',
        top: '0',
        left: '0',
        width: 'calc(100% + 40px)',
        height: '100%',
        'background-repeat': 'repeat',
        'background-size': '40px 40px',
        '@media (prefers-reduced-motion: no-preference)': {
          animation: theme('animation.move-horizontal'),
        },
      },
      [DARK_SELECTOR]: {
        '&::before': {
          'background-image': 'linear-gradient(135deg, hsla(0,0%,10%,.125) 25%, transparent 0, transparent 50%, hsla(0,0%,10%,.125) 0, hsla(0,0%,10%,.125) 75%, transparent 0, transparent)',
        },
      },
    },
  })

  addBase({
    '.w-select-field': {
      'padding-top': '0.3125rem',
      'padding-bottom': '0.3125rem',
      'align-items': 'center',
      'white-space': 'nowrap',
      overflow: 'hidden',
      'text-overflow': 'ellipsis',
    },
    '.group\\/model .w-select-field': {
      'padding-left': '0.75rem',
      'padding-right': '0.75rem',
    },

    '.w-skeleton': {
      position: 'relative',
      width: 'var(--skeleton-width,var(--skeleton-width-internal,70%))',
      height: 'var(--skeleton-height,1em)',
      'margin-block': 'var(--skeleton-margin-y,calc((1lh - 1em) / 2))',
      'vertical-align': 'top',
      'border-radius': 'var(--w-skeleton-rounded,0.5rem)',
      overflow: 'hidden',
      cursor: 'progress',
      display: 'inline-block',
      '&:not(.w-skeleton-static):before': {
        content: '""',
        position: 'absolute',
        top: '0',
        width: '100%',
        height: '100%',
        'background-image': 'linear-gradient(90deg, rgb(255 255 255 / 0), rgb(255 255 255 / var(--w-skeleton-opacity)), rgb(255 255 255 / 0))',
        '@media (prefers-reduced-motion: no-preference)': {
          animation: theme('animation.ticker'),
        },
      },
    },
  })

  addUtilities({
    '.w-skeleton-static': {
      '& .w-skeleton:before, &.w-skeleton:before': {
        display: 'none',
        animation: 'none',
      },
    },
  })

  addBase({
    '.w-tooltip-dropdown': {
      '--inner-margin': '4px',
      '--w-bottom-inner': '0px',
      '--w-top-inner': '0px',
      '--w-left-inner': '0px',
      '--w-right-inner': '0px',
    },
  })
})

export default pluginDefault
