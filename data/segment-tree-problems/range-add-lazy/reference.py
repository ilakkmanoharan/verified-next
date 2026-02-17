"""
Reference solution: Range Add and Range Sum using a lazy segment tree.
O(log n) per add and per sum.
"""

def solve(input_data):
    arr = input_data["arr"]
    operations = input_data["operations"]
    n = len(arr)

    # Build segment tree (1-indexed, 4n size) and lazy array
    size = 4 * n
    tree = [0] * size
    lazy = [0] * size

    def build(idx, lo, hi):
        if lo == hi:
            tree[idx] = arr[lo]
            return
        mid = (lo + hi) // 2
        build(2 * idx, lo, mid)
        build(2 * idx + 1, mid + 1, hi)
        tree[idx] = tree[2 * idx] + tree[2 * idx + 1]

    def push(idx, lo, hi):
        if lazy[idx] != 0:
            tree[idx] += lazy[idx] * (hi - lo + 1)
            if lo != hi:
                lazy[2 * idx] += lazy[idx]
                lazy[2 * idx + 1] += lazy[idx]
            lazy[idx] = 0

    def add(idx, lo, hi, l, r, v):
        push(idx, lo, hi)
        if r < lo or hi < l:
            return
        if l <= lo and hi <= r:
            lazy[idx] += v
            push(idx, lo, hi)
            return
        mid = (lo + hi) // 2
        add(2 * idx, lo, mid, l, r, v)
        add(2 * idx + 1, mid + 1, hi, l, r, v)
        tree[idx] = tree[2 * idx] + tree[2 * idx + 1]

    def sum_query(idx, lo, hi, l, r):
        push(idx, lo, hi)
        if r < lo or hi < l:
            return 0
        if l <= lo and hi <= r:
            return tree[idx]
        mid = (lo + hi) // 2
        return sum_query(2 * idx, lo, mid, l, r) + sum_query(2 * idx + 1, mid + 1, hi, l, r)

    build(1, 0, n - 1)
    results = []
    for op in operations:
        if op[0] == "add":
            _, l, r, v = op
            add(1, 0, n - 1, l, r, v)
        else:
            _, l, r = op
            results.append(sum_query(1, 0, n - 1, l, r))
    return results
