import re,subprocess as sp,concurrent.futures as cf
S={ # script, one tube per letter: width, path (baseline 0, x-height 46)
'E':(64,'M58,-90 C50,-108 14,-108 14,-82 C14,-62 34,-58 44,-60 C20,-60 4,-46 4,-24 C4,4 44,6 64,-10'),
'P':(58,'M24,-96 L16,2 M0,-76 C4,-110 68,-116 68,-80 C68,-50 36,-44 20,-50'),
'R':(76,'M24,-96 L16,2 M0,-76 C4,-110 66,-116 66,-82 C66,-56 40,-50 22,-52 C44,-50 44,0 62,-2 C70,-2 74,-6 76,-10'),
'x':(50,'M0,-10 C6,-30 14,-52 22,-42 C28,-30 28,-10 34,-3 C40,2 46,-4 50,-10 M46,-46 C36,-42 16,-8 4,0'),
'p':(54,'M0,-10 C4,-14 8,-30 12,-48 L8,40 M11,-26 C16,-52 42,-52 42,-24 C42,2 16,4 10,-12 M38,-6 C44,-3 50,-5 54,-10'),
'l':(32,'M0,-10 C14,-22 30,-74 27,-98 C25,-110 12,-106 11,-86 L10,-20 C10,-2 22,-1 32,-10'),
'o':(52,'M0,-10 C3,-13 4,-18 4,-24 C4,-54 42,-54 42,-24 C42,6 4,6 4,-24 M40,-12 C44,-7 48,-7 52,-10'),
'r':(44,'M0,-10 C8,-20 10,-40 13,-52 C15,-42 26,-45 33,-43 C28,-30 25,-14 29,-6 C33,2 40,-4 44,-10'),
'e':(38,'M0,-10 C14,-14 30,-26 29,-38 C27,-52 8,-50 8,-25 C8,-1 25,2 38,-10'),
'a':(52,'M0,-10 C3,-13 4,-18 4,-24 M35,-38 C28,-54 4,-50 4,-24 C4,4 28,2 34,-22 L37,-47 L35,-14 C35,0 46,-2 52,-10'),
'n':(52,'M0,-10 C4,-14 9,-30 12,-47 L9,0 M10,-20 C16,-46 39,-56 38,-32 L36,-14 C36,0 46,-2 52,-10'),
'v':(48,'M0,-10 C4,-30 8,-50 14,-44 C19,-38 17,-1 25,-1 C36,-1 46,-30 41,-47'),
'i':(28,'M0,-10 C6,-16 10,-30 13,-47 L11,-14 C11,0 21,-2 28,-10 M16,-68 L16,-66'),
'w':(68,'M0,-10 C4,-30 8,-50 14,-44 C18,-36 12,0 25,0 C36,0 38,-24 39,-45 C37,-20 39,0 49,0 C62,0 66,-30 61,-47')}
C={ # capitals for tubes, height 80
'E':(46,'M46,-80 L4,-80 L4,0 L46,0 M4,-41 L40,-41'),'X':(56,'M4,-80 L52,0 M52,-80 L4,0'),
'P':(50,'M4,0 L4,-80 L32,-80 C54,-80 54,-36 32,-36 L4,-36'),'L':(44,'M4,-80 L4,0 L42,0'),
'O':(60,'M20,-80 L38,-80 C50,-80 56,-72 56,-62 L56,-18 C56,-6 50,0 38,0 L20,0 C10,0 4,-6 4,-18 L4,-62 C4,-72 10,-80 20,-80 Z'),
'R':(54,'M4,0 L4,-80 L32,-80 C54,-80 54,-38 32,-38 L4,-38 M28,-38 L50,0'),
'A':(60,'M4,0 L4,-54 C4,-90 56,-90 56,-54 L56,0 M4,-32 L56,-32'),'N':(58,'M4,0 L4,-80 L52,0 L52,-80'),
'V':(56,'M4,-80 L28,0 L52,-80'),'I':(12,'M6,-80 L6,0'),'W':(78,'M4,-80 L20,0 L39,-56 L58,0 L74,-80')}
def move(p,dx,sk):
    def f(m):
        x,y=float(m[1]),float(m[2]); return f'{x+dx-y*sk:.1f},{y:.1f}'
    return re.sub(r'(-?[\d.]+),(-?[\d.]+)',f,p)
def word(t,A,gap,sk):
    x=0; out=[]
    for c in t: w,p=A[c]; out.append(move(p,x,sk)); x+=w+gap
    return x-gap,' '.join(out)
W,H=560,230
def run(a): sp.run(['magick']+a,check=True)
def neon(name,text,col,style):
    if style==1: w,p=word(text,S,0,.2); y=136; k=min(.98,400/w); sw=6
    else: w,p=word(text.upper(),C,16 if style==2 else 13,.16 if style==2 else 0); y=148; k=min(1.0,420/w); sw=6
    x=(W-w*k)/2-(6 if style==1 else 4)
    T=f"translate {x:.1f},{y} scale {k:.3f},{k:.3f}"; 
    if style==1: p+=f' M{w*.98:.0f},30 C{w*.7:.0f},16 {w*.34:.0f},20 {-6:.0f},36'
    extra=''
    if style==3: extra=f"M70,46 L{W-46},46 C{W-32},46 {W-26},54 {W-26},66 L{W-26},150 C{W-26},164 {W-34},172 {W-48},172 L48,172 C34,172 26,164 26,150 L26,66 C26,54 34,46 48,46"
    base=['-size',f'{W}x{H}','xc:black','-fill','none','-stroke','white','-draw']
    def d(sw): return f"stroke-linecap round stroke-linejoin round push graphic-context stroke-width {sw/k:.2f} {T} path '{p}' pop graphic-context"+(f" stroke-width {sw*.62:.2f} path '{extra}'" if extra else '')
    n=f'{name}{style}'
    if style==2:
        run(base+[d(14)]+['-draw',d(14),'-stroke','black','-draw',d(6.4),'-type','TrueColor',f'PNG24:{n}-t.png'])
        run([f'{n}-t.png','-morphology','Erode','Disk:1.0','-blur','0x.5','-type','TrueColor',f'PNG24:{n}-c.png'])
    else:
        run(base+[d(sw+1.5),'-type','TrueColor',f'PNG24:{n}-t.png']); run(base+[d(2.6),'-blur','0x.7','-type','TrueColor',f'PNG24:{n}-c.png'])
    C2=lambda src,amt,bl:['(',f'{n}-{src}.png','-blur',f'0x{bl}','-evaluate','multiply',str(amt),'(','-size',f'{W}x{H}',f'xc:{col}',')','-compose','multiply','-composite',')','-compose','plus','-composite']
    run([f'plate.png']+['(',f'{n}-t.png','-roll','+3+5','-blur','0x2','-negate',')','-compose','multiply','-composite']+C2('t',2.2,34)+C2('t',1.1,11)+C2('t',.8,3)+C2('t',1.0,.6)+['(',f'{n}-c.png','-evaluate','multiply','.92',')','-compose','screen','-composite','-type','TrueColor',f'PNG24:{n}.png'])
run(['-size',f'{W}x{H}',"gradient:#1b1c22-#0b0b0f",'-type','TrueColor','PNG24:g.png'])
run(['g.png','-fill','#0a0a0e','-stroke','#2b2c34','-strokewidth','2','-draw',f'roundrectangle 10,16 {W-10},{H-22} 14,14','-fill','#3a3b42','-stroke','none','-draw',f'circle 24,30 27,30 circle {W-24},30 {W-21},30 circle 24,{H-36} 27,{H-36} circle {W-24},{H-36} {W-21},{H-36}','-type','TrueColor','PNG24:plate.png'])
jobs=[(a,b,c,s) for s in(1,2,3) for a,b,c in(('e','Explore','#22f0d0'),('p','Plan','#ffb020'),('r','Review','#ff3fa4'))]
with cf.ThreadPoolExecutor(4) as ex: list(ex.map(lambda j:neon(*j),jobs))
for s in(1,2,3): run([f'e{s}.png',f'p{s}.png',f'r{s}.png','+append',f'row{s}.png'])
run(['row1.png','row2.png','row3.png','-append','sheet.png'])
