"""List code in C# files that costs something every frame. A text scan: it gives places to measure, not a verdict.

python find_frame_costs.py path/to/Assets [more paths]
It starts at Update, FixedUpdate, LateUpdate and OnGUI and follows calls to methods in the same file.
Exit code 0: nothing found. 1: something found. 2: nothing to read.
"""
import os
import re
import sys

ENTRY = ('Update', 'FixedUpdate', 'LateUpdate', 'OnGUI')
PATTERNS = [
    ('allocates-array', r'\bnew\s+[\w.<>]+\s*\['),
    ('allocates-collection', r'\bnew\s+(List|Dictionary|HashSet|Queue|Stack|StringBuilder)\b'),
    ('linq', r'\.(Where|Select|OrderBy|OrderByDescending|ToList|ToArray|GroupBy|Any|First|FirstOrDefault|Sum|Max|Min)\s*(<[^>()]*>)?\s*\((?=[^;]*=>|\s*\))'),
    ('lookup', r'\b(GetComponent|GetComponentInChildren|GetComponentsInChildren|GetComponents|FindObjectOfType|FindObjectsOfType|FindFirstObjectByType|FindAnyObjectByType|FindObjectsByType|GameObject\.Find|FindGameObjectsWithTag|FindWithTag)\s*(<[^>()]*>)?\s*\('),
    ('create-destroy', r'(?<![\w.])(Instantiate|Destroy)\s*(<[^>()]*>)?\s*\('),
    ('log', r'\bDebug\.Log\w*\s*\('),
    ('string-build', r'(""\s*\+|\+\s*""|\$""|\.ToString\s*\(|string\.(Format|Concat|Join)\s*\()'),
    ('array-property', r'\.(vertices|normals|uv|triangles|materials|sharedMaterials|touches)\b(?!\s*=[^=])'),
]
METHOD = re.compile(r'(?<![\w.])(?:[\w<>\[\],.?]+\s+)+(\w+)\s*(?:<\w+>)?\s*\([^;{}()]*(?:\([^()]*\)[^;{}()]*)*\)\s*(?:where[^{;=]*)?(\{|=>)')
NOT_METHODS = {'if', 'for', 'foreach', 'while', 'switch', 'using', 'lock', 'catch', 'fixed', 'return', 'new'}


def blank(source):
    """Comments removed and string contents emptied, with every line kept."""
    out = re.sub(r'//[^\n]*|/\*.*?\*/|@"(?:""|[^"])*"|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])\'',
                 lambda m: '\n' * m.group().count('\n') if m.group().startswith('/') else '""' if m.group().endswith('"') else "' '",
                 source, flags=re.S)
    return out


def methods(code):
    found = {}
    for m in METHOD.finditer(code):
        name = m.group(1)
        if name in NOT_METHODS:
            continue
        start = m.end()
        if m.group(2) == '=>':
            end = code.find(';', start)
        else:
            depth, end = 1, start
            while end < len(code) and depth:
                depth += {'{': 1, '}': -1}.get(code[end], 0)
                end += 1
        found.setdefault(name, []).append((start, end if end > 0 else len(code)))
    return found


def scan(path):
    with open(path, encoding='utf-8-sig', errors='replace') as f:
        code = blank(f.read())
    table = methods(code)
    via, todo = {}, [(n, n) for n in ENTRY if n in table]
    while todo:
        name, chain = todo.pop(0)
        if name in via:
            continue
        via[name] = chain
        for start, end in table[name]:
            for call in re.findall(r'(?<![\w.])(?:this\.)?(\w+)\s*\(', code[start:end]):
                if call in table and call not in via:
                    todo.append((call, f'{chain} > {call}'))
    hits = set()
    for name, chain in via.items():
        for start, end in table[name]:
            for kind, pattern in PATTERNS:
                for m in re.finditer(pattern, code[start:end]):
                    hits.add((code.count('\n', 0, start + m.start()) + 1, kind, chain))
    return sorted(hits)


def main(paths):
    files = []
    for p in paths:
        if os.path.isfile(p):
            files.append(p)
        for folder, _, names in os.walk(p):
            files += [os.path.join(folder, n) for n in names if n.endswith('.cs')]
    if not files:
        print('find_frame_costs: no C# files found', file=sys.stderr)
        return 2
    total = 0
    for path in sorted(files):
        for line, kind, chain in scan(path):
            total += 1
            print(f'{path}:{line}  {kind}  (from {chain})')
    print(f'{total} place(s) in {len(files)} file(s)')
    return 1 if total else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:] or ['.']))
