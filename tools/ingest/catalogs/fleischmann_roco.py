"""Liest Neuheitenprospekte von Fleischmann und Roco (PDF) in Produktblöcke.

Zuordnung nach Position, Schriftgröße und Farbe. Ein Block enthält Titel, Artikelnummern, Bahn,
Epoche, Länge und Symbole. Mehrdeutige Blöcke (mehrere Längen oder Epochen) am Seitenbild prüfen.
Das Lautsprechersymbol ist eine Zeichnung und wird hier nicht erkannt.

Aufruf: python fleischmann_roco.py <PDF-Ordner> <Dateinamen-Regex> <Ausgabe.json>
Benötigt: pymupdf
"""
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor

import pymupdf as fitz

ERA=re.compile(r'^(I|II|III|IV|V|VI)(\s?[-–—/]\s?(I|II|III|IV|V|VI))?$')
ART=re.compile(r'(?<![\d./-])([5-9]\d{6}|[5-9]\d{5})(?![\d./-])')
ICON=re.compile(r'^(NEM ?\d*|LED|DCC|DC|AC|Next ?1[48]|PluX ?\d\d|MTC ?21|R\d\+?|CH|Cab|Henning|Q\d.*|\d/\d|9\d{3,5}|[A-Z]|n|HUPAC_)$',re.I)
def isgrey(c):
    r,g,b=c>>16,c>>8&255,c&255
    return max(r,g,b)-min(r,g,b)<14 and 0x70<=r<=0xb8
def lines(p):
    out=[]
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines',[]):
            t=re.sub(r'\s+',' ',''.join(s['text'] for s in l['spans']).replace('\u00ad','').replace('\xa0',' ')).replace('ﬂ','fl').replace('ﬁ','fi').strip()
            if t:
                s=max(l['spans'],key=lambda s:len(s['text'].strip())); x0,y0,x1,y1=l['bbox']
                out.append(dict(x=x0,y=y0,x1=x1,y1=y1,s=s['size'],f=s['font'],c=s['color'],t=t))
    return out
def read(path):
    f=os.path.basename(path); d=fitz.open(path); res=[]
    for pn,p in enumerate(d):
        L=lines(p)
        T=[l for l in L if 11.4<=l['s']<=13.6 and re.search('Md|Med|Bd|LtC',l['f']) and (not isgrey(l['c']) or l['f'].endswith('Medium')) and l['c']!=0xffffff and l['c'] not in (0xc8161d,0xc40d0e) and re.search('[a-z]{3}',l['t'])]
        T.sort(key=lambda l:(l['y'],l['x'])); heads=[]
        for l in T:
            h=next((h for h in heads if abs(h['x']-l['x'])<8 and 0<l['y']-h['yb']<19),None)
            if h: h['t']+=' ⏎ '+l['t']; h['yb']=l['y']
            else: heads.append(dict(x=l['x'],y=l['y'],yb=l['y'],x1=l['x1'],t=l['t']))
        W=p.rect.width
        for h in heads:
            r=min([g['x'] for g in heads if g is not h and abs(g['y']-h['y'])<26 and g['x']>h['x']+60]+[W+20])
            # Halbseite, wenn darunter/darueber zwei Spalten: rechte Grenze nur durch Titel der gleichen Zeile
            b=min([g['y'] for g in heads if g['y']>h['y']+30 and h['x']-25<=g['x']<r-10]+[p.rect.height])
            B=[l for l in L if h['x']-22<=l['x']<r-12 and h['yb']-3<=l['y']<b-3]
            arts=[]
            for l in B:
                if l['c']==0xffffff or re.match(r'Art\.?\s?-?Nr',l['t']) :
                    for a in ART.findall(l['t']):
                        if a not in arts and not re.match('94[4-7]',a): arts.append(a)
            G=[l for l in B if isgrey(l['c'])]
            eras=[l['t'].replace('l','I').replace('–','-').replace('—','-').replace(' ','') for l in B if (isgrey(l['c']) or l['s']<11) and ERA.match(l['t'].replace('l','I'))]
            lens=[l['t'] for l in G if re.fullmatch(r'(je )?\d{2,4}',l['t']) and l['s']<10.6 and not re.fullmatch('94[4-7]\\d|9456',l['t'])]
            rail=[l for l in G if (7.9<=l['s']<=8.2 or 13<=l['s']<=14) and not ICON.match(l['t']) and not ERA.match(l['t'].replace('l','I')) and not re.fullmatch(r'[\d .,/]+',l['t'])]
            rail.sort(key=lambda l:l['y']); rl=[]
            for l in rail:
                if not rl or l['y']-rl[-1]['y']<12: rl.append(l)
            icons=[l['t'] for l in B if isgrey(l['c']) and ICON.match(l['t'])]
            types=[l['t'] for l in B if l['s']<=8.2 and not isgrey(l['c']) and l['c']!=0xffffff and l['y']>h['y']+15 and not re.search('Photo|Foto|CAD|Render|www|DESIGN|Seite',l['t']) and len(l['t'])<28]
            txt=[l['t'] for l in sorted(B,key=lambda l:(l['y'],l['x'])) if 8.4<=l['s']<=10.6 and not isgrey(l['c']) and l['c']!=0xffffff]
            q=[l['t'] for l in B if re.match(r'Q\s?\d',l['t'])]
            if arts: res.append(dict(file=f,page=pn+1,title=h['t'],arts=arts,rail=' '.join(l['t'] for l in rl),eras=eras,lens=lens,icons=icons,types=types,q=q[:1],txt=' '.join(txt)[:900]))
    return res
def catalogs(folder,rx):
    return sorted(os.path.join(folder,f) for f in os.listdir(folder) if f.endswith('.pdf') and re.search(rx,f) and not re.search('UVP|Preis|Zubeh|Z21|Flyer',f))
if __name__=='__main__':
    fs=catalogs(sys.argv[1],sys.argv[2])
    with ProcessPoolExecutor(min(8,os.cpu_count() or 1)) as ex: R=[b for r in ex.map(read,fs) for b in r]
    with open(sys.argv[3],'w',encoding='utf-8') as out: json.dump(R,out,ensure_ascii=False,indent=0)
    print(len(fs),'Prospekte,',len(R),'Blöcke,',len({a for b in R for a in b['arts']}),'Artikelnummern')
