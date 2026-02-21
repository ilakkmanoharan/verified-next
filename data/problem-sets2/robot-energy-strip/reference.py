"""
Reference solution: Robot Energy Strip — canonical segment tree (point update, range sum).
O(log n) per update and per sum.
"""


def solve(input_data):
    energy = input_data["energy"]
    operations = input_data["operations"]
    n = len(energy)

    # 1-indexed segment tree, size 4n
    size = 4 * n
    tree = [0] * size

    def build(idx, lo, hi):
        if lo == hi:
            tree[idx] = energy[lo]
            return
        mid = (lo + hi) // 2
        build(2 * idx, lo, mid)
        build(2 * idx + 1, mid + 1, hi)
        tree[idx] = tree[2 * idx] + tree[2 * idx + 1]

    def update(idx, lo, hi, i, v):
        if lo == hi:
            tree[idx] = v
            return
        mid = (lo + hi) // 2
        if i <= mid:
            update(2 * idx, lo, mid, i, v)
        else:
            update(2 * idx + 1, mid + 1, hi, i, v)
        tree[idx] = tree[2 * idx] + tree[2 * idx + 1]

    def sum_query(idx, lo, hi, l, r):
        if r < lo or hi < l:
            return 0
        if l <= lo and hi <= r:
            return tree[idx]
        mid = (lo + hi) // 2
        return sum_query(2 * idx, lo, mid, l, r) + sum_query(
            2 * idx + 1, mid + 1, hi, l, r
        )

    build(1, 0, n - 1)
    results = []
    for op in operations:
        if op[0] == "update":
            _, i, v = op
            update(1, 0, n - 1, i, v)
        else:  # "sum"
            _, l, r = op
            results.append(sum_query(1, 0, n - 1, l, r))
    return results
