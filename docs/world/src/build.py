from pathlib import Path
import json,hashlib,zipfile
w=Path(__file__).resolve().parent
d=json.loads((w/'data.json').read_text());d['trace']=json.loads((w/'trace4.json').read_text());d['receipts']=json.loads((w/'RECEIPTS.json').read_text());d['cityProjects']=[json.loads((w/'CITY_VIDESK.json').read_text())];base=(w/'WG02_PREVIEW.html').read_text()
assert hashlib.sha256(base.encode()).hexdigest()==d['baselineSHA']
def safe(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
s=(w/'template.html').read_text().replace('/*DATA*/',safe(d)).replace('/*WG02*/',safe(base)).replace('/*JS*/',(w/'app.js').read_text());out=w/'Atlas_World_03.html';out.write_bytes(s.encode('utf8'));print('HTML',len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
