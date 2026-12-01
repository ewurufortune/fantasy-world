// Lagos's street fronts for Streamer Life, written by scripts/blender-lagos/emit.py from scripts/blender-lagos/fronts.py.
// Each place's front, the box round the name built into it (art units) and the sky colour above it.

export const FRONTS:Record<string,{img:any;sign:[number,number,number,number]|null;sky:string}>={
 'home':{img:require('../../../assets/city/sl_lagos/fronts/home.webp'),sign:null,sky:'#7FB3DC'},
 'lg-admiralty':{img:require('../../../assets/city/sl_lagos/fronts/lg-admiralty.webp'),sign:[16, 124, 428, 446],sky:'#6274B4'},
 'lg-atlantic':{img:require('../../../assets/city/sl_lagos/fronts/lg-atlantic.webp'),sign:[236, 715, 382, 430],sky:'#7FB3DC'},
 'lg-balogun':{img:require('../../../assets/city/sl_lagos/fronts/lg-balogun.webp'),sign:[332, 648, 236, 268],sky:'#7FB3DC'},
 'lg-banana':{img:require('../../../assets/city/sl_lagos/fronts/lg-banana.webp'),sign:[255, 545, 340, 364],sky:'#6274B4'},
 'lg-civic':{img:require('../../../assets/city/sl_lagos/fronts/lg-civic.webp'),sign:[251, 449, 305, 331],sky:'#7FB3DC'},
 'lg-cms':{img:require('../../../assets/city/sl_lagos/fronts/lg-cms.webp'),sign:[118, 595, 408, 434],sky:'#7FB3DC'},
 'lg-eko':{img:require('../../../assets/city/sl_lagos/fronts/lg-eko.webp'),sign:[274, 666, 136, 164],sky:'#140F2A'},
 'lg-freedom':{img:require('../../../assets/city/sl_lagos/fronts/lg-freedom.webp'),sign:[283, 537, 285, 315],sky:'#6274B4'},
 'lg-landmark':{img:require('../../../assets/city/sl_lagos/fronts/lg-landmark.webp'),sign:[715, 925, 306, 330],sky:'#6274B4'},
 'lg-lcc':{img:require('../../../assets/city/sl_lagos/fronts/lg-lcc.webp'),sign:[303, 597, 319, 341],sky:'#7FB3DC'},
 'lg-link':{img:require('../../../assets/city/sl_lagos/fronts/lg-link.webp'),sign:[172, 428, 323, 346],sky:'#6274B4'},
 'lg-nike':{img:require('../../../assets/city/sl_lagos/fronts/lg-nike.webp'),sign:[334, 606, 286, 314],sky:'#7FB3DC'},
 'lg-onikan':{img:require('../../../assets/city/sl_lagos/fronts/lg-onikan.webp'),sign:[261, 659, 182, 210],sky:'#7FB3DC'},
 'lg-quilox':{img:require('../../../assets/city/sl_lagos/fronts/lg-quilox.webp'),sign:[695, 945, 173, 219],sky:'#140F2A'},
 'lg-yaba':{img:require('../../../assets/city/sl_lagos/fronts/lg-yaba.webp'),sign:[334, 646, 268, 296],sky:'#7FB3DC'},
};
