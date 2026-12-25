import sys, im, numpy as np
a=im.lum(im.load('clean/concept.png'))
for f in sys.argv[1:]:
    b=im.load(f,(1672,941)); u,v=im.flow(a,im.lum(b)); tex=im.gauss((a-im.gauss(a,3))**2,6)>2e-4
    for n,(x0,x1,y0,y1) in {'left bough':(0,900,770,941),'knot':(980,1250,730,900),'trunk':(1350,1672,300,900),'branches':(700,1340,150,690),'top':(1250,1672,0,300)}.items():
        m=tex[y0:y1,x0:x1]; U=u[y0:y1,x0:x1][m]; V=v[y0:y1,x0:x1][m]; print(f,n,'u %.1f v %.1f  spread %.1f %.1f max %.1f'%(np.median(U),np.median(V),U.std(),V.std(),np.percentile(np.hypot(U,V),98)))
