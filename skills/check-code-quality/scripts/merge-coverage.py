import argparse
import glob
import json
import os
import xml.etree.ElementTree as ET


def normalise(path):
    return os.path.normpath(path).replace('\\', '/').lower()


def find_reports(roots, pattern):
    reports = set()
    for root in roots:
        if os.path.isfile(root):
            reports.add(os.path.abspath(root))
            continue
        for report in glob.glob(os.path.join(root, '**', pattern), recursive=True):
            reports.add(os.path.abspath(report))
    return sorted(reports)


def merge_reports(reports):
    lines = {}
    for report in reports:
        tree = ET.parse(report)
        sources = [s.text or '' for s in tree.iter('source')]
        for cls in tree.iter('class'):
            name = cls.get('filename', '')
            if not os.path.isabs(name) and sources:
                name = os.path.join(sources[0], name)
            hits = lines.setdefault(normalise(name), {})
            for line in cls.iter('line'):
                number = int(line.get('number'))
                hits[number] = hits.get(number, False) or int(line.get('hits', '0')) > 0
    return lines


def summarise(hits):
    covered = sum(1 for hit in hits.values() if hit)
    coverable = len(hits)
    percent = round(100 * covered / coverable, 2) if coverable else None
    return {'covered': covered, 'coverable': coverable, 'percent': percent}


def match_changed(lines, changed):
    wanted = normalise(changed)
    for key in lines:
        if key == wanted or key.endswith('/' + wanted):
            return key
    return None


def main():
    parser = argparse.ArgumentParser(description='Merge Cobertura coverage reports and print overall and per-file line coverage as JSON.')
    parser.add_argument('--roots', nargs='+', required=True, help='report files, or folders searched recursively')
    parser.add_argument('--changed', nargs='*', default=[], help='changed files, as repository-relative paths')
    parser.add_argument('--pattern', default='*cobertura*.xml', help='file name pattern for reports inside folders')
    args = parser.parse_args()

    reports = find_reports(args.roots, args.pattern)
    lines = merge_reports(reports)
    every_line = {(path, number): hit for path, hits in lines.items() for number, hit in hits.items()}

    changed = []
    for path in args.changed:
        key = match_changed(lines, path)
        entry = {'file': path, 'inReports': key is not None}
        if key is not None:
            entry.update(summarise(lines[key]))
        changed.append(entry)

    print(json.dumps({
        'reports': len(reports),
        'files': len(lines),
        'overall': summarise(every_line),
        'changedFiles': changed,
    }, indent=2))


if __name__ == '__main__':
    main()
