# Range Add and Range Sum (Lazy Segment Tree)

Implement a data structure that supports **range add** and **range sum** in logarithmic time using **lazy propagation**.

## Problem

You are given an array of integers `arr` and a list of **operations**. Each operation is one of:

1. **Add:** `["add", l, r, v]` — Add the value `v` to every element in the range `[l, r]` (0-indexed, inclusive).
2. **Sum:** `["sum", l, r]` — Return the sum of all elements in the range `[l, r]` (inclusive).

Process all operations in order. For each **sum** operation, append the result to the answer list. Return the list of all sum results.

![Range add and range sum on [l,r]](/images/problems/range-add-lazy/range-operations.svg)

## Why lazy propagation?

A naive approach would update every element in `[l, r]` for each add — that is O(n) per add. With a **segment tree + lazy propagation**, we store pending updates in a lazy array and push them only when we need to query or update a subtree. Both **add** and **sum** become O(log n) per operation.

![Lazy propagation: store pending update, push only when needed](/images/problems/range-add-lazy/lazy-propagation.svg)

## Input format

- `arr`: list of integers (initial array).
- `operations`: list of operations. Each operation is:
  - `["add", l, r, v]` — add `v` to indices `l` through `r` (inclusive).
  - `["sum", l, r]` — return the sum of indices `l` through `r` (inclusive).

Indices are 0-based; `l` and `r` are valid indices with `l <= r`.

## Output format

A single list of integers: the answers for each **sum** operation in the order they appear.

## Examples

### Example 1

**Input:**

```json
{
  "arr": [1, 2, 3, 4, 5],
  "operations": [
    ["add", 0, 2, 2],
    ["sum", 0, 2],
    ["sum", 1, 3]
  ]
}
```

- Initial: `[1, 2, 3, 4, 5]`
- After `add(0, 2, 2)`: `[3, 4, 5, 4, 5]`
- `sum(0, 2)` = 3 + 4 + 5 = **12**
- `sum(1, 3)` = 4 + 5 + 4 = **13**

**Output:** `[12, 13]`

### Example 2

**Input:**

```json
{
  "arr": [10, 20, 30],
  "operations": [
    ["sum", 0, 2],
    ["add", 0, 1, 5],
    ["sum", 0, 2]
  ]
}
```

- `sum(0, 2)` = 10 + 20 + 30 = **60**
- After `add(0, 1, 5)`: `[15, 25, 30]`
- `sum(0, 2)` = 15 + 25 + 30 = **70**

**Output:** `[60, 70]`

## Constraints

- Length of `arr` is at least 1 and at most 10^5.
- Number of operations at most 10^5.
- All values (array elements and add value `v`) are integers in range [-10^9, 10^9].

## Function signature

Your solution must define a function **`solve(input)`** that:

- Takes a single argument `input` — an object with keys `"arr"` and `"operations"` as above.
- Returns a list of integers (the answers for each sum operation in order).

The runner will call `solve(input)` and compare the return value to the expected output.
