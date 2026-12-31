#!/usr/bin/env bash
# Build from this directory. Production 8.15
set -eu
cd "$(dirname "$0")"
sdk=${JJ_SDK:-"$PWD/../sdk"}
export PATH="$sdk/android-15:$PATH"
variant=release
tag=''
store=${JJ_STORE:-"$sdk/jianji-trial.p12"}
pass=${JJ_PASS_FILE:-"$sdk/jianji-trial.pass"}
test -r "$store" && test -r "$pass" || { echo 'Missing signing files. See BUILD.md.' >&2; exit 1; }
J="$sdk/android-35/android.jar"
work="build/$variant"
mkdir -p "$work"
stage=$(mktemp -d "$work/work.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/classes"
cp -R res "$stage/res"
cp AndroidManifest.xml "$stage/AndroidManifest.xml"
java -jar "$sdk/ecj.jar" -proc:none -1.8 -encoding UTF-8 -nowarn -classpath "$J" -d "$stage/classes" java/*.java
find "$stage/classes" -name '*.class' -print0 | xargs -0 d8 --lib "$J" --min-api 26 --output "$stage"
aapt2 compile --dir "$stage/res" -o "$stage/res.zip"
aapt2 link -I "$J" -o "$stage/core.apk" --manifest "$stage/AndroidManifest.xml" -A assets "$stage/res.zip"
(cd "$stage"; zip -q core.apk classes.dex)
zipalign -f -p 4 "$stage/core.apk" "$stage/aligned.apk"
apk=${OUTPUT:-"$PWD/$work/Jianji-8.16.0$tag.apk"}
apksigner sign --ks "$store" --ks-pass "file:$pass" --v4-signing-enabled false --out "$stage/app.apk" "$stage/aligned.apk"
apksigner verify --verbose --print-certs "$stage/app.apk" > "$stage/verified"
cat "$stage/verified"
if [ "$variant" = release ];then
 grep -Fxq 'Signer #1 certificate SHA-256 digest: 4cb4f147495fc07ccc8d90fdfcb7612f4258233ba9b5132111255cac61076236' "$stage/verified" || { echo 'Not the 8.15 signing certificate. No release generated.' >&2;exit 1; }
fi
zipalign -c 4 "$stage/app.apk"
mv "$stage/app.apk" "$apk"
echo "$apk"
