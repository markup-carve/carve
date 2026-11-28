#!/usr/bin/env python3
"""Extract the reproduction input of every bug ticket. Usage: extract.py all.json OUTDIR"""
import collections, hashlib, json, re, sys

FENCE = re.compile(r'^([ \t]*)(`{3,}|~{3,})(.*)$')
CARVE_TAGS = {'carve', 'crv'}
FOREIGN_TAGS = {'markdown', 'md', 'djot', 'bbcode', 'html', 'csv'}
IMPORT_TITLE = re.compile(r'\b(import|importer|imports|from-(markdown|djot|html|bbcode)|html-?to|markdown-?to|djot-?to|bbcode|transcarve|pandoc)\b', re.I)
INPUT_HEAD = re.compile(r'reproduc|input|repro\b|source|minimal|example|case', re.I)
OUTPUT_HEAD = re.compile(r'expected|actual|output|after|before|result', re.I)
HTML_START = re.compile(r'^<(p|div|ul|ol|table|blockquote|h[1-6]|section|pre|dl|figure|span|a|img|hr|!--|aside|details|sup|nav)\b')
SHELL_START = re.compile(r'^([$] |npm |node |php |cargo |carve |git |printf |echo |python3? )')


def blocks(body):
    """Yield (tag, lines, heading, lead) for each fenced block, outer fences only."""
    lines = [l[:-1] if l.endswith('\r') else l for l in body.split('\n')]
    heading, lead, i = '', '', 0
    while i < len(lines):
        m = FENCE.match(lines[i])
        if not m:
            if lines[i].startswith('#'):
                heading = lines[i].strip()
            if lines[i].strip():
                lead = lines[i].strip()
            i += 1
            continue
        indent, run, tag = m.group(1), m.group(2), m.group(3).strip().lower()
        j = i + 1
        while j < len(lines):
            c = FENCE.match(lines[j])
            if c and c.group(2)[0] == run[0] and len(c.group(2)) >= len(run) and c.group(3).strip() == '':
                break
            j += 1
        content = lines[i + 1:j]
        if indent and all(l.startswith(indent) or l.strip() == '' for l in content):
            content = [l[len(indent):] for l in content]
        yield tag, content, heading, lead
        i = j + 1


def looks_foreign(content):
    text = '\n'.join(content).strip()
    if not text:
        return True
    if HTML_START.match(text):
        return True
    if text[0] in '{[' and text[-1] in '}]':
        try:
            json.loads(text)
            return True
        except ValueError:
            pass
    return bool(SHELL_START.match(text))


def pick(issue):
    """Return (lines, how) or (None, reason)."""
    seq = list(blocks(issue.get('body') or ''))
    if not seq:
        return None, 'no fenced block'
    first_tag = seq[0][0]
    carve = [b for b in seq if b[0] in CARVE_TAGS and any(l.strip() for l in b[1])]
    imp = bool(IMPORT_TITLE.search(issue['title']))
    if first_tag in FOREIGN_TAGS - {'html'} or (imp and first_tag in FOREIGN_TAGS):
        return None, 'input is not Carve (first block %s)' % first_tag
    if imp and not (carve and carve[0] is seq[0]):
        return None, 'importer ticket, first block is not Carve'
    if carve:
        return carve[0][1], 'tagged carve or crv'
    for tag, content, heading, lead in seq:
        if tag != '' or looks_foreign(content):
            continue
        if OUTPUT_HEAD.search(heading) and not INPUT_HEAD.search(heading):
            continue
        if INPUT_HEAD.search(heading) or INPUT_HEAD.search(lead):
            return content, 'untagged under an input heading or lead-in'
    return None, 'no Carve block (tags: %s)' % ','.join(sorted({b[0] or 'none' for b in seq}))


def main():
    issues = json.load(open(sys.argv[1], encoding='utf-8'))
    out = sys.argv[2]
    inputs, tickets, reasons = collections.OrderedDict(), [], collections.Counter()
    for issue in sorted(issues, key=lambda i: (i['repo'], i['number'])):
        lines, how = pick(issue)
        row = {'repo': issue['repo'], 'number': issue['number'], 'title': issue['title'],
               'createdAt': issue['createdAt'], 'state': issue['state']}
        if lines is None:
            row['skip'] = how
            reasons[re.sub(r'\(.*', '', how).strip()] += 1
        else:
            text = '\n'.join(lines) + '\n'
            key = hashlib.sha1(text.encode('utf-8')).hexdigest()[:12]
            row['input'] = key
            row['how'] = how
            inputs.setdefault(key, {'id': key, 'text': text, 'tickets': []})['tickets'].append('%s#%d' % (issue['repo'], issue['number']))
        tickets.append(row)
    json.dump(list(inputs.values()), open(out + '/inputs.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(out + '/tickets.jsonl', 'w', encoding='utf-8') as f:
        for row in tickets:
            f.write(json.dumps(row, ensure_ascii=False) + '\n')
    per = collections.Counter()
    ext = collections.Counter()
    for row in tickets:
        per[row['repo']] += 1
        ext[row['repo']] += 'input' in row
    stats = {'tickets': len(tickets), 'per_repo': per, 'extracted_per_repo': ext,
             'extracted': sum(ext.values()), 'distinct': len(inputs), 'skips': reasons,
             'how': collections.Counter(r.get('how') for r in tickets if 'input' in r)}
    json.dump(stats, open(out + '/extract-stats.json', 'w', encoding='utf-8'), indent=1)
    print(json.dumps(stats, indent=1))


main()
