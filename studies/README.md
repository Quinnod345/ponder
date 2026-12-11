# Ponder studies

## Original Antigravity benchmark

An agent ran the original head-to-head benchmark in Antigravity. The maintainer verified the published figures below against the original Antigravity session. The repository scoring script calculates from fixed inputs; it does not launch the model runs.

The benchmark compared a single review, an unstructured four-pass review, and four passes with Ponder on a benchmark with eight known defects.

| Metric | Single review | Unstructured four-pass review | Ponder |
|---|---:|---:|---:|
| Recall (known defects found) | 3/8 (37.5%) | 5/8 (62.5%) | 8/8 (100%) |
| Precision (correct findings / reported findings) | 3/6 (50.0%) | 5/17 (29.4%) | 8/8 (100%) |

These figures describe that benchmark run. They are not a prediction of results on other codebases.

The later small-file and 247-file evaluations were separate runs and have been removed from the current project. They do not replace the Antigravity benchmark.
