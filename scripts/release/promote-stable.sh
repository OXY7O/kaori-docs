#!/usr/bin/env bash
set -Eeuo pipefail

mode="${1:?expected preflight or publish}"
[[ "$mode" == preflight || "$mode" == publish ]] || { echo 'BLOCK: unsupported stable operation' >&2; exit 1; }
fail() { printf 'BLOCK: %s\n' "$*" >&2; exit 1; }

# Docs #39: stable publication is a metadata/identity promotion of an
# already signed, admitted, and human-accepted RC. Never rebuild application bits.
for required in GH_TOKEN GITHUB_REF GITHUB_SHA GITHUB_REPOSITORY STABLE_TAG ACCEPTED_RC_TAG APPROVAL_REF REGISTRY_HOST REGISTRY_IMAGE; do
  [[ -n "$(printenv "$required" || true)" ]] || fail "missing $required"
done
[[ "$GITHUB_REF" == refs/heads/main && "$GITHUB_REPOSITORY" == OXY7O/kaori-docs ]] ||
  fail 'stable publisher must execute on canonical Docs main'
[[ "$GITHUB_EVENT_NAME" == workflow_dispatch &&
   "${GITHUB_WORKFLOW_REF:-}" == "$GITHUB_REPOSITORY/.github/workflows/release-production.yml@refs/heads/main" ]] ||
  fail 'stable publication requires canonical explicit production release dispatch'
[[ "${PRODUCTION_PROMOTION_PR:-}" =~ ^[1-9][0-9]*$ ]] || fail 'reviewed promotion PR number required'
[[ "$STABLE_TAG" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] ||
  fail 'stable tag must be strict SemVer vX.Y.Z'
[[ "$ACCEPTED_RC_TAG" =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)-rc\.[1-9][0-9]*$ &&
   "${ACCEPTED_RC_TAG%-rc.*}" == "$STABLE_TAG" ]] ||
  fail 'RC version and stable version differ'
[[ "$REGISTRY_IMAGE" == docker.io/lethisaputri/kaori-docs && "$REGISTRY_HOST" == docker.io ]] ||
  fail 'stable release registry authority differs from approved dedicated Docs image'
[[ "$APPROVAL_REF" =~ ^https://github[.]com/OXY7O/kaori-docs/issues/39#issuecomment-([0-9]+)$ ]] ||
  fail 'exact issue #39 stable approval comment required'
approval_id="${BASH_REMATCH[1]}"
[[ "$(git rev-parse HEAD)" == "$GITHUB_SHA" ]] || fail 'main checkout does not match release SHA'

api="https://api.github.com/repos/$GITHUB_REPOSITORY"
headers=(-H "Authorization: Bearer $GH_TOKEN" -H 'Accept: application/vnd.github+json' -H 'X-GitHub-Api-Version: 2022-11-28')
api_get() { curl --fail-with-body -sS "${headers[@]}" "$1"; }
api_status() { curl -sS -o /dev/null -w '%{http_code}' "${headers[@]}" "$1"; }
current_main="$(api_get "$api/git/ref/heads/main" | jq -r '.object.sha')"
[[ "$current_main" == "$GITHUB_SHA" ]] || fail 'main source changed after dispatch'
rc="$(api_get "$api/releases/tags/$ACCEPTED_RC_TAG")" || fail 'accepted RC release unavailable'
[[ "$(jq -r '.prerelease' <<< "$rc")" == true && "$(jq -r '.draft' <<< "$rc")" == false ]] ||
  fail 'accepted RC is not a finalized prerelease'
rc_sha="$(jq -r '.target_commitish' <<< "$rc")"
[[ "$rc_sha" =~ ^[a-f0-9]{40}$ ]] || fail 'invalid RC source SHA'
rc_ref="$(api_get "$api/git/ref/tags/$ACCEPTED_RC_TAG" | jq -r '.object.sha')"
[[ "$rc_ref" == "$rc_sha" ]] || fail 'RC tag source does not match signed release'
git merge-base --is-ancestor "$rc_sha" "$GITHUB_SHA" ||
  fail 'RC source must be an ancestor of accepted main promotion'
# A promotion may change release documentation or delivery policy but not the
# Docusaurus image source, its dependency inputs or actual host runtime bits.
for path in Dockerfile .dockerignore package.json package-lock.json docusaurus.config.ts docusaurus.config.js sidebars.ts tsconfig.json src static content deploy/server docs/PUBLISHED_VERSIONS.json versions.json versioned_docs versioned_sidebars; do
  git diff --quiet "$rc_sha" "$GITHUB_SHA" -- "$path" ||
    fail "source or runtime drift since accepted RC: $path"
done
body="$(jq -r '.body // ""' <<< "$rc")"
[[ "$body" == *"Staging source SHA: $rc_sha"* ]] || fail 'RC source evidence missing'
digest="$(grep -oE 'Immutable digest: sha256:[a-f0-9]{64}' <<< "$body" | head -1 | awk '{print $3}')"
[[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]] || fail 'immutable RC digest missing'
image_ref="$REGISTRY_IMAGE@$digest"
[[ "$body" == *"Deployment authority: $image_ref"* &&
   "$body" == *'Trivy security and signed SBOM/provenance: PASS'* ]] ||
  fail 'RC is missing signed image/source security evidence'

approval="$(api_get "$api/issues/comments/$approval_id")" || fail 'stable approval unavailable'
[[ "$(jq -r '.issue_url' <<< "$approval")" == "$api/issues/39" ]] ||
  fail 'stable approval is not issue #39 authority'
grep -Fxq "KAORI_DOCS_STABLE_APPROVED:$GITHUB_SHA:$ACCEPTED_RC_TAG:$STABLE_TAG:$digest" <<< "$(jq -r '.body // ""' <<< "$approval")" ||
  fail 'human acceptance marker main/RC/stable/digest mismatch'
author="$(jq -r '.user.login // ""' <<< "$approval")"
[[ "$author" =~ ^[A-Za-z0-9-]+$ ]] || fail 'invalid approval author'
permission="$(api_get "$api/collaborators/$author/permission" | jq -r '.permission')"
case "$permission" in admin|maintain|write) ;; *) fail 'approver has no repository write authority' ;; esac

# Independent source promotion and prior UAT are separate from this release request.
requester="$(api_get "$api/collaborators/$GITHUB_ACTOR/permission" | jq -r '.permission')"
case "$requester" in admin|maintain|write) ;; *) fail 'release requester lacks repository write authority' ;; esac
pull="$(api_get "$api/pulls/$PRODUCTION_PROMOTION_PR")"
jq -e --arg repo "$GITHUB_REPOSITORY" '
  .merged_at != null and .base.ref == "main" and .head.ref == "kaori/staging" and
  .head.repo.full_name == $repo and .base.repo.full_name == $repo and
  (.merge_commit_sha | test("^[a-f0-9]{40}$")) and (.head.sha | test("^[a-f0-9]{40}$"))
' <<< "$pull" >/dev/null || fail 'release requires reviewed official merged promotion PR'
promotion_sha="$(jq -r '.head.sha' <<< "$pull")"
merge_sha="$(jq -r '.merge_commit_sha' <<< "$pull")"
merged_at="$(jq -r '.merged_at' <<< "$pull")"
pr_author="$(jq -r '.user.login' <<< "$pull")"
git merge-base --is-ancestor "$merge_sha" "$GITHUB_SHA" || fail 'promotion merge is not on main lineage'
git merge-base --is-ancestor "$rc_sha" "$promotion_sha" || fail 'RC is not on reviewed promotion lineage'
reviews="$(api_get "$api/pulls/$PRODUCTION_PROMOTION_PR/reviews?per_page=100")"
jq -e --arg sha "$promotion_sha" --arg author "$pr_author" --arg cutoff "$merged_at" '
  length < 100 and
  (map(select(.user.login != $author and .user.type != "Bot" and .submitted_at <= $cutoff and
    (.state == "APPROVED" or .state == "CHANGES_REQUESTED" or .state == "DISMISSED")))
   | group_by(.user.login) | map(sort_by(.submitted_at) | last)
   | any(.[]; .state == "APPROVED" and .commit_id == $sha))
' <<< "$reviews" >/dev/null || fail 'exact-head independent promotion approval absent'
uat="$(jq -r '.body // ""' <<< "$pull" | grep -E '^Human UAT evidence: https://github[.]com/OXY7O/kaori-docs/issues/[1-9][0-9]*#issuecomment-[1-9][0-9]*
  [[ "$(api_status "$endpoint")" == 404 ]] ||
    fail 'stable tag/release exists or status lookup was not definitively 404'
done

echo "PASS: approved main=$GITHUB_SHA stable=$STABLE_TAG RC=$ACCEPTED_RC_TAG digest=$digest; no rebuild"
if [[ "$mode" == preflight ]]; then
  echo 'PASS: main lineage, unchanged image inputs, exact approval and release uniqueness; no mutation'
  exit 0
fi

# Independently validate the same signed RC subject before publishing stable
# metadata. Never sign a freshly built stable image.
[[ -n "${REGISTRY_USER:-}" && -n "${REGISTRY_PASSWORD:-}" ]] ||
  fail 'registry verification credentials missing'
command -v docker >/dev/null || fail 'Docker required for cryptographic verification'
docker info >/dev/null || fail 'Docker runner unavailable'
umask 077
trust_dir="$(mktemp -d)"
trap 'rm -rf -- "$trust_dir"' EXIT
printf '%s' "$REGISTRY_PASSWORD" | DOCKER_CONFIG="$trust_dir" docker login "$REGISTRY_HOST"   --username "$REGISTRY_USER" --password-stdin >/dev/null
# Stable release accepts exactly three canonical Docs RC signer
# identities: manual staging, #51 exact-SHA request, and #102 protected
# staging quality.yml after independent admission/rights. The selected
# identity must also match BOTH signed attestations. No arbitrary workflow
# ref, mutable release text or image tag can authorize stable promotion.
cosign=(docker run --rm --user 0:0 -e DOCKER_CONFIG=/root/.docker -v "$trust_dir:/root/.docker:ro" ghcr.io/sigstore/cosign/cosign:v3.1.3)
identity=''
for allowed_ref in refs/heads/kaori/staging refs/heads/kaori/rc-request; do
  candidate="https://github.com/OXY7O/kaori-docs/.github/workflows/publish-staging-image.yml@$allowed_ref"
  if "${cosign[@]}" verify --certificate-identity "$candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/rc-signature.json" 2>/dev/null; then
    identity="$candidate"
    break
  fi
done
# #102: an accepted staging Full Admission run may sign with the existing
# publisher implementation using quality.yml as the canonical OIDC caller.
# Do not weaken the subject-digest, exact identity or attestation checks.
if [[ -z "$identity" ]]; then
  candidate='https://github.com/OXY7O/kaori-docs/.github/workflows/quality.yml@refs/heads/kaori/staging'
  if "${cosign[@]}" verify --certificate-identity "$candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/rc-signature.json" 2>/dev/null; then
    identity="$candidate"
  fi
fi
[[ -n "$identity" && -s "$trust_dir/rc-signature.json" ]] ||
  fail 'accepted RC image signature lacks approved canonical publisher identity'
for attestation in spdxjson slsaprovenance1; do
  "${cosign[@]}" verify-attestation --type "$attestation"     --certificate-identity "$identity"     --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/$attestation.json" ||
    fail "accepted RC $attestation attestation failed"
done
echo 'PASS: accepted immutable RC image, SPDX and SLSA cryptography reverified'

# Reuse the existing adapter to verify/reconcile the accepted digest before
# stable metadata creation. Preserve RC artifact identity in runtime receipt.
export KAORI_DOCS_PRODUCTION_REQUEST=1 KAORI_DOCS_ATTACH_EXISTING_EDGE=1
export ACCEPTED_SHA="$rc_sha" RC_TAG="$ACCEPTED_RC_TAG"
bash scripts/release/deploy-release.sh preflight
bash scripts/release/deploy-release.sh deploy
[[ "$(api_get "$api/git/ref/heads/main" | jq -r '.object.sha')" == "$GITHUB_SHA" ]] || fail 'main advanced after target verification'
echo 'PASS: production target verified against accepted immutable digest before stable publication'

[[ "${GITHUB_RUN_ID:-}" =~ ^[0-9]+$ ]] || fail 'canonical stable publisher run ID missing'
stable_body="$(jq -n --arg tag "$STABLE_TAG" --arg main "$GITHUB_SHA"   --arg rc "$ACCEPTED_RC_TAG" --arg rcsha "$rc_sha" --arg digest "$digest"   --arg image "$image_ref" --arg acceptance "$APPROVAL_REF" --arg run "$GITHUB_RUN_ID" '
  ["KAORI Docs stable artifact: " + $tag,
   "Accepted RC: " + $rc,
   "Accepted RC source SHA: " + $rcsha,
   "Stable main source SHA: " + $main,
   "Immutable digest: " + $digest,
   "Deployment authority: " + $image,
   "Cosign image signature + SPDX/SLSA verification: PASS",
   "Human acceptance authority: " + $acceptance,
   "Stable publication workflow run: " + $run,
   "Production target reconciliation and shared-edge verification: PASS",
   "No image rebuild or retag was performed; the immutable runtime receipt retains the accepted RC build identity."] | join("\n")')"
payload="$(jq -n --arg tag "$STABLE_TAG" --arg sha "$GITHUB_SHA" --arg body "$stable_body"   '{tag_name:$tag,target_commitish:$sha,name:("KAORI Docs "+$tag),body:$body,draft:false,prerelease:false,make_latest:"true"}')"
published="$(curl --fail-with-body -sS "${headers[@]}" -H 'Content-Type: application/json'   -X POST --data "$payload" "$api/releases")" ||
  fail 'stable release creation failed; inspect whether API partially created a tag before retry'
[[ "$(jq -r '.tag_name' <<< "$published")" == "$STABLE_TAG" &&
   "$(jq -r '.prerelease' <<< "$published")" == false ]] ||
  fail 'unexpected stable release response'
stable_sha="$(api_get "$api/git/ref/tags/$STABLE_TAG" | jq -r '.object.sha')"
[[ "$stable_sha" == "$GITHUB_SHA" ]] || fail 'stable tag was not created on exact main source'
echo "PASS: stable $STABLE_TAG published from main=$GITHUB_SHA using signed RC digest=$digest (verified production target; no rebuild)"
 || true)"
[[ "$(grep -c '^Human UAT evidence:' <<< "$uat" || true)" == 1 ]] || fail 'promotion requires exactly one Human UAT evidence link'
[[ "$uat" =~ issues/([1-9][0-9]*)#issuecomment-([1-9][0-9]*)$ ]] || fail 'invalid promotion UAT evidence URL'
uat_issue="${BASH_REMATCH[1]}"; uat_id="${BASH_REMATCH[2]}"
uat_record="$(api_get "$api/issues/comments/$uat_id")"
jq -e --arg issue "$api/issues/$uat_issue" --arg cutoff "$merged_at" '
  .issue_url == $issue and .created_at <= $cutoff and .updated_at <= $cutoff
' <<< "$uat_record" >/dev/null || fail 'UAT must predate promotion and remain unedited after merge'
grep -Fxq "KAORI_DOCS_UAT_ACCEPTED:$rc_sha:$ACCEPTED_RC_TAG:$digest" <<< "$(jq -r '.body // ""' <<< "$uat_record")" ||
  fail 'promotion UAT marker does not bind the signed RC'
uat_author="$(jq -r '.user.login // ""' <<< "$uat_record")"
[[ "$uat_author" =~ ^[A-Za-z0-9-]+$ ]] || fail 'invalid UAT author'
case "$(api_get "$api/collaborators/$uat_author/permission" | jq -r '.permission')" in
  admin|maintain|write) ;; *) fail 'UAT author lacks write authority' ;; esac

# Main push admission is independent of the production request.
runs="$(api_get "$api/actions/workflows/quality.yml/runs?branch=main&event=push&head_sha=$GITHUB_SHA&per_page=100")"
admitted="$(jq -ce --arg sha "$GITHUB_SHA" '
  [.workflow_runs[] | select(.path == ".github/workflows/quality.yml" and .head_branch == "main" and
    .event == "push" and .head_sha == $sha and .head_repository.full_name == "OXY7O/kaori-docs")]
  | sort_by(.id) | last | select(.status == "completed" and .conclusion == "success")
' <<< "$runs")" || fail 'exact main Full Admission not successful'
admission_run="$(jq -r '.id' <<< "$admitted")"; attempt="$(jq -r '.run_attempt' <<< "$admitted")"
[[ "$admission_run" =~ ^[0-9]+$ && "$attempt" =~ ^[1-9][0-9]*$ ]] || fail 'invalid main admission identity'
jobs="$(api_get "$api/actions/runs/$admission_run/attempts/$attempt/jobs?per_page=100")"
jq -e '.total_count <= 100 and
  (.jobs as $jobs | ["Promotion Policy", "Resolve Admission Evidence", "Full Admission", "Container Admission",
   "Browser Quality Evidence", "Admission Evidence"] | all(.[]; . as $name |
   [$jobs[] | select(.name == $name and .conclusion == "success")] | length == 1))' <<< "$jobs" >/dev/null ||
  fail 'main mandatory admission evidence incomplete'

# #15/#36 are the existing product-version mapping and first-release
# readiness authorities. Docs stable cannot imply unsupported App versions.
for issue in 15 36; do
  api_get "$api/issues/$issue" | jq -e '.state == "closed" and .state_reason == "completed"' >/dev/null ||
    fail "Docs #$issue release/content acceptance still pending"
done
line="${STABLE_TAG%.*}"
mapping="$(jq -ce --arg line "$line" '
  select(.publication_state != "awaiting-release") | [.published[] | select(.line == $line)]
  | select(length == 1) | .[0]
' docs/PUBLISHED_VERSIONS.json)" || fail 'approved Application stable publication mapping absent'
app_tag="$(jq -r '.application_release_tag' <<< "$mapping")"
app_sha="$(jq -r '.application_source_sha' <<< "$mapping")"
app_digest="$(jq -r '.application_image_digest' <<< "$mapping")"
app_manifest="$(jq -r '.application_manifest_sha256' <<< "$mapping")"
snapshot="$(jq -r '.docs_accepted_snapshot_sha' <<< "$mapping")"
map_ref="$(jq -r '.docs_approval_url' <<< "$mapping")"
[[ "$app_tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ && "${app_tag%.*}" == "$line" &&
   "$app_sha" =~ ^[a-f0-9]{40}$ && "$app_digest" =~ ^sha256:[a-f0-9]{64}$ &&
   "$app_manifest" =~ ^(sha256:)?[a-f0-9]{64}$ && "$snapshot" =~ ^[a-f0-9]{40}$ ]] ||
  fail 'approved Application mapping identity invalid'
[[ "$(jq -r '.application_release_url' <<< "$mapping")" == "https://github.com/OXY7O/KAORI/releases/tag/$app_tag" ]] ||
  fail 'Application mapping release URL mismatch'
git merge-base --is-ancestor "$snapshot" "$rc_sha" || fail 'reviewed Docs snapshot is not in accepted RC'
[[ "$map_ref" =~ ^https://github[.]com/OXY7O/kaori-docs/issues/15#issuecomment-([1-9][0-9]*)$ ]] ||
  fail 'mapping lacks issue #15 approval'
map_approval="$(api_get "$api/issues/comments/${BASH_REMATCH[1]}")"
[[ "$(jq -r '.issue_url' <<< "$map_approval")" == "$api/issues/15" ]] || fail 'mapping approval issue mismatch'
map_author="$(jq -r '.user.login // ""' <<< "$map_approval")"
[[ "$map_author" =~ ^[A-Za-z0-9-]+$ ]] || fail 'invalid mapping approver'
case "$(api_get "$api/collaborators/$map_author/permission" | jq -r '.permission')" in
  admin|maintain|write) ;; *) fail 'mapping approver lacks write authority' ;; esac
app_release="$(api_get "https://api.github.com/repos/OXY7O/KAORI/releases/tags/$app_tag")" ||
  fail 'accepted Application stable release not found'
jq -e --arg tag "$app_tag" '.tag_name == $tag and .draft == false and .prerelease == false' <<< "$app_release" >/dev/null ||
  fail 'Application release is not stable'
app_body="$(jq -r '.body // ""' <<< "$app_release")"
grep -Fxq -- "- Accepted application source: $app_sha" <<< "$app_body" || fail 'Application accepted source mismatch'
grep -Fxq -- "- Immutable digest: $app_digest" <<< "$app_body" || fail 'Application immutable digest mismatch'
grep -Fxq -- '- Stable digest signature: PASS' <<< "$app_body" || fail 'Application signature evidence absent'
echo 'PASS: independently reviewed promotion, exact UAT, main admission and approved Application release mapping'

for endpoint in "$api/git/ref/tags/$STABLE_TAG" "$api/releases/tags/$STABLE_TAG"; do
  [[ "$(api_status "$endpoint")" == 404 ]] ||
    fail 'stable tag/release exists or status lookup was not definitively 404'
done

echo "PASS: approved main=$GITHUB_SHA stable=$STABLE_TAG RC=$ACCEPTED_RC_TAG digest=$digest; no rebuild"
if [[ "$mode" == preflight ]]; then
  echo 'PASS: main lineage, unchanged image inputs, exact approval and release uniqueness; no mutation'
  exit 0
fi

# Independently validate the same signed RC subject before publishing stable
# metadata. Never sign a freshly built stable image.
[[ -n "${REGISTRY_USER:-}" && -n "${REGISTRY_PASSWORD:-}" ]] ||
  fail 'registry verification credentials missing'
command -v docker >/dev/null || fail 'Docker required for cryptographic verification'
docker info >/dev/null || fail 'Docker runner unavailable'
umask 077
trust_dir="$(mktemp -d)"
trap 'rm -rf -- "$trust_dir"' EXIT
printf '%s' "$REGISTRY_PASSWORD" | DOCKER_CONFIG="$trust_dir" docker login "$REGISTRY_HOST"   --username "$REGISTRY_USER" --password-stdin >/dev/null
# Stable release accepts exactly three canonical Docs RC signer
# identities: manual staging, #51 exact-SHA request, and #102 protected
# staging quality.yml after independent admission/rights. The selected
# identity must also match BOTH signed attestations. No arbitrary workflow
# ref, mutable release text or image tag can authorize stable promotion.
cosign=(docker run --rm --user 0:0 -e DOCKER_CONFIG=/root/.docker -v "$trust_dir:/root/.docker:ro" ghcr.io/sigstore/cosign/cosign:v3.1.3)
identity=''
for allowed_ref in refs/heads/kaori/staging refs/heads/kaori/rc-request; do
  candidate="https://github.com/OXY7O/kaori-docs/.github/workflows/publish-staging-image.yml@$allowed_ref"
  if "${cosign[@]}" verify --certificate-identity "$candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/rc-signature.json" 2>/dev/null; then
    identity="$candidate"
    break
  fi
done
# #102: an accepted staging Full Admission run may sign with the existing
# publisher implementation using quality.yml as the canonical OIDC caller.
# Do not weaken the subject-digest, exact identity or attestation checks.
if [[ -z "$identity" ]]; then
  candidate='https://github.com/OXY7O/kaori-docs/.github/workflows/quality.yml@refs/heads/kaori/staging'
  if "${cosign[@]}" verify --certificate-identity "$candidate" --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/rc-signature.json" 2>/dev/null; then
    identity="$candidate"
  fi
fi
[[ -n "$identity" && -s "$trust_dir/rc-signature.json" ]] ||
  fail 'accepted RC image signature lacks approved canonical publisher identity'
for attestation in spdxjson slsaprovenance1; do
  "${cosign[@]}" verify-attestation --type "$attestation"     --certificate-identity "$identity"     --certificate-oidc-issuer https://token.actions.githubusercontent.com "$image_ref" > "$trust_dir/$attestation.json" ||
    fail "accepted RC $attestation attestation failed"
done
echo 'PASS: accepted immutable RC image, SPDX and SLSA cryptography reverified'

[[ "${GITHUB_RUN_ID:-}" =~ ^[0-9]+$ ]] || fail 'canonical stable publisher run ID missing'
stable_body="$(jq -n --arg tag "$STABLE_TAG" --arg main "$GITHUB_SHA"   --arg rc "$ACCEPTED_RC_TAG" --arg rcsha "$rc_sha" --arg digest "$digest"   --arg image "$image_ref" --arg acceptance "$APPROVAL_REF" --arg run "$GITHUB_RUN_ID" '
  ["KAORI Docs stable artifact: " + $tag,
   "Accepted RC: " + $rc,
   "Accepted RC source SHA: " + $rcsha,
   "Stable main source SHA: " + $main,
   "Immutable digest: " + $digest,
   "Deployment authority: " + $image,
   "Cosign image signature + SPDX/SLSA verification: PASS",
   "Human acceptance authority: " + $acceptance,
   "Stable publication workflow run: " + $run,
   "No image rebuild or retag was performed; production host deployment requires a separate governed action."] | join("\n")')"
payload="$(jq -n --arg tag "$STABLE_TAG" --arg sha "$GITHUB_SHA" --arg body "$stable_body"   '{tag_name:$tag,target_commitish:$sha,name:("KAORI Docs "+$tag),body:$body,draft:false,prerelease:false,make_latest:"true"}')"
published="$(curl --fail-with-body -sS "${headers[@]}" -H 'Content-Type: application/json'   -X POST --data "$payload" "$api/releases")" ||
  fail 'stable release creation failed; inspect whether API partially created a tag before retry'
[[ "$(jq -r '.tag_name' <<< "$published")" == "$STABLE_TAG" &&
   "$(jq -r '.prerelease' <<< "$published")" == false ]] ||
  fail 'unexpected stable release response'
stable_sha="$(api_get "$api/git/ref/tags/$STABLE_TAG" | jq -r '.object.sha')"
[[ "$stable_sha" == "$GITHUB_SHA" ]] || fail 'stable tag was not created on exact main source'
echo "PASS: stable $STABLE_TAG published from main=$GITHUB_SHA using signed RC digest=$digest (no host mutation)"
