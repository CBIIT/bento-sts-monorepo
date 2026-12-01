import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from check import validate


class EvidenceGateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        files = {'map.md': '| BM-01 | `1:2` | app.ts |\n',
                 'plan.md': '| Task | BM-01 | AC-01 |\n',
                 'spec.md': '| AC-01 | Expected behavior |\n',
                 'app.ts': 'verified source', 'test.py': 'test destination',
                 'report.md': 'BM-01 AC-01 expected/actual comparison',
                 'review.md': 'BM-01 independent review', 'screen.png': 'artifact'}
        for name, content in files.items():
            (self.root / name).write_text(content)
        (self.root / 'hashes.json').write_text(json.dumps({
            'app.ts': hashlib.sha256((self.root / 'app.ts').read_bytes()).hexdigest()}))
        evidence = dict(scope='full-row', report='report.md', source_hashes='hashes.json',
                        artifacts=['screen.png'], nodes=['1:2'], mcp_observed_on='2026-12-01',
                        url='/#/', viewport=[1700, 1015], data_source='fixture')
        self.manifest = dict(component_map='map.md', task_plan='plan.md',
            requirements_spec='spec.md', requirements_sha256=hashlib.sha256((self.root / 'spec.md').read_bytes()).hexdigest(),
            requirements=[dict(id='AC-01', map_ids=['BM-01'], owner='QA', expected='expected', actual='actual',
                tests=['test.py'], status='PASS', evidence=dict(scope='full-criterion', report='report.md',
                source_hashes='hashes.json', command='test', environment='fixture', expected='expected', actual='actual'))],
            rows=[dict(id='BM-01', nodes=['1:2'], consumers=['app.ts'], owner='QA',
                expected='expected', actual='actual', functional='PASS', visual='PASS', evidence=evidence,
                independent_review=dict(status='PASS', report='review.md', source_hashes='hashes.json'))])

    def errors(self, strict=False):
        return validate(self.root, self.manifest, strict)

    def test_complete_evidence_passes(self):
        self.assertEqual(self.errors(True), [])

    def test_incomplete_is_honest_but_cannot_complete(self):
        self.manifest['rows'][0]['visual'] = 'NOT RUN'
        self.assertEqual(self.errors(), [])
        self.assertTrue(self.errors(True))

    def test_stale_source_rejected(self):
        (self.root / 'app.ts').write_text('changed')
        self.assertTrue(any('stale' in error for error in self.errors()))

    def test_partial_pass_rejected(self):
        self.manifest['rows'][0]['evidence']['scope'] = 'partial-row'
        self.assertTrue(self.errors())

    def test_missing_artifact_rejected(self):
        (self.root / 'screen.png').unlink()
        with self.assertRaises(ValueError):
            self.errors()

    def test_missing_map_row_rejected(self):
        self.manifest['rows'] = []
        self.assertTrue(self.errors())

    def test_variant_omission_rejected(self):
        self.manifest['rows'][0]['nodes'] = []
        self.assertTrue(self.errors())

    def test_missing_independent_review_blocks_completion(self):
        self.manifest['rows'][0]['independent_review']['status'] = 'NOT RUN'
        self.assertTrue(self.errors(True))

    def test_missing_requirement_rejected(self):
        self.manifest['requirements'] = []
        self.assertTrue(self.errors())

    def test_changed_requirement_rejected(self):
        (self.root / 'spec.md').write_text('| AC-01 | Changed requirement |\n')
        self.assertTrue(self.errors())

    def test_missing_task_assignment_rejected(self):
        (self.root / 'plan.md').write_text('No assignments')
        self.assertTrue(any('task-table' in error for error in self.errors()))

    def test_requirement_partial_pass_rejected(self):
        self.manifest['requirements'][0]['evidence']['scope'] = 'partial'
        self.assertTrue(self.errors())


if __name__ == '__main__':
    unittest.main()
