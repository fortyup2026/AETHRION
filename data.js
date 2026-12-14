
/* Atlas de Cetrios. Coordenadas normalizadas sobre el mapa oficial incluido.
   Las jerarquías recientes sustituyen a las de index (12).html.
   Para incorporar una vista, agregá su archivo en assets y una entrada en views.
   Los archivos se sirven desde el mismo sitio, sin enlaces temporales. */
(() => {
 const scriptURL=document.currentScript?.src;
 const assetBase=scriptURL?new URL('.',scriptURL):null;
 const asset=path=>window.CETRIOS_ASSETS?.[path]||(assetBase?new URL(path,assetBase).href:path);
 const view=(file,caption,alt)=>({src:asset('assets/'+file+'.webp'),thumb:asset('assets/'+file+'-thumb.webp'),caption,alt:alt||caption});
 // The supplied flag boards stay intact; these viewports show each original design.
 const insignia=(name,file,flag,banner,description,size=[1536,1152])=>({name,src:asset('assets/'+file+'.webp'),flag,banner,description,size});
 const heraldry={
  'aethrion':insignia('Aethrion','heraldry-aethrion',null,[73,82,154,614],'Estandarte negro y dorado de Aethrion.',[1672,941]),
  'velmor':insignia('Velmor','heraldry-velmor',[628,337,890,600],[42,25,490,1040],'Montañas blancas y una V azul sobre negro.'),
  'darvanis':insignia('Darvanis','heraldry-darvanis',[620,345,900,620],[40,35,485,1010],'Luna creciente y espada plateadas sobre negro.'),
  'lagos-eldra':insignia('Puerto de Eldra','heraldry-eldra',[640,168,880,630],[55,60,470,980],'Un velero blanco, olas y las iniciales P E sobre azul oscuro.'),
  'colinas-vorlen':insignia('Vorten','heraldry-vorten',[640,120,880,625],[45,45,510,1030],'Franjas verdes y azules con una V roja.'),
  'serynth':insignia('Serynth','heraldry-serynth',[545,225,965,650],[40,15,480,1085],'Símbolo plateado sobre tela color vino.'),
  'reino-kaeldor':insignia('Reino de Kaeldor','heraldry-kaeldor',[570,390,950,660],[55,85,455,980],'León plateado coronado y franja violeta sobre negro.'),
  'reino-drakonia':insignia('Reino de Drakonia','heraldry-drakonia',[650,390,860,590],[55,110,470,865],'Dragón dorado sobre negro, con bandas doradas.'),
  'reino-luxoria':insignia('Reino de Luxoria','heraldry-luxoria',[640,335,885,670],[30,40,545,1085],'Sol dorado sobre rojo profundo.'),
  'reino-azzura':insignia('Reino de Azzura','heraldry-azzura',[645,325,830,585],[40,30,530,935],'Árboles verdes sobre negro y una franja dorada.'),
  'tierras-heladas':insignia('Tierras Heladas del Norte','heraldry-norte',[650,125,880,625],[35,15,495,1080],'Tres flechas plateadas convergen sobre un campo negro.'),
  'islas-aureas':insignia('Islas Áureas','heraldry-aureas',[515,380,700,555],[54,151,335,933],'Cristal rojo sobre negro, con bordes dorados.',[1229,1536]),
  'puerto-libar':insignia('Puerto de Libar','heraldry-libar',[528,296,682,625],[65,190,350,825],'Tres estrellas azules de cuatro puntas sobre blanco.',[1229,1536]),
  'valle-arden':insignia('Valle de Arden','heraldry-arden',[540,294,670,574],[66,177,345,880],'Una banda ondulada marfil y una cruz roja sobre verde.',[1229,1536]),
  'islas-tronox':insignia('Islas de Tronox','heraldry-tronox',[166,790,975,695],[235,48,388,686],'Una T de cobre sobre negro, enmarcada con bordes de cobre.',[1229,1536])
 };
 const groups=[
  {id:'central',name:'Continente Central',subtitle:'El corazón de Cetrios'},
  {id:'voranor',name:'Voranor',subtitle:'Tierras del Ocaso'},
  {id:'thalkras',name:'Thalkras',subtitle:'Tierras del Sur-Oeste'},
  {id:'elyndor',name:'Elyndor',subtitle:'Tierras del Amanecer'},
  {id:'solenia',name:'Solenia',subtitle:'Tierras del Sur-Este'},
  {id:'norte',name:'Tierras del Norte',subtitle:'El extremo helado'},
  {id:'mares',name:'Islas y mares',subtitle:'Más allá de las costas'}
 ];
 const places=[
 {id:'aethrion',name:'Aethrion',group:'central',type:'capital',label:'Capital de Cetrios',x:.479,y:.467,description:'El Palacio Negro se alza en el centro de Aethrion. A su alrededor, los anillos de la ciudad, sus murallas y sus caminos forman el corazón del mundo Eco.',children:['Liedor','Cicus'],views:[view('aethrion','Aethrion · el palacio y la ciudad','Vista de Aethrion, ciudad circular con un palacio gótico central, murallas y puentes')]},
 {id:'liedor',name:'Liedor',parent:'aethrion',group:'central',type:'city',label:'Localidad de Aethrion',x:.442,y:.579,description:'Liedor pertenece a Aethrion y se encuentra al sudoeste de la capital, al norte del Valle de Arden. Sus terrazas de piedra, jardines y cipreses acompañan los puentes y los cursos de agua. En el horizonte se distinguen los anillos y las torres de Aethrion.',children:[],views:[view('liedor','Liedor · terrazas, jardines y puentes','Localidad de piedra clara entre jardines y cipreses, con un río y Aethrion al fondo')]},
 {id:'cicus',name:'Cicus',parent:'aethrion',group:'central',type:'city',label:'Localidad de Aethrion',x:.509,y:.579,description:'Cicus pertenece a Aethrion y se ubica al sudeste de la capital, al norte del Valle de Arden. El río atraviesa la localidad entre muelles, embarcaciones y mercados. Un puente de piedra une sus orillas, con la silueta de Aethrion a lo lejos.',children:[],views:[view('cicus','Cicus · el río, los muelles y el mercado','Pueblo junto al río con un puente de piedra, barcos, mercados y Aethrion en el horizonte')]},
 {id:'velmor',name:'Velmor',group:'central',type:'city',label:'Ciudad del norte',x:.389,y:.294,description:'Una ciudad de piedra oscura entre bosques y montañas. El palacio de Velmor emerge de los árboles, con las Tierras Heladas en el horizonte.',children:['Pesero de Hielo'],views:[view('velmor','Velmor · ciudad y bosques del norte')]},
 {id:'pesero-hielo',name:'Pesero de Hielo',parent:'velmor',group:'central',type:'city',label:'Pueblo de Velmor',x:.381,y:.351,description:'Bajo la fortaleza de Velmor, las casas de Pesero de Hielo se reúnen entre pinos, senderos y arroyos. Las montañas nevadas cierran el horizonte del pueblo.',children:[],views:[view('pesero-hielo','Pesero de Hielo · el pueblo bajo la fortaleza','Pueblo entre pinos y arroyos, con la fortaleza de Velmor sobre un risco y montañas nevadas al fondo')]},
 {id:'darvanis',name:'Darvanis',group:'central',type:'city',label:'Ciudad',x:.349,y:.521,description:'Darvanis ocupa la costa occidental del Continente Central. Sus construcciones oscuras se extienden entre el relieve montañoso, el bosque y las rutas que llegan al mar.',children:[],views:[view('darvanis','Darvanis · la ciudad costera')]},
 {id:'bosque-korvan',name:'Bosque de Korvan',group:'central',type:'region',label:'Bosque',x:.552,y:.30,description:'Un bosque antiguo al noreste de Aethrion. Entre sus árboles se abre el Claro del Eco, rodeado por un anillo de vegetación y una luz que destaca entre la bruma.',children:['Claro del Eco'],views:[view('korvan','El Claro del Eco'),view('korvan-panorama','Korvan · panorama del bosque')]},
 {id:'lagos-eldra',name:'Lagos de Eldra',group:'central',type:'region',label:'Región lacustre',x:.387,y:.639,description:'Las aguas de Eldra conectan sus poblaciones y puertos entre penínsulas, islas y bosques. Puerto de Eldra y Puerto de Inlet forman parte de esta región.',children:['Puerto de Eldra','Puerto de Inlet'],views:[view('eldra','Lagos de Eldra · sus ciudades y puertos')]},
 {id:'valle-arden',name:'Valle de Arden',group:'central',type:'region',label:'Valle',x:.473,y:.683,description:'Al sur de Aethrion se extiende un valle fértil, atravesado por ríos y rodeado de bosque. Sus asentamientos encuentran refugio entre las elevaciones del Continente Central.',children:[],views:[view('arden','Valle de Arden · ríos y refugios')]},
 {id:'serynth',name:'Serynth',group:'central',type:'city',label:'Ciudad y región',x:.457,y:.786,description:'Serynth se encuentra entre montañas, bosques y un río que recorre el sur del continente. Sus torres de piedra se recortan frente a los paisajes más secos que anuncian Kael.',children:[],views:[view('serynth','Serynth · la ciudad entre montañas')]},
 {id:'colinas-vorlen',name:'Colinas de Vorlen',group:'central',type:'region',label:'Colinas',x:.563,y:.643,description:'Colinas, bosques y cursos de agua al este de Aethrion. Vorten se encuentra en esta región; hacia el sur, la vegetación cede lugar al Desierto de Kael.',children:['Vorten'],views:[view('vorlen','Vorlen · palacios y Aethrion al fondo'),view('vorlen-panorama','Vorten · panorama de las colinas')]},
 {id:'desierto-kael',name:'Desierto de Kael',group:'central',type:'danger',label:'Desierto',x:.582,y:.783,description:'Una península árida de arena, piedra y ruinas antiguas. Bajo las Ruinas de Kael permanece el rastro de Murmex, lejos de los bosques y las ciudades del norte.',children:['Ruinas de Kael','Murmex dormido'],views:[view('kael','Desierto de Kael · el arco y la costa')]},
 {id:'puerto-libar',name:'Puerto de Libar',group:'central',type:'city',label:'Puerto',x:.651,y:.602,description:'En la costa oriental, un pequeño puerto se reconoce por su gran palacio. Los muelles, las embarcaciones y el bosque cercano completan el paisaje de Libar.',children:['Palacio de Libar','Puerto pesquero'],views:[view('puerto-libar','Puerto de Libar · el palacio frente al mar')]},
 {id:'roca-guardian',name:'La Roca del Guardián',group:'central',type:'danger',label:'Cárcel de los Ecos Prohibidos',x:.354,y:.803,description:'Una roca gigantesca con una entrada custodiada. Lomira es el pequeño tramo de tierra unido a la roca; bajo ella se encuentra la cárcel de los Ecos Prohibidos.',children:['Lomira'],views:[view('guardian-lomira','La Roca del Guardián y Lomira')]},
 {id:'reino-kaeldor',name:'Reino de Kaeldor',group:'voranor',type:'city',label:'Reino',x:.121,y:.371,description:'El reino de Kaeldor se extiende entre las montañas y los bosques de Voranor, las Tierras del Ocaso. Al pie de sus torres oscuras, las casas, los puentes y los caminos de su pueblo recorren el valle.',children:[],views:[view('kaeldor','Kaeldor · el palacio y su pueblo')]},
 {id:'bosques-sombrales',name:'Bosques Sombrales',group:'voranor',type:'region',label:'Bosques',x:.097,y:.471,description:'Bosques densos bajo las montañas de Voranor. La bruma recorre las copas y abre, a lo lejos, pequeñas vistas hacia la costa.',children:[],views:[view('sombrales','Bosques Sombrales · entre niebla y montañas')]},
 {id:'islas-brumas',name:'Islas Brumas',group:'voranor',type:'region',label:'Archipiélago',x:.058,y:.558,description:'Frente a las costas de Voranor, las Islas Brumas aparecen entre la niebla y el oleaje del oeste. Sus islotes rocosos están cubiertos de vegetación.',children:[],views:[view('brumas','Islas Brumas · el archipiélago')]},
 {id:'reino-drakonia',name:'Reino de Drakonia',group:'thalkras',type:'city',label:'Reino',x:.15,y:.797,description:'El reino de piedra oscura de Thalkras ocupa un territorio de montañas y tierra ocre junto al mar. A los pies de su palacio, el pueblo se extiende por las laderas hasta la costa. Más al sur se abren las Llanuras Infinitas.',children:[],views:[view('drakonia','Drakonia · el palacio, el pueblo y la costa')]},
 {id:'llanuras-infinitas',name:'Llanuras Infinitas',group:'thalkras',type:'region',label:'Llanuras',x:.221,y:.888,description:'Grandes extensiones abiertas de hierba dorada en las Tierras del Sur-Oeste. Las llanuras se prolongan hasta los acantilados y la costa de Thalkras.',children:[],views:[view('llanuras','Las Llanuras Infinitas al atardecer')]},
 {id:'reino-luxoria',name:'Reino de Luxoria',group:'elyndor',type:'city',label:'Reino',x:.849,y:.361,description:'En Elyndor, las Tierras del Amanecer, el Reino de Luxoria se alza entre montañas y colinas. Su pueblo rodea las terrazas del palacio, con plazas, puentes y casas de piedra clara. Al este y al sur se extienden los bosques de Ysara y el territorio de la Montaña de Fuego.',children:[],views:[view('luxoria','Luxoria · el palacio y la ciudad del Amanecer')]},
 {id:'selva-ysara',name:'Gran Selva de Ysara',group:'elyndor',type:'region',label:'Selva',x:.92,y:.481,description:'La gran selva cubre el este de Elyndor. Un paisaje de vegetación espesa y brumas que acompaña el relieve del continente hasta el mar.',children:[],views:[view('ysara','Ysara · la gran selva')]},
 {id:'montana-fuego',name:'Montaña de Fuego',group:'elyndor',type:'danger',label:'Volcán',x:.85,y:.558,description:'Un volcán junto a la costa meridional de Elyndor. Las laderas oscuras, la lava y el mar marcan el extremo de las Tierras del Amanecer.',children:[],views:[view('fuego','La Montaña de Fuego y su costa volcánica')]},
 {id:'reino-azzura',name:'Reino de Azzura',group:'solenia',type:'city',label:'Reino',x:.858,y:.781,description:'Azzura se alza sobre la costa de Solenia. El pueblo rodea su palacio claro y desciende hasta un pequeño puerto. Los caminos del interior llegan a montañas, bosques y valles.',children:[],views:[view('azzura','Azzura · el palacio y el pueblo costero')]},
 {id:'bosque-luminar',name:'Bosque de Luminar',group:'solenia',type:'region',label:'Bosque y lago',x:.765,y:.83,description:'Entre los bosques de Solenia se encuentra un único lago, rodeado de vegetación. La luz sobre el agua da identidad a este rincón de Luminar.',children:[],views:[view('luminar','Luminar · el lago en el bosque')]},
 {id:'tierras-heladas',name:'Tierras Heladas del Norte',group:'norte',type:'danger',label:'Región polar',x:.489,y:.14,description:'Al otro lado del Mar Glacial del Norte, las montañas nevadas y el hielo se extienden hasta el horizonte. Es el extremo frío del mundo conocido.',children:[],views:[view('tierras-heladas','Tierras Heladas · montañas y mar glacial')]},
 {id:'islas-tronox',name:'Islas de Tronox',group:'mares',type:'region',label:'Archipiélago',x:.66,y:.422,description:'Tronox Mayor y Tronox Menor se encuentran frente a la costa oriental del Continente Central. Sus construcciones se elevan entre islas, canales y aguas abiertas.',children:['Tronox Mayor','Tronox Menor'],views:[view('tronox','Tronox Mayor y Tronox Menor')]},
 {id:'islas-aureas',name:'Islas Áureas',group:'mares',type:'region',label:'Islas de comerciantes',x:.431,y:.938,description:'Pequeñas islas comerciales en el Mar del Sur, frente al Continente Central. Sus puertos conectan las rutas que recorren las costas de Cetrios.',children:[],views:[view('islas-aureas','Islas Áureas · puertos de comerciantes')]},
 {id:'mar-oeste',name:'Mar del Oeste',group:'mares',type:'danger',label:'Mar',x:.246,y:.51,description:'Entre Voranor y el Continente Central se abre el Mar del Oeste. Sus aguas profundas, costas rocosas y nieblas forman una frontera entre ambos territorios.',children:[],views:[view('mar-oeste','Mar del Oeste · aguas y costas lejanas')]}
 ];
 const streets={
 'aethrion':'El puente del palacio','liedor':'El pan de la plaza','cicus':'El mercado del río',
 'velmor':'El mercado de invierno','pesero-hielo':'Junto al molino','darvanis':'La calle del herrero',
 'korvan':'Guardianes del Claro del Eco','eldra':'Entre góndolas y puentes','arden':'El sendero del valle',
 'serynth':'Las herboristas de la puerta','vorlen':'El regreso del rebaño','kael':'La caravana de las ruinas',
 'puerto-libar':'Los pescadores del muelle','guardian-lomira':'La orilla de Lomira','kaeldor':'Música sobre el puente',
 'sombrales':'Faroles entre los pinos','brumas':'El desembarco','drakonia':'El taller de fundición',
 'llanuras':'Las huellas de las carretas','luxoria':'El mercado de flores','ysara':'El puente colgante',
 'fuego':'Al pie del volcán','azzura':'Los carpinteros del puerto','luminar':'A orillas del lago',
 'tierras-heladas':'El cruce del hielo','tronox':'Ante las rejas de la fortaleza',
 'islas-aureas':'Los puestos de fruta','mar-oeste':'A bordo del velero'
 }
 for(const p of places){
  const key=p.id==='roca-guardian'?'guardian-lomira':p.id.replace(/^(reino|islas|lagos|colinas|desierto|bosques|bosque|valle|selva|montana)-/,'')
  const stem=({'islas-aureas':'islas-aureas','llanuras-infinitas':'llanuras'})[p.id]||key
  if(!streets[stem])throw Error('Falta la vista de '+p.name)
  if(p.id==='darvanis')p.views.push(view('vida-entrada','La llegada a Darvanis','La fortaleza de Darvanis al final del camino de carretas'))
  p.views.push(view('vida-'+stem,streets[stem],p.name+' · '+streets[stem]))
 }

 places.forEach(p=>{p.heraldry=heraldry[p.id]||heraldry[p.parent]||null;});
 // These scenes are artistic 360° recreations. Links indicate viewpoint changes,
 // not surveyed routes or a continuously navigable 3D model.
 const scene=(id,name,file,links=[])=>({id,name,src:asset('assets/'+file+'.webp'),projection:'equirectangular',yaw:0,pitch:0,links});
 const tours={
  aethrion:[
   scene('puente','El puente de entrada','pano-aethrion-puente',[{to:'plaza',yaw:0,pitch:-.18,label:'Avanzar a la plaza'}]),
   scene('plaza','La plaza de la ciudad','pano-aethrion-plaza',[{to:'palacio',yaw:0,pitch:-.18,label:'Avanzar al palacio'},{to:'puente',yaw:Math.PI,pitch:-.18,label:'Volver al puente'}]),
   scene('palacio','Frente al Palacio Negro','pano-aethrion-palacio',[{to:'plaza',yaw:Math.PI,pitch:-.18,label:'Volver a la plaza'}])
  ],
  liedor:[scene('terrazas','Las terrazas de Liedor','pano-liedor')],
  cicus:[scene('muelles','Los muelles de Cicus','pano-cicus')]
 };
 window.CETRIOS={groups,places,tours,map:asset('assets/mapa.webp'),version:'2026.12.13.3'};
})();

