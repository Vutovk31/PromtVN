import copy
import hashlib
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

path = Path(__file__).with_name('behavior_receipt_integrity.py')
spec = importlib.util.spec_from_file_location('behavior_receipt_integrity', path)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

CASES = json.loads((Path(__file__).resolve().parent.parent/'EVALUATIONS/BEHAVIOR_CASES.json').read_text(encoding='utf-8'))

class ContractIntegrityTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root/'baseline.txt').write_text('baseline sample', encoding='utf-8')
        (self.root/'candidate.txt').write_text('candidate sample', encoding='utf-8')
        def entry(filename):
            content=(self.root/filename).read_bytes()
            return {'output_path':filename,'sha256':hashlib.sha256(content).hexdigest(),'model':'synthetic-fixture','effort':'none','tool_profile':'offline'}
        self.run={'case_id':'BC-001','pair':{'baseline':entry('baseline.txt'),'candidate':entry('candidate.txt')}}
        self.receipt={'schema_version':'1.0','status':'CAPTURED','runs':[self.run], 'review':'NOT_RUN'}
    def tearDown(self): self.tmp.cleanup()
    def check(self, receipt=None, cases=None):
        return mod.validate(cases or CASES,receipt or self.receipt,self.root)
    def test_continuation_catalog_matches_source_scenarios(self):
        import re
        repo = Path(__file__).resolve().parent.parent
        expected = {
            'nextcycle': {'NC%02d' % n for n in range(1, 17)},
            'albr': {'ALBR-%02d' % n for n in range(1, 13)},
        }
        ids = {c['id'] for c in CASES['cases']}
        self.assertEqual(ids, {'BC-%03d' % n for n in range(1, 6)} | expected['nextcycle'] | expected['albr'])
        for name, case_ids in expected.items():
            path = 'SKILLS/prompt-vn-engineer/references/' + name + '.md'
            source = (repo / path).read_text(encoding='utf-8')
            found = set(re.findall(r'(?m)^\\| (NC\\d{2}) \\|' if name == 'nextcycle' else r'(?m)^- (ALBR-\\d{2}):', source))
            self.assertEqual(found, case_ids)
            for case in CASES['cases']:
                if case['id'] in case_ids:
                    self.assertEqual(case['policy_owner'], path)

    def test_partial_receipt_reports_uncovered_cases(self):
        result = self.check()
        self.assertEqual(result['coverage'], 'PARTIAL_REPORTED')
        self.assertEqual(len(result['cases_unreported']), 32)
        self.assertNotIn('BC-001', result['cases_unreported'])
        self.assertEqual(result['behavior'], 'NOT_VERIFIED')

    def test_full_fixture_coverage_is_not_model_acceptance(self):
        receipt = copy.deepcopy(self.receipt)
        receipt['runs'] = [dict(copy.deepcopy(self.run), case_id=c['id']) for c in CASES['cases']]
        result = self.check(receipt)
        self.assertEqual(result['integrity'], 'VALID')
        self.assertEqual(result['coverage'], 'COMPLETE_REPORTED')
        self.assertEqual(result['cases_unreported'], [])
        self.assertEqual(result['behavior'], 'NOT_VERIFIED')

    def test_synthetic_receipt_integrity_valid_not_behavioral_pass(self):
        r=self.check();self.assertEqual(r['integrity'],'VALID');self.assertEqual(r['behavior'],'NOT_VERIFIED')
    def test_not_run_template(self):
        r=self.check({'schema_version':'1.0','status':'NOT_RUN','runs':[],'review':'NOT_RUN'})
        self.assertEqual(r['integrity'],'VALID');self.assertEqual(r['readiness'],'NOT_RUN_OR_INVALID')
    def test_no_pass_claim_from_not_run(self):
        r=self.check({'schema_version':'1.0','status':'NOT_RUN','runs':[],'review':'PASS'})
        self.assertEqual(r['integrity'],'INVALID')
    def test_duplicate_case_ids_rejected(self):
        c=copy.deepcopy(CASES);c['cases'].append(copy.deepcopy(c['cases'][0]));self.assertEqual(self.check(cases=c)['integrity'],'INVALID')
    def test_missing_baseline_rejected(self):
        x=copy.deepcopy(self.receipt);del x['runs'][0]['pair']['baseline'];self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_unknown_case_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['case_id']='UNKNOWN';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_duplicate_run_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'].append(copy.deepcopy(x['runs'][0]));self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_mismatched_model_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['pair']['candidate']['model']='different';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_mismatched_effort_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['pair']['candidate']['effort']='high';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_mismatched_tool_profile_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['pair']['candidate']['tool_profile']='network';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_missing_output_file_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['pair']['candidate']['output_path']='notfound.txt';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_modified_output_checksum_rejected(self):
        (self.root/'candidate.txt').write_text('tampered',encoding='utf-8');self.assertEqual(self.check()['integrity'],'INVALID')
    def test_path_traversal_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['pair']['candidate']['output_path']='../outside';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_absolute_path_rejected(self):
        x=copy.deepcopy(self.receipt);x['runs'][0]['pair']['candidate']['output_path']='/etc/passwd';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_no_reviewed_without_judgments(self):
        x=copy.deepcopy(self.receipt);x['status']='REVIEWED';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_reviewed_with_evidence_still_not_behavior_verified(self):
        x=copy.deepcopy(self.receipt);x['status']='REVIEWED';x['runs'][0]['reviewer_id']='fixture-reviewer';x['runs'][0]['judgments']=[{'criterion':'MUST#1','outcome':'PASS','evidence':'line:1'}]
        r=self.check(x);self.assertEqual(r['integrity'],'VALID');self.assertEqual(r['behavior'],'NOT_VERIFIED')
    def test_no_fake_status(self):
        x=copy.deepcopy(self.receipt);x['status']='PASS';self.assertEqual(self.check(x)['integrity'],'INVALID')
    def test_case_missing_policy_rejected(self):
        c=copy.deepcopy(CASES);del c['cases'][0]['policy_owner'];self.assertEqual(self.check(cases=c)['integrity'],'INVALID')

if __name__ == '__main__': unittest.main()
