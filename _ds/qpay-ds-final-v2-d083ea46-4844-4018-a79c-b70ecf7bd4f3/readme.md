# Qpay Design System

Design tokens and component library for Qpay, derived from the PrimeVue-based `packages/ui-kit/base-ui` Vue codebase (component source paths noted in each `.d.ts`). Components are React recreations of the original Vue (`VButton` ⇄ `v-button.vue`, etc.) matching visual/prop contracts, not implementations.

## Components

55 components, grouped by directory:

- **Alerts**: `VMessage`
- **Avatars**: `VAvatar`, `VAvatarGroup`
- **Badges**: `VBadge`, `VKbd`
- **Buttons**: `VButton`, `VButtonGroup`
- **Cards**: `VCard`, `VCarrierCard`, `VKpiCard`, `VPlanCard`, `VPlanStackCard`, `VReceipt`, `VServiceCard`
- **Chips**: `VChip`
- **Compliance**: `VDisclosure`
- **Feedback**: `VEmptyState`
- **Forms**: `VExtForm`, `VFormActions`, `VFormControl`, `VFormGroup`, `VFormHeader`, `VFormLabel`, `VFormMessage`
- **Headers**: `VFlowHead`
- **Icons**: `VIcon`
- **Inputs**: `VAutoComplete`, `VCheckbox`, `VDatePicker`, `VFileUpload`, `VInputMask`, `VInputNumber`, `VInputOtp`, `VInputSearch`, `VInputText`, `VListbox`, `VPhoneKeypad`, `VRadioButton`, `VSelect`, `VSelectButton`, `VTextarea`, `VToggleSwitch`
- **Misc**: `VDivider`
- **Overlays**: `VConfirmDialog`, `VConfirmDrawer`, `VDialog`, `VDrawer`, `VInventoryDrawer`, `VLoader`, `VMenu`, `VPlanDetailDrawer`, `VPopover`
- **Panels**: `VAccordion` (with `VAccordionHeader`, `VAccordionContent`, `VAccordionPanel`), `VExtPanel`, `VPanel`
- **Progress**: `VProgressBar`, `VProgressSpinner`, `VSkeleton`
- **Steppers**: `VStepper` (with `VStep`, `VStepItem`, `VStepList`, `VStepPanel`, `VStepPanels`)
- **Tables**: `VDataTable`
- **Tabs**: `VTabs` (with `VTab`, `VTabList`, `VTabPanel`, `VTabPanels`)
- **Toasts**: `VToast`
- **Tooltips**: `VCustomTooltip`

## Tokens

- `tokens/colors.css` — PrimeVue-style palette (`--p-primary-*`, `--p-surface-*`, semantic red/green/blue/yellow/sage/orange/moss ramps) plus a `:root[data-theme="dark"]` scope.
- `tokens/typography.css` — Geist / Geist Mono, font sizes, letter-spacing tokens.
- `tokens/spacing.css`, `tokens/radii.css`, `tokens/shadows.css` — spacing, radius, elevation.

## Assets

No logo files were provided — the Qpay name is rendered in plain type wherever a mark would go (see `thumbnail.html`).

## Index

- `styles.css` — root stylesheet, imports all tokens.
- `tokens/` — CSS custom properties.
- `components/<Group>/<Name>/` — one component per directory (`.tsx` + `.d.ts` + `.html` card).
- `thumbnail.html` — project homepage tile.
