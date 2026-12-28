# relevé des mouvements -> pose.js (valeurs lissées, une ligne par image du clip)
import json,numpy as np
from scipy.ndimage import gaussian_filter1d as G
O=json.load(open('cap.json'));K=['cx','cy','fh','iod','roll','yaw','pitch','mo','mw','eg','ed','bg','bd'];S=dict(mo=.6,mw=.8,eg=.6,ed=.6)
P={k:G(np.array([o[k] for o in O]),S.get(k,1.6)).round(4).tolist() for k in K}
# main droite (à l'écran) : image, x, y, index tendu, angle
R=[(30,560,240,1,.1),(42,578,215,1,.1),(50,612,165,.1,.0),(57,622,150,0,-.1),(65,628,185,0,-.5),(72,585,390,0,-1.0),(80,600,640,0,0),(100,600,640,0,0),(109,602,160,0,.0),(117,640,235,.5,-.2),(124,615,300,1,.35),(132,650,325,1,.35),(139,610,640,.3,0),(148,590,640,1,0),(154,568,240,1,.2),(162,600,255,1,.25),(169,640,390,1,.3),(178,600,640,.3,0),(192,560,640,.6,0),(199,565,430,.6,-.3),(207,655,325,1,-.1),(214,680,420,1,.1),(224,650,640,.3,0),(363,600,640,0,0)]
L=[(0,60,640),(244,60,640),(252,100,440),(256,20,250)]+[(i,20,int(np.median([O[j]['g'][1] if O[j]['g'] else 480 for j in range(i-3,i+4)]))) for i in range(260,336,6)]+[(341,90,640),(363,90,640)]
x=np.arange(363)
def ip(T,c,s=1.3):return G(np.interp(x,[t[0] for t in T],[t[c] for t in T]),s).round(3).tolist()
P['R']=[ip(R,c) for c in(1,2,3,4)];P['L']=[ip(L,c) for c in(1,2)]
open('pose.js','w').write('window.POSE='+json.dumps(P))
