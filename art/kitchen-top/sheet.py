# sheet.py <folder of all.sh>: cuts what changes out of the pictures and lays it on a sheet for each shape, and pot and knob on one for all. The map of them goes to src/themes/kitchen-top/places.js
import sys,os,json,subprocess as S,importlib
D=os.path.dirname(os.path.abspath(__file__)); T=D+"/../../src/themes/kitchen-top"; O=sys.argv[1]; sys.path.insert(0,D); sys.dont_write_bytecode=True; import places as PL
size=lambda f:tuple(map(int,S.check_output(["magick","identify","-format","%w %h",f]).split()))
def sheet(name,items,width,q,ground="black"):   # items: key, picture, crop x y w h in its pixels
    x=y=row=0; at={}; cmd=[]
    for k,f,cx,cy,w,h in sorted(items,key=lambda t:-t[5]):
        if x+w>width: x=0; y+=row+4; row=0
        at[k]=[x,y,w,h]; cmd+=["(",f,"-crop","%dx%d+%d+%d"%(w,h,cx,cy),"+repage",")","-geometry","+%d+%d"%(x,y),"-composite"]; x+=w+4; row=max(row,h)
    H=y+row; p=O+"/"+name+"-sheet.png"; S.run(["magick","-size","%dx%d"%(width,H),"xc:"+ground,*cmd,p],check=True); S.run(["cwebp","-quiet","-q",str(q),"-m","6","-sharp_yuv",p,"-o",T+"/"+name+"-parts.webp"],check=True); print(name,width,H); return {"size":[width,H],"at":at}
P={}; f=T+"/places.js"; SH={}
for n in("tall","mid","wide"):
    if os.path.exists(O+"/"+n+"/full.png"): p=PL.places(n); SH[n]=sheet(n,[(k,O+"/"+n+"/full.png",b[0]+PL.BX,b[1]+PL.BY,b[2]-b[0],b[3]-b[1]) for k,b in p["PARTS"].items()]+[("board"+k,O+"/"+n+"/board-"+k+".png",0,0,*size(O+"/"+n+"/board-"+k+".png")) for k in "0b123456"],1500,90)
if os.path.exists(O+"/tall/pot-20.png"):
    a=size(O+"/tall/pot-00.png"); b=size(O+"/tall/knob-00.png")
    SH["all"]=sheet("all",[("pot%d"%i,O+"/tall/pot-%02d.png"%i,0,0,*a) for i in range(21)]+[("knob%d"%i,O+"/tall/knob-%02d.png"%i,0,0,*b) for i in range(25)],3000,86); p=PL.places("tall"); SH["all"]["pot"]=p["POTBOX"]; SH["all"]["knob"]=p["KNOBBOX"]
if os.path.exists(O+"/tall/carry-b.png"):   # what an arm carries, on nothing
    SH["carry"]=sheet("carry",[(k,O+"/tall/carry-"+k+".png",0,0,*size(O+"/tall/carry-"+k+".png")) for k in "bp"],1000,90,"none")
old=D+"/sheets.json"; k=json.load(open(old)) if os.path.exists(old) else {}; k.update(SH); json.dump(k,open(old,"w")); S.run([sys.executable,D+"/places.py"],check=True)
