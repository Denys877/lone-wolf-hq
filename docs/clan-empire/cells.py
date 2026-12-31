import json,re
d=json.load(open('places-cells.json'));j=lambda o:re.sub(r'"([A-Za-z]\w*)":',r'\1:',json.dumps(o,separators=(',',':')))
c='export const CELLS='+j([d['cells'][str(i)+a] for a in ('','b') for i in range(5)])+';\nexport const MARKS='+j(d['marks'])+';'
p='../empire/release/clan-empire-preview/map-places.mjs';s=open(p).read();s=re.sub(r'export const CELLS=.*\nexport const MARKS=.*',lambda m:c,s);open(p,'w').write(s);print(len(c))
