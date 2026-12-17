#!/bin/sh
# Run from the project root with sh or WSL. Never connects to a server.
set -eu
installer="$(pwd)/tools/test-page.sh"
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
site="$fixture/site"
base="$fixture/releases"
old=$(printf '%040d' 1)
first=$(printf '%040d' 2)
second=$(printf '%040d' 3)
mkdir -p "$site" "$base/$old"
printf production > "$site/index.html"
ln -s "$base/$old" "$site/test"
page(){
  printf '<meta name="santa-test-commit" content="%s">santa-test-draft-%s' "$2" "$1"
}
page preview "$old" > "$site/test/index.html"
page beta "$old" > "$site/test/beta.html"
gzip -1nc "$site/test/index.html" > "$site/test/index.html.gz"
publish(){
  channel=$1
  revision=$2
  payload=$(page "$channel" "$revision" | base64 -w0)
  digest=$(page "$channel" "$revision" | sha256sum | cut -d' ' -f1)
  export site base channel revision payload digest
  sh "$installer"
}
unchanged=$(sha256sum "$site/index.html" "$site/test/index.html" "$site/test/index.html.gz")
publish beta "$first"
echo "$unchanged" | sha256sum -c -
page beta "$first" | cmp - "$site/test/beta.html"
publish preview "$second"
page beta "$first" | cmp - "$site/test/beta.html"
page preview "$second" | cmp - "$site/test/index.html"
gzip -dc "$site/test/index.html.gz" | cmp - "$site/test/index.html"
unchanged=$(sha256sum "$site/index.html" "$site/test/"*)
publish preview "$second"
publish beta "$first"
echo "$unchanged" | sha256sum -c -
digest=$old
if sh "$installer" >/dev/null 2>&1; then echo 'Accepted invalid payload'; exit 1; fi
echo "$unchanged" | sha256sum -c -
echo 'Independent updates, retries and failed verification passed'
