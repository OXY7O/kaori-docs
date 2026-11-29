#!/usr/bin/env bash
set -Eeuo pipefail
mode="${1:?expected preflight or deploy}"
[[ "$mode" == preflight || "$mode" == deploy ]] || { echo 'BLOCK: unsupported operation' >&2; exit 1; }
fail() { printf 'BLOCK: %s\n' "$*" >&2; exit 1; }
# Production is a stable main release, never an RC publisher completion.
# Old #33 RC-to-public auto mode is permanently fail-closed.
[[ "${KAORI_DOCS_AUTO_POLICY:-0}" == 0 ]] ||
  fail 'RC-publisher-to-public automatic deployment retired; use accepted main stable'
stable_policy="${KAORI_DOCS_STABLE_POLICY:-0}"
stable_manual="${KAORI_DOCS_STABLE_MANUAL:-0}"
stage_rc="${KAORI_DOCS_STAGING_UAT:-0}"
auto_stage="${KAORI_DOCS_STAGING_AUTO:-0}"
production_request="${KAORI_DOCS_PRODUCTION_REQUEST:-0}"
[[ "$production_request" =~ ^[01]$ ]] || fail 'invalid production request indicator'
[[ "$production_request" == 0 || ( "$auto_stage" == 0 && "$stage_rc" == 0 && "$stable_policy" == 0 && "$stable_manual" == 0 ) ]] ||
  fail 'explicit production request cannot combine other release modes'
[[ "$auto_stage" =~ ^[01]$ ]] || fail 'invalid automatic staging indicator'
[[ "$auto_stage" == 0 || ( "$stage_rc" == 1 && "$stable_policy" == 0 && "$stable_manual" == 0 ) ]] ||
  fail 'automatic staging cannot authorize stable or non-UAT deployment'
[[ "$stage_rc" =~ ^[01]$ ]] || fail 'invalid RC request indicator'
[[ "$stable_policy" =~ ^[01]$ && "$stable_manual" =~ ^[01]$ ]] ||
  fail 'invalid stable release policy mode'
[[ "$stable_manual" == 0 || "$stable_policy" == 1 ]] ||
  fail 'manual stable mode requires stable release authority'
[[ "$stage_rc" == 0 || ( "$stable_policy" == 0 && "$stable_manual" == 0 ) ]] ||
  fail 'staging RC mode cannot be combined with stable production release'
[[ "$stable_policy" == 1 || "$stage_rc" == 1 || "$production_request" == 1 ]] ||
  fail 'RC release requires explicit RC request and signed-digest authorization'
# This limited-size development deployment has ONE active Docs frontend.
# RC and stable both replace its image and reconcile ONLY the pre-approved
# Docs edge. They can never run in parallel.
[[ "${KAORI_DOCS_ATTACH_EXISTING_EDGE:-0}" == 1 ]] ||
  fail 'single-slot Docs release requires existing-edge reconciliation; no private parallel stage'
auto_policy="$stable_policy"
if [[ "$auto_stage" == 1 || "$production_request" == 1 ]]; then auto_policy=1; fi
if [[ "$production_request" == 1 ]]; then
  [[ "$GITHUB_REPOSITORY" == OXY7O/kaori-docs && "$GITHUB_EVENT_NAME" == workflow_dispatch &&
     "$GITHUB_REF" == refs/heads/main &&
     "$GITHUB_WORKFLOW_REF" == OXY7O/kaori-docs/.github/workflows/release-production.yml@refs/heads/main &&
     "${ACCEPTED_RC_TAG:-}" == "$RC_TAG" ]] || fail 'production target reconciliation requires canonical explicit release request'
  # Reverify the immutable acceptance and exact current main prior to target access.
  # Preflight exits before invoking this deployment adapter.
  bash scripts/release/promote-stable.sh preflight
elif [[ "$stable_policy" == 1 ]]; then
  if [[ "$stable_manual" == 1 ]]; then
    [[ "$GITHUB_EVENT_NAME" == workflow_dispatch && "$GITHUB_REF" == refs/heads/main ]] ||
      fail 'one-time stable UAT must be manually dispatched against main'
  else
    fail 'automatic stable handoff retired; use explicit Production Release or approved recovery'
  fi
  [[ "${KAORI_DOCS_ATTACH_EXISTING_EDGE:-0}" == 1 ]] ||
    fail 'stable production must reconcile the already registered Docs-only public edge'
  [[ "${KAORI_DOCS_MAIN_SHA:-}" =~ ^[a-f0-9]{40}$ &&
     "${KAORI_DOCS_STABLE_TAG:-}" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ &&
     "${KAORI_DOCS_STABLE_RUN_ID:-}" =~ ^[0-9]+$ ]] ||
    fail 'stable publication main SHA/tag/run identity missing'
  [[ "$APPROVAL_REF" =~ ^https://github[.]com/OXY7O/kaori-docs/issues/40#issuecomment-([0-9]+)$ ]] ||
    fail 'stable production policy approval must belong to issue #40'
else
  # An explicit UAT branch request is just an event at the exact current
  # admitted staging SHA, not a second deployment environment.
  if [[ "$auto_stage" == 1 ]]; then
    [[ "$GITHUB_REPOSITORY" == OXY7O/kaori-docs && "$GITHUB_EVENT_NAME" == push &&
       "$GITHUB_REF" == refs/heads/kaori/staging && "$GITHUB_SHA" == "$ACCEPTED_SHA" &&
       "$GITHUB_WORKFLOW_REF" == OXY7O/kaori-docs/.github/workflows/quality.yml@refs/heads/kaori/staging ]] ||
      fail 'automatic UAT requires canonical exact protected staging workflow'
    [[ "$APPROVAL_REF" == https://github.com/OXY7O/kaori-docs/issues/177 ]] ||
      fail 'automatic UAT requires Docs #177 standing policy authority'
  elif [[ "$GITHUB_EVENT_NAME" == workflow_dispatch ]]; then
    [[ "$GITHUB_REF" == refs/heads/kaori/staging ]] ||
      fail 'manual RC deployment must use admitted staging'
  elif [[ "$GITHUB_EVENT_NAME" == push ]]; then
    [[ "$GITHUB_REF" == refs/heads/kaori/uat-request &&
       "$GITHUB_SHA" == "$ACCEPTED_SHA" && "$stage_rc" == 1 &&
       "$GITHUB_WORKFLOW_REF" == 'OXY7O/kaori-docs/.github/workflows/deploy-staging-host.yml@refs/heads/kaori/uat-request' ]] ||
      fail 'UAT request must match admitted staging SHA and the canonical workflow identity'
  else
    fail 'unsupported RC/UAT request event'
  fi
  if [[ "$auto_stage" != 1 ]]; then
    [[ "$APPROVAL_REF" =~ ^https://github[.]com/OXY7O/kaori-docs/issues/14#issuecomment-([0-9]+)$ ]] ||
      fail 'exact issue #14 RC/UAT deployment approval comment required'
  fi
fi
approval_id="${BASH_REMATCH[1]:-}"
if [[ "$production_request" == 1 ]]; then
  [[ "$(git rev-parse HEAD)" == "$GITHUB_SHA" ]] || fail 'production checkout mismatch'
  git merge-base --is-ancestor "$ACCEPTED_SHA" "$GITHUB_SHA" || fail 'accepted RC is not on production main lineage'
elif [[ "$stable_policy" == 1 ]]; then
  [[ "$(git rev-parse HEAD)" == "$KAORI_DOCS_MAIN_SHA" ]] ||
    fail 'stable deployment code is not the exact accepted main checkout'
else
  [[ "$(git rev-parse HEAD)" == "$ACCEPTED_SHA" ]] || fail 'staging RC checkout mismatch'
fi
[[ "$RC_TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+-rc\.[1-9][0-9]*$ ]] || fail 'invalid prerelease tag'
[[ "${KAORI_DOCS_ATTACH_EXISTING_EDGE:-0}" =~ ^[01]$ ]] || fail 'public edge option must be 0 or 1'
[[ "${DOCS_PUBLIC_DOMAIN:-}" == docs.kaori.cloud ]] || fail 'Docs domain variable must be docs.kaori.cloud'
[[ -n "${REGISTRY_HOST:-}" && "$REGISTRY_IMAGE" == "$REGISTRY_HOST/"* ]] || fail 'docs registry variables missing or inconsistent'
[[ "$REGISTRY_IMAGE" == */kaori-docs ]] || fail 'docs image namespace is not dedicated; deployment blocked'
[[ -n "${REGISTRY_USER:-}" && -n "${REGISTRY_PASSWORD:-}" ]] || fail 'registry credentials missing'
[[ -n "${DOCS_HOST:-}" && -n "${DOCS_SSH_USER:-}" ]] || fail 'docs deployment host/user missing'
[[ "$DOCS_HOST" =~ ^[a-zA-Z0-9._-]+$ && "$DOCS_SSH_USER" =~ ^[a-zA-Z0-9._-]+$ ]] || fail 'invalid SSH host or username'
port="${DOCS_SSH_PORT:-22}"
[[ "$port" =~ ^[0-9]{1,5}$ ]] && (( port >= 1 && port <= 65535 )) || fail 'invalid SSH port'
[[ "$DOCS_DEPLOY_ROOT" == /opt/kaori-docs ]] || fail 'docs release root must be /opt/kaori-docs'
[[ -n "${DOCS_SSH_KEY:-}" && -n "${DOCS_KNOWN_HOSTS:-}" ]] || fail 'SSH private key/known_hosts missing'
command -v ssh-keygen >/dev/null && command -v ssh >/dev/null && command -v scp >/dev/null || fail 'SSH runner dependencies missing'
api="https://api.github.com/repos/$GITHUB_REPOSITORY"
headers=(-H "Authorization: Bearer $GH_TOKEN" -H 'Accept: application/vnd.github+json')
if [[ "$production_request" == 1 ]]; then
  [[ "$(curl -fsS "${headers[@]}" "$api/git/ref/heads/main" | jq -r '.object.sha')" == "$GITHUB_SHA" ]] || fail 'main changed before production reconciliation'
elif [[ "$stable_policy" == 1 ]]; then
  current_main="$(curl -fsS "${headers[@]}" "$api/git/ref/heads/main" | jq -r '.object.sha')"
  [[ "$current_main" == "$KAORI_DOCS_MAIN_SHA" ]] || fail 'main changed after stable release'
  git merge-base --is-ancestor "$ACCEPTED_SHA" "$KAORI_DOCS_MAIN_SHA" ||
    fail 'stable accepted RC source is not in main ancestry'
else
  current="$(curl -fsS "${headers[@]}" "$api/git/ref/heads/kaori/staging" | jq -r '.object.sha')"
  [[ "$current" == "$ACCEPTED_SHA" ]] || fail 'staging changed since RC/UAT dispatch'
fi
release="$(curl -fsS "${headers[@]}" "$api/releases/tags/$RC_TAG")"
[[ "$(jq -r '.prerelease' <<<"$release")" == true ]] || fail 'candidate is not an intentional prerelease'
[[ "$(jq -r '.target_commitish' <<<"$release")" == "$ACCEPTED_SHA" ]] || fail 'RC release targets different source SHA'
body="$(jq -r '.body // empty' <<<"$release")"
[[ "$body" == *"Staging source SHA: $ACCEPTED_SHA"* ]] || fail 'RC release evidence SHA missing'
digest="$(grep -oE 'Immutable digest: sha256:[a-f0-9]{64}' <<<"$body" | head -n1 | awk '{print $3}')"
[[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]] || fail 'RC release has no immutable digest'
image_ref="$REGISTRY_IMAGE@$digest"
[[ "$body" == *"Deployment authority: $image_ref"* ]] || fail 'RC registry identity does not match Docs configuration'
[[ "$body" == *'Trivy security and signed SBOM/provenance: PASS'* ]] || fail 'RC publication security evidence missing'
verify_standing_uat_policy() {
  # Explicit owner policy is distinct from recurring publication rights.
  local policy count comments
  policy="$(curl -fsS "${headers[@]}" "$api/issues/177")" || fail 'Docs #177 standing UAT policy inaccessible'
  count="$(jq -r '.comments // -1' <<< "$policy")"
  [[ "$count" =~ ^[0-9]+$ && "$count" -le 100 ]] || fail 'standing UAT policy pagination incomplete'
  comments="$(curl -fsS "${headers[@]}" "$api/issues/177/comments?per_page=100")" || fail 'standing UAT policy comments inaccessible'
  jq -e --argjson count "$count" '
    type == "array" and length == $count and
    ([.[] | select(.user.login == "lethisa" and (.created_at | type == "string") and .created_at == .updated_at and
      (.body // "" | split("\n") | index("KAORI_DOCS_STAGING_UAT_GO:STANDING") != null))] | length == 1) and
    ([.[] | select((.user.login == "lethisa" or .user.login == "donibawono") and
      (.body // "" | split("\n") | index("KAORI_DOCS_STAGING_UAT_REVOKED:STANDING") != null))] | length == 0)
  ' <<< "$comments" >/dev/null || fail 'Docs #177 standing UAT swap authority missing, edited or revoked'
}
if [[ "$auto_stage" == 1 ]]; then
  verify_standing_uat_policy
  bash scripts/release/publish-candidate.sh rights
  [[ "$(jq -r '.draft' <<< "$release")" == false ]] || fail 'automatic RC release is a draft'
  tag_ref="$(curl -fsS "${headers[@]}" "$api/git/ref/tags/$RC_TAG")"
  jq -e --arg sha "$ACCEPTED_SHA" '.object.type == "commit" and .object.sha == $sha' <<< "$tag_ref" >/dev/null ||
    fail 'automatic RC Git tag does not match admitted staging'
elif [[ "$production_request" != 1 ]]; then
  approval="$(curl -fsS "${headers[@]}" "$api/issues/comments/$approval_id")" || fail 'approval inaccessible'
fi
if [[ "$stable_policy" == 1 ]]; then
  [[ "$(jq -r '.issue_url' <<< "$approval")" == "$api/issues/40" ]] ||
    fail 'standing production policy approval does not belong to issue #40'
  if [[ "$stable_manual" != 1 ]]; then
    grep -Fxq 'KAORI_DOCS_STABLE_AUTO_DEPLOY_APPROVED:docs.kaori.cloud:docker.io/lethisaputri/kaori-docs:main-stable-only' <<< "$(jq -r '.body // ""' <<< "$approval")" ||
      fail 'Docs-only main-stable public auto-deploy policy is not approved'
  fi
  stable="$(curl -fsS "${headers[@]}" "$api/releases/tags/$KAORI_DOCS_STABLE_TAG")" ||
    fail 'accepted main stable release not found'
  [[ "$(jq -r '.draft' <<< "$stable")" == false && "$(jq -r '.prerelease' <<< "$stable")" == false &&
     "$(jq -r '.target_commitish' <<< "$stable")" == "$KAORI_DOCS_MAIN_SHA" ]] ||
    fail 'stable release target main SHA or release state mismatch'
  stable_tag_sha="$(curl -fsS "${headers[@]}" "$api/git/ref/tags/$KAORI_DOCS_STABLE_TAG" | jq -r '.object.sha')"
  [[ "$stable_tag_sha" == "$KAORI_DOCS_MAIN_SHA" ]] || fail 'stable Git tag not pinned to accepted main'
  stable_body="$(jq -r '.body // ""' <<< "$stable")"
  if [[ "$stable_manual" == 1 ]]; then
    stable_digest="$(grep -oE '^Immutable digest: sha256:[a-f0-9]{64}$' <<< "$stable_body" | awk '{print $3}')" ||
      fail 'stable immutable digest missing'
    grep -Fxq "KAORI_DOCS_STABLE_DEPLOY_APPROVED:$KAORI_DOCS_MAIN_SHA:$RC_TAG:$KAORI_DOCS_STABLE_TAG:$stable_digest" <<< "$(jq -r '.body // ""' <<< "$approval")" ||
      fail 'exact issue #40 per-release stable manual UAT approval mismatch'
  fi
  for line in     "Accepted RC: $RC_TAG"     "Accepted RC source SHA: $ACCEPTED_SHA"     "Stable main source SHA: $KAORI_DOCS_MAIN_SHA"     "Immutable digest: $digest"     "Deployment authority: $image_ref"     "Stable publication workflow run: $KAORI_DOCS_STABLE_RUN_ID"; do
    grep -Fxq "$line" <<< "$stable_body" ||
      fail "stable release failed exact identity check: $line"
  done
  human_ref="$(grep -E '^Human acceptance authority: https://github.com/OXY7O/kaori-docs/issues/39#issuecomment-[0-9]+$' <<< "$stable_body" | sed 's/^Human acceptance authority: //')" ||
    fail 'stable release lacks exact issue #39 human acceptance'
  [[ "$human_ref" =~ ^https://github[.]com/OXY7O/kaori-docs/issues/39#issuecomment-([0-9]+)$ ]] ||
    fail 'invalid stable acceptance source'
  human_id="${BASH_REMATCH[1]}"
  human_approval="$(curl -fsS "${headers[@]}" "$api/issues/comments/$human_id")" ||
    fail 'stable human acceptance comment missing'
  [[ "$(jq -r '.issue_url' <<< "$human_approval")" == "$api/issues/39" ]] ||
    fail 'stable acceptance authority issue mismatch'
  grep -Fxq "KAORI_DOCS_STABLE_APPROVED:$KAORI_DOCS_MAIN_SHA:$RC_TAG:$KAORI_DOCS_STABLE_TAG:$digest" <<< "$(jq -r '.body // ""' <<< "$human_approval")" ||
    fail 'stable release human acceptance marker mismatch'
  publisher="$(curl -fsS "${headers[@]}" "$api/actions/runs/$KAORI_DOCS_STABLE_RUN_ID")" ||
    fail 'exact stable publisher run missing'
  jq -e --arg main "$KAORI_DOCS_MAIN_SHA" '
    ((.path == ".github/workflows/quality.yml" and ((.name // "") | startswith("Full Admission"))) or
     (.path == ".github/workflows/release-production.yml" and ((.name // "") | startswith("Production Release")))) and
    .event == "workflow_dispatch" and
    .head_branch == "main" and .head_sha == $main and
    .status == "completed" and .conclusion == "success" and
    .head_repository.full_name == "OXY7O/kaori-docs"
  ' <<< "$publisher" >/dev/null || fail 'accepted stable publisher run was not successful on main'
  publisher_attempt="$(jq -r '.run_attempt' <<< "$publisher")"
  [[ "$publisher_attempt" =~ ^[1-9][0-9]*$ ]] || fail 'invalid stable publisher attempt'
  jobs="$(curl -fsS "${headers[@]}" "$api/actions/runs/$KAORI_DOCS_STABLE_RUN_ID/attempts/$publisher_attempt/jobs?per_page=100")" ||
    fail 'stable publisher job evidence missing'
  publisher_job="Publish Accepted Stable Release"
  if [[ "$(jq -r '.path' <<< "$publisher")" == .github/workflows/release-production.yml ]]; then
    publisher_job="Release Accepted Artifact to Production"
  fi
  jq -e --arg name "$publisher_job" '.total_count <= 100 and ([.jobs[] | select(.name == $name and .conclusion == "success")] | length == 1)' <<< "$jobs" >/dev/null ||
    fail 'stable publication job was not successful'
  human_user="$(jq -r '.user.login // ""' <<< "$human_approval")"
  [[ "$human_user" =~ ^[A-Za-z0-9-]+$ ]] || fail 'invalid stable acceptance author'
  human_permission="$(curl -fsS "${headers[@]}" "$api/collaborators/$human_user/permission" | jq -r '.permission')" ||
    fail 'cannot verify stable human acceptance author'
  case "$human_permission" in admin|maintain|write) ;; *) fail 'stable acceptor lacks write permission' ;; esac
elif [[ "$auto_stage" != 1 && "$production_request" != 1 ]]; then
  [[ "$(jq -r '.issue_url' <<< "$approval")" == "$api/issues/14" ]] ||
    fail 'RC/UAT approval issue mismatch'
  grep -Fxq "KAORI_DOCS_DEPLOY_APPROVED:$ACCEPTED_SHA:$RC_TAG:$digest" <<< "$(jq -r '.body // ""' <<< "$approval")" ||
    fail 'RC/UAT approval marker SHA/tag/digest mismatch'
  # Previous issue #14 approval was for PRIVATE RC staging only. It cannot
  # authorize replacing the publicly served Docs image.
  grep -Fxq "KAORI_DOCS_RC_PUBLIC_SWAP_APPROVED:$ACCEPTED_SHA:$RC_TAG:$digest" <<< "$(jq -r '.body // ""' <<< "$approval")" ||
    fail 'RC requires new explicit public single-slot replacement authorization'
fi
if [[ "$auto_stage" == 1 ]]; then
  # The parent run is still in progress; verify the exact current attempt's
  # completed admission and publication jobs rather than treating run status as PASS.
  [[ "${GITHUB_RUN_ID:-}" =~ ^[0-9]+$ && "${GITHUB_RUN_ATTEMPT:-}" =~ ^[1-9][0-9]*$ ]] || fail 'missing automatic staging run identity'
  admitted="$(curl -fsS "${headers[@]}" "$api/actions/runs/$GITHUB_RUN_ID")"
  jq -e --arg sha "$ACCEPTED_SHA" --argjson attempt "$GITHUB_RUN_ATTEMPT" '
    .path == ".github/workflows/quality.yml" and .event == "push" and .head_branch == "kaori/staging" and
    .head_repository.full_name == "OXY7O/kaori-docs" and .head_sha == $sha and .run_attempt == $attempt
  ' <<< "$admitted" >/dev/null || fail 'automatic staging run identity mismatch'
  jobs="$(curl -fsS "${headers[@]}" "$api/actions/runs/$GITHUB_RUN_ID/attempts/$GITHUB_RUN_ATTEMPT/jobs?per_page=100")"
  jq -e '
    .total_count <= 100 and
    (.jobs as $jobs | ["Promotion Policy", "Resolve Admission Evidence", "Full Admission", "Container Admission",
       "Browser Quality Evidence", "Admission Evidence", "Staging Release Activation", "Publish Accepted Staging RC (Opt-in)"]
      | all(.[]; . as $name | [$jobs[] | select(.name == $name and .conclusion == "success")] | length == 1))
  ' <<< "$jobs" >/dev/null || fail 'automatic deployment requires all exact-attempt admission and publication gates'
else
  if [[ "$production_request" != 1 ]]; then
  approval_user="$(jq -r '.user.login // ""' <<< "$approval")"
  [[ "$approval_user" =~ ^[A-Za-z0-9-]+$ ]] || fail 'invalid approval author'
  approval_permission="$(curl -fsS "${headers[@]}" "$api/collaborators/$approval_user/permission" | jq -r '.permission')" || fail 'cannot verify approval authority'
  case "$approval_permission" in admin|maintain|write) ;; *) fail 'deployment approver lacks write permission' ;; esac
  fi
  runs="$(curl -fsS "${headers[@]}" "$api/actions/workflows/quality.yml/runs?branch=kaori%2Fstaging&event=push&per_page=100")"
  matched="$(jq -c --arg sha "$ACCEPTED_SHA" '[.workflow_runs[] | select(.head_sha==$sha)] | sort_by(.run_number) | last // empty' <<< "$runs")"
  [[ -n "$matched" && "$(jq -r '.status' <<<"$matched")" == completed && "$(jq -r '.conclusion' <<<"$matched")" == success ]] || fail 'exact-staging Full Admission not PASS'
fi
echo "Accepted RC $RC_TAG: source $ACCEPTED_SHA; digest $digest"
if [[ "$mode" == preflight ]]; then
  echo 'PASS: source, immutable prerelease evidence and required credential names are present'
  if [[ "$stable_policy" == 1 ]]; then
    echo 'PASS: verified stable main publisher and signed RC digest with approved Docs-only production policy; no host mutation in preflight'
  elif [[ "$production_request" == 1 ]]; then
    echo 'PASS: explicit production target preflight; no host mutation performed'
  elif [[ "$auto_stage" == 1 ]]; then
    echo 'PASS: standing Docs UAT policy, rights and exact admission/publication gates verified; no host mutation performed'
  else
    echo 'PASS: issue #14 deployment approval marker and exact Full Admission verified; no registry access or host mutation performed'
  fi
  exit 0
fi
umask 077
# Verify publisher cryptography against the immutable digest, not the mutable RC tag.
command -v docker >/dev/null || fail 'Docker not available on release runner'
docker info >/dev/null || fail 'Docker daemon unavailable'
trust_dir="$(mktemp -d)"
chmod 700 "$trust_dir"
cleanup_trust() { rm -rf -- "$trust_dir"; }
trap cleanup_trust EXIT
printf '%s' "$REGISTRY_PASSWORD" | DOCKER_CONFIG="$trust_dir" docker login "$REGISTRY_HOST" --username "$REGISTRY_USER" --password-stdin >/dev/null
# Exact pinned source workflow identities: manual staging, #51 request-branch,
# and the #102 admitted quality.yml staging publisher. Arbitrary refs, mutable
# release bodies and unapproved CI jobs cannot expand this signer allowlist.
# Every attestation must match the verified signer identity.
cosign=(docker run --rm --user 0:0 -e DOCKER_CONFIG=/root/.docker -v "$trust_dir:/root/.docker:ro" ghcr.io/sigstore/cosign/cosign:v3.1.3)
identity=''
# #102: accepted staging quality.yml can independently sign an RC only
# after all admission jobs and Docs #74 recurring rights succeed. The
# immutable signature identity is still checked against each exact caller.
for allowed_ref in refs/heads/kaori/staging refs/heads/kaori/rc-request; do
  candidate="https://github.com/OXY7O/kaori-docs/.github/workflows/publish-staging-image.yml@$allowed_ref"
  if "${cosign[@]}" verify --certificate-identity "$candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/signature-verification.json" 2>/dev/null; then
    identity="$candidate"
    break
  fi
done
# A staging-quality publisher uses the existing signing implementation
# under quality.yml. Request-branch/manual publisher identities stay valid.
if [[ -z "$identity" ]]; then
  candidate='https://github.com/OXY7O/kaori-docs/.github/workflows/quality.yml@refs/heads/kaori/staging'
  if "${cosign[@]}" verify --certificate-identity "$candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/signature-verification.json" 2>/dev/null; then
    identity="$candidate"
  fi
fi
[[ -n "$identity" && -s "$trust_dir/signature-verification.json" ]] ||
  fail 'RC signature does not match an approved canonical publisher identity'
test -s "$trust_dir/signature-verification.json" || fail 'RC signature evidence empty'
for kind in spdxjson slsaprovenance1; do
  "${cosign[@]}" verify-attestation --certificate-identity "$identity" --certificate-oidc-issuer https://token.actions.githubusercontent.com --type "$kind" "$image_ref" > "$trust_dir/attestation-$kind.json" || fail "RC $kind attestation verification failed"
  test -s "$trust_dir/attestation-$kind.json" || fail "RC $kind evidence empty"
done
echo 'PASS: immutable signed image, SPDX SBOM and SLSA provenance attestations verified'
cleanup_trust
trap - EXIT
if [[ "$production_request" == 1 ]]; then
  bash scripts/release/promote-stable.sh preflight
elif [[ "$auto_stage" == 1 ]]; then
  verify_standing_uat_policy
  bash scripts/release/publish-candidate.sh rights
  [[ "$(curl -fsS "${headers[@]}" "$api/git/ref/heads/kaori/staging" | jq -r '.object.sha')" == "$ACCEPTED_SHA" ]] ||
    fail 'staging advanced before host mutation'
fi

key_file="$(mktemp)"
known_hosts="$(mktemp)"
askpass="$(mktemp)"
agent_started=false
cleanup() {
  if [[ "$agent_started" == true ]]; then ssh-agent -k >/dev/null 2>&1 || true; fi
  rm -f -- "$key_file" "$known_hosts" "$askpass"
}
trap cleanup EXIT INT TERM
printf '%s\n' "$DOCS_SSH_KEY" > "$key_file"
printf '%s\n' "$DOCS_KNOWN_HOSTS" > "$known_hosts"
chmod 600 "$key_file" "$known_hosts"
identity="$DOCS_HOST"
if [[ "$port" != 22 ]]; then identity="[$DOCS_HOST]:$port"; fi
ssh-keygen -F "$identity" -f "$known_hosts" >/dev/null || fail 'configured host key does not match SSH target'
cat > "$askpass" <<'ASKPASS'
#!/usr/bin/env bash
printf '%s\n' "$DOCS_SSH_PASSPHRASE"
ASKPASS
chmod 700 "$askpass"
eval "$(ssh-agent -s)" >/dev/null
agent_started=true
export SSH_ASKPASS="$askpass" SSH_ASKPASS_REQUIRE=force DISPLAY=:0
setsid -w ssh-add "$key_file" </dev/null >/dev/null
target="$DOCS_SSH_USER@$DOCS_HOST"
ssh_opts=(-p "$port" -i "$key_file" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$known_hosts")
scp_opts=(-P "$port" -i "$key_file" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$known_hosts")
# One approved VPS, one canonical Docs release root for both image slots.
# The environment is selected by release admission, not by a filesystem root.
remote_release="$DOCS_DEPLOY_ROOT/releases/$ACCEPTED_SHA"
remote_deploy_root="$DOCS_DEPLOY_ROOT"
{
  printf 'set -Eeuo pipefail\n'
  printf 'deploy_root=%q\nremote_release=%q\n' "$remote_deploy_root" "$remote_release"
  cat <<'REMOTE_PREPARE'
[[ -d "$deploy_root" && ! -L "$deploy_root" && -w "$deploy_root" ]] || { echo 'BLOCK: docs root not provisioned' >&2; exit 1; }
mkdir -p -- "$remote_release"
REMOTE_PREPARE
} | ssh "${ssh_opts[@]}" "$target" 'bash -se'
scp "${scp_opts[@]}" -r deploy/server "$target:$remote_release/"
{
  printf 'set -Eeuo pipefail\n'
  printf 'deploy_root=%q\nremote_release=%q\n' "$remote_deploy_root" "$remote_release"
  printf 'registry_host=%q\nregistry_user=%q\nregistry_pass=%q\n' "$REGISTRY_HOST" "$REGISTRY_USER" "$REGISTRY_PASSWORD"
  printf 'image_ref=%q\nsource_sha=%q\nrelease_tag=%q\n' "$image_ref" "$ACCEPTED_SHA" "$([[ "$stable_policy" == 1 ]] && printf '%s' "$KAORI_DOCS_STABLE_TAG" || printf '%s' "$RC_TAG")"
  printf 'artifact_version=%q\nstable_policy=%q\n' "$RC_TAG" "$stable_policy"
  printf 'compose_project=kaori-docs\nstate_dir=/var/lib/kaori-docs/deploy-state\n'
  printf 'attach_existing_edge=%q\n' "${KAORI_DOCS_ATTACH_EXISTING_EDGE:-0}"
  printf 'auto_policy=%q\nauto_stage=%q\n' "$auto_policy" "$([[ "$production_request" == 1 ]] && printf 1 || printf '%s' "$auto_stage")"
  cat <<'REMOTE_DEPLOY'
docker_config="$(mktemp -d)"
chmod 700 "$docker_config"
cleanup_remote() { rm -rf -- "$docker_config"; }
trap cleanup_remote EXIT
export DOCKER_CONFIG="$docker_config"
printf '%s' "$registry_pass" | docker login "$registry_host" --username "$registry_user" --password-stdin >/dev/null
test -s "$remote_release/server/deploy.sh"
if [[ "$attach_existing_edge" == 1 ]]; then
  test -s "$remote_release/server/reattach-existing-site.sh"
  # Fail before replacing public Docs unless its existing independent edge is
  # approved, healthy, and unambiguous. Never alter other edge registrations.
  bash "$remote_release/server/reattach-existing-site.sh" preflight
  if [[ "$auto_stage" == 1 ]]; then
    # Standing replacement requires a real, recoverable current deployment.
    receipt=/var/lib/kaori-docs/deploy-state/release.env
    [[ -f "$receipt" && ! -L "$receipt" && -r "$receipt" ]] || { echo 'BLOCK: standing swap requires committed rollback baseline' >&2; exit 1; }
    mapfile -t prior < <(grep '^KAORI_DOCS_IMAGE=' "$receipt" || true)
    [[ "${#prior[@]}" == 1 && "${prior[0]#KAORI_DOCS_IMAGE=}" =~ ^docker[.]io/[A-Za-z0-9._-]+/kaori-docs@sha256:[a-f0-9]{64}$ ]] || { echo 'BLOCK: invalid rollback baseline digest' >&2; exit 1; }
    previous="${prior[0]#KAORI_DOCS_IMAGE=}"
    docker image inspect "$previous" >/dev/null || { echo 'BLOCK: rollback image not locally available' >&2; exit 1; }
    KAORI_DOCS_IMAGE="$previous" KAORI_DOCS_RELEASE_LOCAL_ONLY=1 COMPOSE_PROJECT_NAME=kaori-docs bash "$remote_release/server/verify.sh"
    echo 'PASS: current committed rollback digest and runtime health verified'
  fi
  # Event retries are idempotent: preserve the exact last-known-good receipt
  # and current container when the same accepted SHA/tag/digest is live.
  if [[ "$auto_policy" == 1 ]]; then
    receipt=/var/lib/kaori-docs/deploy-state/release.env
    if [[ -f "$receipt" && ! -L "$receipt" ]] &&
       grep -Fxq "KAORI_DOCS_IMAGE=$image_ref" "$receipt" &&
       grep -Fxq "KAORI_DOCS_SOURCE_SHA=$source_sha" "$receipt" &&
       grep -Fxq "KAORI_DOCS_VERSION=$release_tag" "$receipt"; then
      # Idempotent retry still runs the full canonical all-site edge verifier.
      bash "$remote_release/server/reattach-existing-site.sh" attach
      echo 'PASS: same accepted Docs digest already live; full edge verification passed without container replacement'
      exit 0
    fi
  fi
else
  existing_web="$(docker ps --filter label=com.docker.compose.project="$compose_project" \
    --filter label=com.docker.compose.service=web --format '{{.ID}}')"
  if [[ -n "$existing_web" ]]; then
    while IFS= read -r existing_id; do
      [[ -n "$existing_id" ]] || continue
      published="$(docker inspect --format '{{if index .NetworkSettings.Networks "edge-public"}}true{{else}}false{{end}}' "$existing_id")"
      [[ "$published" != true ]] || { echo 'BLOCK: public Docs requires explicit edge reconciliation before container replacement' >&2; exit 1; }
    done <<< "$existing_web"
  fi
fi
# RC and stable are mutually exclusive images in ONE Docs container.
# Only the existing Docs registration may be reattached after replacement.
export KAORI_DOCS_RELEASE_LOCAL_ONLY=1
export COMPOSE_PROJECT_NAME="$compose_project"
export KAORI_DOCS_STATE_DIR="$state_dir"
if [[ "$stable_policy" == 1 ]]; then
  export KAORI_DOCS_STABLE_RELEASE_CONFIRMED=1
  export KAORI_DOCS_ARTIFACT_VERSION="$artifact_version"
fi
if ! bash "$remote_release/server/deploy.sh" "$image_ref" "$source_sha" "$release_tag"; then
  # If the runtime adapter recovered the previous committed digest, reconnect
  # only that Docs frontend; do not mask the original failed deployment.
  if [[ "$attach_existing_edge" == 1 ]]; then
    bash "$remote_release/server/reattach-existing-site.sh" attach ||
      echo 'CRITICAL: Docs rollback public edge reconciliation failed' >&2
  fi
  exit 1
fi
if [[ "$attach_existing_edge" == 1 ]]; then
  # Post-deploy publication failure is independently recoverable; do not change
  # the already committed runtime receipt or restart unrelated applications.
  bash "$remote_release/server/reattach-existing-site.sh" attach
fi
docker logout "$registry_host" >/dev/null 2>&1 || true
REMOTE_DEPLOY
} | ssh "${ssh_opts[@]}" "$target" 'bash -se'
if [[ "$stable_policy" == 1 ]]; then
  printf 'PASS: approved Docs stable %s deployed from main %s with same signed RC digest %s, and existing public edge reconciled.\n' "$KAORI_DOCS_STABLE_TAG" "$KAORI_DOCS_MAIN_SHA" "$digest"
elif [[ "$production_request" == 1 ]]; then
  printf 'PASS: accepted Docs production digest %s verified; stable metadata not yet published.\n' "$digest"
elif [[ "${KAORI_DOCS_ATTACH_EXISTING_EDGE:-0}" == 1 ]]; then
  printf 'PASS: accepted Docs digest %s deployed and existing Docs edge reconciled; human visual acceptance PENDING.\n' "$digest"
else
  fail 'single-slot release did not reconcile the existing public Docs edge'
fi
