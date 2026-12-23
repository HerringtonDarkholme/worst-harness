# Loose parts from their grey sheets: alpha, rectangles, WebP. Clouds from black.
import im, numpy as np, json, subprocess as sp, sys
g=im.gauss; D='/Users/hd/code/repl-agent/agent-skin/src/themes/tree/plates/'
src=open('matte.py').read(); exec("def big"+src.split("def big")[1].split("C=im.load(P)")[0]); exec("def flood"+src.split("def flood")[1].split("grey_bg=")[0])
def cut(f):
    C=im.load(f+'/concept.png'); h,w=C.shape[:2]; edge=np.concatenate([C[:6].reshape(-1,3),C[-6:].reshape(-1,3),C[:,:6].reshape(-1,3),C[:,-6:].reshape(-1,3)]); bg=np.median(edge,0); d=np.linalg.norm(C-bg,axis=2); open_=g(d,.7)<.055
    out=flood(open_,[(2,2),(2,w-3),(h-3,2),(h-3,w-3)]); holes=(g(d,2)<.03); solid=1-(out|holes).astype(np.float32); core=small(solid,2); F,_=fill(C,core,(1.5,4,10)); v=F-bg; a=np.clip(((C-bg)*v).sum(2)/np.maximum((v*v).sum(2),.004),0,1); a=np.where(core>.5,1,np.where(big(solid,1)>.5,np.clip((a-.08)/.8,0,1),0)); t=(core>.5)[...,None]; col=np.where(t,C,F); return np.dstack([col,a]).astype(np.float32)
def parts(A,minpx=900,join=5):
    m=big((A[...,3]>.3).astype(np.float32),join)[::4,::4]>.5; left=m.copy(); r=[]
    while left.any():
        y,x=np.argwhere(left)[0]; p=flood(left,[(y,x)]); left&=~p; ys,xs=np.where(p); 
        if p.sum()*16>minpx: r.append([max(0,int(xs.min()*4)-2),max(0,int(ys.min()*4)-2),int((xs.max()-xs.min()+1)*4)+4,int((ys.max()-ys.min()+1)*4)+4])
    return r
def write(n,A,q=86): im.save(n+'.png',A); sp.run(['cwebp','-quiet','-m','6','-q',str(q),'-alpha_q','95','-exact',n+'.png','-o',D+n+'.webp'],check=True)
def rows(r,n): r=sorted(r,key=lambda z:z[1]+z[3]/2); return [z for i in range(0,len(r),n) for z in sorted(r[i:i+n],key=lambda z:z[0])]
J={}
def sheet(n,A,r,joint): 
    J[n]=[]
    for x,y,w,h in r:
        a=A[y:y+h,x:x+w,3]; 
        if joint=='top': k=np.where(a[:8].max(0)>.4)[0]; j=[int(k.mean()) if len(k) else w//2,2]
        elif joint=='bottom': k=np.where(a[-8:].max(0)>.4)[0]; j=[int(k.mean()) if len(k) else w//2,h-2]
        elif joint=='side': L=x<A.shape[1]/2-90 and x<200; c=a[:,:8] if L else a[:,-8:]; k=np.where(c.max(1)>.4)[0]; j=[2 if L else w-2,int(k.mean()) if len(k) else h//2]
        else: j=[w//2,h//2]
        J[n].append({'rect':[x,y,w,h],'joint':j})
    print(n,A.shape[1],A.shape[0],len(r),'parts'); write(n,A)
def leaves(n,A,r):  # four leaves of 256 x 512, stalk at the top centre
    o=np.zeros((512,1024,4),np.float32); 
    for i,(x,y,w,h) in enumerate(r[:4]):
        p=A[y:y+h,x:x+w]; s=min(500/h,248/w); W,H=int(w*s),int(h*s); q=im.grow(np.dstack([p[...,:3],p[...,3]]),(H,W)); k=np.where(p[:6,:,3].max(0)>.4)[0]; j=(k.mean() if len(k) else w/2)*s; x0=int(np.clip(128-j,2,254-W)); y0=4; o[y0:y0+H,i*256+x0:i*256+x0+W]=q
    c,_=fill(o[...,:3],(o[...,3]>.6).astype(np.float32),(2,8,30)); o[...,:3]=np.where(o[...,3:]>.6,o[...,:3],c); write(n,o); print(n)
T=cut('c-twigs'); r=rows(parts(T),4); sheet('twigs',T,r,'top'); Ta=cut('c-twigs-au'); sheet('twigs-autumn',Ta,rows(parts(Ta),4),'top')
S=cut('c-twigs2'); sheet('twigs-side',S,rows(parts(S),2),'side')
for z,q in (('au','autumn'),('sp','spring')):
    A=cut('c-twigs2-'+z); sheet('twigs-side-'+q,A,rows(parts(A),2),'side'); A=cut('c-groups-'+z); sheet('groups-'+q,A,rows(parts(A),4),'bottom')
G=cut('c-groups'); sheet('groups',G,rows(parts(G),4),'bottom'); Fe=cut('c-ferns'); sheet('ferns',Fe,rows(parts(Fe),6),'bottom')
L=cut('c-leaves'); r=rows(parts(L),6); leaves('leaves-back',L,r[6:]); A=cut('c-leaves-au'); r=rows(parts(A),6); leaves('leaves-autumn',A,[r[0],r[1],r[3],r[4]]); leaves('leaves-back-autumn',A,r[6:])
P=cut('c-spring'); r=rows(parts(P),6); leaves('leaves-spring',P,r[:4]); y0=404; tw=P[y0:]; sheet('twigs-spring',tw,rows(parts(tw),4),'top')
C=im.load('c-clouds/concept.png'); l=C.max(2); a=np.clip((1-np.exp(-5.2*np.maximum(l-.012,0)))*1.03,0,1); hue=g(C,3)/np.maximum(g(l,3),.02)[...,None]; hue=.45*hue+.55; q=np.clip(l/.85,0,1); bright=.80+.20*q*q*(3-2*q); c=np.clip(hue*bright[...,None],0,1); K=np.dstack([c,a]).astype(np.float32); sheet('clouds-2',K,rows(parts(np.where(K>.12,K,0),3000,14),2),'centre')
json.dump(J,open(D+'parts.json','w'))
