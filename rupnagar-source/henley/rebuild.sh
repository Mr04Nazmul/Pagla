set -e
python fabric.py
blender -b -t 2 -P build.py > /tmp/henley-log 2>&1
test -f Character.glb
node opt.mjs
cp Henley*.glb ../public/
