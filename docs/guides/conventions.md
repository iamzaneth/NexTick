# Development conventions

## File placement

Keep code with the feature that owns it. A component and its hook can share a directory. Split
larger features into focused groups such as the chart's `components/`, `hooks/`, `model/` and
`indicators/`.

| Area                             | Feature code                                                      | Shared code                                                       | Tests                                  |
| -------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------- |
| [Frontend](../../frontend/src/)  | `app/` for layout and routing, `features/` for screens and panels | `shared/market/` and `shared/services/`                           | [Node tests](../../frontend/tests/)    |
| [Backend](../../backend/src/)    | `modules/` for DTOs, normalization, services and gateways         | `infrastructure/` for external connections, `common/` for helpers | `*.spec.ts` beside the code            |
| [Pipeline](../../data_pipeline/) | `producer/`, `backfill/` and `processor/`                         | `common/` for configuration, logging, retries and telemetry       | [unittest](../../data_pipeline/tests/) |

## Naming and formatting

- Use PascalCase for React components, camelCase for TypeScript helpers and `use` prefixes for
  hooks. Name NestJS files by feature and role, such as `candles.gateway.ts`.
- Use hyphenated lowercase TypeScript directories and `snake_case` Python modules.
- Use relative TypeScript imports and `import type` for type-only references. Preserve runtime
  imports needed by NestJS decorators.
- Use braces for TypeScript control flow and the component logger for application logs.
- Follow [EditorConfig](../../.editorconfig), [Prettier](../../.prettierrc) and
  [Ruff](../../ruff.toml). Source files use UTF-8 and LF. TypeScript uses two spaces and Python uses
  four.

## Check a change

Run from the repository root after [setup](setup.md). For Python, use a Python 3.10 virtual
environment with the project dependencies and Ruff.

```sh
npm --prefix backend run check
npm --prefix frontend run check
python -m pip install -r requirements.txt ruff==0.14.10
python -m ruff check data_pipeline
python -m ruff format --check data_pipeline
python -m unittest discover -s data_pipeline/tests
```

Both npm checks run Prettier, ESLint, unit tests and a build. In either Node project,
`npm run lint:fix` and `npm run format` apply fixes. Use `python -m ruff format data_pipeline` from
the root for Python.

## Documentation

Keep startup instructions in the [root README](../../README.md), component contracts in their own
READMEs and operational procedures in [setup](setup.md). Use relative links and descriptive alt
text. Store screenshots in [screenshots](../media/screenshots/) and short recordings in
[demos](../media/demos/).
