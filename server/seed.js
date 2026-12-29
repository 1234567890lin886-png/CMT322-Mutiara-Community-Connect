import {network} from '../public/network.js';

// Keep Part A examples separate from the versioned reference catalog.
const roads = [
  {name:'Jalan Penang',station:'komtar'},
  {name:'Lebuh Macallum',station:'macallum'},
  {name:'Jalan Jelutong',station:'sri-pinang'},
  {name:'Jalan Sultan Azlan Shah',station:'usm'},
  {name:'Jalan Universiti',station:'usm'},
  {name:'Jalan Tengah',station:'bayan-baru'},
  {name:'Jalan Mahsuri',station:'bayan-baru'},
  {name:'Jalan Perak',station:'jelutong'}
];
const notices = [
  {id:'n1',station:'komtar',road:'Jalan Penang',title:'光大站区道路导流与西侧车道缩减',type:'Lane Reduction',level:'medium',levelText:'中度影响',start:'2026-10-28T09:00',end:'2026-11-18T18:00',period:'day',people:'通勤者、巴士乘客及周边商户',detail:'靠近 Komtar 的西侧车道缩减，巴士站入口维持开放。',route:['从 Jalan Penang 北向车流提前驶入 Jalan Burmah。','经 Jalan Transfer 接回目的地区域。','步行前往光大请使用设有护栏的东侧通道。']},
  {id:'n2',station:'usm',road:'Jalan Sultan Azlan Shah',title:'理大段夜间高架桥吊装临时封路',type:'Road Closure',level:'high',levelText:'高优先级',start:'2026-11-01T22:00',end:'2026-11-05T05:00',period:'night',people:'夜间驾驶者、理大校区访客',detail:'理大校门附近施工范围夜间暂时封闭，现场提供交通指引。',route:['北向车辆在指定路口转入 Jalan Universiti。','沿 Jalan Universiti 通过校区外围后接回主路。','大型车辆请依现场交警指示行驶。']},
  {id:'n3',station:'macallum',road:'Lebuh Macallum',title:'五条路人行横道迁移及路口施工',type:'Lane Reduction',level:'medium',levelText:'中度影响',start:'2026-10-30T08:00',end:'2026-11-12T18:00',period:'day',people:'步行居民、骑行者及餐饮店顾客',detail:'原斑马线暂停使用，东侧约 80 米处设临时过街点。',route:['车辆沿 Lebuh Macallum 保留车道低速行驶。','行人沿围挡外护栏向东步行约 80 米。','在配有引导员的临时斑马线过街。']},
  {id:'n4',station:'jelutong',road:'Jalan Jelutong',title:'日落洞路口桥墩施工与车道收窄',type:'Lane Reduction',level:'medium',levelText:'中度影响',start:'2026-11-01T07:00',end:'2026-11-24T19:00',period:'day',people:'上班通勤者、学校接送车辆',detail:'靠近 East Jelutong 的道路由三车道调整为两车道。',route:['高峰时段可经 Jalan Perak 避开施工交汇处。','由 Jalan Perak 转入 Jalan Sungai Pinang。','根据现场标志接回 Jalan Jelutong。']},
  {id:'n5',station:'bayan-baru',road:'Jalan Tengah',title:'登雅路夜间管线迁移作业',type:'Night Works',level:'low',levelText:'低度影响',start:'2026-11-02T21:00',end:'2026-11-08T05:30',period:'night',people:'沿街居民、夜间商家及配送司机',detail:'夜间进行短时机械作业，行人通道保持开放。',route:['从 Jalan Tengah 出发先转入 Jalan Mahsuri。','沿 Jalan Mahsuri 行驶至下一个开放路口。','依临时路牌返回原行驶方向。']},
  {id:'n6',station:'sri-pinang',road:'Jalan Jelutong',title:'斯里槟榔镇站区路口短时全封闭',type:'Road Closure',level:'high',levelText:'高优先级',start:'2026-11-05T23:00',end:'2026-11-06T05:00',period:'night',people:'夜间机动车、配送车辆',detail:'桥墩设备进场期间路口短时封闭，紧急车辆按现场安排通行。',route:['从 Jalan Jelutong 提前改走 Jalan Sungai Pinang。','继续经 Jalan Perak 绕过封闭路口。','从开放路口接回原路线。']}
];
const pedestrian = [
  {station:'usm',place:'Jalan Universiti · USM · 理大校门',title:'校门口天桥下方人行道临时改道',description:'原东侧人行道因围挡关闭。请从校门北侧临时护栏入口进入，沿有顶盖通道步行约 120 米后回到主路。',accessible:'可通行，临时坡道已设置',lighting:'18:30–06:30 持续照明',marshal:'07:00–09:00、17:00–20:00'},
  {station:'macallum',place:'Macallum · 五条路',title:'Lebuh Macallum 人行横道向东迁移',description:'原路口斑马线暂停使用。沿围挡向东约 80 米，到有交通锥与引导员的临时过街点。',accessible:'可通行，入口宽度约 1.5 米',lighting:'夜间设临时照明',marshal:'07:30–10:00、16:30–19:30'},
  {station:'bayan-baru',place:'Bayan Baru · Jalan Tengah',title:'商铺前步道改由停车区内侧通行',description:'施工围挡占用部分步道。请从 Jalan Mahsuri 路口进入标示的临时步道，避免在车道边缘步行。',accessible:'可通行，局部坡道较缓',lighting:'18:00–23:00',marshal:'08:00–11:00、16:00–19:00'}
];
const businesses = [
  {station:'macallum',kind:'餐饮 · Food & Beverage',name:'Pearl Corner Kopitiam',place:'Macallum · Lebuh Macallum',parking:'Lebuh Noordin 临时停车区',walk:'从 Lebuh Macallum 东侧路口沿护栏向南约 90 米，于蓝色入口牌进入。'},
  {station:'usm',kind:'医疗 · Clinic',name:'Gelugor Care Clinic',place:'Jalan Universiti · USM',parking:'Jalan Universiti 公共停车位',walk:'从 Jalan Universiti 北侧路口走临时坡道，沿有顶盖通道步行约 60 米。'},
  {station:'bayan-baru',kind:'便利店 · Convenience',name:'Bayan Baru Mini Mart',place:'Bayan Baru · Jalan Tengah',parking:'Jalan Mahsuri 临时停车区',walk:'从 Jalan Mahsuri 路口进入行人通道，经过第二个围挡缺口向右转。'},
  {station:'jelutong',kind:'餐饮 · Food & Beverage',name:'Jelutong Noodle House',place:'Jelutong · Jalan Jelutong',parking:'Jalan Perak 公共停车区',walk:'从 Jalan Perak 交汇处沿店铺侧护栏步行约 100 米，入口保持开放。'}
];
const exampleTickets = [
  {id:'LRT-2026-001',name:'Tan Wei Ming',contact:'tan.wei.ming@community.test',role:'Resident',station:'macallum',road:'Lebuh Macallum',category:'人行道受阻',urgency:'中度影响',description:'五条路原人行横道关闭后，临时过街标志不够显眼。',status:0,created:'2026-11-02T09:15:00',events:[{time:'2026-11-02T09:15:00',reply:'已收到居民关于临时过街点的反馈。'},null,null,null]},
  {id:'LRT-2026-002',name:'Nurul Aina',contact:'nurul.aina@community.test',role:'Commuter',station:'usm',road:'Jalan Sultan Azlan Shah',category:'封路标志不清',urgency:'中度影响',description:'理大路口夜间封路提示设置位置过近，驾驶者反应时间不足。',status:2,created:'2026-10-30T19:40:00',events:[{time:'2026-10-30T19:40:00',reply:'已收到夜间封路标志问题。'},{time:'2026-10-31T10:20:00',reply:'项目团队已实地核对路口提前提示距离。'},{time:'2026-11-01T14:10:00',reply:'已转交交警与市政厅，协调提前增设反光提示牌。'},null]},
  {id:'LRT-2026-003',name:'Lim Kopitiam Owner',contact:'lim.kopitiam@community.test',role:'Local Business Owner',station:'bayan-baru',road:'Jalan Tengah',category:'商铺入口被挡',urgency:'一般咨询',description:'围挡遮挡便利店入口，希望增加由停车区至店面的标识。',status:3,created:'2026-10-24T11:00:00',events:[{time:'2026-10-24T11:00:00',reply:'已收到商铺入口指引问题。'},{time:'2026-10-25T09:30:00',reply:'项目团队已确认入口牌被围挡遮挡。'},{time:'2026-10-26T15:10:00',reply:'已与市政厅确认临时步行入口位置。'},{time:'2026-10-28T16:30:00',reply:'已重新设置入口牌和停车区步行指示，现场复查完成。'}]}
];
const walkDetails=[{original:'东侧人行道因围挡关闭',alternative:'校门北侧临时护栏入口，经有顶盖通道回到主路',distance:'~120 m'},{original:'原路口斑马线暂停使用',alternative:'沿围挡向东至临时过街点',distance:'~80 m'},{original:'商铺前步道部分受围挡影响',alternative:'从 Jalan Mahsuri 路口进入临时步道',distance:'本演示未确认'}];
pedestrian.forEach((p,i)=>Object.assign(p,{period:'本演示未确认',...walkDetails[i]}));

export function fixtures(db) {
  const entries = [];
  for (const [kind, records] of Object.entries({notices, pedestrian, businesses})) {
    records.forEach((item,index) => {
      const id = item.id || kind + '-' + (index + 1);
      entries.push(db.prepare('INSERT OR IGNORE INTO catalog(kind,id,data) VALUES(?,?,?)')
        .bind(kind, id, JSON.stringify({...item,id})));
    });
  }
  for (const t of exampleTickets) {
    entries.push(db.prepare('INSERT OR IGNORE INTO tickets(id,example,data) VALUES(?,1,?)')
      .bind(t.id, JSON.stringify(t)));
  }
  return entries;
}

// Install reference data atomically on both old and new SQLite/D1 databases.
// No destructive reset or replay of editable fixtures on existing installations.
export async function ensureNetwork(db) {
  const version = 'pml-2026-22-v3';
  if (await db.prepare('SELECT 1 FROM setup WHERE name=?').bind(version).first()) return;
  const statements = [];
  const upsert = (kind,id,item) => statements.push(db.prepare(
    'INSERT INTO catalog(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data'
  ).bind(kind,id,JSON.stringify({...item,id})));
  for (const station of network) {
    upsert('stations',station.id,station);
    if (!roads.some(r => r.station === station.id && r.name === station.road)) {
      upsert('roads','main-'+station.code,{station:station.id,name:station.road});
    }
  }
  roads.forEach((road,i) => upsert('roads','roads-'+(i+1),road));
  // Correct only the original examples, never an administrator's revision.
  for (const [kind,id,station,path,oldValue,newValue] of [
    ['notices','n4','jelutong','$.detail','靠近 Bandar Sri Pinang 的道路由三车道调整为两车道。','靠近 East Jelutong 的道路由三车道调整为两车道。'],
    ['notices','n5','bayan-baru','$.title','丁加路夜间管线迁移作业','登雅路夜间管线迁移作业'],
    ['notices','n6','sri-pinang','$.title','双溪槟榔站区路口短时全封闭','斯里槟榔镇站区路口短时全封闭'],
    ['pedestrian','pedestrian-1','usm','$.place','Gelugor / USM · 理大校门','Jalan Universiti · USM · 理大校门'],
    ['businesses','businesses-2','usm','$.place','Gelugor / USM · Jalan Universiti','Jalan Universiti · USM']
  ]) {
    statements.push(db.prepare(`UPDATE catalog SET data=json_set(data,?,?)
      WHERE kind=? AND id=? AND json_extract(data,'$.station')=?
      AND json_extract(data,?)=? AND json_extract(data,'$.updatedAt') IS NULL`)
      .bind(path,newValue,kind,id,station,path,oldValue));
  }
  statements.push(db.prepare('INSERT OR IGNORE INTO setup(name) VALUES(?)').bind(version));
  await db.batch(statements);
}
