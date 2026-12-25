# The one map of the worktop, in picture points, for three shapes of window: tall (16:10), mid (16:9), wide (21:9). SHAPE=mid python3 ... picks one. The film lies parallel to the table, so a point of the
# table is a point of the picture and paper is an exact rectangle; the eye is far below the picture, so everything that stands up leans away and shows its front.
# The paper and the pad are the workplace and stand here in their real size. Everything round them is built big, at the spots of OLD, and then made smaller as one piece and put where it belongs (GROUP):
# the same kitchen, seen from a little higher. Plates and tags are given in the size that they have in the end, so the words on them stay as big as they were.
# python3 places.py writes src/themes/kitchen-top/places.js with all three.
import os
PPU=1152.0; LEAN=30.0      # points for one unit of width; how far the eye is from straight above, in degrees
BX,BY=280,150              # wood round the heart of the picture, for windows between the shapes
OLD=dict(HOB=(2822,150,3424,1490),STRIP=96,POT=(3123,500,204),SAUCE=[(2976,858,108),(3270,858,108)],PAN=(3018,1232,122),TAP=(2940,1441,40),PLATE=(3123,1664,602,316),KNOB=(2998,1606,90),SWITCH=(3286,1606),
    TIMER=(2590,1970,94),DABBA=(2900,1970,100),COVER=(3214,1970,90),LAMP=(112,96),JAR=(520,548,108),THYME=(342,592,50),BOOK=(92,462,200,178,7),BOWLS=[(94,640+i*113,58) for i in range(5)],BOARD=(446,1040,404,410,-2),CLOTH=(484,1580,350,222,4),HAT=(330,1954),BELL=(2070,2006,60),LID=(2256,2006,60))
K=.74; IN=dict(hob=("HOB","STRIP","POT","SAUCE","PAN","TAP"),plate=("PLATE","KNOB","SWITCH"),timer=("TIMER",),dabba=("DABBA",),cover=("COVER",),lamp=("LAMP",),jar=("JAR",),thyme=("THYME",),book=("BOOK",),bowls=("BOWLS",),board=("BOARD",),cloth=("CLOTH",),hat=("HAT",),bell=("BELL",),lid=("LID",))
CARD=(1440,1100)   # the menu card, open
def places(shape):
    P={}; tall=shape=="tall"; wide=shape=="wide"; W=4536 if wide else 3456; H=2234 if tall else 1944; v=lambda a,b:a if tall else b   # v: tall or not
    L=383 if wide else 0; R=743 if wide else 0; pl,pr=505+L,2905+R; pt,pb=v(112,84),v(1806,1536)     # the paper
    P["PW"],P["PH"],P["K"]=W,H,K
    P["PAPER"]=(pl,pt,pr,pb); P["ROLL_R"]=48
    P["TEXT"]=(pl+140,pt+112,pr-140,pb-262); P["SLIP"]=(pl+106,pb-240,pr-106,pb-136); P["FOOT"]=(pl+140,pb-108,pr-140,pb-54)
    # below the paper: the pad with waiting messages under its upper edge, and beside it two counter bells, allow and deny
    y=v(1906,1628); x1=2470+R; P["PAD"]=(pl+22,y,x1,y+286); P["PADTEXT"]=(pl+142,y+18,x1-40,y+216); P["WAIT"]=[(pl+440,y-37,620,-.8),(pl+1120,y-34,600,1.0)]
    # what each group is measured from in OLD, how much smaller it is, and where that spot lies now
    by=y+112; G={"bell":((2070,2006),.94,(2606+R,by)),"lid":((2256,2006),.94,(2764+R,by)),
        "hob":((3123,150),K,(3196+R,v(104,54))),"plate":((3123,1652),K,(3196+R,v(1270,1212))),"timer":((2590,1970),K,(3080+R,v(1520,1438))),"dabba":((2900,1970),K,(3316+R,v(1520,1438))),"cover":((3214,1970),K,(3196+R,v(1806,1694))),
        "lamp":((112,96),K,(84+L,v(70,48))),"jar":((520,548),K,(372+L,v(452,396))),"thyme":((342,592),K,(240+L,v(548,488))),"book":((92,462),.85,(98+L,v(384,330))),"bowls":((94,640),K,(82+L,v(604,524))),"board":((446,1040),K,(330+L,v(936,818))),"cloth":((484,1580),K,(330+L,v(1452,1262))),"hat":((330,1954),K,(268+L,v(1880,1626)))}
    P["GROUP"]=G; at=lambda g,q:(round(G[g][2][0]+(q[0]-G[g][0][0])*G[g][1],1),round(G[g][2][1]+(q[1]-G[g][0][1])*G[g][1],1))
    for g,names in IN.items():
        k=G[g][1]
        for n in names:
            q=OLD[n]
            if n=="HOB": P[n]=at(g,q[:2])+at(g,q[2:])
            elif n=="STRIP": P[n]=q*k
            elif isinstance(q,list): P[n]=[at(g,e)+(round(e[2]*k,1),) for e in q]
            elif n in("PLATE","BOARD","CLOTH","BOOK"): P[n]=at(g,q)+(round(q[2]*k,1),round(q[3]*k,1))+tuple(q[4:])
            else: P[n]=at(g,q)+tuple(round(e*k,1) for e in q[2:])
    # what changes: these places are cut out of the second picture, where everything cooks (sheet.py)
    B={}; ring=lambda n,x,y,r,l,u,rr,d:B.__setitem__(n,[round(q) for q in(x-r-l*K,y-r-u*K,x+r+rr*K,y+r+d*K)]); c=lambda n,x,y,*d:B.__setitem__(n,[round(q) for q in(x-d[0]*K,y-d[1]*K,x+d[2]*K,y+d[3]*K)])
    for i,(x,y_,r) in enumerate(P["SAUCE"]): ring("sauce%d"%i,x,y_,r,64 if i==0 else 40,118,40 if i==0 else 64,46)
    ring("fire",*P["POT"],64,20,64,20); ring("pan",*P["PAN"],64,40,110,30); [ring("bowl%d"%i,*b,14,34,14,6) for i,b in enumerate(P["BOWLS"])]; ring("dabba",*P["DABBA"],10,28,10,4); ring("tap",*P["TAP"],18,36,32,12)
    c("switch",*P["SWITCH"],52,96,62,58); [B.__setitem__("wait%d"%i,[x-w//2-16,y_-66,x+w//2+18,y_+38]) for i,(x,y_,w,t) in enumerate(P["WAIT"])]; x,y_,w,h=P["BOARD"][:4]; P["BOARDBOX"]=tuple(round(n) for n in(x-w/2-22,y_-h/2-64,x+w/2+18,y_+h/2+24)); P["PARTS"]=B
    x,y_,r=P["POT"]; q=r/204; P["POTBOX"]=tuple(round(n) for n in(x-166*q,y_-420*q,x+280*q,y_-34*q)); x,y_,r=P["KNOB"]; P["KNOBBOX"]=tuple(round(n) for n in(x-r-22*K,y_-r-48*K,x+r+22*K,y_+r-2*K))
    x,y_=(P["PAPER"][0]+P["PAPER"][2])/2,(P["PAPER"][1]+P["PAPER"][3])/2; P["CARDBOX"]=tuple(round(n) for n in(x-CARD[0]/2-24,y_-CARD[1]/2-96,x+CARD[0]/2+24,y_+CARD[1]/2+24))
    return P
SHAPE=os.environ.get("SHAPE","tall"); NOW=places(SHAPE); globals().update({**NOW,**OLD,"K":K}); EYE_Z=9.0   # the parts are built from OLD; NOW: where they are in the end
def eye(P): import math; return (P["PW"]/2,P["PH"]/2+EYE_Z*math.tan(math.radians(LEAN))*math.cos(math.radians(LEAN))*PPU,EYE_Z)
if __name__=="__main__":
    import json
    k={n:{**places(n),"EYE":eye(places(n))} for n in("tall","mid","wide")}; H=os.path.dirname(os.path.abspath(__file__)); p=os.path.join(H,"../../src/themes/kitchen-top/places.js")
    for n in k:  # plates and tags that carry words: things.py and hob.py print where they came to lie (labels.json)
        del k[n]["GROUP"]; f=os.path.join(H,"labels-%s.json"%n)
        if os.path.exists(f): k[n]["LABELS"]=json.load(open(f))
    open(p,"w").write("// Written by art/kitchen-top/places.py: change it there. Points of the picture without its margin.\nexport const MARGIN = ["+f"{BX}, {BY}"+"];\nexport const SHAPES = "+json.dumps(k)+";\n// Where things lie on the sheets of what changes (sheet.py), in pixels.\nexport const SHEETS = "+json.dumps(json.load(open(sh)) if os.path.exists(sh:=os.path.join(H,"sheets.json")) else {})+";\n")
