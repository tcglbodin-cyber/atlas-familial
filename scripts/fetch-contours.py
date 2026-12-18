"""Download one national public file. Match private birth codes only locally."""
import json
from pathlib import Path
from urllib.request import Request, urlopen

workspace = Path(__file__).resolve().parents[2]
national = workspace / 'work/communes-contours-france-2018.geojson'
if not national.exists():
    # Constant URL: no personal identifiers, codes, places or coordinates leave the device.
    url = 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/communes-version-simplifiee.geojson'
    with urlopen(Request(url, headers={'User-Agent': 'Atlas-familial-reference/0.2'}), timeout=30) as response:
        national.write_bytes(response.read())
reference = json.loads(national.read_text(encoding='utf-8'))
assert reference['type'] == 'FeatureCollection' and len(reference['features']) > 30000

# From this point onward, all matching is local. No network request follows.
data = json.loads((workspace / 'work/arbre-complet.json').read_text(encoding='utf-8'))
codes = {e['geo']['code'] for e in data['events'] if e['tag'] == 'BIRT' and e['geo']}
features = [f for f in reference['features'] if f['properties']['code'] in codes]
payload = {'type': 'FeatureCollection', 'features': features}
destination = workspace / 'work/contours-naissances.geojson'
destination.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(json.dumps({'nationalFeatures': len(reference['features']), 'birthCodes': len(codes), 'matchedLocally': len(features), 'bytes': destination.stat().st_size, 'unmatched': sorted(codes - {f['properties']['code'] for f in features})}, ensure_ascii=False))
