# The broken limb in four seasons: outline from limb/summer-source.webp (clean cut), bark detail from limb/summer.png (first cut, with pale rim), one calm light face for all, then the season's colours. ./py limb.py [output folder/]
import im, numpy as np, subprocess as sp, sys
O=sys.argv[1] if len(sys.argv)>1 else 'limb/out/'; g=im.gauss
src=open('matte.py').read(); exec("def big"+src.split("def big")[1].split("C=im.load(P)")[0])
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); W3=np.array([.2126,.7152,.0722],np.float32); unl=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055); lumi=lambda c:lin(c)@W3
S1=im.load('limb/summer.png',alpha=True); S4=im.load('limb/summer-source.webp',alpha=True); H,W=S4.shape[:2]; S0,al=S4[...,:3],S4[...,3].copy(); X,Y=np.meshgrid(np.arange(W),np.arange(H)); yy,xx=Y/H,X/W; v=S1[...,:3]*S1[...,3:]+.502*(1-S1[...,3:]); twig=(X>1108)&(Y<300)
def clean(q,core): F,_=fill(q,core.astype(np.float32),(1.5,4,10,28)); return np.where(core[...,None],q,F)
def skyish(q): return big(((q.max(2)-q.min(2)<.16)&(im.lum(q)>.62)&(Y<1000)).astype(np.float32),2)>.5   # light of the sky left at the edge
solid=small((al>.97).astype(np.float32),2)>.5; near=1-small((al>.97).astype(np.float32),14)>.5
t=g((near&~skyish(S1[...,:3])&(small((S1[...,3]>.97).astype(np.float32),2)>.5)&(Y<420)&~twig).astype(np.float32),1)[...,None]; S=S0*(1-t)+S1[...,:3]*t; S=np.where(al[...,None]>.97,S,S0)
# the face: light and calm where words stand
R=(xx>.093)&(xx<.722)&(yy>.315)&(yy<.858)
pale=((g(im.lum(S),3)>.62)&(al>.99)&(yy>.24)&(yy<.93)&(xx>.05)&(xx<.8)).astype(np.float32); face=small(big(pale,9),9); face=np.clip((g(small(face,6),6)-.15)*1.5,0,1); face=g(face,3)
s=lin(S); m=face[...,None]+1e-4; low=g(s*m,30)/g(m,30); keep=.45; mean=low[R&(face>.9)].mean(0); q=mean+(low-mean)*.45+(s-low)*keep
for _ in range(4): q=q*(.62/(q@W3)[R&(face>.98)].mean())
f=face[...,None]; S=np.where(f>0,unl(np.clip(s*(1-f)+q*f,0,1)),S).astype(np.float32); im.save('limb/face.png',face)
def report(name,c,a):
    L=lumi(c); inn=R&(face>.98); print('%-7s where words stand: mean %.3f, min %.3f, 0.1%% %.3f, 1%% %.3f, spread %.4f; whole box mean %.3f, below .5 %.2f%%'%(name,L[inn].mean(),L[inn].min(),*np.percentile(L[inn],[.1,1]),L[inn].std(),L[R].mean(),(L[R]<.5).mean()*100))
def write(name,c,a):
    n='limb' if name=='summer' else 'limb-'+name; im.save('limb/'+n+'.png',np.dstack([c,a]).astype(np.float32)); sp.run(['cwebp','-quiet','-m','6','-q','90','-sharp_yuv','-alpha_q','100','-exact','limb/'+n+'.png','-o',O+n+'.webp'],check=True)
    p=im.load(O+n+'.webp',alpha=True); report(name,p[...,:3],p[...,3]); return p
P0=lumi(S0); print('before  mean %.3f 1%% %.3f spread %.4f; calm face covers %.2f%% of the box'%(P0[R].mean(),np.percentile(P0[R],1),P0[R].std(),(face[R]>.98).mean()*100))
def footed(name,c):  # the foot runs into the plate of the season (c-NAME.png = back, branches and wood laid together)
    P=im.load(f'c-{name}.png',(2508,1411))[:H,:W]; yb=H-1-np.argmax(al[::-1]>.5,axis=0); foot=np.maximum(np.clip((Y-(yb[None]-46))/40,0,1),np.clip((X-1180)/120,0,1)*(Y>1000)); foot=g(foot.astype(np.float32),3)[...,None]*(Y>1118*(X<1000))[...,None]*(1-f); return c*(1-foot)+P*foot
out={'summer':write('summer',footed('summer',S),al)}
for n,name,mix in (('sp','spring',.25),('au','autumn',.25),('wi','winter',0)):
    G=im.load(f'limb-{n}/concept.png',(1354,1354))[:H]; u,w=im.flow(im.lum(v),im.lum(G),win=13,smooth=10); u,w=[np.clip(z,-5,5) for z in (u,w)]; q=im.sample(G,X+u,Y+w); a=al.copy(); core=solid&~(near&skyish(q)) if n!='wi' else solid
    if n=='wi':  # bare twig: its own outline
        gr=np.median(G[:100].reshape(-1,3),0); t=np.clip((np.linalg.norm(G-gr,axis=2)-.06)/.2,0,1); ramp=np.maximum(np.clip((X-1135)/12,0,1)*np.clip((330-Y)/12,0,1),(X>1108)&(Y<286)); a=a*(1-ramp)+t*ramp; q=q*(1-ramp[...,None])+G*ramp[...,None]; core=np.where(ramp>.5,a>.9,solid)
    m=np.where(twig,0,mix)[...,None]; c=clean(q*(1-m)+S*m,core); c=c*(1-f)+S*f
    out[name]=write(name,footed(name,c),a)
s=out['summer']; off=~((X>1100)&(Y<335))
for k in ('spring','autumn','winter'):
    d=np.abs(lumi(out[k][...,:3])-lumi(s[...,:3]))[R&(face>.98)]; print(k,'against summer: outline differs in %d px outside the twig; face luminance differs by %.4f at most, %.4f on average'%(((np.abs(out[k][...,3]-s[...,3])>.004)&off).sum(),d.max(),d.mean()))
