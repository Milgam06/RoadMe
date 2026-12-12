<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Task scope and completion

- Identify the requested outcome and any explicit limits before editing. Inspect the relevant code, callers, types, and configuration to determine the smallest change that fully works. Do not add unrelated features or abstractions.
- Respect an explicit file or scope limit. If a correct solution requires work outside it, explain the constraint instead of silently expanding the change or hiding a type mismatch with an unsafe assertion.
- Read the final diff and run checks appropriate to the change. Verify changed UI behavior in the browser when possible. Report what was actually verified and any remaining limitation without claiming unperformed checks passed.

<!-- BEGIN:personal-code-style -->

## Code style and implementation preferences

Apply these preferences after inspecting the project's language, framework, and nearby code. Prioritize correctness, security, and readability. Do not rename unrelated code or generated code to enforce these preferences. Do not add a dependency solely to match an example below.

### General rules

- **Follow existing structure** - Place code within the project's established feature and folder structure. Reuse existing utilities and patterns before creating new ones.
- **Keep changes scoped** - Complete the requested behavior without adding speculative caching, refetching, formatting, configuration, or abstractions.
- **Use descriptive names** - Name values and functions by their domain meaning and actual behavior. Avoid vague names such as `data`, `value`, `flag`, and `handleConfirm` when a more precise name is available.
- **Name types and enums consistently** - In TypeScript, prefix newly declared `type` aliases and `interface` names with `I`, and `enum` names with `E`. Use PascalCase after the prefix, such as `IOrderInput` and `EOrderStatus`. Preserve external and generated type names.
- **Name booleans as conditions** - Prefer names beginning with `is`, `has`, `can`, or `should`, such as `isLoading` and `hasPendingOrders`.
- **Name functions by action** - Use a verb that describes the actual work. When appropriate to the framework, name event handlers `handle...` and hooks `use...`.
- **Distinguish similar values** - Include scope, state, unit, or time basis when values could be confused.
- **Define before return** - Assign nontrivial calculations and transformations to descriptively named `const` values before returning them. Return simple values directly when an extra variable adds no clarity.
- **Use early returns** - Handle missing prerequisites and invalid states before the main logic to avoid unnecessary nesting. Throw an error when callers must know the operation failed.
- **Use clear iteration syntax** - Use `map`, `filter`, `forEach`, `reduce`, or ordinary `for` loops when they fit the task. `forEach` is a normal option, not a method to favor or avoid. Avoid `for...of` when an equally clear alternative exists. Prefer `const` where possible; avoid unnecessary `as` assertions.
- **Express sequential async work clearly** - A Promise-chain `reduce` is an acceptable way to express sequential async operations. `forEach` is fine for synchronous iteration, but it does not await async callbacks; use another method when the caller must wait for completion.
- **Separate logical units** - Leave blank lines between distinct callbacks, effects, validation, and other blocks of logic.
- **Organize code by feature** - Keep components, hooks, services, and utilities close to the feature that uses them. Use barrel exports when they fit the project's existing import conventions.
- **Name new files by their role** - Include a role segment before the extension when creating a component, utility, hook, or screen file: `*.component.*`, `*.util.*`, `*.hook.*`, or `*.screen.*`. Match the role to the file's purpose and use the extension appropriate to the project's stack. Do not rename unrelated existing files solely to apply this convention.
- **Reuse existing UI components** - Use a project component when it fits the required behavior. Do not recreate it solely to change its styling.
- **Follow the styling priority** - When styling a UI component, use (1) the installed UI tool's inline styling API and available custom tokens, then (2) standard inline styles such as `style={{ ... }}`. Use only APIs the existing component supports; do not add a wrapper just to force the first option. Do not create or edit CSS files in RoadMe. If the supported styling APIs cannot express the required style, explain the limitation instead of adding CSS.
- **Prefer Tamagui padding props over margin** - Use `px`, `py`, or other supported padding props for container spacing. Use `gap` between siblings. Use margin only when padding or `gap` cannot express the layout correctly.
- **Use Tamagui media for responsive styles** - In responsive components, assign `const media = useMedia()` and condition style props with configured keys such as `media.gtMd`. Do not add CSS media queries or ad hoc window-width checks for styling.
- **Use memoization with purpose** - In React projects, use `useCallback` and `useMemo` when callback identity or derived logic has a clear purpose. Do not wrap trivial values automatically.
- **Make boundaries and failures explicit** - Validate untrusted input and authorization at the appropriate boundary. Handle loading, errors, and retries where the feature requires them.

### Example: naming

#### avoid

```ts
enum Status {
  Pending = 'pending',
}

type Input = {
  status: Status;
};

const data = orders.filter(({ status }) => status === Status.Pending);
const flag = data.length > 0;
const handleConfirm = () => submitOrders(data);
```

#### pursue

```ts
enum EOrderStatus {
  Pending = 'pending',
}

type IOrderInput = {
  status: EOrderStatus;
};

const pendingOrders = orders.filter(({ status }) => status === EOrderStatus.Pending);
const hasPendingOrders = pendingOrders.length > 0;
const handleSubmitPendingOrders = () => submitOrders(pendingOrders);
```

### Example: role-based filenames

#### avoid

```text
components/orderCard.tsx
utils/formatOrder.ts
hooks/useOrders.ts
screens/orders.tsx
```

#### pursue

```text
components/orderCard.component.tsx
utils/formatOrder.util.ts
hooks/useOrders.hook.ts
screens/orders.screen.tsx
```

### Example: define before return

#### avoid

```ts
return items.filter(({ active }) => active).map(({ id }) => id);
```

#### pursue

```ts
const activeItems = items.filter(({ active }) => active);
const activeItemIds = activeItems.map(({ id }) => id);

return activeItemIds;
```

### Example: early return

#### avoid

```ts
if (userId) {
  if (itemId) {
    const item = await getItem({ userId, itemId });

    return item;
  }
}

return null;
```

#### pursue

```ts
if (!userId || !itemId) {
  return null;
}

const item = await getItem({ userId, itemId });

return item;
```

### Example: sequential async iteration

Both examples run sequentially. The `avoid` label represents a style preference, not a correctness issue.

#### avoid

```ts
for (const batch of batches) {
  await processBatch(batch);
}
```

#### pursue

```ts
await batches.reduce(async (previousBatch, batch) => {
  await previousBatch;
  await processBatch(batch);
}, Promise.resolve());
```

### Example: UI styling priority

The names below are illustrative. Use only components, styling APIs, and tokens that the project actually provides.

#### avoid: adding a CSS file for this simple style

```css
/* action.css */
.primaryAction {
  background-color: var(--color-primary);
}
```

```tsx
<ExistingButton className="primaryAction">Save</ExistingButton>
```

#### pursue 1: installed UI tool's styling API

```tsx
<ExistingButton backgroundColor="$primary">Save</ExistingButton>
```

#### pursue 2: standard inline style

```tsx
<ExistingButton style={{ backgroundColor: theme.colors.primary }}>Save</ExistingButton>
```

### Example: spacing and responsive layout

Use Tamagui's `px` and `py` props instead of margin for container spacing, and `gap` between siblings. Read the configured breakpoint through `media` when the layout changes with screen width.

```tsx
'use client';

import { Text, useMedia, YStack } from 'tamagui';

export const ResponsiveLayout = () => {
  const media = useMedia();

  return (
    <YStack flexDirection={media.gtMd ? 'row' : 'column'} gap="x6" px="x4" py="x6">
      <Text>지도</Text>
      <Text>일정</Text>
    </YStack>
  );
};
```

<!-- END:personal-code-style -->
