from PIL import Image, ImageDraw
from pathlib import Path
import json,random
root=Path(__file__).parent
random.seed(7)
art={}
def tile(name):
 global d
 art[name]=Image.new("RGBA",(32,32))
 d=ImageDraw.Draw(art[name])
def box(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),'#'+c)
def dot(x,y,r,c):d.ellipse((x-r,y-r,x+r,y+r),'#'+c)
def poly(points,c):d.polygon(points,'#'+c)
def leaf(x,y,r):
 for dy,dr,c in [(0,0,'154954'),(-1,-1,'207059'),(-3,-2,'39a452'),(-5,-4,'86d84f')]:
  dot(x,y+dy,r+dr,c)
 box(x-2,y-r,4,2,'cef169')
for name in ['earth','grass','ledge','stone','sand']:
 tile(name)
 h=14 if name=='ledge' else 32
 base,light,dark={'stone':['767799','a9abc1','504974'],'sand':['edaf63','ffe496','cc784b']}.get(name,['985039','c16d40','66354a'])
 box(0,0,32,h,base)
 for y in range(2,h-3,8):
  for x in range(-4+int(y/8)%2*5,32,12):
   box(x,y,9,5,dark);box(x+1,y-1,7,4,light);box(x+2,y,6,3,base)
 if name in ('grass','ledge'):
  box(0,0,32,10,dark)
  for x in range(0,32,4):
   k=random.randint(5,9)
   box(x,0,4,k,'216348');box(x,0,4,k-2,'61bc38')
  box(0,0,32,3,'a6e839');box(0,0,32,1,'e6fa72')
for name in ['water','deep']:
 tile(name);box(0,0,32,32,'2088bc' if name=='water' else '2069a3')
 for _ in range(16):box(random.randrange(32),random.randrange(32),random.randint(2,8),1,'47bcdd' if name=='water' else '3183bd')
 if name=='water':
  box(0,0,32,6,'47deeb')
  for x in range(0,32,8):box(x,0,8,2+x//8%2,'e0fff7')
tile('oak')
box(13,12,7,20,'632e41');box(14,14,3,17,'b46436')
poly([(8,31),(16,23),(24,31)],'763643')
for x,y,r in [(9,16,9),(23,16,8),(16,11,10),(17,17,6)]:leaf(x,y,r)
tile('pine')
box(14,17,5,15,'723a3f')
for y,w in [(27,15),(20,12),(13,8)]:
 for dy,c in [(0,'124152'),(-3,'167065'),(-6,'39a766')]:poly([(16-w,y+dy),(16,y-14),(16+w,y+dy)],c)
tile('bush')
for x,y,r in [(7,27,7),(24,27,8),(15,23,9)]:leaf(x,y,r)
tile('flowers')
for x,y in [(6,23),(15,16),(25,20)]:
 box(x,y,2,32-y,'247347');box(x-3,y+6,4,3,'71bf43');dot(x,y,4,'f85d60');dot(x,y,2,'fff4a0')
tile('mushrooms')
for x,y,r in [(11,18,9),(24,24,6)]:
 box(x-2,y,5,32-y,'fff4bb');dot(x,y,r,'ad3642');dot(x,y-2,r-1,'ff7146');box(x-r,y+1,r*2+1,r+1,'00000000');box(x-2,y+1,5,r+1,'fff4bb');box(x-3,y-r+2,3,3,'ffffff')
tile('cloud')
for x,y,r in [(7,20,7),(23,19,8),(14,14,9)]:
 dot(x,y,r,'b4e4ef');dot(x,y-2,r-1,'fffbee')
tile('peak')
poly([(0,32),(0,24),(8,17),(15,4),(19,6),(32,25),(32,32)],'87b4ce')
poly([(16,5),(19,6),(32,25),(32,32),(24,32),(13,20)],'6999bf')
poly([(8,17),(15,4),(19,6),(25,15),(18,12),(16,16),(14,12)],'e7f6ed')
tile('hill')
dot(15,29,15,'54aba1');box(0,26,32,6,'54aba1')
for x in range(2,32,5):poly([(x-3,31),(x,random.randint(15,26)),(x+3,31)],'348f8e')
tile('coin')
dot(16,16,11,'ad5731');dot(16,14,10,'ffbf25');dot(16,14,7,'ffe76b');box(14,9,4,11,'ef9023');box(10,7,4,3,'ffffff')
sheet=Image.new('RGBA',(144,144))
frames={}
for i,(name,img) in enumerate(art.items()):
 x=i%4*36+2;y=i//4*36+2
 sheet.paste(img,(x,y))
 for a in range(-1,33):
  for b in [-1,32]:
   k=min(31,max(0,a));l=max(0,min(31,b))
   sheet.putpixel((x+a,y+b),img.getpixel((k,l)));sheet.putpixel((x+b,y+a),img.getpixel((l,k)))
 frames[name]=dict(frame=dict(x=x,y=y,w=32,h=32),rotated=False,trimmed=False,spriteSourceSize=dict(x=0,y=0,w=32,h=32),sourceSize=dict(w=32,h=32))
sheet.save(root/'assets/meadow.png')
def save(path,obj):(root/path).write_text(json.dumps(obj,indent=2)+'\n')
save('assets/meadow.json',dict(frames=frames,meta=dict(image='meadow.png',size=dict(w=144,h=144),scale='1')))
items=[]
def node(name):
 item=dict(id=name,name=name,asset='meadow',x=0,y=0,scale=1,rotation=0,alpha=1,anchorX=0,anchorY=0,tint='#ffffff',blend='normal',visible=True,locked=False)
 items.append(item);return item
def layer(name,size,speed):
 global cells,cols
 cols=1280//size+1
 cells=[None]*(cols*(384//size))
 node(name)['tilemap']=dict(size=size,columns=cols,rows=len(cells)//cols,across=1,down=1,parallaxX=speed,parallaxY=1,cells=cells)
def put(x,y,name):cells[y*cols+x]=name
layer('Clouds',96,.12)
for x in [0,3,6,9]:put(x,0,'cloud')
layer('Summits',192,.25)
items[-1]['y']=64
for x in range(6):put(x,0,'peak')
layer('Foothills',128,.45)
for x in range(10):put(x,1,'hill')
layer('Woodland',96,.7)
for x in [0,1,4,5,7,9,10,12]:put(x,2,'pine' if x%2 else 'oak')
layer('Terrain',32,1)
for x in range(40):
 wet=6<=x<=9 or 23<=x<=27
 for y in range(8,11):put(x,y,('water' if y==8 else 'deep') if wet else ['grass','earth','earth'][y-8])
 if not wet and x%3!=1:put(x,7,['flowers','bush','mushrooms'][x//3%3])
for start,y in [(5,5),(11,3),(16,6),(23,5),(29,3),(35,5)]:
 for x in range(start,start+4):
  put(x,y,'ledge')
  if x>start:put(x,y-1,'coin')
layer('Foreground',64,1.2)
for x in (0,2,6,10,14,17,20):put(x,5,'bush')
cam=node('Pan')
cam.update(asset='',group=True,x=320,y=176,camera=dict(zoom=1,offsetX=0,offsetY=0),motion=dict(points=[dict(x=0,y=0),dict(x=640,y=0)],closed=False,start=0,duration=10,ease='sine.inOut',repeat=1,yoyo=True,orient=False,offset=0))
scene='scenes/valley.scene.orbit'
save(scene,dict(version=1,name='Sunrise Valley',width=640,height=352,background='#8addf6',assets=[dict(id='meadow',name='Meadow',path='assets/meadow.json')],items=items,clips=[],activeCamera='Pan'))
save('demo.project.orbit',dict(version=1,active=0,count=1,root=0,scenes=[scene],files=[scene,'assets/meadow.json','assets/meadow.png','package.json'],modules=[],enabled=[]))
