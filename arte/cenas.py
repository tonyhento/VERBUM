from base import *
import sys
rng=np.random.default_rng
def pessoa(img,x,y,e,roupa,sombra,manto=None,s=1,fx=1,passo=1,pele='#7A4E35',cabelo='#2E211B',cajado=False):
    """Figura andando, de lado, pés em (x,y), altura ~ 230*e"""
    corpo=[(-26,-176),(0,-190),(24,-176),(34,-120),(40,-50),(48*passo,-14),(8,-8),(-30*passo,-14),(-38,-60),(-34,-120)]
    perna=[[(-22,-18),(-8,-18),(-12,0),(-30,0)],[(26,-18),(40,-18),(50,0),(30,0)]]
    if cajado: img=forma(img,tr([(66,-214),(71,-214),(62,2),(57,2)],x,y,e,fx),'#4A3222',s+30,.7,3,rug=1)
    img=forma(img,[tr(p,x,y,e,fx) for p in perna],pele,s+1,.8,3,rug=1)
    img=forma(img,curva(tr(corpo,x,y,e,fx)),roupa,s+2,.9,7,1.4,rug=1.6)
    img=forma(img,curva(tr([(-26,-172),(-6,-170),(-10,-100),(-6,-14),(-32,-16),(-38,-70)],x,y,e,fx)),sombra,s+3,2.2,5,1.4,alfa=.75)
    if manto: img=forma(img,curva(tr([(-24,-182),(10,-188),(30,-160),(12,-120),(-14,-60),(-40,-44),(-38,-120)],x,y,e,fx)),manto,s+4,1.2,7,1.2)
    img=forma(img,curva(tr([(14,-160),(30,-150),(46,-112),(60,-104),(54,-94),(34,-98),(14,-130)],x,y,e,fx)),roupa,s+5,1,5,.4)
    img=forma(img,curva(tr([(-14,-206),(-8,-226),(10,-230),(20,-214),(17,-196),(2,-188),(-10,-192)],x,y,e,fx)),pele,s+6,.8,3,rug=1)
    return forma(img,curva(tr([(-19,-186),(-20,-216),(-6,-236),(13,-234),(19,-222),(6,-218),(0,-204),(-3,-184)],x,y,e,fx)),cabelo,s+7,.8,4,rug=1)
def inicio():
    img=pincel(grad(['#C9D8CF','#EADFC4','#F6D9A6','#F3BC7C'],Y/760),1,5)
    r=np.hypot(X-600,Y-560);img=mist(img,hx('#FFF1CF'),np.exp(-(r/300)**2)*.85);img=mist(img,hx('#FFF8E4'),np.clip((108-r)/3,0,1))
    cs=[('#C5C9A9','#B2BD9C','#D9C79A'),('#98AE8E','#86A084','#CFC38F'),('#6C9076','#577E67','#BDBB7F'),('#3F7058','#2C5B47','#9FB070'),('#22503E','#123B2D','#7E9A58')]
    for i,(b,(a,c,l)) in enumerate(zip((600,680,770,880,1010),cs)):
        amps=[(34+i*8,1500-i*90),(16+i*3,620)]
        img=morro(img,linha(20+i,b,amps,1.4+i*.5),[a,c,c],30+i*9,380,-.12+i*.07,6+i,l,18+i*6)
        if i<4: img=mist(img,hx('#F1E3C2'),np.exp(-((Y-b-120-i*14)/46)**2)*(.34-.06*i)*(1+.4*ruido(70+i,160,20)))
    e,d=[],[]
    for t in np.linspace(0,1,60):
        y=1330-t*560;c=600+(150*np.sin(t*6.6+.5))*(1-t)**.75;l=(120*(1-t)**1.7+5);e.append((c-l,y));d.append((c+l,y))
    return forma(img,e+d[::-1],grad(['#FBE3AE','#E7C68E','#B99A66'],(Y-760)/560),80,1.6,8,.1,3)
def manha():
    img=pincel(grad(['#DCE8DE','#EEF0DC','#F7E9C4'],Y/760),101,5);r=np.hypot(X-930,Y-250);img=mist(img,hx('#FFF6D8'),np.exp(-(r/420)**2)*.9)
    for i,(b,c) in enumerate([(700,('#BCCDB0','#A8BE9F','#E9E2B4')),(770,('#8FAE8B','#7A9C7C','#DAD79B')),(870,('#5F8F62','#3C6F4E','#C9CF82'))]):
        img=morro(img,linha(110+i,b,[(26,1300),(12,520)],1.6+i*.4),[c[0],c[1],c[1]],120+i*9,360,.05*i,6+i,c[2],22)
    img=forma(img,curva([(420,905),(700,880),(1080,960),(900,1010),(560,985)]),'#2F5D43',150,16,5,alfa=.55)
    tronco=curva([(560,905),(588,820),(578,730),(540,640),(566,632),(604,700),(612,620),(640,622),(634,712),(690,640),(712,652),(656,746),(650,830),(690,905),(640,896),(622,912),(600,898)])
    img=forma(img,tronco,grad(['#6B5138','#8A6A48','#5A4330'],(X-540)/180),151,1.1,12,1.5,3)
    g=rng(5);C=[(600,430,250,150),(450,520,150,100),(760,510,170,110),(600,560,230,80)];P=[]
    for cx,cy,a,b in C:
        for _ in range(int(a*b/52)):
            t,q=g.uniform(0,6.28),g.uniform(0,1)**.5;P.append((cx+a*q*np.cos(t),cy+b*q*np.sin(t)))
    img=bolas(img,P,['#2C5A42','#356A4B','#24503B'],6,16,34);P2=[(x+14,y-20) for x,y in P if g.uniform()<.6];img=bolas(img,P2,['#5C8C5A','#749F62','#4B7D54'],7,11,24)
    P3=[(x+34,y-34) for x,y in P if x>520 and y<560 and g.uniform()<.3];img=bolas(img,P3,['#B9C97A','#D7DB95','#9DB869'],8,8,16)
    # quem lê, sentado à sombra
    x,y,e=780,935,1.05
    img=forma(img,curva(tr([(-40,-108),(-8,-120),(18,-100),(24,-60),(70,-52),(98,-10),(84,4),(20,2),(-44,4),(-54,-40)],x,y,e)),'#F1E6CF',160,1,7,1.2)
    img=forma(img,curva(tr([(-42,-106),(-18,-112),(-14,-50),(10,-20),(6,2),(-44,4),(-54,-40)],x,y,e)),'#C9B48F',161,3,6,1.2,alfa=.8)
    img=forma(img,curva(tr([(-22,-122),(-26,-148),(-6,-164),(14,-152),(14,-130),(0,-118)],x,y,e)),'#8A5A3D',162,.8,3)
    img=forma(img,curva(tr([(-30,-120),(-34,-152),(-10,-172),(12,-164),(14,-152),(-4,-148),(-12,-124)],x,y,e)),'#33251E',163,.8,4)
    img=forma(img,curva(tr([(-6,-96),(20,-84),(46,-72),(42,-62),(14,-70),(-12,-78)],x,y,e)),'#F1E6CF',164,.9,5)
    img=forma(img,tr([(34,-84),(62,-72),(92,-90),(94,-82),(62,-60),(32,-74)],x,y,e),'#133F31',165,.6,3,rug=.6)
    img=forma(img,tr([(37,-86),(62,-75),(90,-92),(90,-87),(62,-68),(37,-79)],x,y,e),'#FFFDF4',166,.5,2,rug=.5)
    q=[(g.uniform(-OX,W-OX),g.uniform(960,1310)) for _ in range(420)];return bolas(img,q,['#EDE7B8','#F8F4DF','#A9BF72','#E9D58A'],9,3,8,1.3)
def ovelha(img,x,y,e,s,fx=1,pasta=True):
    img=forma(img,[tr(p,x,y,e,fx) for p in([(-40,-30),(-30,-30),(-31,2),(-38,2)],[(-16,-30),(-7,-30),(-9,4),(-16,4)],[(20,-30),(29,-30),(27,2),(20,2)],[(38,-30),(47,-30),(47,4),(40,4)])],'#4A3B31',s,.7,3,rug=.8)
    img=forma(img,curva(tr([(-58,-52),(-48,-82),(-20,-94),(14,-94),(44,-84),(58,-58),(48,-28),(14,-18),(-24,-18),(-52,-28)],x,y,e,fx)),grad(['#FFFBEE','#F4EAD2','#CDBB98'],(Y-(y-95*e))/(80*e)),s+1,1,9,.3,5)
    c=[(52,-70),(66,-84),(84,-78),(92,-58),(86,-46),(70,-46),(56,-54)] if not pasta else [(48,-64),(62,-66),(74,-48),(80,-26),(72,-18),(62,-24),(52,-40)]
    img=forma(img,curva(tr(c,x,y,e,fx)),'#5A4638',s+2,.8,3)
    o=[(54,-70),(44,-80),(38,-70),(50,-60)] if pasta else [(58,-80),(46,-86),(42,-76),(56,-70)]
    return forma(img,curva(tr(o,x,y,e,fx)),'#6E5848',s+3,.7,3)
def meiodia():
    img=pincel(grad(['#A9CBD0','#CFE0D8','#F1EFDD'],Y/600),201,6);n=ruido(202,150,34)*.5+ruido(203,60,14)*.35
    img=mist(img,hx('#FBF8EE'),np.clip(n-.35,0,1)*np.clip(1-abs(Y-250)/230,0,1)*.9)
    for i,(b,c) in enumerate([(500,('#A9C0B4','#98B3A6','#DDE2CC')),(560,('#84A98C','#74997C','#D5D9A6'))]): img=morro(img,linha(210+i,b,[(44,1100),(18,430)],2),[c[0],c[1],c[1]],220+i*9,220,0,6,c[2],20)
    m=np.clip((Y-650)/3,0,1)*np.clip((960-Y)/3,0,1);ag=pincel(grad(['#8FB9AE','#A9CDC4','#6FA3A0','#548C8A'],(Y-650)/300),230,9,0,7)
    ag=mist(ag,hx('#F4F6E6'),np.clip(ruido(231,150,2.4)-1.1,0,1)*.8);img=mist(img,ag,m)
    img=morro(img,linha(240,650,[(5,900),(3,240)],1.2)*1.,['#5F9168','#6FA3A0'],241,22,0,4,'#CBD592',10) if False else img
    y=linha(242,900,[(46,1500),(14,480)],2.4);img=morro(img,y,['#8DB266','#5E9253','#35704A'],243,430,.06,9,'#E2E3A0',30)
    for a,b,e,s,f,p in((420,985,1.3,250,-1,True),(800,965,1.12,260,-1,False),(610,1085,1.75,270,1,False)):
        img=forma(img,curva([(a-100*e,b+2),(a,b-8),(a+100*e,b+4),(a,b+16)]),'#2F6440',s+8,6,4,alfa=.6);img=ovelha(img,a,b,e,s,f,p)
    g=rng(8);q=[(g.uniform(-OX,W-OX),g.uniform(1010,1310)) for _ in range(520)];q=[p for p in q if not(400<p[0]<860 and p[1]<1125)];return bolas(img,q,['#F9F6DF','#F3E39A','#C6D58A','#4E8850'],9,3,9,1.4)
def tarde():
    img=pincel(grad(['#7C8F8C','#C9A983','#EDB072','#F6C98A'],Y/690),301,7);r=np.hypot(X-840,Y-600);img=mist(img,hx('#FFE3A8'),np.exp(-(r/330)**2)*.85);img=mist(img,hx('#FFF2CE'),np.clip((78-r)/3,0,1))
    for i,(b,c) in enumerate([(620,('#B98E6C','#A67E60','#F0C48E')),(690,('#8B7354','#766447','#E3B378'))]): img=morro(img,linha(310+i,b,[(36,1200),(12,500)],2),[c[0],c[1],c[1]],320+i*9,260,0,7,c[2],18)
    # vila de Emaús
    for k,(x,y,w,h) in enumerate(((250,690,70,58),(312,676,56,84),(360,694,84,52),(196,704,60,44))):
        img=forma(img,[(x,y),(x+w,y),(x+w,y-h),(x,y-h)],'#D9AE7C' if k%2 else '#C49767',330+k*9,.9,6,rug=1.4);img=forma(img,[(x+w*.4,y),(x+w*.62,y),(x+w*.62,y-h*.45),(x+w*.4,y-h*.45)],'#4F3E2F',370+k*9,.8,3,rug=1)
    y=linha(340,740,[(26,1600),(10,520)],2.4);img=morro(img,y,['#8C7A48','#5D6540','#2F4C38'],341,560,.08,9,'#EBBE7A',28)
    e,d=[],[]
    for t in np.linspace(0,1,60):
        yy=1330-t*585;c=640-330*t**1.5+70*np.sin(t*4.4);l=200*(1-t)**1.25+7;e.append((c-l,yy));d.append((c+l,yy))
    img=forma(img,e+d[::-1],grad(['#F2C888','#D9A86C','#9C7A52'],(Y-740)/560),342,1.8,9,.1,3)
    for a,b in((470,1068),(612,1090),(752,1066)): img=forma(img,[(a-26,b),(a+26,b),(a-150,b+150),(a-215,b+140)],'#4C4A34',343+a,7,4,alfa=.5)
    img=pessoa(img,752,1066,1.18,'#7A5A45','#4B372C','#3F5F4F',350,-1,1,cajado=True);img=pessoa(img,470,1068,1.16,'#51705C','#304A3D','#A06A45',360,-1,1)
    return pessoa(img,612,1090,1.26,'#FBF1DC','#D8BB92',None,370,-1,1)
def noite():
    img=pincel(grad(['#0B2A26','#123B34','#0E2F28'],Y/H),401,5,.3)
    # janela em arco com a noite lá fora
    arco=lambda x0,x1,t,b:[(x0,b),(x0,t+(x1-x0)/2)]+[((x0+x1)/2-(x1-x0)/2*np.cos(a),t+(x1-x0)/2-(x1-x0)/2*np.sin(a)) for a in np.linspace(0,np.pi,50)]+[(x1,b)]
    img=forma(img,arco(290,910,110,900),'#1D4A3E',402,1.6,6)
    ceu=pincel(grad(['#0F2B3D','#25506A','#6F8F92','#B9A98C'],(Y-150)/560),403,6)
    c2=ceu
    for i,(b,c) in enumerate([(640,('#365E63','#2A5054','#7E9590')),(710,('#1F4646','#163938','#4C6F67')),(790,('#122F2C','#0C2623','#2F544A'))]): c2=morro(c2,linha(410+i,b,[(30,900),(12,380)],1.6),[c[0],c[1],c[1]],420+i*9,240,0,5,c[2],12)
    g=rng(3);c2=bolas(c2,[(g.uniform(340,860),g.uniform(170,470)) for _ in range(26)],['#F6EFD2','#DDE6DC'],4,1.6,3.6)
    img=forma(img,arco(330,870,150,900),c2,404,1.4,0,rug=1.4)
    r=np.hypot(X-742,(Y-742)*1.05);img=mist(img,hx('#F2B25C'),np.exp(-(r/300)**2)*.5);img=mist(img,hx('#FFD98C'),np.exp(-(r/115)**2)*.6)
    img=morro(img,np.full(W,900.)+gf(rng(1).standard_normal(W),6)*4,['#A9764A','#6B4A32','#2A2A22'],440,300,0,9,'#F4C684',14)
    img=mist(img,hx('#F6BE6C'),np.exp(-((X-640)/330)**2-((Y-925)/70)**2)*.55)
    img=forma(img,curva([(410,950),(620,934),(800,950),(620,972)]),'#2B1E16',441,9,3,alfa=.7)
    # lamparina de barro
    lamp=curva([(430,872),(458,826),(540,800),(630,806),(700,790),(764,778),(776,794),(738,832),(690,884),(620,936),(520,940),(456,914)])
    img=forma(img,lamp,grad(['#E0A067','#B06A3E','#6A3C27'],(Y-785)/165),442,1.1,10,.1,2.5)
    img=forma(img,curva([(446,880),(400,866),(388,826),(420,800),(462,812),(456,830),(426,824),(414,840),(424,858),(452,862)]),'#A9673D',443,1,7)
    img=forma(img,curva([(500,826),(570,808),(640,820),(578,838)]),'#4A2A1C',444,1.2,4)
    img=forma(img,curva([(742,786),(722,744),(738,700),(752,640),(772,700),(784,744),(766,786)]),'#F59E3F',445,3,5,1.5);return forma(img,curva([(748,780),(737,748),(748,712),(754,680),(763,714),(770,748),(762,780)]),'#FFF3C4',446,2.4,3,1.5)
def livro():
    img=pincel(grad(['#EFE3CB','#E6D3B0','#CDB287'],(X*.4+Y)/1700),501,6,.35)
    faixa=np.clip(np.sin((X*.62+Y*.78)/175)*3-1.2,0,1)*np.clip(1.25-Y/1100,0,1);img=mist(img,hx('#FFF6DD'),gf(faixa,9)*.7)
    img=forma(img,curva([(150,1010),(560,900),(1120,980),(1080,1200),(560,1260),(170,1180)]),'#8A6C48',502,26,5,alfa=.55)
    img=forma(img,[(140,960),(600,1010),(1090,930),(1110,1130),(610,1215),(150,1160)],'#133F31',503,1.4,8,.1)
    for s in range(5): img=forma(img,[(165,940-s*3),(600,1000-s*4),(1066,912-s*3),(1080,1108-s*7),(608,1190-s*8),(172,1138-s*7)],'#F3E8CF' if s%2 else '#DCC9A3',504+s*9,.9,4)
    B=lambda p0,p1,p2,p3:[tuple((1-t)**3*np.array(p0)+3*t*(1-t)**2*np.array(p1)+3*t*t*(1-t)*np.array(p2)+t**3*np.array(p3)) for t in np.linspace(0,1,40)]
    pe=B((172,900),(300,815),(520,830),(604,950))+B((606,1152),(500,1112),(310,1090),(178,1122));pd=B((604,950),(690,815),(910,785),(1058,866))+B((1072,1088),(920,1062),(720,1104),(606,1152))
    img=forma(img,pe,grad(['#FFFBF0','#F8EDD6','#D7C199'],(X-300)/320),560,1.1,5,.1);img=forma(img,pd,grad(['#D9C49D','#FBF3DF','#FFFCF2'],(X-600)/260),570,1.1,5,-.1)
    img=forma(img,[(596,950),(612,950),(628,1150),(640,1250),(618,1236),(602,1262),(606,1150)],'#B9553F',580,1,7,1.5)
    # ramo de oliveira pousado
    img=forma(img,curva([(740,770),(860,700),(1010,690),(1010,696),(864,710),(746,778)]),'#6A5637',590,.8,4)
    for i,(x,y,a) in enumerate(((790,742,-1.1),(812,728,.5),(850,708,-1.2),(880,700,.6),(920,694,-1.),(950,692,.55),(985,690,-.8),(1010,692,.1))):
        L=84;p=[(0,0),(L*.4,-13),(L,0),(L*.4,13)];c,k=np.cos(a),np.sin(a);img=forma(img,curva([(x+u*c-v*k,y+u*k+v*c) for u,v in p]),'#5E7F58' if i%2 else '#86A070',600+i*9,.9,7,a)
    return img
def porta():
    img=pincel(grad(['#0E3026','#133F31','#0C2A21'],Y/H),701,6,1.4)
    P=lambda x0,x1,t,b:[(x0,b),(x0,t+(x1-x0)/2)]+[((x0+x1)/2-(x1-x0)/2*np.cos(a),t+(x1-x0)/2-(x1-x0)/2*np.sin(a)) for a in np.linspace(0,np.pi,50)]+[(x1,b)]
    f=pincel(grad(['#CFE0D2','#F5E6BE','#F6C685'],(Y-120)/520),702,5);r=np.hypot(X-600,Y-560);f=mist(f,hx('#FFF7DF'),np.exp(-(r/230)**2)*.95)
    for i,(b,c) in enumerate([(590,('#B9C49B','#A5B78E','#F1DDA5')),(660,('#83A67C','#6B936C','#DFD694')),(750,('#4F8659','#3A714C','#C5CC7C'))]): f=morro(f,linha(710+i,b,[(24,900),(10,360)],1.6),[c[0],c[1],c[1]],720+i*9,240,0,6,c[2],16)
    e,d=[],[]
    for t in np.linspace(0,1,40): yy=930-t*300;c=600+46*np.sin(t*5);l=95*(1-t)**1.5+4;e.append((c-l,yy));d.append((c+l,yy))
    f=forma(f,e+d[::-1],'#F6DDA6',730,1.4,7)
    img=forma(img,P(352,848,130,930),'#2A5B48',703,1.6,8);img=forma(img,P(388,812,170,930),f,704,1.3,0,rug=1.5)
    img=morro(img,np.full(W,930.),['#1C4A3A','#0C2A21'],705,390,0,6)
    img=forma(img,[(388,932),(812,932),(1010,1330),(190,1330)],grad(['#F8DFA6','#A9A873','#2B5A45'],(Y-930)/390),706,9,9,.1,alfa=.85)
    return forma(img,[(812,176),(812,932),(900,1010),(900,120)],'#6B4C33',707,1.3,12,1.5)
def sepulcro():
    img=pincel(grad(['#A9C6C4','#EBDDC0','#F7CF93'],Y/700),801,6);r=np.hypot(X-250,Y-560);img=mist(img,hx('#FFF3D2'),np.exp(-(r/360)**2)*.9)
    for i,(b,c) in enumerate([(610,('#B4BE9C','#9DAF8C','#EBDDA8')),(690,('#86A17F','#6F9070','#D8D195'))]): img=morro(img,linha(810+i,b,[(30,1200),(12,460)],1.8),[c[0],c[1],c[1]],820+i*9,260,0,6,c[2],18)
    img=forma(img,curva([(250,1010),(300,760),(420,560),(620,455),(860,480),(1080,560),(1300,720),(1420,1010)]),grad(['#D9BF97','#B08E68','#6F5A47'],(X*-.25+Y-330)/620),840,1.6,12,.25,6)
    for k,(a,b,c,d) in enumerate(((420,640,700,560),(760,560,1020,640),(960,760,1200,860))): img=forma(img,[(a,b),(c,d),(c-10,d+14),(a+20,b+18)],'#7E644C',850+k*9,5,6,-.2,alfa=.5)
    P=[(530,960),(530,790)]+[(645-115*np.cos(a),790-115*np.sin(a)) for a in np.linspace(0,np.pi,40)]+[(760,790),(760,960)]
    img=forma(img,P,'#2A211B',870,1.6,5);g=np.exp(-(((X-645)/95)**2+((Y-880)/105)**2));m=np.zeros((H,W),np.float32)
    img=mist(img,hx('#FFE2A2'),np.clip(g*1.15,0,1)*np.clip((Y-690)/40,0,1)*np.clip((960-Y)/6,0,1)*np.clip((112-abs(X-645))/12,0,1))
    img=forma(img,curva([(905+132*np.cos(a),832+138*np.sin(a)) for a in np.linspace(0,2*np.pi,16,endpoint=False)]),grad(['#E6CFA9','#B4936C','#7B634C'],(X*.5+Y-1130)/330),880,1.3,12,.7,4)
    img=forma(img,curva([(905+92*np.cos(a),832+97*np.sin(a)) for a in np.linspace(0,2*np.pi,16,endpoint=False)]),'#C9AC83',890,7,8,.7,alfa=.45)
    img=morro(img,linha(812,945,[(16,1300),(7,420)],2.2),['#7E9A5E','#4E7B50','#234D3A'],813,400,.04,8,'#E3D48E',26)
    img=forma(img,[(540,958),(752,958),(700,1330),(260,1330)],grad(['#F6DDA2','#9DA468','#3E6A49'],(Y-950)/380),895,16,8,.1,alfa=.7)
    g=rng(12);return bolas(img,[(g.uniform(-OX,W-OX),g.uniform(985,1310)) for _ in range(420)],['#FBF7E6','#F2E6B4','#B9C97A','#3F6B47'],9,3,9,1.4)
def trigo():
    img=pincel(grad(['#A7C8C6','#DCE5CF','#F6E3B2'],Y/640),901,6);r=np.hypot(X-880,Y-420);img=mist(img,hx('#FFF6D9'),np.exp(-(r/330)**2)*.8)
    for i,(b,c) in enumerate([(560,('#A9BFA2','#93AF90','#E4DFAE')),(620,('#7C9F79','#688F69','#D3CF8E'))]): img=morro(img,linha(910+i,b,[(32,1250),(12,500)],1.8),[c[0],c[1],c[1]],920+i*9,220,0,6,c[2],18)
    img=morro(img,linha(912,690,[(18,1700),(6,520)],2),['#E8C878','#D4A650','#8E6A2E'],913,560,0,10,'#FAE7AE',24);g=rng(21)
    for y0 in range(720,1330,26):
        e=(y0-660)/420;P=[(g.uniform(-OX,W-OX),y0+g.uniform(-9,9)) for _ in range(int(230/(.6+e)))]
        img=bolas(img,P,['#F4D98E','#DDB059','#C08E3C','#FBE9B4'],y0,4+7*e,9+13*e,1.35)
    for k,(x,y,e) in enumerate(((330,830,.8),(860,850,.9),(600,1010,1.35))):
        img=forma(img,curva([(x-120*e,y+4),(x,y-14),(x+130*e,y+6),(x,y+26)]),'#7D5C28',940+k*20,9,4,alfa=.55)
        img=forma(img,curva(tr([(-62,0),(-40,-90),(-22,-120),(-70,-210),(-30,-246),(0,-254),(34,-246),(72,-208),(24,-120),(42,-90),(64,0),(0,10)],x,y,e)),grad(['#F7DF98','#DDAF57','#A87831'],(X-(x-70*e))/(140*e)),941+k*20,1.2,16,1.5,5)
        img=bolas(img,[(x+g.normal(0,38)*e,y-(205+g.uniform(-26,52))*e) for _ in range(70)],['#FBE7AC','#E7BE66','#C9963F'],30+k,6*e,13*e,1.4)
        img=forma(img,curva(tr([(-28,-124),(0,-114),(28,-124),(26,-104),(0,-95),(-27,-104)],x,y,e)),'#8A5F2A',950+k*20,1,6)
    return img
def folha(img,x,y,L,a,cor,luz,s):
    p=[(0,0),(.12,-.34),(-.06,-.5),(.3,-.52),(.42,-.78),(.62,-.46),(1.02,-.34),(.8,-.08),(1.05,.16),(.66,.3),(.5,.66),(.3,.42),(-.04,.46),(.1,.24)]
    c,k=np.cos(a),np.sin(a);f=lambda e:curva([(x+L*(u*c-v*k)*e,y+L*(u*k+v*c)*e) for u,v in p],8)
    img=forma(img,f(1),cor,s,1.1,9,a,2.6)
    for an in(0,-.75,.75): img=forma(img,[(x,y),(x+L*.82*np.cos(a+an),y+L*.82*np.sin(a+an)),(x+L*.82*np.cos(a+an+.03),y+L*.82*np.sin(a+an+.03)),(x+5*k,y+5*c)],luz,s+3+int(an*2),1.1,4,alfa=.6,rug=1)
    return img
def videira():
    img=pincel(grad(['#EAEBCB','#C9D8A8','#86AC7C','#3E7355'],(Y+.2*X)/1500),1001,8,.4)
    g=rng(31);img2=bolas(img,[(g.uniform(-OX,W-OX),g.uniform(0,1300)) for _ in range(90)],['#DDE6B4','#A9C587','#6F9C6C'],3,40,110);img=img*.45+np.stack([gf(img2[...,i],22) for i in range(3)],-1)*.55
    t=np.linspace(0,1,60);xs=-460+2120*t;ys=430-150*np.sin(t*2.9)+40*np.sin(t*11);w=30-10*t
    img=forma(img,[(a,b-c) for a,b,c in zip(xs,ys,w)]+[(a,b+c) for a,b,c in list(zip(xs,ys,w))[::-1]],'#7B5A3C',1010,1.2,16,0,5)
    for k,(x,y,L,a) in enumerate(((140,330,210,-1.9),(-90,400,230,.7),(980,370,230,-1.3),(1190,420,240,.9),(360,300,230,-1.2),(1370,350,200,-1.7),(-280,360,210,-1.5))): img=folha(img,x,y,L,a,['#3F7B4F','#5C9455','#2F6646'][k%3],'#B9CF87',1020+k*12)
    img=forma(img,[(592,310),(606,310),(612,470),(596,470)],'#6B7E42',1110,1,6)
    k=0
    for lin,n in enumerate((5,6,6,5,5,4,3,2,1)):
        for j in range(n):
            x=602+(j-(n-1)/2)*66+(lin%2)*6+g.normal(0,4);y=500+lin*56+g.normal(0,4);R=41+g.normal(0,2);k+=1
            C=[(x+R*np.cos(q),y+R*1.07*np.sin(q)) for q in np.linspace(0,6.28,30)];d=np.hypot(X-(x-13),Y-(y-15))/(R*1.35)
            img=forma(img,C,grad(['#A77BA0','#6E3F6E','#3A1F45'],d),1200+k*9,.9,7,.4,1.4);img=forma(img,curva([(x-20,y-14),(x-12,y-26),(x-2,y-24),(x-12,y-12)]),'#E6CFE0',1204+k*9,2.2,2,alfa=.75,rug=.6)
    img=folha(img,500,430,250,2.5,'#4F8B52','#CADB93',1700);return folha(img,720,420,260,.35,'#6CA05B','#D8E3A0',1720)
def aves():
    img=pincel(grad(['#8FBAC4','#C6DBD3','#F6EBCB','#F5D6A0'],Y/1000),1801,6);n=ruido(1802,170,36)*.55+ruido(1803,70,16)*.3;img=mist(img,hx('#FDF8EA'),np.clip(n-.2,0,1)*np.clip(1-abs(Y-330)/330,0,1)*.85)
    for i,(b,c) in enumerate([(850,('#A5BE9E','#8FAE8D','#E9E0AE')),(930,('#6F9A70','#578760','#CFD08C')),(1040,('#3F7450','#245240','#A9BF70'))]): img=morro(img,linha(1810+i,b,[(34,1300),(12,480)],2),[c[0],c[1],c[1]],1820+i*9,300,.04,7,c[2],20)
    asa=[(0,0),(-34,-30),(-92,-58),(-150,-46),(-104,-30),(-60,-2),(-34,16),(-4,22),(30,20),(58,30),(84,22),(60,10),(70,-22),(118,-72),(66,-56),(26,-22)]
    for k,(x,y,e,a,f) in enumerate(((600,560,1.35,-.12,1),(330,430,.8,.1,1),(860,400,.92,-.25,1),(980,640,.62,0,1),(180,650,.55,.12,1),(1290,480,.6,-.1,1),(-180,470,.6,.05,1))):
        c,q=np.cos(a),np.sin(a);img=forma(img,curva([(x+e*(u*c-v*q),y+e*(u*q+v*c)) for u,v in asa],9),'#FFFDF3' if k<3 else '#F3EEDC',1850+k*9,.9,5,a,1.2)
        img=forma(img,curva([(x+e*(u*c-v*q),y+e*(u*q+v*c)) for u,v in[(-30,14),(4,8),(56,14),(60,28),(20,24),(-6,24)]]),'#B9C4B4',1855+k*9,2.4,3,alfa=.7)
    g=rng(41);img=bolas(img,[(g.uniform(-OX,W-OX),g.uniform(1070,1320)) for _ in range(420)],['#4E8453','#7FA863','#2E6045'],5,8,22,1.4)
    for k in range(24):
        x,y,e=g.uniform(-OX+30,W-OX-30),g.uniform(1010,1230),g.uniform(.7,1.15);img=forma(img,[(x-3,y),(x+3,y),(x+5,y+130*e),(x-1,y+130*e)],'#3F7048',1950+k*9,.9,4,rug=1)
        for an in(-.8,0,.8): img=forma(img,curva([(x+e*(u*np.cos(an)-v*np.sin(an)),y+e*(u*np.sin(an)+v*np.cos(an))) for u,v in[(0,8),(-13,-16),(-6,-44),(0,-54),(6,-44),(13,-16)]],8),['#FFFDF2','#F6D9C8','#FBE9B0'][k%3],1953+k*9+int(an*2),.8,4,1.4,1)
    return img
C=dict(sepulcro=sepulcro,trigo=trigo,videira=videira,aves=aves,inicio=inicio,manha=manha,meiodia=meiodia,tarde=tarde,noite=noite,livro=livro,porta=porta)
for n in(sys.argv[1:] or C): fim(C[n](),n)
