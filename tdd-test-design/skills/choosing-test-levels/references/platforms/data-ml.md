# Data pipelines and ML

## Data pipelines (ETL/ELT, Spark, dbt, pandas, SQL)

| Level | Tools | Use for |
|---|---|---|
| unit | pytest with small in-memory DataFrames; Spark local mode | each transform as a pure function: input frame → output frame |
| schema / contract | pandera, Great Expectations, dbt tests (`unique`, `not_null`, `relationships`, `accepted_values`) | column types, nullability, keys, ranges |
| integration | containerized DB or warehouse emulator, sample files | reading, writing and partitioning; idempotent reruns |
| data quality in production | the same expectations, run on real batches | drift, volume anomalies |

Rules:
- Write transforms as pure functions. Build tiny hand-made input tables with the exact rows a case needs: a null, a duplicate key, a late-arriving record.
- Expected output tables are written by hand from the rule, never captured from a run (the oracle rule).
- Test idempotence: running the job twice gives the same result.
- Test with time-zone-aware timestamps and daylight-saving dates.

## ML systems

Model quality is statistical, so separate the deterministic code from the model's behavior:

| What | How to test |
|---|---|
| feature code, preprocessing, tokenization | ordinary unit tests and properties (round-trip, shape preserved) |
| training loop | a tiny dataset overfits (loss goes near 0); a fixed seed is reproducible |
| model behavior | **evaluation sets with thresholds** (accuracy ≥ X on the golden set); invariance tests (a name swap doesn't change sentiment); directional tests (adding "not" flips it) |
| serving | contract tests on input and output schema; latency budget; fallback when the model is unavailable |
| LLM features | eval sets of input and expected property ("cites a source", "refuses X", valid JSON per schema); assert properties, not exact text; pin model versions |

Directional and invariance tests come from Ribeiro et al., "Beyond Accuracy: Behavioral Testing of NLP Models with CheckList" (ACL 2020).

## Data and ML cases to consider

Empty batch, a single row, schema evolution (new or removed column), duplicates, nulls in keys, skewed partitions, late data, out-of-vocabulary input, adversarial or prompt-injection input for LLM features, PII in training data or logs.
