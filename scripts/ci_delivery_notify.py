"""Read-only delivery observer. GitHub remains authoritative; Telegram is best effort."""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

REPO = "OXY7O/kaori-docs"
API = "https://api.github.com"
WORKFLOWS = {
    "developer-check.yml": "Developer Check",
    "quality.yml": "Full Admission",
    "publish-staging-image.yml": "Release Candidate",
    "deploy-staging-host.yml": "Release Deployment",
    "release-production.yml": "Production Release",
}
OBSERVER = "telegram-github-actions.yml"
FAILURES = {"failure", "timed_out", "action_required", "startup_failure"}
MANDATORY = ("Promotion Policy", "Resolve Admission Evidence", "Full Admission", "Container Admission", "Browser Quality Evidence", "Admission Evidence")
WORK_BRANCH = re.compile(r"kaori/(?:story|bug|task|spike|chore|tech-debt|hotfix)-(\d+)-[a-z0-9-]+")
SHA = re.compile(r"[a-f0-9]{40}")
RC = re.compile(r"v\d+\.\d+\.\d+-rc\.[1-9]\d*")
STABLE = re.compile(r"v\d+\.\d+\.\d+")
DIGEST = re.compile(r"sha256:[a-f0-9]{64}")
MAX_AGE = timedelta(hours=2)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def request_json(url, *, token="", data=None):
    headers = {"Accept": "application/json"}
    if token:
        headers.update({"Authorization": "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28"})
    if data is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    try:
        with build_opener(NoRedirect()).open(Request(url, headers=headers, data=data), timeout=12) as response:
            return json.loads(response.read(2_000_000))
    except (HTTPError, URLError, TimeoutError, OSError, ValueError):
        # Never surface request URLs, credentials, upstream body or exception details.
        raise RuntimeError("Remote delivery API request failed.") from None


def github(path):
    return request_json(API + "/repos/" + REPO + path, token=os.environ["GH_TOKEN"])


def time_of(value):
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return datetime.min.replace(tzinfo=timezone.utc)


def recent_runs(path):
    payload = github("/actions/workflows/" + path + "/runs?per_page=100")
    runs = payload["workflow_runs"]
    if len(runs) == 100 and time_of(runs[-1].get("updated_at")) >= datetime.now(timezone.utc) - MAX_AGE:
        raise RuntimeError("Observer window exceeds bounded run inventory.")
    return runs


def trusted_run(run, path):
    # The workflow-file endpoint and canonical path establish workflow identity.
    # GitHub may expose the run-name (including branch/SHA) as the name.
    name = str(run.get("name") or "")
    expected = WORKFLOWS[path]
    return (
        run.get("path") == ".github/workflows/" + path
        and (name == expected or name.startswith(expected + " · "))
        and run.get("status") == "completed"
        and (run.get("head_repository") or {}).get("full_name") == REPO
        and bool(SHA.fullmatch(str(run.get("head_sha", ""))))
        and isinstance(run.get("id"), int)
        and isinstance(run.get("run_attempt"), int)
        and run["run_attempt"] >= 1
    )


def governed_pr(run, path, pull):
    head = pull.get("head", {})
    base = pull.get("base", {})
    if (
        pull.get("state") != "open"
        or pull.get("draft") is not False
        or (head.get("repo") or {}).get("full_name") != REPO
        or (base.get("repo") or {}).get("full_name") != REPO
        or head.get("sha") != run.get("head_sha")
        or head.get("ref") != run.get("head_branch")
        or pull.get("user", {}).get("type") == "Bot"
    ):
        return False
    return (
        path == "developer-check.yml"
        and base.get("ref") == "kaori/staging"
        and bool(WORK_BRANCH.fullmatch(head.get("ref", "")))
    ) or (
        path == "quality.yml"
        and base.get("ref") == "main"
        and head.get("ref") == "kaori/staging"
    )


def classify(path, run, jobs, *, pull=None, release=None):
    """Return event, stage, testing guidance, next action. No mutation."""
    if not trusted_run(run, path):
        return None
    result = run.get("conclusion")
    if result not in FAILURES | {"success"}:
        return None
    failed = result in FAILURES
    event = run.get("event")
    branch = run.get("head_branch")
    if event == "pull_request":
        if not failed or not pull or not governed_pr(run, path, pull):
            return None
        if path == "developer-check.yml":
            return ("CANDIDATE_BLOCKED", "Ready PR Developer Check", "Do not test yet", "Repair the failed gate and rerun Developer Check.")
        return ("PROMOTION_BLOCKED", "Promotion Validation", "Do not promote", "Keep main unchanged and repair promotion validation.")
    if path == "release-production.yml":
        if branch != "main" or event != "workflow_dispatch":
            return None
        if failed or jobs.get("Validate Explicit Release Request") != "success" or jobs.get("Release Accepted Artifact to Production") != "success":
            return ("STABLE_RELEASE_FAILED", "Production Release", "Do not declare stable delivery; inspect actual target and release state", "Inspect the first failed gate and committed target receipt.")
        if release:
            return ("STABLE_RELEASE_COMPLETE", "Production Release", "Accepted digest reconciled and stable release published", "Review the production receipt and release record.")
        return ("DELIVERY_INCOMPLETE", "Production Release", "Stable identity unresolved", "Inspect the verified target and official release record.")
    if path == "quality.yml" and branch in {"main", "kaori/staging"} and event in {"push", "workflow_dispatch"}:
        stage = "Staging Admission" if branch == "kaori/staging" else "Post-promotion Admission"
        stable_job = jobs.get("Publish Accepted Stable Release")
        rc_job = jobs.get("Publish Accepted Staging RC (Opt-in)")
        deploy_job = jobs.get("Deploy Accepted Staging RC")
        if event == "workflow_dispatch" and branch == "main" and stable_job not in {None, "skipped"}:
            if failed or stable_job != "success":
                return ("STABLE_PUBLICATION_FAILED", "Stable Publication", "Do not declare stable publication", "Inspect release approval and publication evidence.")
            if release:
                return ("STABLE_PUBLISHED", "Stable Publication", "Stable release record only; no host deployment implied", "Review the separate production deployment result.")
            return ("DELIVERY_INCOMPLETE", "Stable Publication", "Stable identity unresolved", "Inspect official release evidence.")
        if any(jobs.get(name) != "success" for name in MANDATORY):
            return ("DELIVERY_FAILED", stage, "Do not test or promote yet", "Investigate the failed or incomplete admission gate.")
        if branch == "kaori/staging" and rc_job not in {None, "skipped"}:
            if rc_job != "success":
                return ("RC_PUBLICATION_FAILED", "RC Publication", "Admission passed; candidate publication blocked", "Inspect the publication gate.")
            if deploy_job not in {None, "skipped"}:
                if deploy_job != "success" or failed:
                    return ("RC_DEPLOYMENT_FAILED", "Staging Delivery", "Signed RC published; deployment blocked", "Inspect deployment and rollback evidence.")
                if release:
                    return ("UAT_REQUIRED", "Staging Delivery", "UAT was required at deployment; check current acceptance", "Review current deployment receipt and Human UAT status.")
                return ("DELIVERY_INCOMPLETE", "Staging Delivery", "Deployment identity unresolved", "Inspect the exact signed release and host receipt.")
            if failed or jobs.get("Staging Release Activation") == "success":
                return ("DELIVERY_INCOMPLETE", "Staging Delivery", "Candidate published; deployment evidence incomplete", "Inspect the staging deployment job.")
            if release:
                return ("RC_PUBLISHED", "RC Publication", "Published only; no deployment or Human UAT implied", "Use the separate approved deployment workflow.")
            return ("DELIVERY_INCOMPLETE", "RC Publication", "Candidate identity unresolved", "Inspect the signed release record.")
        if failed:
            return ("DELIVERY_FAILED", stage, "Delivery incomplete", "Inspect the failed gate.")
        if event == "workflow_dispatch":
            return None  # Routine validation-only dispatch is not a new delivery.
        if branch == "main":
            return ("DELIVERY_COMPLETE", stage, "Source admission only; no new stable release implied", "Review the admitted source and release authority.")
        return ("ADMISSION_PASSED", stage, "Source admission only; no deployment", "Review the separately governed RC request.")
    if path == "publish-staging-image.yml":
        valid = (event == "push" and branch == "kaori/rc-request") or (event == "workflow_dispatch" and branch == "kaori/staging")
        if not valid:
            return None
        if failed or jobs.get("Publish Release Candidate") != "success":
            return ("RC_PUBLICATION_FAILED", "RC Publication", "Do not deploy", "Inspect the signed candidate publication gate.")
        if release:
            return ("RC_PUBLISHED", "RC Publication", "Published only; not deployed", "Use the governed deployment workflow when authorized.")
        return ("DELIVERY_INCOMPLETE", "RC Publication", "Candidate identity unresolved", "Inspect official signed release evidence.")
    if path == "deploy-staging-host.yml":
        rc = (event == "push" and branch == "kaori/uat-request") or (event == "workflow_dispatch" and branch == "kaori/staging")
        stable = branch == "main" and event in {"workflow_dispatch", "workflow_run"}
        if not (rc or stable):
            return None
        job = jobs.get("Deploy Release Candidate")
        if job in {None, "skipped"} and not failed:
            return None
        stage = "RC Deployment" if rc else "Stable Deployment"
        if failed or job != "success":
            return ("RC_DEPLOYMENT_FAILED" if rc else "STABLE_DEPLOYMENT_FAILED", stage, "Do not declare deployment success", "Inspect deployment and rollback evidence.")
        if not release:
            return ("DELIVERY_INCOMPLETE", stage, "Deployment identity unresolved", "Inspect the exact signed release and host receipt.")
        if rc:
            return ("UAT_REQUIRED", stage, "UAT was required at deployment; check current acceptance", "Review current deployment receipt and Human UAT status.")
        return ("STABLE_DEPLOYED", stage, "Stable deployment completed; no further acceptance inferred", "Review the production receipt.")
    return None


def safe_text(value, limit=180):
    # Plain text, bounded and free of multiline/control characters and arbitrary links.
    value = re.sub(r"[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]", " ", str(value or ""))
    value = re.sub(r"https?://\S+", "[link omitted]", value, flags=re.I)
    return " ".join(value.split())[:limit]


def release_identity(run, path, jobs):
    branch = run["head_branch"]
    stable = branch == "main"
    if path == "quality.yml":
        job = "Publish Accepted Stable Release" if stable else "Publish Accepted Staging RC (Opt-in)"
        if jobs.get(job) != "success":
            return None
    elif path == "publish-staging-image.yml":
        if jobs.get("Publish Release Candidate") != "success":
            return None
        stable = False
    elif path == "deploy-staging-host.yml":
        if jobs.get("Deploy Release Candidate") != "success":
            return None
    elif path == "release-production.yml":
        if not stable or jobs.get("Release Accepted Artifact to Production") != "success":
            return None
    else:
        return None
    pattern = STABLE if stable else RC
    title = str(run.get("display_title", ""))
    suffix = title.split(" · ")[1] if " · " in title else ""
    if pattern.fullmatch(suffix):
        releases = [github("/releases/tags/" + suffix)]
    else:
        releases = github("/releases?per_page=30")
    matches = [r for r in releases if r.get("target_commitish") == run["head_sha"] and r.get("draft") is False and r.get("prerelease") == (not stable) and pattern.fullmatch(str(r.get("tag_name", "")))]
    if len(matches) != 1:
        return None
    release = matches[0]
    body = str(release.get("body", ""))
    source_label = "Stable main source SHA: " if stable else "Staging source SHA: "
    if source_label + run["head_sha"] not in body.splitlines():
        return None
    if path == "release-production.yml" and ("Production target reconciliation and shared-edge verification: PASS" not in body.splitlines() or "Stable publication workflow run: " + str(run["id"]) not in body.splitlines()):
        return None
    digest_matches = re.findall(r"(?m)^(?:- )?Immutable digest: (sha256:[a-f0-9]{64})\r?$", body)
    if len(digest_matches) != 1:
        return None
    return (release["tag_name"], digest_matches[0])


def context_for(run, pull=None):
    if pull is None:
        pulls = github("/commits/" + run["head_sha"] + "/pulls?per_page=30")
        merged = [p for p in pulls if p.get("merged_at") and p.get("merge_commit_sha") == run["head_sha"] and p.get("base", {}).get("repo", {}).get("full_name") == REPO]
        pull = merged[0] if len(merged) == 1 else None
    if not pull or not isinstance(pull.get("number"), int):
        return ("Delivery context unavailable", [])
    number = pull["number"]
    links = ["PR: https://github.com/" + REPO + "/pull/" + str(number)]
    branch = pull.get("head", {}).get("ref", "")
    match = WORK_BRANCH.fullmatch(branch)
    issue_number = match.group(1) if match else None
    if not issue_number and pull.get("base", {}).get("ref") == "main" and branch == "kaori/staging":
        title_match = re.search(r"\(#(\d+)\)$", str(pull.get("title", "")))
        if title_match:
            try:
                issue = github("/issues/" + title_match.group(1))
                if issue.get("number") == int(title_match.group(1)) and "pull_request" not in issue:
                    issue_number = title_match.group(1)
            except RuntimeError:
                pass
    if issue_number:
        links.insert(0, "Issue: https://github.com/" + REPO + "/issues/" + issue_number)
    return ("PR #" + str(number) + " " + safe_text(pull.get("title")), links)


def render(event, run, jobs, identity, context):
    code, stage, testing, action = event
    failed = code.endswith("FAILED") or code.endswith("BLOCKED") or code == "DELIVERY_INCOMPLETE"
    icon = "❌" if failed else "🧪" if code == "UAT_REQUIRED" else "✅"
    lines = [icon + " KAORI Documentation · " + code.replace("_", " ").title().replace("Uat", "UAT").replace("Rc ", "RC "), "", "📌 Work", context[0], "", "📍 Delivery", "Stage: " + stage, "Branch: " + run["head_branch"], "Status: " + ("BLOCKED" if failed else "PASS"), "", "🧪 Testing", testing]
    failures = [name for name, conclusion in jobs.items() if conclusion in FAILURES]
    if failures:
        lines.extend(["", "🚨 Failure", safe_text(failures[0]) + " — " + jobs[failures[0]]])
    lines.extend(["", "✅ Evidence", "Commit: " + run["head_sha"][:12], "Run attempt: " + str(run["run_attempt"]), "Run updated (UTC): " + safe_text(run.get("updated_at"), 40)])
    if identity:
        lines.extend(["Version: " + identity[0], "Digest: " + identity[1]])
    lines.extend(["", "➡️ Next", action, "", "🔗 Tracking", *context[1], "CI: https://github.com/" + REPO + "/actions/runs/" + str(run["id"])])
    if identity:
        lines.append("Release: https://github.com/" + REPO + "/releases/tag/" + identity[0])
    return "\n".join(lines)


def receipt_name(run):
    return "kaori-delivery-" + str(run["id"]) + "-" + str(run["run_attempt"])


def already_notified(run, observer_ids):
    payload = github("/actions/artifacts?" + urlencode({"name": receipt_name(run), "per_page": 100}))
    if payload.get("total_count", 0) > 100:
        raise RuntimeError("Receipt inventory exceeds bounded lookup.")
    return any(not a.get("expired") and a.get("name") == receipt_name(run) and a.get("workflow_run", {}).get("id") in observer_ids for a in payload["artifacts"])


def send(text):
    token = os.environ["TELEGRAM_BOT_TOKEN"]
    if not re.fullmatch(r"\d+:[A-Za-z0-9_-]+", token):
        raise RuntimeError("Telegram token configuration invalid.")
    data = urlencode({"chat_id": os.environ["TELEGRAM_CHAT_ID"], "message_thread_id": os.environ["TELEGRAM_GITHUB_ACTIONS_TOPIC_ID"], "text": text, "link_preview_options": '{"is_disabled":true}'}).encode()
    response = request_json("https://api.telegram.org/bot" + token + "/sendMessage", data=data)
    if response.get("ok") is not True:
        raise RuntimeError("Telegram rejected delivery.")


def observe():
    cutoff = datetime.now(timezone.utc) - MAX_AGE
    observer_ids = {
        r["id"] for r in recent_runs(OBSERVER)
        if r.get("path") == ".github/workflows/" + OBSERVER
        and r.get("head_branch") == "main"
        and (r.get("head_repository") or {}).get("full_name") == REPO
        and r.get("event") in {"schedule", "workflow_dispatch"}
        and r.get("status") == "completed"
    }
    candidates = []
    for path in WORKFLOWS:
        runs = recent_runs(path)
        for run in runs:
            # Suppress historical PR failures when a newer validation exists,
            # including a queued/in-progress Ready run for the same branch.
            if run.get("event") == "pull_request" and any(
                other.get("event") == "pull_request"
                and other.get("head_branch") == run.get("head_branch")
                and (other.get("head_repository") or {}).get("full_name") == REPO
                and other.get("id", 0) > run.get("id", 0)
                for other in runs
            ):
                continue
            if trusted_run(run, path) and time_of(run.get("updated_at")) >= cutoff and run.get("conclusion") in FAILURES | {"success"}:
                candidates.append((path, run))
    for path, run in sorted(candidates, key=lambda item: time_of(item[1].get("updated_at"))):
        pull = None
        if run["event"] == "pull_request":
            associations = run.get("pull_requests", [])
            if run["conclusion"] not in FAILURES or len(associations) != 1:
                continue
            number = associations[0].get("number")
            if not isinstance(number, int):
                continue
            pull = github("/pulls/" + str(number))
            if not governed_pr(run, path, pull):
                continue
        else:
            branch = run["head_branch"]
            if path == "quality.yml" and run["event"] in {"push", "workflow_dispatch"} and branch in {"main", "kaori/staging"}:
                authority = branch
            elif path == "publish-staging-image.yml" and ((run["event"] == "push" and branch == "kaori/rc-request") or (run["event"] == "workflow_dispatch" and branch == "kaori/staging")):
                authority = "kaori/staging"
            elif path == "deploy-staging-host.yml" and ((run["event"] == "push" and branch == "kaori/uat-request") or (run["event"] == "workflow_dispatch" and branch == "kaori/staging")):
                authority = "kaori/staging"
            elif path == "deploy-staging-host.yml" and branch == "main" and run["event"] in {"workflow_dispatch", "workflow_run"}:
                authority = "main"
            elif path == "release-production.yml" and branch == "main" and run["event"] == "workflow_dispatch":
                authority = "main"
            else:
                continue
            current = github("/git/ref/heads/" + authority)
            if current.get("object", {}).get("sha") != run["head_sha"]:
                continue
        payload = github("/actions/runs/" + str(run["id"]) + "/attempts/" + str(run["run_attempt"]) + "/jobs?per_page=100")
        if payload.get("total_count", 0) > 100:
            raise RuntimeError("Job inventory exceeds bounded lookup.")
        jobs = {j["name"]: j.get("conclusion") for j in payload["jobs"]}
        identity = None
        if run["conclusion"] == "success" and run["event"] != "pull_request":
            try:
                identity = release_identity(run, path, jobs)
            except RuntimeError:
                # Missing release metadata cannot become invented release identity.
                identity = None
        event = classify(path, run, jobs, pull=pull, release=identity)
        if not event or already_notified(run, observer_ids):
            continue
        send(render(event, run, jobs, identity, context_for(run, pull)))
        name = receipt_name(run)
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            output.write("receipt=" + name + "\n")
        with open("kaori-delivery-receipt.txt", "w", encoding="utf-8") as receipt:
            receipt.write(name + "\n")
        print("PASS — delivery notification sent; receipt pending upload.")
        return
    print("SKIP — no unnotified actionable delivery in bounded window.")


def main():
    if os.environ.get("GITHUB_REPOSITORY") != REPO or os.environ.get("GITHUB_REF") != "refs/heads/main":
        print("SKIP — not protected notification authority.")
        return 0
    if os.environ.get("TELEGRAM_NOTIFICATIONS_ENABLED", "").lower() != "true":
        print("SKIP — notifications disabled.")
        return 0
    keys = ("GH_TOKEN", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "TELEGRAM_GITHUB_ACTIONS_TOPIC_ID")
    if not all(os.environ.get(key, "").strip() for key in keys):
        print("SKIP — notification configuration incomplete.")
        return 0
    try:
        if os.environ.get("NOTIFICATION_TEST") == "true":
            send("🧪 KAORI Documentation · Notification transport test\nNo admission, deployment or release is implied.")
            print("PASS — notification transport test sent; operator receipt required.")
        else:
            observe()
    except (RuntimeError, KeyError, TypeError, ValueError, OSError):
        print("FAIL — notification observer or transport failed; delivery authority unchanged.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
