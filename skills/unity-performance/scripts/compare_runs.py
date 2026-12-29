"""Compare two recordings from FrameRecorder.cs, before and after one change.

python compare_runs.py before.csv after.csv
The first row of each file names the columns. Every column except "frame" is compared by median, 95th percentile and worst.
"""
import csv
import statistics
import sys


def read(path):
    with open(path, newline='', encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f))
    if not rows:
        raise ValueError(f'{path}: no rows')
    return {k: [float(r[k]) for r in rows] for k in rows[0] if k != 'frame'}


def p95(values):
    ordered = sorted(values)
    return ordered[max(0, -(-95 * len(ordered) // 100) - 1)]


def main(argv):
    if len(argv) != 2:
        print('usage: compare_runs.py before.csv after.csv', file=sys.stderr)
        return 2
    try:
        before, after = read(argv[0]), read(argv[1])
    except (OSError, ValueError, TypeError) as error:
        print(f'compare_runs: {error}', file=sys.stderr)
        return 2
    counts = [len(next(iter(d.values()))) for d in (before, after)]
    print(f'frames: {counts[0]} before, {counts[1]} after')
    if min(counts) < 100:
        print('warning: fewer than 100 frames; record longer')
    print('| Measure | Before | After | Change |')
    print('|---|---|---|---|')
    for name in before:
        if name not in after:
            continue
        for label, f in (('median', statistics.median), ('95th', p95), ('worst', max)):
            a, b = f(before[name]), f(after[name])
            change = f'{(b - a) / a * 100:+.0f}%' if a else 'n/a'
            print(f'| {name}, {label} | {a:,.2f} | {b:,.2f} | {change} |')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
