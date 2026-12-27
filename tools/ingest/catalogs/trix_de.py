"""Liest gespeicherte deutsche Produktseiten von trix.de samt Tabelle der Digitalfunktionen.

Die Tabelle nennt keine Tastennummern und lässt Lücken weg. Die Nummern stehen nur in der
Betriebsanleitung (siehe DQ-37). Seiten vorher einzeln und mit
mindestens zwei Sekunden Abstand laden (robots.txt), Dateiname <Artikelnummer>.html.

Aufruf: python trix_de.py <Ordner mit HTML-Seiten> <Ausgabe.json>
"""
import html
import json
import os
import re
import sys

def text(f): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',f))).strip()
def parse(p):
    s=open(p,encoding='utf-8',errors='replace').read()
    if 'Die wichtigsten Daten' not in s: return None
    r={}
    m=re.search(r'<h1[^>]*>(.*?)</h1>',s,re.S); r['name']=text(m.group(1)).rstrip('.') if m else ''
    for k,l in (('gauge','Spur / Bauart'),('era','Epoche'),('kind','Art')):
        m=re.search(r'<th>\s*'+re.escape(l)+r'\s*</th>\s*<td>(.*?)</td>',s,re.S)
        if m: r[k]=text(m.group(1))
    r['pictos']=[html.unescape(t) for t in re.findall(r'class="picto-badge[^"]*" title="([^"]*)"',s)]
    m=re.search(r'<h1[^>]*>.*?</h1>(.*?)Die wichtigsten Daten',s,re.S); r['vorbild']=text(m.group(1)) if m else ''
    m=re.search(r'Produktbeschreibung</h2>(.*?)(?:Ersatzteile zu unseren Artikeln|Veröffentlichungen)',s,re.S); r['desc']=text(m.group(1)) if m else ''
    m=re.search(r'Digitale Funktionen</a></h2>(.*?)</table>',s,re.S) or re.search(r'Digitale Funktionen\s*</h2>(.*?)</table>',s,re.S)
    if m:
        cols=[text(x) for x in re.findall(r'<th class="text-center">(.*?)</th>',m.group(1),re.S)]; f=[]
        for tr in re.findall(r'<tr>(.*?)</tr>',m.group(1),re.S)[1:]:
            td=re.findall(r'<td[^>]*>(.*?)</td>',tr,re.S)
            if td: f.append((text(td[0]),[c for c,t in zip(cols,td[1:]) if 'dot' in t]))
        r['func']=f; r['cols']=cols
    return r
if __name__=='__main__':
    o={}
    for f in sorted(os.listdir(sys.argv[1])):
        r=parse(os.path.join(sys.argv[1],f))
        if r: o[os.path.splitext(f)[0]]=r
        else: print('keine Produktseite:',f)
    with open(sys.argv[2],'w',encoding='utf-8') as out: json.dump(o,out,ensure_ascii=False,indent=1)
    print(len(o),'Produktseiten')
