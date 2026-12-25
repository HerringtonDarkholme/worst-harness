# near-sheet.py <folder of near.sh>: lays the lights of all things (near.py) on one sheet for each shape. The map of them goes to src/themes/kitchen-top/places.js
import sys,os,json,subprocess as S
D=os.path.dirname(os.path.abspath(__file__)); T=D+"/../../src/themes/kitchen-top"; O=sys.argv[1]; f=D+"/sheets.json"; SH=json.load(open(f))
for n in("tall","mid","wide"):
    if not os.path.exists(O+"/"+n+"/near.json"): continue
    box=json.load(open(O+"/"+n+"/near.json")); at={}; x=y=row=0; W=1500; cmd=[]
    for k,b in sorted(box.items(),key=lambda t:-(t[1][3]-t[1][1])):
        w,h=map(int,S.check_output(["magick","identify","-format","%w %h",O+"/"+n+"/near-"+k+".png"]).split())
        if x+w>W: x=0; y+=row+4; row=0
        at[k]=[x,y,w,h]; cmd+=["(",O+"/"+n+"/near-"+k+".png","-alpha","off",")","-geometry","+%d+%d"%(x,y),"-composite"]; x+=w+4; row=max(row,h)
    H=y+row; p=O+"/"+n+"-near.png"; S.run(["magick","-size","%dx%d"%(W,H),"xc:rgb(128,128,128)",*cmd,"-define","png:color-type=2",p],check=True); S.run(["cwebp","-quiet","-q","88","-m","6","-sharp_yuv",p,"-o",T+"/"+n+"-near.webp"],check=True); SH["near-"+n]={"size":[W,H],"at":at,"box":box}; print(n,W,H,os.path.getsize(T+"/"+n+"-near.webp"))
json.dump(SH,open(f,"w")); S.run([sys.executable,D+"/places.py"],check=True)
