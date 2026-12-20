"""Exercise the real stdio process in an isolated working directory."""
from pathlib import Path
import asyncio
import hashlib
import io
import zipfile
import json
import shutil
import subprocess
import sys
import tempfile
import unittest

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[1]
SERVER = ROOT / 'INTEGRATIONS' / 'prompt_vn_mcp.py'
sys.path.insert(0, str(ROOT / 'SKILLS/prompt-vn-engineer/scripts'))
import build_portable_skill as portable
import test_aci_alignment as fixtures

# By default use the repository's public fixture. --sample runs against
# the operator's explicit, local GS01 smoke sample (no network or writes to it).
SAMPLE = '--sample' in sys.argv
if SAMPLE:
    sys.argv.remove('--sample')


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class RecoveryTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.case = self.home / 'case'
        self.profile = self.home / 'gs01.json'
        if SAMPLE:
            shutil.copytree(ROOT / 'case', self.case)
            shutil.copyfile(ROOT / 'gs01.json', self.profile)
        else:
            self.case.mkdir()
            example = fixtures.AlignmentTests()
            self.addCleanup(example.doCleanups)
            example.setUp()
            example.capture()
            shutil.copyfile(example.root / 'out.txt', self.case / 'out.txt')
            (self.case / 'base.json').write_text(json.dumps(example.base))
            (self.case / 'candidate.json').write_text(json.dumps(example.c))
            with zipfile.ZipFile(io.BytesIO(portable.build(ROOT))) as z:
                pin = hashlib.sha256(z.read(portable.MANIFEST)).hexdigest()
            self.profile.write_text(json.dumps(dict(manifest_sha256=pin,
                                    baseline_sha256=sha(self.case / 'base.json'),
                                    source_revision=fixtures.REV)))
        self.expected = json.loads((self.case / 'candidate.json').read_bytes())
        self.pins = self.profile.read_bytes()
        self.args = ['-IB', str(SERVER), str(self.profile)]

    def inventory(self):
        return {p.name: sha(p) for p in self.case.iterdir()}

    async def invoke(self, check_resources=False):
        params = StdioServerParameters(command=sys.executable, args=self.args, cwd=str(self.home))
        async with asyncio.timeout(20):
            async with stdio_client(params) as (read, write):
                async with ClientSession(read, write) as client:
                    info = await client.initialize()
                    self.assertEqual(info.serverInfo.name, 'prompt-vn')
                    tools = (await client.list_tools()).tools
                    self.assertEqual([t.name for t in tools], ['verify_checkpoint'])
                    self.assertTrue(tools[0].annotations.readOnlyHint)
                    if check_resources:
                        resources = (await client.list_resources()).resources
                        expected = {'master': 'CORE/MASTER_PROTOCOL.md', 'router': 'CORE/ROUTER.md',
                                    'skill': 'SKILLS/prompt-vn-engineer/SKILL.md',
                                    'nextcycle': 'SKILLS/prompt-vn-engineer/references/nextcycle.md',
                                    'progress': 'SKILLS/prompt-vn-engineer/references/progress-report.md'}
                        self.assertEqual({str(r.uri) for r in resources},
                                         {'promptvn://guidance/' + n for n in expected})
                        for r in resources:
                            text = (await client.read_resource(r.uri)).contents[0].text
                            self.assertEqual(text, (ROOT / expected[str(r.uri).split('/')[-1]]).read_text('utf-8'))
                        self.assertTrue((await client.call_tool('execute', {})).isError)
                        print(json.dumps(dict(protocol=info.protocolVersion, tools=[t.name for t in tools],
                                              resources=[str(r.uri) for r in resources], unknown_tool='rejected')))
                    result = await client.call_tool('verify_checkpoint', {})
                    self.assertFalse(result.isError)
                    return result.structuredContent

    async def test_clean_session_and_restart(self):
        files = self.inventory()
        first = await self.invoke(True)
        self.assertEqual(first, await self.invoke())
        self.assertEqual(files, self.inventory())
        self.assertEqual(first['project_id'], self.expected['project_id'])
        self.assertEqual(first['task_id'], self.expected['task']['id'])
        self.assertEqual(first['report']['alignment'], 'MATCHED')
        self.assertEqual(first['report']['evidence_integrity'], 'VALID')
        self.assertEqual(first['report']['acceptance'], 'NOT_VERIFIED')
        self.assertEqual(first['report']['authority'], 'NOT_GRANTED')
        self.assertEqual([r['observed_status'] for r in first['report']['requirement_results']], ['PASS'] * len(self.expected['requirements']))
        print(json.dumps(first, ensure_ascii=False, sort_keys=True))

    async def test_modified_export(self):
        (self.case / self.expected['evidence'][0]['artifact_path']).write_bytes(b'changed')
        result = await self.invoke()
        self.assertEqual(result['report']['evidence_integrity'], 'INVALID')
        self.assertIn('EVIDENCE_HASH_MISMATCH', result['report']['errors'])

    async def test_drift(self):
        file = self.case / 'candidate.json'
        data = json.loads(file.read_bytes())
        data['goal'] = 'different'
        file.write_text(json.dumps(data))
        result = await self.invoke()
        self.assertIn('BASELINE_DRIFT', result['report']['errors'])
        self.assertIsNone(result['task_id'])

    async def test_stale_revision(self):
        profile = json.loads(self.profile.read_bytes())
        profile['source_revision'] = '0' * 64
        self.profile.write_text(json.dumps(profile))
        self.assertIn('STALE_EVIDENCE', (await self.invoke())['report']['errors'])

    async def test_observed_failure_is_preserved(self):
        file = self.case / 'candidate.json'
        data = json.loads(file.read_bytes())
        data['evidence'][0]['observed_status'] = 'FAIL'
        file.write_text(json.dumps(data))
        report = (await self.invoke())['report']
        self.assertEqual(report['requirement_results'][0]['observed_status'], 'FAIL')
        self.assertEqual(report['acceptance'], 'NOT_VERIFIED')

    async def test_unsafe_evidence_path(self):
        file = self.case / 'candidate.json'
        data = json.loads(file.read_bytes())
        data['evidence'][0]['artifact_path'] = '../gs01.json'
        file.write_text(json.dumps(data))
        self.assertIn('UNSAFE_EVIDENCE_PATH', (await self.invoke())['report']['errors'])

    async def test_missing_evidence(self):
        (self.case / self.expected['evidence'][0]['artifact_path']).unlink()
        report = (await self.invoke())['report']
        self.assertEqual(report['evidence_integrity'], 'INVALID')

    def test_wrong_pins_stop_startup(self):
        for key in ['manifest_sha256', 'baseline_sha256']:
            profile = json.loads(self.pins)
            profile[key] = '0' * 64
            self.profile.write_text(json.dumps(profile))
            child = subprocess.run([sys.executable, *self.args], input=b'', capture_output=True, timeout=12)
            self.assertNotEqual(child.returncode, 0)
            self.assertIn(b'INVALID_LOCAL_PROFILE', child.stderr)
            self.assertEqual(child.stdout, b'')


if __name__ == '__main__':
    unittest.main(verbosity=2)
