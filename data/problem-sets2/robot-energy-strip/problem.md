# Robot Energy Strip

Implement a data structure that supports **range sum** and **point update** in logarithmic time. This is the **canonical** segment tree: no lazy propagation, no persistence, no dynamic coordinates, no 2D structure.

## Problem

You are given an array of integers `energy` (initial energy levels in a strip) and a list of **operations**. Each operation is one of:

1. **Update:** `["update", i, v]` — Set the energy at index `i` (0-indexed) to value `v`.
2. **Sum:** `["sum", l, r]` — Return the sum of energy in the range `[l, r]` (inclusive).

Process all operations in order. For each **sum** operation, append the result to the answer list. Return the list of all sum results.

## Why a segment tree?

A naive approach would answer each range sum by iterating over `[l, r]` — O(n) per query. A **segment tree** stores range aggregates and supports both point update and range sum in **O(log n)** time. Build the tree once in O(n); then each update and each sum is O(log n).

## Input format

- `energy`: list of integers (initial array).
- `operations`: list of operations. Each operation is:
  - `["update", i, v]` — set index `i` to value `v`.
  - `["sum", l, r]` — return the sum of indices `l` through `r` (inclusive).

Indices are 0-based; `l` and `r` are valid with `l <= r`.

## Output format

A single list of integers: the answers for each **sum** operation in the order they appear.

## Examples

### Example 1

**Input:**

```json
{
  "energy": [1, 2, 3, 4, 5],
  "operations": [
    ["sum", 0, 2],
    ["update", 1, 10],
    ["sum", 0, 2]
  ]
}
```

- `sum(0, 2)` = 1 + 2 + 3 = **6**
- After `update(1, 10)`: array becomes `[1, 10, 3, 4, 5]`
- `sum(0, 2)` = 1 + 10 + 3 = **14**

**Output:** `[6, 14]`

### Example 2

**Input:**

```json
{
  "energy": [10, 20, 30],
  "operations": [
    ["sum", 0, 2],
    ["update", 0, 5],
    ["sum", 0, 0],
    ["sum", 0, 2]
  ]
}
```

- `sum(0, 2)` = 60
- After `update(0, 5)`: `[5, 20, 30]`
- `sum(0, 0)` = 5
- `sum(0, 2)` = 55

**Output:** `[60, 5, 55]`

## Constraints

- Length of `energy` is at least 1 and at most 10^5.
- Number of operations at most 10^5.
- All values are integers in range [-10^9, 10^9].

## Function signature

Your solution must define a function **`solve(input)`** that:

- Takes a single argument `input` — an object with keys `"energy"` and `"operations"` as above.
- Returns a list of integers (the answers for each sum operation in order).

The runner will call `solve(input)` and compare the return value to the expected output.
