"""Validate design evidence integrity; --require-complete also gates completion.

This checks recorded evidence, not visual similarity or reviewer honesty.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = '.sdlc/design/2026-12-01/verification-status.json'
STATUSES = {'PASS', 'FAIL', 'BLOCKED', 'NOT RUN'}


def validate(root, manifest, require_complete=False):
    errors = []

    def file(value):
        path = (root / value).resolve()
        if not path.is_relative_to(root.resolve()) or not path.is_file():
            raise ValueError(f'missing or unsafe evidence path: {value}')
        return path

    mapping = file(manifest['component_map']).read_text()
    map_rows = dict(re.findall(r'^\| (BM-\d+) \| (.+)$', mapping, re.M))
    rows = manifest['rows']
    ids = [row['id'] for row in rows]
    if len(ids) != len(set(ids)) or set(ids) != set(map_rows):
        errors.append('Manifest must cover every map ID exactly once')
    plan = file(manifest['task_plan']).read_text()
    spec = file(manifest['requirements_spec'])
    if hashlib.sha256(spec.read_bytes()).hexdigest() != manifest['requirements_sha256']:
        errors.append('Requirements changed: reconcile the acceptance/evidence index')
    criteria = set(re.findall(r'^\| (AC-\d+) \|', spec.read_text(), re.M))
    requirements = manifest['requirements']
    req_ids = [row['id'] for row in requirements]
    if len(req_ids) != len(set(req_ids)) or set(req_ids) != criteria:
        errors.append('Every acceptance criterion must have exactly one requirement row')
    for requirement in requirements:
        key = requirement['id']
        if not re.search(r'^\|.*\b' + re.escape(key) + r'\b.*\|$', plan, re.M):
            errors.append(f'{key}: missing task-table assignment')
        if not set(requirement['map_ids']).issubset(ids):
            errors.append(f'{key}: unknown design map ID')
        for field in ('owner', 'expected', 'actual'):
            if not requirement.get(field, '').strip():
                errors.append(f'{key}: missing {field}')
        if not requirement['tests']:
            errors.append(f'{key}: missing planned test/check destination')
        for name in requirement['tests']:
            file(name)
        if requirement['status'] not in STATUSES:
            errors.append(f'{key}: invalid requirement status')
        if requirement['status'] == 'PASS':
            evidence = requirement.get('evidence', {})
            if evidence.get('scope') != 'full-criterion':
                errors.append(f'{key}: PASS requires full-criterion evidence')
            else:
                if key not in file(evidence['report']).read_text():
                    errors.append(f'{key}: report must identify acceptance criterion')
                hashes = json.loads(file(evidence['source_hashes']).read_text())
                if not hashes:
                    errors.append(f'{key}: missing source snapshot')
                for name, digest in hashes.items():
                    if hashlib.sha256(file(name).read_bytes()).hexdigest() != digest:
                        errors.append(f'{key}: stale requirement evidence for {name}')
                for field in ('command', 'environment', 'expected', 'actual'):
                    if not evidence.get(field):
                        errors.append(f'{key}: missing execution {field}')
        elif require_complete:
            errors.append(f'{key}: requirement incomplete ({requirement["status"]})')
    for row in rows:
        key = row['id']
        if not re.search(r'^\|.*\b' + re.escape(key) + r'\b.*\|$', plan, re.M):
            errors.append(f'{key}: missing task-table assignment')
        mapped_nodes = set(re.findall(r'`(\d+:\d+)`', map_rows.get(key, '')))
        if set(row['nodes']) != mapped_nodes:
            errors.append(f'{key}: node/variant coverage differs from component map')
        for consumer in row['consumers']:
            file(consumer)
        if not row['consumers']:
            errors.append(f'{key}: missing consumers')
        for field in ('owner', 'expected', 'actual'):
            if not row.get(field, '').strip():
                errors.append(f'{key}: missing {field}')
        for field in ('functional', 'visual'):
            if row.get(field) not in STATUSES:
                errors.append(f'{key}: invalid {field} status')
        evidence = row.get('evidence')
        if evidence:
            report = file(evidence['report']).read_text()
            if key not in report:
                errors.append(f'{key}: report does not identify map ID')
            hashes = json.loads(file(evidence['source_hashes']).read_text())
            for name, digest in hashes.items():
                if hashlib.sha256(file(name).read_bytes()).hexdigest() != digest:
                    errors.append(f'{key}: stale evidence for {name}')
            for name in evidence.get('artifacts', []):
                file(name)
        if 'PASS' in (row['functional'], row['visual']):
            if not evidence or evidence.get('scope') != 'full-row':
                errors.append(f'{key}: PASS requires full-row evidence, not partial checks')
            else:
                for field in ('mcp_observed_on', 'url', 'viewport', 'data_source'):
                    if not evidence.get(field):
                        errors.append(f'{key}: missing evidence {field}')
                if set(evidence.get('nodes', [])) != set(row['nodes']):
                    errors.append(f'{key}: evidence must cover all source/instance/variant nodes')
                if not set(row['consumers']).issubset(hashes):
                    errors.append(f'{key}: consumer hashes missing')
                if row['visual'] == 'PASS' and not evidence.get('artifacts'):
                    errors.append(f'{key}: visual PASS requires comparison artifacts')
        if require_complete:
            if row['functional'] != 'PASS' or row['visual'] != 'PASS':
                errors.append(f'{key}: incomplete (functional={row["functional"]}, visual={row["visual"]})')
            review = row.get('independent_review', {})
            if review.get('status') != 'PASS':
                errors.append(f'{key}: independent review not passed')
            else:
                review_text = file(review['report']).read_text()
                if key not in review_text or review.get('source_hashes') != (evidence or {}).get('source_hashes'):
                    errors.append(f'{key}: review must identify row and same source snapshot')
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest', default=MANIFEST)
    parser.add_argument('--require-complete', action='store_true')
    args = parser.parse_args()
    try:
        manifest = json.loads((ROOT / args.manifest).read_text())
        errors = validate(ROOT, manifest, args.require_complete)
    except (KeyError, ValueError, TypeError, OSError) as exc:
        errors = [f'Invalid design evidence: {exc}']
    for error in errors:
        print(f'ERROR: {error}')
    if errors:
        return 1
    print('Design completion: PASS' if args.require_complete else 'Evidence integrity: PASS (does not establish design completion)')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
