#!/usr/bin/env python3
"""Reject wrong environments, links and operating endpoints without a server."""
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tarfile
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('candidate', Path(__file__).with_name('prepare-development-candidate.py'))
CANDIDATE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CANDIDATE)


class CandidateTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='pickle-console-candidate-test-')
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / 'source'
        (self.root / 'src/api').mkdir(parents=True)
        (self.root / 'src/api/schema.d.ts').write_text('export interface paths {}\n')
        self.git_env = {key: value for key, value in os.environ.items() if not key.startswith('GIT_')}
        self.git('init', '-q')
        self.git('add', 'src/api/schema.d.ts')
        self.git('-c', 'user.name=Candidate Test', '-c', 'user.email=test@example.invalid',
                 '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'test fixture')
        commit = self.git('rev-parse', 'HEAD').strip()
        self.env = {'GITHUB_SHA': commit, 'GITHUB_REPOSITORY': CANDIDATE.REPOSITORY,
                    'GITHUB_EVENT_NAME': 'push', 'GITHUB_REF': 'refs/heads/develop',
                    'GITHUB_RUN_ID': '123', 'GITHUB_RUN_ATTEMPT': '2',
                    'GITHUB_WORKFLOW_REF': f'{CANDIDATE.REPOSITORY}/{CANDIDATE.WORKFLOW}@refs/heads/develop',
                    'GITHUB_WORKFLOW_SHA': commit, 'CANDIDATE_VERIFY_OUTCOME': 'success',
                    'VITE_DEPLOY_TARGET': 'development'}
        self.dist = self.root / 'dist'
        (self.dist / 'assets').mkdir(parents=True)
        (self.dist / 'index.html').write_text('<meta content="https://pickle.pnuops.com">')
        (self.dist / 'assets/app.js').write_text('console.log("synthetic");')
        (self.root / '.env').write_text('SYNTHETIC_VALUE=never-package\n')
        self.output = Path(self.tmp.name) / 'candidate'

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.root, env=self.git_env, text=True)

    def prepare(self):
        return CANDIDATE.prepare(self.root, self.output, self.env)

    def test_packages_only_development_dist_with_preflight_fields(self):
        result = self.prepare()
        artifact = self.output / 'artifact.tar.gz'
        with tarfile.open(artifact) as archive:
            self.assertEqual(set(archive.getnames()), {'index.html', 'assets/app.js'})
            self.assertTrue(all(member.isfile() for member in archive.getmembers()))
            self.assertEqual(archive.extractfile('index.html').read(), (self.dist / 'index.html').read_bytes())
        self.assertEqual(set(result['package']), {'repository', 'run_id', 'run_attempt', 'source_sha',
                         'target', 'build_target', 'filename', 'file_sha256', 'file_size'})
        self.assertEqual(result['package']['file_sha256'], CANDIDATE.sha256(artifact))
        self.assertEqual(result['package']['build_target'], 'development')
        self.assertFalse(result['deployment_authorized'])
        self.assertNotIn('conclusion', result)
        self.assertNotIn('allowed_commits', result)
        self.assertEqual(json.loads((self.output / 'provenance.json').read_text()), result)

    def test_refuses_noncanonical_or_unsuccessful_context(self):
        for key, value in [('GITHUB_EVENT_NAME', 'pull_request'), ('GITHUB_EVENT_NAME', 'workflow_dispatch'),
                           ('GITHUB_REF', 'refs/heads/main'), ('GITHUB_REPOSITORY', 'example/fork'),
                           ('CANDIDATE_VERIFY_OUTCOME', 'failure'), ('GITHUB_RUN_ATTEMPT', '0'),
                           ('GITHUB_RUN_ID', '123\n'), ('GITHUB_WORKFLOW_SHA', 'a' * 40),
                           ('GITHUB_WORKFLOW_REF', 'other/workflow'), ('GITHUB_SHA', 'a' * 40),
                           ('VITE_DEPLOY_TARGET', 'production'), ('VITE_DEPLOY_TARGET', '')]:
            with self.subTest(key=key, value=value):
                with self.assertRaises(ValueError):
                    CANDIDATE.prepare(self.root, self.output, self.env | {key: value})
                self.assertFalse(self.output.exists())

    def test_refuses_changed_source(self):
        (self.root / 'src/api/schema.d.ts').write_text('changed\n')
        with self.assertRaises(ValueError):
            self.prepare()

    def test_refuses_operating_endpoint_in_binary_asset(self):
        for host in (b'pickle.pusan.ac.kr', b'llm.pcl.kr', b'ssh.pcl.kr'):
            with self.subTest(host=host):
                (self.dist / 'assets/image.bin').write_bytes(b'\x00\xff' + host + b'\x00')
                with self.assertRaises(ValueError):
                    self.prepare()
                self.assertFalse(self.output.exists())

    def test_refuses_bundle_without_development_origin(self):
        (self.dist / 'index.html').write_text('<html>unbound</html>')
        with self.assertRaises(ValueError):
            self.prepare()

    def test_refuses_file_and_directory_links(self):
        linked = self.dist / 'assets/link'
        linked.symlink_to(self.root / '.env')
        with self.assertRaises(ValueError):
            self.prepare()
        linked.unlink()
        linked.symlink_to(self.root / 'src', target_is_directory=True)
        with self.assertRaises(ValueError):
            self.prepare()

    def test_refuses_hardlinked_asset(self):
        os.link(self.root / '.env', self.dist / 'assets/link')
        with self.assertRaises(ValueError):
            self.prepare()

    def test_preserves_existing_output(self):
        self.output.mkdir()
        (self.output / 'keep').write_text('existing')
        with self.assertRaises(FileExistsError):
            self.prepare()
        self.assertEqual((self.output / 'keep').read_text(), 'existing')


if __name__ == '__main__':
    unittest.main()
