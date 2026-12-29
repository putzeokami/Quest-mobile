import {House,Compass,ShoppingBag,LayoutGrid,Library,Users,MessagesSquare,Bell,Settings,Share2,Camera,SlidersHorizontal,Info,Search,ChevronLeft,ChevronRight,ChevronDown,X,Minus,Wifi,WifiOff,BatteryMedium,BatteryCharging,Play,Pause,Trash2,Star,ExternalLink,Plus,Phone,MessageCircle,Mic,MicOff,Video,Cast,Sun,Moon,Sunrise,Volume2,Smartphone,Glasses,Eye,Cpu,HardDrive,Monitor,Pin,RotateCcw,Check,Bluetooth,Gamepad2,Globe,Download,User,Palette,Music,GraduationCap,Dumbbell,Film,CircleDot,LogOut,Power,Delete,ArrowBigUp,CornerDownLeft,Image as Img,Keyboard,Lock,Clock,Sparkles,Hand,Navigation,Send,Maximize} from 'lucide';
const I={House,Compass,ShoppingBag,LayoutGrid,Library,Users,MessagesSquare,Bell,Settings,Share2,Camera,SlidersHorizontal,Info,Search,ChevronLeft,ChevronRight,ChevronDown,X,Minus,Wifi,WifiOff,BatteryMedium,BatteryCharging,Play,Pause,Trash2,Star,ExternalLink,Plus,Phone,MessageCircle,Mic,MicOff,Video,Cast,Sun,Moon,Sunrise,Volume2,Smartphone,Glasses,Eye,Cpu,HardDrive,Monitor,Pin,RotateCcw,Check,Bluetooth,Gamepad2,Globe,Download,User,Palette,Music,GraduationCap,Dumbbell,Film,CircleDot,LogOut,Power,Delete,ArrowBigUp,CornerDownLeft,Img,Keyboard,Lock,Clock,Sparkles,Hand,Navigation,Send,Maximize};
const cache={};
function path(name){
  if(cache[name])return cache[name];const p=new Path2D();
  for(const[t,a]of I[name]||I.CircleDot){const n=k=>+a[k]||0;
    if(t==='path')p.addPath(new Path2D(a.d));
    else if(t==='circle'){p.moveTo(n('cx')+n('r'),n('cy'));p.arc(n('cx'),n('cy'),n('r'),0,7);}
    else if(t==='rect'){const q=new Path2D();q.roundRect(n('x'),n('y'),n('width'),n('height'),n('rx'));p.addPath(q);}
    else if(t==='line'){p.moveTo(n('x1'),n('y1'));p.lineTo(n('x2'),n('y2'));}
    else if(t==='ellipse'){p.moveTo(n('cx')+n('rx'),n('cy'));p.ellipse(n('cx'),n('cy'),n('rx'),n('ry'),0,0,7);}
    else if(t==='polyline'||t==='polygon'){const v=a.points.split(/[ ,]+/).map(Number);v.forEach((_,i)=>i%2||(i?p.lineTo(v[i],v[i+1]):p.moveTo(v[i],v[i+1])));if(t==='polygon')p.closePath();}}
  return cache[name]=p;
}
export function icon(c,name,x,y,s,color='#fff',w=2,fill){c.save();c.translate(x-s/2,y-s/2);c.scale(s/24,s/24);c.lineWidth=w;c.lineCap=c.lineJoin='round';c.strokeStyle=color;if(fill){c.fillStyle=fill;c.fill(path(name));}c.stroke(path(name));c.restore();}
