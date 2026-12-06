# CLI tools, libraries and SDKs

## Libraries and SDKs

- The public API is the seam. Test only exported functions and types; the tests are the first client.
- Use parameterized tests for partitions and boundaries: `pytest.mark.parametrize`, JUnit `@ParameterizedTest`, Go table tests, Rust `rstest`, Swift `@Test(arguments:)`.
- Use property tests for parsers, encoders and data structures (see `designing-test-cases` → properties).
- Errors are part of the API. Test the error type or code, not the message wording, unless the wording is documented.
- Run doc examples as tests (Rust doctests, Python doctest, Go `Example` functions), so the docs never lie.
- Compatibility: test against the supported versions of runtime and dependencies (CI matrix).

## CLI tools

Treat the CLI as a function from `(args, stdin, env, files)` to `(stdout, stderr, exit code, files)`.

| Level | How |
|---|---|
| unit | call the core logic directly, without parsing argv |
| integration | run the parsed command in-process, with captured streams |
| e2e | spawn the real binary in a temp dir and assert stdout, stderr, exit code and files |

Useful tools: Rust `assert_cmd` + `insta`, Go `testscript` (txtar scripts), Python `subprocess` / `click.testing.CliRunner` / `typer.testing`, Node `execa` + Vitest, BATS for shell scripts, `trycmd` for Rust docs.

## Golden (snapshot) files

- Good for long, structured output: JSON, tables, generated code.
- Store them next to the tests. Update them only with an explicit flag (`UPDATE_GOLDEN=1`, `insta review`, `--snapshot-update`).
- Every update is reviewed like code. A golden file updated without review is a change detector that always passes.
- Normalize volatile parts (timestamps, paths, versions) before comparing.

## RED example (Go table test)

```go
func TestParseDuration(t *testing.T) {
    cases := []struct{ in string; want time.Duration; err bool }{
        {"0s", 0, false}, {"1m30s", 90 * time.Second, false}, {"", 0, true}, {"-1s", 0, true},
    }
    for _, c := range cases {
        got, err := ParseDuration(c.in)
        if (err != nil) != c.err || got != c.want {
            t.Errorf("ParseDuration(%q) = %v, %v; want %v, err=%v", c.in, got, err, c.want, c.err)
        }
    }
}
```

## CLI-specific cases to consider

Exit codes per failure type, stdout versus stderr separation, `--help` and unknown flags, stdin not a TTY (piped), very large input (streaming), Ctrl-C (SIGINT) cleanup, Windows paths and line endings, `NO_COLOR` and terminal width, env vars and config file precedence.
