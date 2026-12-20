import subprocess,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
subprocess.run(['node_modules/.bin/esbuild','export-village.js','--bundle','--outfile=/tmp/export.js'],check=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--no-sandbox','--use-angle=swiftshader'])
 p=b.new_page()
 p.goto('http://localhost:3000/?village&capture&logic')
 p.wait_for_function('window.test',timeout=150000)
 p.add_script_tag(path='/tmp/export.js')
 sites=json.load(open('parcels.json'))['sites']
 data=p.evaluate('sites=>exportPlots(sites)',[sites[i] for i in [57,2,34,41]])
 Path('Village-kit.glb').write_bytes(base64.b64decode(data.split(',')[1]))
