# Shared settings for the demo scripts. Override the server with SIFT_URL.
BASE="${SIFT_URL:-http://127.0.0.1:2000}"
AUTH=()
[ -n "${INTAKE_WEBHOOK_SECRET:-}" ] && AUTH=(-H "x-sift-secret: ${INTAKE_WEBHOOK_SECRET}")
QA=()
[ -n "${QA_CONSOLE_TOKEN:-}" ] && QA=(-H "authorization: Bearer ${QA_CONSOLE_TOKEN}")
json_field() { node -e 'const v=require(process.argv[1]); const k=process.argv[2].split("."); let x=v; for (const p of k) x=x?.[p]; process.stdout.write(typeof x==="string"?x:JSON.stringify(x))' "$1" "$2"; }
