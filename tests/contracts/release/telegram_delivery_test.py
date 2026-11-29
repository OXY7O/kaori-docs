import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from scripts import ci_delivery_notify as n


def run(workflow_path="quality.yml", **changes):
    return {
        "path": ".github/workflows/" + workflow_path,
        "name": n.WORKFLOWS[workflow_path],
        "status": "completed",
        "head_repository": {"full_name": n.REPO},
        "head_branch": "kaori/staging",
        "head_sha": "a" * 40,
        "id": 123,
        "run_attempt": 1,
        "event": "push",
        "conclusion": "success",
    } | changes


def pr(**changes):
    return {
        "state": "open",
        "draft": False,
        "user": {"type": "User"},
        "head": {"ref": "kaori/story-175-telegram-delivery", "sha": "a" * 40, "repo": {"full_name": n.REPO}},
        "base": {"ref": "kaori/staging", "repo": {"full_name": n.REPO}},
    } | changes


GATES = dict.fromkeys(n.MANDATORY, "success")
PUBLISHED = GATES | {"Publish Accepted Staging RC (Opt-in)": "success"}
DISABLED = GATES | {"Publish Accepted Staging RC (Opt-in)": "skipped"}
IDENTITY = ("v0.3.0-rc.12", "sha256:" + "b" * 64)
STABLE_IDENTITY = ("v0.3.0", "sha256:" + "b" * 64)


class DeliveryTests(unittest.TestCase):
    def test_admission_publication_and_deployment_are_distinct(self):
        self.assertEqual(n.classify("quality.yml", run(), DISABLED)[0], "ADMISSION_PASSED")
        self.assertEqual(n.classify("quality.yml", run(), PUBLISHED)[0], "DELIVERY_INCOMPLETE")
        self.assertEqual(n.classify("quality.yml", run(), PUBLISHED, release=IDENTITY)[0], "RC_PUBLISHED")
        self.assertEqual(n.classify("quality.yml", run(head_branch="main"), GATES)[0], "DELIVERY_COMPLETE")
        self.assertEqual(n.classify("quality.yml", run(), {})[0], "DELIVERY_FAILED")
        self.assertEqual(n.classify("quality.yml", run(conclusion="failure"), PUBLISHED | {"Publish Accepted Staging RC (Opt-in)": "failure"})[0], "RC_PUBLICATION_FAILED")
        self.assertEqual(n.classify("quality.yml", run(), GATES | {"Admission Evidence": "failure"})[0], "DELIVERY_FAILED")

    def test_composite_staging_delivery_requires_actual_deployment(self):
        published = PUBLISHED | {"Staging Release Activation": "success"}
        deployed = published | {"Deploy Accepted Staging RC": "success"}
        self.assertEqual(n.classify("quality.yml", run(), deployed, release=IDENTITY)[0], "UAT_REQUIRED")
        self.assertEqual(n.classify("quality.yml", run(), deployed)[0], "DELIVERY_INCOMPLETE")
        self.assertEqual(n.classify("quality.yml", run(), published | {"Deploy Accepted Staging RC": "skipped"}, release=IDENTITY)[0], "DELIVERY_INCOMPLETE")
        self.assertEqual(n.classify("quality.yml", run(conclusion="failure"), published | {"Deploy Accepted Staging RC": "failure"}, release=IDENTITY)[0], "RC_DEPLOYMENT_FAILED")
        self.assertEqual(n.classify("quality.yml", run(), DISABLED | {"Staging Release Activation": "success", "Deploy Accepted Staging RC": "skipped"})[0], "ADMISSION_PASSED")

    def test_explicit_production_notification_requires_reconciled_release(self):
        candidate = run("release-production.yml", event="workflow_dispatch", head_branch="main", display_title="Production Release · v0.3.0 · main@" + "a" * 40)
        jobs = {"Validate Explicit Release Request": "success", "Release Accepted Artifact to Production": "success"}
        self.assertEqual(n.classify("release-production.yml", candidate, jobs, release=STABLE_IDENTITY)[0], "STABLE_RELEASE_COMPLETE")
        self.assertEqual(n.classify("release-production.yml", candidate, jobs)[0], "DELIVERY_INCOMPLETE")
        self.assertEqual(n.classify("release-production.yml", candidate | {"conclusion": "failure"}, jobs | {"Release Accepted Artifact to Production": "failure"})[0], "STABLE_RELEASE_FAILED")
        self.assertIsNone(n.classify("release-production.yml", candidate | {"event": "push"}, jobs))
        record = {"tag_name": STABLE_IDENTITY[0], "draft": False, "prerelease": False, "target_commitish": candidate["head_sha"], "body": "Stable main source SHA: " + candidate["head_sha"] + "\nImmutable digest: " + STABLE_IDENTITY[1] + "\nStable publication workflow run: 123\nProduction target reconciliation and shared-edge verification: PASS"}
        with patch.object(n, "github", return_value=record):
            self.assertEqual(n.release_identity(candidate, "release-production.yml", jobs), STABLE_IDENTITY)
        with patch.object(n, "github", return_value=record | {"body": record["body"].replace("verification: PASS", "verification: FAIL")}):
            self.assertIsNone(n.release_identity(candidate, "release-production.yml", jobs))

    def test_actual_github_run_names_keep_canonical_path_authority(self):
        staging = run(name="Full Admission · kaori/staging · " + "a" * 40)
        main = run(head_branch="main", name="Full Admission · main · " + "a" * 40)
        self.assertEqual(n.classify("quality.yml", staging, PUBLISHED, release=IDENTITY)[0], "RC_PUBLISHED")
        self.assertEqual(n.classify("quality.yml", main, GATES)[0], "DELIVERY_COMPLETE")
        self.assertIsNone(n.classify("quality.yml", staging | {"path": ".github/workflows/other.yml"}, GATES))
        self.assertIsNone(n.classify("quality.yml", staging | {"name": "Full Admission Spoof"}, GATES))
        self.assertIsNone(n.classify("quality.yml", staging | {"head_repository": None}, GATES))

    def test_observer_suppresses_superseded_pr_even_with_missing_head_repository(self):
        old = run("developer-check.yml", head_branch="kaori/story-175-telegram-delivery", event="pull_request", conclusion="failure", updated_at=n.datetime.now(n.timezone.utc).isoformat())
        newer = old | {"id": 124, "status": "in_progress"}
        missing = old | {"id": 125, "head_repository": None}
        with patch.object(n, "recent_runs", side_effect=lambda path: [newer, missing, old] if path == "developer-check.yml" else []), patch.object(n, "github") as api, patch.object(n, "send") as send:
            n.observe()
            api.assert_not_called()
            send.assert_not_called()

    def test_request_and_manual_boundaries(self):
        for path, branch, job, event in [
            ("publish-staging-image.yml", "kaori/rc-request", "Publish Release Candidate", "RC_PUBLISHED"),
            ("deploy-staging-host.yml", "kaori/uat-request", "Deploy Release Candidate", "UAT_REQUIRED"),
        ]:
            candidate = run(path, head_branch=branch)
            self.assertEqual(n.classify(path, candidate, {job: "success"}, release=IDENTITY)[0], event)
            self.assertEqual(n.classify(path, candidate | {"event": "workflow_dispatch", "head_branch": "kaori/staging"}, {job: "success"}, release=IDENTITY)[0], event)
            self.assertIsNone(n.classify(path, candidate | {"head_branch": "untrusted"}, {job: "success"}))
            self.assertIsNone(n.classify(path, candidate | {"head_branch": "kaori/staging"}, {job: "success"}))
            self.assertEqual(n.classify(path, candidate, {job: "success"})[0], "DELIVERY_INCOMPLETE")
        stable = run(event="workflow_dispatch", head_branch="main")
        jobs = GATES | {"Publish Accepted Stable Release": "success"}
        self.assertEqual(n.classify("quality.yml", stable, jobs, release=STABLE_IDENTITY)[0], "STABLE_PUBLISHED")
        self.assertIsNone(n.classify("quality.yml", stable, GATES))
        self.assertEqual(n.classify("quality.yml", stable, jobs)[0], "DELIVERY_INCOMPLETE")
        deploy = run("deploy-staging-host.yml", event="workflow_run", head_branch="main")
        self.assertEqual(n.classify("deploy-staging-host.yml", deploy, {"Deploy Release Candidate": "success"}, release=STABLE_IDENTITY)[0], "STABLE_DEPLOYED")
        self.assertIsNone(n.classify("deploy-staging-host.yml", deploy, {"Deploy Release Candidate": "skipped"}))

    def test_release_identity_matches_exact_docs_source_and_digest(self):
        candidate = run("publish-staging-image.yml", head_branch="kaori/rc-request", display_title="Release Candidate · " + "a" * 40)
        record = {"tag_name": IDENTITY[0], "draft": False, "prerelease": True, "target_commitish": candidate["head_sha"], "body": "Staging source SHA: " + candidate["head_sha"] + "\nImmutable digest: " + IDENTITY[1]}
        with patch.object(n, "github", return_value=[record]):
            self.assertEqual(n.release_identity(candidate, "publish-staging-image.yml", {"Publish Release Candidate": "success"}), IDENTITY)
        with patch.object(n, "github", return_value=[record | {"body": "Immutable digest: " + IDENTITY[1]}]):
            self.assertIsNone(n.release_identity(candidate, "publish-staging-image.yml", {"Publish Release Candidate": "success"}))
        with patch.object(n, "github", return_value=[record, record]):
            self.assertIsNone(n.release_identity(candidate, "publish-staging-image.yml", {"Publish Release Candidate": "success"}))

    def test_pr_failures_only_current_ready_governed_pr(self):
        candidate = run("developer-check.yml", head_branch="kaori/story-175-telegram-delivery", event="pull_request", conclusion="failure")
        self.assertEqual(n.classify("developer-check.yml", candidate, {}, pull=pr())[0], "CANDIDATE_BLOCKED")
        self.assertIsNone(n.classify("developer-check.yml", candidate, {}, pull=pr(draft=True)))
        self.assertIsNone(n.classify("developer-check.yml", candidate, {}, pull=pr(state="closed")))
        self.assertIsNone(n.classify("developer-check.yml", candidate, {}, pull=pr(user={"type": "Bot"})))
        self.assertIsNone(n.classify("developer-check.yml", candidate | {"head_sha": "b" * 40}, {}, pull=pr()))
        self.assertIsNone(n.classify("developer-check.yml", candidate | {"conclusion": "success"}, {}, pull=pr()))
        self.assertIsNone(n.classify("developer-check.yml", candidate | {"head_repository": {"full_name": "fork/kaori-website"}}, {}, pull=pr()))

    def test_silent_or_untrusted_events(self):
        for result in ("cancelled", "skipped", "neutral"):
            self.assertIsNone(n.classify("quality.yml", run(conclusion=result), GATES))
        for change in (
            {"path": ".github/workflows/evil.yml"},
            {"head_repository": {"full_name": "fork/kaori"}},
            {"head_sha": "invalid"},
            {"status": "in_progress"},
            {"run_attempt": 0},
        ):
            self.assertIsNone(n.classify("quality.yml", run(**change), GATES))

    def test_receipt_scope_and_attempt(self):
        candidate = run()
        artifact = {"name": n.receipt_name(candidate), "expired": False, "workflow_run": {"id": 456}}
        with patch.object(n, "github", return_value={"artifacts": [artifact], "total_count": 1}):
            self.assertFalse(n.already_notified(candidate, {999}))
            self.assertTrue(n.already_notified(candidate, {456}))
            self.assertFalse(n.already_notified(candidate | {"run_attempt": 2}, {456}))

    def test_message_context_is_plain_and_bounded(self):
        self.assertEqual(n.safe_text("title\nhttps://evil.invalid/path"), "title [link omitted]")
        candidate = run("deploy-staging-host.yml", head_branch="kaori/uat-request")
        jobs = {"Deploy Release Candidate": "success"}
        text = n.render(n.classify("deploy-staging-host.yml", candidate, jobs, release=IDENTITY), candidate, jobs, IDENTITY, ("Delivery context unavailable", []))
        self.assertIn("UAT was required at deployment; check current acceptance", text)
        self.assertIn("v0.3.0-rc.12", text)
        self.assertIn("https://github.com/OXY7O/kaori-docs/actions/runs/123", text)

    def test_disabled_missing_config_and_transport_failure(self):
        base = {"GITHUB_REPOSITORY": n.REPO, "GITHUB_REF": "refs/heads/main"}
        with patch.dict(os.environ, base, clear=True), patch.object(n, "observe") as observer:
            self.assertEqual(n.main(), 0)
            observer.assert_not_called()
        with patch.dict(os.environ, base | {"TELEGRAM_NOTIFICATIONS_ENABLED": "true"}, clear=True):
            self.assertEqual(n.main(), 0)
        configured = base | {"TELEGRAM_NOTIFICATIONS_ENABLED": "true", "TELEGRAM_BOT_TOKEN": "123:fixture", "TELEGRAM_CHAT_ID": "-1001", "TELEGRAM_GITHUB_ACTIONS_TOPIC_ID": "42", "GH_TOKEN": "fixture"}
        with patch.dict(os.environ, configured, clear=True), patch.object(n, "observe", side_effect=RuntimeError("sensitive fixture")):
            self.assertEqual(n.main(), 1)


class AutomaticStagingPreflightTests(unittest.TestCase):
    def test_standing_swap_checks_before_host_mutation(self):
        sha = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
        tag = "v0.3.0-rc.99"
        digest = "sha256:" + "b" * 64
        image = "docker.io/fixture/kaori-docs"
        api = "https://api.github.com/repos/OXY7O/kaori-docs"
        stamp = "2026-11-29T00:00:00Z"
        comment = {"user": {"login": "lethisa"}, "created_at": stamp, "updated_at": stamp}
        gates = list(n.MANDATORY) + ["Staging Release Activation", "Publish Accepted Staging RC (Opt-in)"]
        jobs = {"total_count": len(gates), "jobs": [{"name": g, "conclusion": "success"} for g in gates]}
        fixtures = {
            "/git/ref/heads/kaori/staging": {"object": {"sha": sha}},
            "/releases/tags/" + tag: {"prerelease": True, "draft": False, "target_commitish": sha, "body": f"Staging source SHA: {sha}\nImmutable digest: {digest}\nDeployment authority: {image}@{digest}\nTrivy security and signed SBOM/provenance: PASS"},
            "/git/ref/tags/" + tag: {"object": {"type": "commit", "sha": sha}},
            "/issues/177": {"comments": 1},
            "/issues/177/comments?per_page=100": [comment | {"body": "KAORI_DOCS_STAGING_UAT_GO:STANDING"}],
            "/issues/74": {"state": "closed", "state_reason": "completed", "closed_at": stamp, "comments": 1},
            "/issues/74/comments?per_page=100": [comment | {"body": "KAORI_DOCS_PUBLICATION_GO:STANDING"}],
            "/actions/runs/123": {"path": ".github/workflows/quality.yml", "event": "push", "head_branch": "kaori/staging", "head_repository": {"full_name": n.REPO}, "head_sha": sha, "run_attempt": 1},
            "/actions/runs/123/attempts/1/jobs?per_page=100": jobs,
        }
        env = os.environ | {
            "GITHUB_REPOSITORY": n.REPO, "GITHUB_EVENT_NAME": "push",
            "GITHUB_REF": "refs/heads/kaori/staging", "GITHUB_SHA": sha,
            "GITHUB_WORKFLOW_REF": n.REPO + "/.github/workflows/quality.yml@refs/heads/kaori/staging",
            "GITHUB_RUN_ID": "123", "GITHUB_RUN_ATTEMPT": "1",
            "ACCEPTED_SHA": sha, "RC_TAG": tag, "GH_TOKEN": "fixture",
            "KAORI_DOCS_AUTO_POLICY": "0", "KAORI_DOCS_STAGING_AUTO": "1",
            "KAORI_DOCS_STAGING_UAT": "1", "KAORI_DOCS_STABLE_POLICY": "0",
            "KAORI_DOCS_STABLE_MANUAL": "0", "KAORI_DOCS_ATTACH_EXISTING_EDGE": "1",
            "APPROVAL_REF": "https://github.com/OXY7O/kaori-docs/issues/177",
            "DOCS_PUBLIC_DOMAIN": "docs.kaori.cloud", "REGISTRY_HOST": "docker.io",
            "REGISTRY_IMAGE": image, "REGISTRY_USER": "fixture", "REGISTRY_PASSWORD": "fixture",
            "DOCS_HOST": "fixture.invalid", "DOCS_SSH_USER": "fixture", "DOCS_SSH_PORT": "22",
            "DOCS_DEPLOY_ROOT": "/opt/kaori-docs", "DOCS_SSH_KEY": "fixture", "DOCS_KNOWN_HOSTS": "fixture",
        }
        with tempfile.TemporaryDirectory() as tmp:
            fake = Path(tmp) / "curl"
            fake.write_text(
                "#!/usr/bin/env python3\nimport json, os, sys\n"
                "url = sys.argv[-1]\n"
                "fixtures = json.loads(os.environ['DOCS_FIXTURE_API'])\n"
                "if url not in fixtures: sys.exit(22)\n"
                "print(json.dumps(fixtures[url]))\n",
                encoding="utf-8",
            )
            fake.chmod(0o700)

            def invoke(changes=None, overrides=None):
                responses = fixtures | (changes or {})
                return subprocess.run(
                    ["bash", "scripts/release/deploy-release.sh", "preflight"],
                    env=env | (overrides or {}) | {
                        "PATH": tmp + os.pathsep + env["PATH"],
                        "DOCS_FIXTURE_API": json.dumps({api + k: v for k, v in responses.items()}),
                    },
                    capture_output=True, text=True, timeout=30,
                )

            passed = invoke()
            self.assertEqual(passed.returncode, 0, passed.stdout + passed.stderr)
            self.assertIn("no host mutation performed", passed.stdout)
            for changes, overrides, expected in [
                ({}, {"GITHUB_REF": "refs/heads/main"}, "canonical exact protected staging"),
                ({}, {"KAORI_DOCS_STABLE_POLICY": "1"}, "cannot authorize stable"),
                ({"/git/ref/heads/kaori/staging": {"object": {"sha": "f" * 40}}}, {}, "staging changed"),
                ({"/issues/177/comments?per_page=100": [comment | {"body": "not approved"}]}, {}, "standing UAT swap authority missing"),
                ({"/issues/74": {"state": "open"}}, {}, "standing publication rights not accepted"),
                ({"/git/ref/tags/" + tag: {"object": {"type": "commit", "sha": "f" * 40}}}, {}, "Git tag does not match"),
                ({"/actions/runs/123/attempts/1/jobs?per_page=100": {"total_count": len(gates), "jobs": jobs["jobs"][:-1] + [{"name": gates[-1], "conclusion": "failure"}]}}, {}, "all exact-attempt admission and publication gates"),
            ]:
                with self.subTest(expected=expected):
                    result = invoke(changes, overrides)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn(expected, result.stderr)


class ExplicitProductionPreflightTests(unittest.TestCase):
    def test_explicit_release_preflight_with_inert_authority(self):
        repo = Path.cwd()
        sha = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
        app_sha = "c" * 40
        digest = "sha256:" + "b" * 64
        app_digest = "sha256:" + "d" * 64
        manifest = "sha256:" + "e" * 64
        tag, rc = "v0.3.0", "v0.3.0-rc.99"
        image = "docker.io/lethisaputri/kaori-docs"
        api = "https://api.github.com/repos/OXY7O/kaori-docs"
        app_api = "https://api.github.com/repos/OXY7O/KAORI"
        stamp, merged = "2026-11-29T00:00:00Z", "2026-11-29T01:00:00Z"
        approval = {"user": {"login": "lethisa"}, "created_at": stamp, "updated_at": stamp}
        gate_jobs = [{"name": g, "conclusion": "success"} for g in n.MANDATORY]
        mapping = {"line": "v0.3", "application_release_tag": tag, "application_release_url": "https://github.com/OXY7O/KAORI/releases/tag/" + tag, "application_source_sha": app_sha, "application_image_digest": app_digest, "application_manifest_sha256": manifest, "docs_accepted_snapshot_sha": sha, "docs_approval_url": "https://github.com/OXY7O/kaori-docs/issues/15#issuecomment-15"}
        fixtures = {
            api + "/git/ref/heads/main": {"object": {"sha": sha}},
            api + "/releases/tags/" + rc: {"prerelease": True, "draft": False, "target_commitish": sha, "body": f"Staging source SHA: {sha}\nImmutable digest: {digest}\nDeployment authority: {image}@{digest}\nTrivy security and signed SBOM/provenance: PASS"},
            api + "/git/ref/tags/" + rc: {"object": {"sha": sha}},
            api + "/issues/comments/39": approval | {"issue_url": api + "/issues/39", "body": f"KAORI_DOCS_STABLE_APPROVED:{sha}:{rc}:{tag}:{digest}"},
            api + "/collaborators/lethisa/permission": {"permission": "admin"},
            api + "/pulls/123": {"merged_at": merged, "head": {"ref": "kaori/staging", "sha": sha, "repo": {"full_name": n.REPO}}, "base": {"ref": "main", "repo": {"full_name": n.REPO}}, "merge_commit_sha": sha, "user": {"login": "lethisa"}, "body": "Human UAT evidence: https://github.com/OXY7O/kaori-docs/issues/178#issuecomment-178"},
            api + "/pulls/123/reviews?per_page=100": [{"user": {"login": "donibawono", "type": "User"}, "submitted_at": stamp, "state": "APPROVED", "commit_id": sha}],
            api + "/issues/comments/178": approval | {"issue_url": api + "/issues/178", "body": f"KAORI_DOCS_UAT_ACCEPTED:{sha}:{rc}:{digest}"},
            api + f"/actions/workflows/quality.yml/runs?branch=main&event=push&head_sha={sha}&per_page=100": {"workflow_runs": [{"id": 123, "run_attempt": 1, "path": ".github/workflows/quality.yml", "head_branch": "main", "event": "push", "head_sha": sha, "head_repository": {"full_name": n.REPO}, "status": "completed", "conclusion": "success"}]},
            api + "/actions/runs/123/attempts/1/jobs?per_page=100": {"total_count": len(gate_jobs), "jobs": gate_jobs},
            api + "/issues/15": {"state": "closed", "state_reason": "completed"},
            api + "/issues/36": {"state": "closed", "state_reason": "completed"},
            api + "/issues/comments/15": approval | {"issue_url": api + "/issues/15", "body": " ".join([tag, app_sha, app_digest, manifest, sha])},
            app_api + "/releases/tags/" + tag: {"tag_name": tag, "draft": False, "prerelease": False, "target_commitish": app_sha, "body": f"- Accepted application source: {app_sha}\n- Immutable digest: {app_digest}\n- Stable digest signature: PASS"},
            app_api + "/git/ref/tags/" + tag: {"object": {"sha": app_sha}},
        }
        env = os.environ | {"GITHUB_REPOSITORY": n.REPO, "GITHUB_EVENT_NAME": "workflow_dispatch", "GITHUB_REF": "refs/heads/main", "GITHUB_SHA": sha, "GITHUB_ACTOR": "lethisa", "GITHUB_WORKFLOW_REF": n.REPO + "/.github/workflows/release-production.yml@refs/heads/main", "STABLE_TAG": tag, "ACCEPTED_RC_TAG": rc, "PRODUCTION_PROMOTION_PR": "123", "APPROVAL_REF": "https://github.com/OXY7O/kaori-docs/issues/39#issuecomment-39", "REGISTRY_HOST": "docker.io", "REGISTRY_IMAGE": image, "GH_TOKEN": "fixture"}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "docs").mkdir()
            (root / "docs" / "PUBLISHED_VERSIONS.json").write_text(json.dumps({"publication_state": "published", "published": [mapping]}), encoding="utf-8")
            fake = root / "curl"
            fake.write_text(
                "#!/usr/bin/env python3\nimport json, os, sys\n"
                "args = sys.argv[1:]\nurl = args[-1]\n"
                "fixtures = json.loads(os.environ['DOCS_FIXTURE_API'])\n"
                "if '-w' in args: print('200' if url in fixtures else '404', end=''); sys.exit(0)\n"
                "if url not in fixtures: sys.exit(22)\n"
                "print(json.dumps(fixtures[url]))\n",
                encoding="utf-8",
            )
            fake.chmod(0o700)
            # Execute the reviewed source against inert fixtures, not the real
            # repository API. The actual git repository verifies ancestry/diff.
            for script in ("promote-stable.sh", "deploy-release.sh"):
                checked = subprocess.run(["bash", "-n", str(repo / "scripts/release" / script)], capture_output=True, text=True)
                self.assertEqual(checked.returncode, 0, checked.stderr)

            def invoke(changes=None, overrides=None):
                responses = fixtures | (changes or {})
                return subprocess.run(
                    ["bash", str(repo / "scripts/release/promote-stable.sh"), "preflight"],
                    cwd=root, env=env | (overrides or {}) | {"GIT_DIR": str(repo / ".git"), "GIT_WORK_TREE": str(repo), "PATH": str(root) + os.pathsep + env["PATH"], "DOCS_FIXTURE_API": json.dumps(responses)},
                    capture_output=True, text=True, timeout=30,
                )

            passed = invoke()
            self.assertEqual(passed.returncode, 0, passed.stdout + passed.stderr)
            self.assertIn("no mutation", passed.stdout)
            for changes, overrides, expected in [
                ({}, {"GITHUB_EVENT_NAME": "push"}, "canonical explicit production release dispatch"),
                ({api + "/pulls/123/reviews?per_page=100": []}, {}, "independent promotion approval absent"),
                ({api + "/issues/comments/178": approval | {"issue_url": api + "/issues/178", "body": "unbound UAT"}}, {}, "UAT marker does not bind"),
                ({api + "/actions/runs/123/attempts/1/jobs?per_page=100": {"total_count": 0, "jobs": []}}, {}, "main mandatory admission evidence incomplete"),
                ({api + "/issues/15": {"state": "open"}}, {}, "release/content acceptance still pending"),
                ({app_api + "/releases/tags/" + tag: {"tag_name": tag, "draft": False, "prerelease": True, "target_commitish": app_sha}}, {}, "Application release is not stable"),
                ({api + "/releases/tags/" + tag: {"tag_name": tag}}, {}, "stable tag/release exists"),
            ]:
                with self.subTest(expected=expected):
                    result = invoke(changes, overrides)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn(expected, result.stderr)


if __name__ == "__main__":
    unittest.main()
