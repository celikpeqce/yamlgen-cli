# yamlgen-cli

Render a YAML template against the process environment. `--strict` turns any unresolved key into a failed run instead of a warning.

```sh
node --experimental-strip-types src/cli.ts deploy.yml --strict
```

```
host: ${SSH_HOST}
port: ${SSH_PORT:-22}
user: ${SSH_USER:-deploy}
```

`${NAME}` reads from the environment, `${NAME:-default}` supplies a fallback, and `$$` writes a literal dollar sign. `--env-file .env` layers file values under the real environment, `--out` writes the result to disk. Exit codes: 0 ok, 1 missing key under `--strict`, 2 usage or parse error.

Run the tests with `npm test`.
