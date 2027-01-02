# crm-nextjs-ui

A React/Next.js admin UI for a schema-driven CRM, talking to the backend's GraphQL API. It
replicates the feature set of the sibling `crm-angular-ui` reference implementation: a schema
builder (objects, fields, picklists, relationships), a data workspace for browsing and editing
records, an advanced search criteria builder, and webhook subscription management.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack) + React 19 + TypeScript
- [Apollo Client 4](https://www.apollographql.com/docs/react) via
  [`@apollo/client-integration-nextjs`](https://github.com/apollographql/apollo-client-nextjs) for
  SSR-safe GraphQL in the App Router
- [GraphQL Code Generator](https://the-guild.dev/graphql/codegen) (`client` preset) for typed
  operations generated from the backend's schema
- [react-hook-form](https://react-hook-form.com) for all create/edit forms
- Tailwind CSS 4

## Getting started

The backend (`crm`, a separate Spring Boot repo) must be running and reachable first:

```bash
# in the crm repo
./gradlew bootRun
```

It serves GraphQL at `http://localhost:8080/graphql` and GraphiQL at `http://localhost:8080/graphiql`.
Its `application.properties` must allow CORS from this app's dev origin (see
`spring.graphql.cors.*`) since the browser calls it directly.

Then, in this repo:

```bash
npm install
cp .env.local.example .env.local   # adjust NEXT_PUBLIC_GRAPHQL_URI if the backend isn't on :8080
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm run dev` and `npm run build` both run
GraphQL codegen first (`predev` / `prebuild` scripts), so generated types are always in sync with
`src/graphql/**` before the app starts.

### Other scripts

| Script                | Purpose                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run codegen`      | Regenerate typed GraphQL operations into `src/gql/` (gitignored)      |
| `npm run codegen:watch`| Same, watching `src/graphql/**` for changes                          |
| `npm run lint`         | ESLint                                                               |
| `npm run build`        | Production build (runs codegen first)                               |
| `npm start`            | Serve a production build                                            |

## Features

- **Data Workspace** (`/data`) — object list, record list (sort/paginate/create/delete), record
  detail with dynamic field rendering for every property type (including read-only `CALCULATED`
  fields), and association panels for linking/unlinking related records.
- **Advanced Search** (`/data/[schema]/search`) — an AND/OR/NOT criteria tree builder, including
  one-hop conditions across a forward-associated record.
- **Setup → Object Manager** (`/setup/schemas`) — schemas and their fields, including the
  calculated-field formula expression and dependency editor.
- **Setup → Picklists** (`/setup/enum-types`) — enum types and their values.
- **Setup → Relationships** (`/setup/associations`) — schema associations (list + edit modal).
- **Setup → Webhooks** (`/setup/webhooks`) — webhook subscriptions, entirely via GraphQL.

GraphQL errors are surfaced globally as toasts by an Apollo `ErrorLink` (see
`src/lib/graphql/client.ts`), so most mutation call sites don't need their own error handling.

## Project structure

```
graphql/schema.graphql       Copy of the backend's schema.graphqls — codegen's schema source.
                             Not live-introspected, since frontend and backend are separate repos
                             and deploys; re-copy this file whenever the backend schema changes.
codegen.ts                   GraphQL Code Generator config (schema + documents glob → src/gql/).

src/app/                     Routes (App Router). Every page here is a client component ("use
│                            client") that fetches its own data with Apollo hooks.
├── layout.tsx                Root layout: font, ApolloWrapper, Shell, toast/confirm containers.
├── page.tsx                  Redirects "/" to "/data".
├── data/
│   ├── page.tsx               Data Home — grid of schema cards.
│   └── [schema]/
│       ├── page.tsx           Record list for one schema (sort, paginate, create, delete).
│       ├── [id]/page.tsx      Record detail (properties, edit/delete, association panels).
│       └── search/page.tsx    Advanced Search for one schema.
└── setup/
    ├── schemas/
    │   ├── page.tsx               Object Manager — schema list + create modal.
    │   └── [internalName]/page.tsx  Schema detail — fields table + create/edit modals.
    ├── enum-types/
    │   ├── page.tsx               Picklist list + create modal.
    │   └── [internalName]/page.tsx  Picklist detail — values table + create/edit modals.
    ├── associations/page.tsx     Relationships — list + create/edit modal (no detail route).
    └── webhooks/page.tsx         Webhooks — list + create modal (no edit; delete-only update path).

src/components/
├── layout/Shell.tsx            Sidebar nav (Objects + Setup sections) wrapping every page.
├── ui/                         Generic, feature-agnostic primitives: Modal, Paginator,
│                                LoadingSpinner, FormField (+ FORM_INPUT_CLASS), and the
│                                ToastContainer / ConfirmDialogContainer that render the
│                                lib/ui singletons below.
├── instance/                   Data Workspace building blocks: DynamicField (renders the right
│                                input per PropertyType), RecordForm (create/edit), InstanceTable
│                                (reused by record list, search results, association panel,
│                                and the record picker), AssociationPanel, RecordPicker.
├── schemaBuilder/               One *Form component per Setup entity: SchemaForm, PropertyForm
│                                (incl. the CALCULATED formula/dependency editor), EnumTypeForm,
│                                EnumValueForm, AssociationForm, WebhookForm.
└── search/                     Advanced Search builder: SearchGroupBlock (recursive AND/OR/NOT
                                 group, color-coded by operator), SearchConditionRow,
                                 SearchValueInput (value input switched on property type).

src/graphql/
├── fragments.ts                 One *FieldsFragment per entity, reused by every operation that
│                                 returns that entity. Reused via `...FragmentName` spreads only —
│                                 never interpolate a fragment constant into another operation's
│                                 template string (see note below).
└── operations/                  Query/mutation documents, one file per entity
                                  (schema, enumType, association, instance, search, webhook).

src/gql/                        Generated by graphql-codegen (gitignored, never hand-edited).
                                 Re-run `npm run codegen` after changing anything in src/graphql/.

src/lib/
├── graphql/                     Apollo client setup: client.ts (HttpLink + error-toasting
│                                 ErrorLink), ApolloWrapper.tsx (SSR-safe provider for layout.tsx).
├── ui/                          Singleton stores for cross-cutting UI, each exposed as a plain
│                                 function API backed by useSyncExternalStore: toast.ts
│                                 (success/error/info), confirm.ts (confirmDialog() → Promise).
├── search/                       tree.ts (the AND/OR/NOT criteria tree: node types, reducer,
│                                 validation, tree → GraphQL SearchCriteriaInput), fields.ts
│                                 (searchable-field list: own properties + one-hop associations).
├── schemaBuilder/constants.ts    Shared enum-like constants for Setup forms (PropertyType list/
│                                 labels, visibility options, WebhookEventType list/labels, the
│                                 internal-name validation pattern).
├── format.ts                     Value formatting/parsing shared by DynamicField and SearchValueInput
│                                 (currency, date/time ISO↔local-input bridging, etc).
├── properties.ts                 Small property-list helpers (visible/form/list-column subsets).
├── useEnumValuesByType.ts         Batch-loads enum values for a set of enum type names.
└── useSchemasByName.ts            Batch-loads full schema details for a set of schema names
                                    (used by Advanced Search's forward-association target schemas).
```

### A note on GraphQL Code Generator and fragments

Reuse a fragment with a `...FragmentName` spread inside another operation's `graphql(\`...\`)`
template string — codegen resolves spreads by name across every file its `documents` glob scans.
Do **not** interpolate the fragment's JS constant into the template string
(`` graphql(`${SomeFragment} query ...`) ``): that widens the whole template literal's type to
`string`, which breaks codegen's generated literal-type overloads and makes every field on the
operation's result type resolve to `unknown`.
