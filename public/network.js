// MRT Corp 2026 revised scheme. Names and codes are official. Chinese search
// aliases, nearby localities and example road/sector associations are editorial.
// Keep legacy keys so existing events, feedback, notices and links remain valid.
const rows = [
  ['A01','psr-a','PSR-A','矽岛','Silicon Island','PSR-A'],
  ['S02','permatang-damar-laut','Permatang Damar Laut','峇东','Bayan Lepas','Jalan Permatang Damar Laut'],
  ['S03','airport','Penang International Airport','槟城国际机场','Bayan Lepas','Jalan Lapangan Terbang Antarabangsa Pulau Pinang'],
  ['S04','sungai-tiram','Sungai Tiram','过山河','Bayan Lepas','Jalan Sungai Tiram'],
  ['S05','fiz-south','FIZ South','自由工业区南','Bayan Lepas','Jalan Sultan Azlan Shah'],
  ['S06','fiz-north','FIZ North','自由工业区北','Bayan Lepas','Jalan Sultan Azlan Shah'],
  ['S07','bayan-baru','Jalan Tengah','登雅路（峇央峇鲁）','Bayan Baru','Jalan Tengah'],
  ['S08','spice','SPICE','槟城国际会展中心','Bayan Baru','Jalan Tun Dr Awang'],
  ['S09','bukit-jambul','Bukit Jambul','武吉占姆','Bukit Jambul','Jalan Tun Dr Awang'],
  ['S10','sungai-nibong','Sungai Nibong','双溪里蒙','Sungai Nibong','Jalan Sultan Azlan Shah'],
  ['S11','sungai-dua','Sungai Dua','双溪赖','Sungai Dua','Jalan Sungai Dua'],
  ['S12','batu-uban','Batu Uban','峇都蛮','Batu Uban','Jalan Batu Uban'],
  ['S13','usm','Jalan Universiti','大学路（理大）','USM','Jalan Universiti'],
  ['S14','gelugor','Gelugor','牛汝莪','Gelugor','Jalan Sultan Azlan Shah'],
  ['S15','penang-waterfront','Penang Waterfront','槟城滨海区','The Light City','Lebuh Tunku Kudin'],
  ['S16','jelutong','East Jelutong','日落洞东','Jelutong','Jalan Jelutong'],
  ['S17','sungai-pinang','Sungai Pinang','双溪槟榔','Sungai Pinang','Jalan Sungai Pinang'],
  ['S18','sri-pinang','Bandar Sri Pinang','斯里槟榔镇','Bandar Sri Pinang','Jalan Jelutong'],
  ['S19','macallum','Macallum','五条路','George Town','Lebuh Macallum'],
  ['S20','komtar','KOMTAR','光大','George Town','Jalan Penang'],
  ['S30','bagan-luar','Jalan Bagan Luar','峇眼鲁亚路','Butterworth','Jalan Bagan Luar'],
  ['S31','penang-sentral','Penang Sentral','槟城中环广场','Butterworth','Jalan Pantai']
];

export const network = rows.map(([code,id,name,zh,area,road],index) => ({
  code, id, name, zh, area, road, provisional: code === 'A01' || code === 'S30',
  // Macallum forks towards KOMTAR and Butterworth.
  parent: code === 'S30' ? 'macallum' : rows[index-1]?.[1] ?? null
}));

const byId = new Map(network.map(s => [s.id,s]));
function ancestors(id) {
  const path = [];
  for (let s=byId.get(id); s; s=byId.get(s.parent)) path.push(s.id);
  return path;
}

// Include provisional sites for construction coverage, never as operating stops.
export function routeBetween(from, to) {
  const a=ancestors(from), b=ancestors(to);
  if (!a.length || !b.length) return [];
  while (a.length > 1 && b.length > 1 && a.at(-2) === b.at(-2)) {
    a.pop();
    b.pop();
  }
  return [...a,...b.slice(0,-1).reverse()];
}
