import {createSystem, defaultConfig, defineConfig, defineRecipe} from '@chakra-ui/react';
import {colors, fontFamily, fontSizes, fontWeights, radii} from './tokens';

function tokens<T extends string | number>(values: Record<string, T>) {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, {value}]));
}

const button = defineRecipe({
  base: {
    borderRadius: 'button',
    borderWidth: '0',
    fontWeight: 'text.alternative',
    focusRingColor: 'border.brand',
    cursor: 'pointer',
  },
  variants: {
    size: {
      md: {
        textStyle: 'none',
        h: 'auto',
        minW: '0',
        px: '5',
        py: '2.5',
        fontSize: 'text.small',
        lineHeight: '1.5',
      },
    },
    variant: {
      solid: {
        bg: 'fill.brand',
        color: 'text.white',
        _hover: {bg: 'fill.brandHover'},
      },
      subtle: {bg: 'fill.gray', color: 'text.primary', _hover: {bg: 'fill.grayHover'}},
      plain: {p: '0', color: 'inherit', fontSize: 'inherit'},
    },
  },
});

const config = defineConfig({
  theme: {
    tokens: {
      colors: {text: tokens(colors.text), fill: tokens(colors.fill), border: tokens(colors.border)},
      fonts: {
        body: {value: fontFamily},
        heading: {value: fontFamily},
        mono: {value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'},
      },
      fontSizes: {heading: tokens(fontSizes.heading), text: tokens(fontSizes.text)},
      fontWeights: {heading: tokens(fontWeights.heading), text: tokens(fontWeights.text)},
      radii: tokens(radii),
    },
    layerStyles: {
      notice: {
        value: {bg: 'fill.brand/10', px: '4', py: '3', borderRadius: '8px', fontSize: '12px'},
      },
    },
    recipes: {
      button,
      input: defineRecipe({
        base: {
          borderRadius: '4px',
          '--focus-color': 'colors.border.brand',
          '--error-color': 'colors.border.danger',
        },
        variants: {
          size: {md: {'--input-height': '43px', fontSize: 'text.small', lineHeight: '1.5'}},
          variant: {
            outline: {
              bg: 'fill.white',
              borderColor: 'border.gray',
              focusVisibleRing: 'none',
              _focus: {borderColor: 'border.brand'},
              _invalid: {
                _focus: {
                  borderColor: 'border.danger',
                  outline: '2px solid {colors.border.brand}',
                  outlineOffset: '2px',
                },
              },
            },
          },
        },
      }),
    },
  },
  globalCss: {
    html: {
      bg: 'fill.gray',
      color: 'text.primary',
      fontSize: 'text.base',
      fontWeight: 'text.base',
    },
    h1: {overflowWrap: 'anywhere', fontSize: 'heading.3', fontWeight: 'heading.1'},
  },
});

export const system = createSystem(defaultConfig, config);
