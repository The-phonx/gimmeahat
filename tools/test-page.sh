# Invoked by test-site.cjs with a single base64-encoded HTML file.
set -eu
umask 022
cd "$site"
test "$(pwd -P)" = "$site"
test ! -L "$base"
test "$(stat -c %u "$base")" = "$(id -u)"
exec 9>"$base/.lock"
flock -w 20 9
test -L test
readlink test | grep -Eq "^$base/[a-f0-9]{40}(-[a-f0-9]{64})?$"
case "$channel" in
  preview) target=index.html; keep=beta.html ;;
  beta) target=beta.html; keep=index.html ;;
  *) exit 2 ;;
esac
test -f "test/$keep"
test ! -L "test/$keep"
before=$(sha256sum index.html "test/$keep")
work=$(mktemp -d "$base/stage.XXXXXXXX")
stage="$work/pages"
mkdir "$stage"
trap 'rm -f "$stage/index.html" "$stage/index.html.gz" "$stage/beta.html" "$work/link"; rmdir "$stage" 2>/dev/null || true; rmdir "$work"' EXIT
printf %s "$payload" | base64 -d > "$stage/$target"
echo "$digest  $stage/$target" | sha256sum -c -
grep -Fq "name=\"santa-test-commit\" content=\"$revision\"" "$stage/$target"
grep -Fq "santa-test-draft-$channel" "$stage/$target"
cp -p "test/$keep" "$stage/$keep"
if [ "$channel" = beta ] && [ -f test/index.html.gz ]; then
  test ! -L test/index.html.gz
  before=$(sha256sum index.html test/index.html test/index.html.gz)
  cp -p test/index.html.gz "$stage/index.html.gz"
else
  gzip -9nc "$stage/index.html" > "$stage/index.html.gz"
  touch -r "$stage/index.html" "$stage/index.html.gz"
fi
preview=$(sed -n 's/.*name="santa-test-commit" content="\([a-f0-9]\{40\}\)".*/\1/p' "$stage/index.html")
test "${#preview}" = 40
html=$(sha256sum "$stage/index.html" | cut -d' ' -f1)
test "$(gzip -dc "$stage/index.html.gz" | sha256sum | cut -d' ' -f1)" = "$html"
beta=$(sha256sum "$stage/beta.html" | cut -d' ' -f1)
dest="$base/$preview-$beta"
test ! -L "$dest"
if [ ! -e "$dest" ]; then
  mv -T "$stage" "$dest"
else
  cmp "$stage/index.html" "$dest/index.html"
  cmp "$stage/beta.html" "$dest/beta.html"
  if [ ! -f "$dest/index.html.gz" ]; then
    mv -T "$stage/index.html.gz" "$dest/index.html.gz"
  else
    cmp "$stage/index.html.gz" "$dest/index.html.gz"
  fi
fi
ln -s "$dest" "$work/link"
mv -Tf "$work/link" test
# Preview file descriptors are cached for one second.
sleep 2
echo "$before" | sha256sum -c -
readlink test
