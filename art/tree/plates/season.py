# The 4K plate of a season: its own close-ups for leaves (and snow), bark detail of summer where the picture is the same. ./py season.py autumn au-1 au-2
import im, numpy as np, sys
name,tiles=sys.argv[1],sys.argv[2:]; W,H=3840,2160; K=W/1672; g=im.gauss
base=im.load(name+'/concept.png',(W,H)); L=im.lum(base); sm=im.load('clean/concept.png',(W,H)); S=im.load('sharp.png')
# detail of summer, only where both pictures have the same structure
u,v=im.flow(im.lum(im.load(name+'/concept.png',(1672,941))),im.lum(im.load('clean/concept.png'))) if name!='winter' else (np.zeros((941,1672),np.float32),)*2
u=im.grow(np.clip(u,-3,3),(H,W))*K; v=im.grow(np.clip(v,-3,3),(H,W))*K; X,Y=np.meshgrid(np.arange(W),np.arange(H)); det=im.sample(S-sm,X+u,Y+v); q=im.sample(im.lum(sm),X+u,Y+v)
a=L-g(L,14); b=q-g(q,14); c=g(a*b,14)/np.sqrt(g(a*a,14)*g(b*b,14)+1e-7); same=np.clip((c-(.75 if name=='winter' else .55))*5,0,1)[...,None]
gain=np.clip(g(L,14)/np.maximum(g(q,14),.02),.5,1.6)[...,None]; out=np.clip(base+det*same*gain,0,1); print(name,'bark detail of summer on %.0f%%'%(same[1700:].mean()*100))
A=np.zeros((H,W,3),np.float32); B=np.zeros((H,W,1),np.float32); M=np.zeros((H,W,1),np.float32)
for n in tiles:
    x,y=[round(int(z)*K) for z in open(f'{n}/pos').read().split()]; w,h=1672,round(410*H/941); t=im.load(f'{n}/concept.png',(w,h)); w=min(w,W-x); h=min(h,H-y); t=t[:h,:w]; b=base[y:y+h,x:x+w]
    u,v=im.flow(L[y:y+h,x:x+w],im.lum(t),levels=5,win=13,smooth=10); XX,YY=np.meshgrid(np.arange(w),np.arange(h)); r=im.sample(t,XX+u,YY+v); d=np.hypot(u,v); print(n,'shift median %.1f, 98%% %.1f'%(np.median(d),np.percentile(d,98)))
    r=np.clip(r+g(b-r,14),0,1); ex=np.minimum(np.arange(w),np.arange(w)[::-1])/150; ey=np.minimum(np.arange(h),np.arange(h)[::-1])/150
    if x==0: ex=np.maximum(ex,(np.arange(w)<w/2)*1.)
    if x+w>=W-3: ex=np.maximum(ex,(np.arange(w)>w/2)*1.)
    if y+h>=H-3: ey=np.maximum(ey,(np.arange(h)>h/2)*1.)
    if y==0: ey=np.maximum(ey,(np.arange(h)<h/2)*1.)
    s=lambda z:(lambda c:c*c*(3-2*c))(np.clip(z,0,1)); m=((s(ey)[:,None]*s(ex)[None]).astype(np.float32)**3)[...,None]
    A[y:y+h,x:x+w]+=r*m; B[y:y+h,x:x+w]+=m; M[y:y+h,x:x+w]=np.maximum(M[y:y+h,x:x+w],m)
M=np.clip(M*8,0,1); im.save(name+'-sharp.png',out*(1-M)+A/np.maximum(B,1e-5)*M)
