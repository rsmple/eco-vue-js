---
group: Display
description: WIllustration and WIllustrationBadge — a canvas and a badge for drawing your own empty and restricted state pictures in theme shades and one accent, so they follow light, dark and any theme.
---

# Illustration

Pictures for states with nothing to show: an empty list, a hidden page, a finished task. The kit ships no ready-made pictures, because every app would then look the same. It ships the way to draw them: `WIllustration` is the canvas with the inks, `WIllustrationBadge` the focal badge. The drawings on this page are examples from the docs' garden domain. Your app draws its own from its own things.

## The approach

**Paint only with theme roles.** Every color in a drawing comes from the theme, so it follows light and dark mode, cards and any generated theme without separate assets. Don't use hex, `rgb()` or named colors.

- **Shades** carry the drawing: `fill-shade-1`, `fill-shade-2`, `fill-shade-3` are the text color mixed into the surface (7, 14 and 26% in light mode, 10, 18 and 32% in dark mode). `fill-surface-raised` is for sheets. `stroke-line` outlines every shape, so it reads even when a shade is close to the page.
- **The accent** is the tone of `semanticType`. Give it to the badge and at most one more thing, the hero of the picture, and keep the rest neutral. `SECONDARY` is a grey tone, for a state that should stay quiet. The accent appears in three ways:
  - **As material**, solid and shaded: `fill-tone-lit` for the side facing the light, `fill-tone-mid` for the side away from it, `fill-tone-deep` for stems and edges. They are the tone in fixed lightness steps, held in a band per mode, so a bright tone doesn't glare on a dark page.
  - **As light** given off by the hero: the `beam` gradient for a cone falling onto a surface, rings in `stroke-tone-mid` with falling opacity (`/70`, `/40`, `/20`) for a signal, a spot in `fill-tone-fill/20`, dashed `stroke-tone-line/60` marks on what the light reaches.
  - **On the badge**, the one solid disc in `tone-fill` with a `tone-soft` halo.

  A scene may also have no hero, like the greenhouse: then the badge is the only color.
- **Gradients** come from the canvas, through the `paint` slot prop: `paper` (sheet with volume), `shade` (soil, pots, depth), `beam`, and `wash` and `glow` for an occasional tinted glass or haze. Their ids are unique per instance.
- **Compose a base and a badge**: a scene in shades that shows what would be here, and a badge whose icon says why it isn't. The scene says *where*, the badge says *what state*, so never draw the state into the scene. Every picture takes `semanticType` and `icon` as props with defaults and passes them to the canvas and to the badge. One scene then serves several states: the empty bed with `IconSearch` for no results, `IconAdd` for nothing yet; the greenhouse with `IconLock` for private, `IconEyeSlash` for hidden.
- **Place the badge plainly**: upright, never skewed into the scene's projection, at a corner where it overlaps the scene's edge (lower right by default) or above the hero when the scene casts light from it, as the bed does.

<!-- @example Illustration/Basic -->

<DocsDemo name="Illustration/Basic" />

```vue
<template>
  <div class="grid gap-6 sm:grid-cols-3">
    <div
      v-for="item in ITEMS"
      :key="item.title"
      class="flex flex-col items-center gap-3 text-center"
    >
      <component
        :is="item.component"
        class="w-40"
      />

      <div class="font-semibold">
        {{ item.title }}
      </div>

      <div class="text-description text-sm">
        {{ item.description }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {markRaw} from 'vue'

import IllustrationEmptyBed from './parts/IllustrationEmptyBed.vue'
import IllustrationGreenhouseLocked from './parts/IllustrationGreenhouseLocked.vue'
import IllustrationHealthyPlant from './parts/IllustrationHealthyPlant.vue'

const ITEMS = [
  {component: markRaw(IllustrationEmptyBed), title: 'No plants in this bed', description: 'Nothing matches the filters. Try another bed or clear them.'},
  {component: markRaw(IllustrationGreenhouseLocked), title: 'This greenhouse is private', description: 'Ask its owner to share it with you.'},
  {component: markRaw(IllustrationHealthyPlant), title: 'Every plant is healthy', description: 'No pests or diseases reported this week.'},
]
</script>
```

<!-- @example-end -->

## Inks

Everything a drawing may paint with. The classes are Tailwind utilities, so opacity modifiers work (`fill-tone-fill/20`).

| Ink | Use |
| --- | --- |
| `fill-shade-1` | Faces toward the light, tops, rims, sheets in a scene. |
| `fill-shade-2` | Faces toward the light that stand upright. |
| `fill-shade-3` | Faces away from the light, soil, openings, doors. |
| `fill-surface-raised` | Paper and labels; `/40` over silhouettes for frosted glass; `stroke-surface-raised/70` for highlights. |
| `stroke-line` | The outline of every shape; `fill-line` for silhouettes seen through glass. |
| `fill-tone-lit` / `fill-tone-mid` | The hero, split along its spine: lit half toward the upper left, mid half away. |
| `stroke-tone-deep` | Stems, edges and the dark side of the hero. |
| `fill-tone-fill`, `stroke-tone-line` | Light given off by the hero, always with opacity. |
| `fill-tone-soft`, `fill-tone-on` | The badge's halo and glyph; use them for a custom glyph. |
| `paint.paper`, `paint.shade` | Gradients for volume: a sheet that lightens upward, a pot or soil that darkens downward. |
| `paint.beam` | A cone of light from the hero onto a surface. |
| `paint.wash`, `paint.glow` | Tinted glass and haze. Use rarely: a neutral scene reads better as material. |

<!-- @example Illustration/Inks -->

<DocsDemo name="Illustration/Inks" />

```vue
<template>
  <div class="grid grid-cols-4 gap-4 sm:grid-cols-6">
    <div
      v-for="ink in INKS"
      :key="ink.name"
      class="flex flex-col items-center gap-1"
    >
      <WIllustration
        v-slot="{paint}"
        :width="48"
        :height="48"
        class="w-12"
      >
        <rect
          x="4"
          y="4"
          width="40"
          height="40"
          rx="8"
          :fill="ink.paint ? paint[ink.paint] : undefined"
          :class="ink.class"
          class="stroke-line"
        />
      </WIllustration>

      <code class="text-xs">{{ ink.name }}</code>
    </div>
  </div>
</template>

<script lang="ts" setup>
import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'

const INKS: {name: string, class?: string, paint?: 'paper' | 'shade' | 'wash' | 'glow' | 'beam'}[] = [
  {name: 'shade-1', class: 'fill-shade-1'},
  {name: 'shade-2', class: 'fill-shade-2'},
  {name: 'shade-3', class: 'fill-shade-3'},
  {name: 'paper', paint: 'paper'},
  {name: 'shade', paint: 'shade'},
  {name: 'wash', paint: 'wash'},
  {name: 'glow', paint: 'glow'},
  {name: 'beam', paint: 'beam'},
  {name: 'tone-lit', class: 'fill-tone-lit'},
  {name: 'tone-mid', class: 'fill-tone-mid'},
  {name: 'tone-deep', class: 'fill-tone-deep'},
]
</script>
```

<!-- @example-end -->

## Tones

The same drawing in every `semanticType`: the leaves, rings and badge change, the shades stay.

<!-- @example Illustration/Tones -->

<DocsDemo name="Illustration/Tones" />

```vue
<template>
  <div class="grid grid-cols-3 gap-4 sm:grid-cols-6">
    <div
      v-for="type in Object.values(SemanticType)"
      :key="type"
      class="flex flex-col items-center gap-1"
    >
      <IllustrationHealthyPlant
        :semantic-type="type"
        class="w-24"
      />

      <span class="text-description text-xs">{{ type }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import IllustrationHealthyPlant from './parts/IllustrationHealthyPlant.vue'
</script>
```

<!-- @example-end -->

## Light and dark

At page size and inside a card, in a `.light` and a `.dark` island.

<!-- @example Illustration/Modes -->

<DocsDemo name="Illustration/Modes" />

```vue
<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <div
      v-for="mode in ['light', 'dark']"
      :key="mode"
      :class="mode"
      class="bg-surface text-accent grid gap-4 rounded-xl p-4"
    >
      <div class="flex flex-wrap items-end justify-around gap-2">
        <IllustrationEmptyBed class="w-30" />
        <IllustrationGreenhouseLocked class="w-30" />
        <IllustrationHealthyPlant class="w-30" />
      </div>

      <div class="surface-card flex items-end justify-around gap-2 rounded-lg p-2">
        <IllustrationEmptyBed class="w-16" />
        <IllustrationGreenhouseLocked class="w-16" />
        <IllustrationHealthyPlant class="w-16" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import IllustrationEmptyBed from './parts/IllustrationEmptyBed.vue'
import IllustrationGreenhouseLocked from './parts/IllustrationGreenhouseLocked.vue'
import IllustrationHealthyPlant from './parts/IllustrationHealthyPlant.vue'
</script>
```

<!-- @example-end -->

## Draw your own

Start a picture from this shape, in your app next to the views that show it:

```vue
<template>
  <WIllustration
    v-slot="{paint}"
    :semantic-type="semanticType"
  >
    <!-- the scene: faces in shades, outlines in stroke-line -->
    <!-- the hero, if any: tone-lit / tone-mid, light with paint.beam or tone opacity -->

    <WIllustrationBadge
      :x="120"
      :y="86"
      :icon="icon"
    />
  </WIllustration>
</template>

<script lang="ts" setup>
import {SemanticType} from 'eco-vue-js/dist/utils/SemanticType'

import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'
import WIllustrationBadge from 'eco-vue-js/dist/components/Illustration/WIllustrationBadge.vue'

import IconSearch from 'eco-vue-js/dist/assets/icons/IconSearch'

withDefaults(defineProps<{
  semanticType?: SemanticType
  icon?: SVGComponent
}>(), {
  semanticType: SemanticType.PRIMARY,
  icon: () => IconSearch,
})
</script>
```

- **One scene per place, not per state.** Name it after what it shows (`IllustrationEmptyBed`), and pass the state in through `icon` and `semanticType` where it is used.
- **Draw order**: faces away from the viewer first, then the faces toward it, then what is inside or seen through, then outlines and highlights, the hero, its light, and the badge last.
- **Check it** in the docs' light and dark islands, inside a card at `w-16`, and in every `semanticType` and a few generated themes. A scene that disappears in a card needs stronger outlines, not darker shades.

## When something is missing

The approach grows from the drawings that need it. Before adding anything, try what exists: another scene, another icon, another tone.

- **A glyph the kit has no icon for**: draw it in the badge's default slot, around 0,0 within a radius of about 8, with strokes only. If several apps need it, add it to the kit's icons instead.
- **A color the inks don't give**: don't reach for a raw color or a theme variable outside this list. Raise it for the kit: a new ink is added to `w-illustration` for every picture, defined from the theme roles, and it must hold in light and dark mode, in cards and in generated themes.
- **A new gradient**: same as a new ink. Gradients live in `WIllustration` and come through `paint`, so their ids stay unique.
- **A new way to use the accent or a new kind of scene**: draw it as a picture in your app first. When it works, add it to the kit's examples on this page, with the rule it shows under the approach or the drawing rules.

## Drawing rules

- Draw on the default 160×120 canvas and size the picture with `class`: `w-40` on a page, `w-30` in a list, `w-16` in a card. Keep the scene within about 30–130 × 5–110 and leave room for the badge (radius 20 with its halo). Set `width` and `height` only for a picture of another shape.
- Strokes are 2 units wide with round caps and joins; badge glyphs are 3. They scale with the picture.
- Draw in a 2:1 isometric projection: edges run along (2, 1) and (2, −1), so a box's top is a diamond twice as wide as it is tall, and verticals stay vertical. Round things are ellipses with `ry` a fifth to a half of `rx`. Mixing a front view into it makes the picture look rotated.
- Light comes from the upper left. Draw objects with three faces: top in `shade-1`, the face toward the light in `shade-2`, the face away in `shade-3`. Split a hero the same way into `tone-lit` and `tone-mid`.
- Keep it flat vector: no blur, soft shadows, outer glows or text in the picture. One accent per picture.
- Neutral scenes are made of material, not tinted washes: frosted glass is `fill-surface-raised/40` over silhouettes in `fill-line`, highlights are `stroke-surface-raised/70`.
- Draw no people or brand marks. Draw the things of your domain.
- The SVG is hidden from screen readers: put the meaning in the text next to it.

## API

<!-- @api WIllustration -->

### WIllustration

```ts
import WIllustration from 'eco-vue-js/dist/components/Illustration/WIllustration.vue'
```

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `semanticType` | `SemanticType` | `SemanticType.PRIMARY` | The accent: the hero, the badge and any light take this tone, everything else stays in shades. |
| `width` | `number` | `160` | Width of the drawing in its own units, and its default size in px. |
| `height` | `number` | `120` | Height of the drawing in its own units, and its default size in px. |

#### Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `{ paint: IllustrationPaint; }` | The drawing. `paint` holds the shared gradients as `fill` or `stroke` values. |

<!-- @api-end -->

<!-- @api WIllustrationBadge -->

### WIllustrationBadge

```ts
import WIllustrationBadge from 'eco-vue-js/dist/components/Illustration/WIllustrationBadge.vue'
```

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `x` | `number` | **required** | Center of the badge in the drawing's units. |
| `y` | `number` | **required** | Center of the badge in the drawing's units. |
| `icon` | `SVGComponent` | — | A kit icon for the glyph, drawn in on-tone with a stroke as heavy as the drawing's. |

#### Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | A custom glyph instead of `icon`, drawn around 0,0 within a radius of about 8: strokes are on-tone, fills need `fill-tone-on`. |

<!-- @api-end -->
