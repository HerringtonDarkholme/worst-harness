# wares-sheet.py <folder from wares.mjs>: lays the pictures of wares.html on one sheet for the browser: src/themes/kitchen-top/wares.webp, and where each lies: wares.json (pixels of the sheet; box: points round its place)
import sys,os,json,re,subprocess as S
O=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); T=os.path.join(H,"../../src/themes/kitchen-top"); text=open(os.path.join(H,"wares.html")).read()
box={m[0]:[int(q) for q in m[1].split(",")] for m in re.findall(r"(\w+): \{ id: \d+, spot: \[[^\]]*\], box: \[([^\]]*)\]",text)}
size=lambda f:tuple(map(int,S.check_output(["magick","identify","-format","%w %h",f]).split())); all_=sorted([(n,k,*size(f"{O}/{n}-{k}.png")) for n in box for k in("thing","shade")],key=lambda q:-q[3]); W=2448; GAP=6; x=y=row=0; at={}
for n,k,w,h in all_:
    if x+w>W: x=0; y+=row+GAP; row=0
    at.setdefault(n,{"box":box[n]})[k]=[x,y,w,h]; x+=w+GAP; row=max(row,h)
size_=[W,y+row]; cmd=["magick","-size","%dx%d"%tuple(size_),"xc:none"]
for n,k,w,h in all_: cmd+=[f"{O}/{n}-{k}.png","-geometry","+%d+%d"%tuple(at[n][k][:2]),"-composite"]
S.check_call(cmd+["-define","webp:alpha-quality=95","-quality","90",T+"/wares.webp"]); json.dump({"size":size_,"at":at},open(T+"/wares.json","w")); print(size_,os.path.getsize(T+"/wares.webp"))
