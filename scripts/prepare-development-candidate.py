#!/usr/bin/env python3
"""Package verified develop bytes; this metadata grants no deployment authority."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import tarfile

REPOSITORY = 'PNUops/pickle-console'
TARGET = 'console'
WORKFLOW = '.github/workflows/verify.yml'


def require(condition):
    if not condition:
        raise ValueError('unsupported development candidate')


def regular(path):
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1 and info.st_size > 0)
    return path


def sha256(path):
    with regular(path).open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def context(root, env):
    commit = env.get('GITHUB_SHA', '')
    require(re.fullmatch('[0-9a-f]{40}', commit) is not None)
    require(env.get('GITHUB_REPOSITORY') == REPOSITORY
            and env.get('GITHUB_EVENT_NAME') == 'push'
            and env.get('GITHUB_REF') == 'refs/heads/develop'
            and env.get('GITHUB_WORKFLOW_REF') == f'{REPOSITORY}/{WORKFLOW}@refs/heads/develop'
            and env.get('GITHUB_WORKFLOW_SHA') == commit
            and env.get('CANDIDATE_VERIFY_OUTCOME') == 'success')
    for key in ('GITHUB_RUN_ID', 'GITHUB_RUN_ATTEMPT'):
        require(re.fullmatch('[1-9][0-9]*', env.get(key, '')) is not None)
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
    require(head == commit)
    require(subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--'], cwd=root,
                           check=False).returncode == 0)
    return commit


def prepare(root, output, env):
    commit = context(root, env)
    require(env.get('VITE_DEPLOY_TARGET') == 'development')
    dist = root / 'dist'
    require(dist.is_dir() and not dist.is_symlink())
    files = []
    for path in sorted(dist.rglob('*')):
        require(not path.is_symlink())
        if path.is_dir():
            continue
        regular(path)
        content = path.read_bytes()
        require(not any(host in content for host in
                        (b'pickle.pusan.ac.kr', b'llm.pcl.kr', b'ssh.pcl.kr')))
        files.append(path)
    require(b'pickle.pnuops.com' in regular(dist / 'index.html').read_bytes())
    schema = regular(root / 'src/api/schema.d.ts')
    output.mkdir(mode=0o700)
    try:
        artifact = output / 'artifact.tar.gz'
        with tarfile.open(artifact, 'w:gz') as archive:
            for path in files:
                archive.add(path, arcname=path.relative_to(dist), recursive=False)
        package = {'repository': REPOSITORY, 'run_id': int(env['GITHUB_RUN_ID']),
                   'run_attempt': int(env['GITHUB_RUN_ATTEMPT']), 'source_sha': commit,
                   'target': TARGET, 'build_target': 'development', 'filename': artifact.name,
                   'file_sha256': sha256(artifact), 'file_size': artifact.stat().st_size}
        provenance = {'schema': 'development-candidate-v1', 'environment': 'dev',
                      'package': package, 'workflow_path': WORKFLOW, 'workflow_sha': commit,
                      'verification_step_outcome': 'success',
                      'source_files': {'src/api/schema.d.ts': sha256(schema)},
                      'deployment_authorized': False}
        (output / 'provenance.json').write_text(json.dumps(provenance, indent=2) + '\n')
        return provenance
    except Exception:
        shutil.rmtree(output)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    result = prepare(Path(__file__).resolve().parent.parent, args.output, os.environ)
    print(json.dumps(result['package'], sort_keys=True))


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, subprocess.SubprocessError, tarfile.TarError):
        raise SystemExit('development candidate preparation refused')
