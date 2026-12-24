/* Offline Chinese, English and Bahasa Melayu interface translations. */
(() => {
  'use strict';
  const rows = `
珍珠线 · 社区连线¦Mutiara Community Connect¦Komuniti Laluan Mutiara
社区施工与通行¦Construction and local access¦Kerja dan akses komuniti
珍珠线¦Mutiara Line¦Laluan Mutiara
珍珠线社区平台首页¦Mutiara community platform home¦Laman utama platform komuniti Mutiara
中文¦Chinese¦Bahasa Cina
英语¦English¦Bahasa Inggeris
马来语¦Malay¦Bahasa Melayu
案例¦Case¦Kes
珍珠角咖啡店¦Pearl Corner Kopitiam¦Kopitiam Sudut Mutiara
牛汝莪关怀诊所¦Gelugor Care Clinic¦Klinik Penjagaan Gelugor
峇央峇鲁迷你市场¦Bayan Baru Mini Mart¦Pasar Mini Bayan Baru
日落洞面馆¦Jelutong Noodle House¦Kedai Mi Jelutong
路线总览¦Line Overview¦Laluan
施工日程¦Construction Schedule¦Kerja
通行指南¦Access Guide¦Akses
提交反馈¦Submit Feedback¦Maklum balas
进度追踪¦Case Tracking¦Jejak kes
主导航¦Main navigation¦Navigasi utama
页脚导航¦Footer navigation¦Navigasi pengaki
打开导航¦Open navigation¦Buka navigasi
关闭导航¦Close navigation¦Tutup navigasi
语言切换 / Language / Bahasa¦Language switch¦Tukar bahasa
交通提醒¦Traffic alert¦Makluman trafik
紧急交通通告¦Urgent traffic notice¦Notis trafik segera
关闭交通通告¦Dismiss traffic notice¦Tutup notis trafik
紧急通告：Jalan Sultan Azlan Shah 夜间高架桥吊装，22:00–05:00 请按现场标志绕行。¦Urgent notice: Overnight viaduct lifting on Jalan Sultan Azlan Shah, 22:00–05:00. Follow on-site diversion signs.¦Notis segera: Kerja mengangkat struktur jejambat pada waktu malam di Jalan Sultan Azlan Shah, 22:00–05:00. Ikut papan tanda lencongan di lokasi.
查看详情 →¦View details →¦Lihat butiran →
槟城珍珠线 · 社区信息与反馈平台¦Penang Mutiara Line · Community Information & Feedback Platform¦Laluan Mutiara Pulau Pinang · Platform Maklumat dan Maklum Balas Komuniti
每一段路况，¦Changes on the road¦Setiap perubahan jalan
都与你的日常有关。¦affect your daily journey.¦mempengaruhi hari anda.
查施工、看绕行、找商铺入口，也让社区声音得到回应。路线从光大延伸至峇央峇鲁，信息按所在地清晰呈现。¦Check works, diversions and shop access, and see how community concerns are answered. Find information by area from KOMTAR to Bayan Baru.¦Semak kerja pembinaan, lencongan dan akses kedai serta lihat maklum balas komuniti ditangani. Cari maklumat mengikut kawasan dari KOMTAR ke Bayan Baru.
搜索站点或路名¦Search station or road¦Cari stesen atau jalan
搜索站点或道路，例如 USM / Jalan Tengah¦Search a station or road, e.g. USM / Jalan Tengah¦Cari stesen atau jalan, cth. USM / Jalan Tengah
搜索通告¦Search notices¦Cari notis
查看今日封路¦View today's closures¦Lihat penutupan hari ini
提交社区反馈¦Submit community feedback¦Hantar maklum balas komuniti
槟城真实道路底图与六个可点击的珍珠线社区节点¦Real Penang road map with six clickable Mutiara community locations¦Peta jalan sebenar Pulau Pinang dengan enam lokasi komuniti Mutiara yang boleh diklik
槟城 George Town 至 Bayan Baru 的真实道路底图¦Real road map from George Town to Bayan Baru, Penang¦Peta jalan sebenar dari George Town ke Bayan Baru, Pulau Pinang
真实道路底图 · 社区位置参考¦Real roads · approximate community locations¦Jalan sebenar · lokasi komuniti anggaran
选择地图上的社区节点¦Choose a community location on the map¦Pilih lokasi komuniti pada peta
查看 Komtar 光大周边状态¦View status around KOMTAR¦Lihat status sekitar KOMTAR
查看 Macallum 五条路周边状态¦View status around Macallum¦Lihat status sekitar Macallum
查看 Bandar Sri Pinang 双溪槟榔周边状态¦View status around Bandar Sri Pinang¦Lihat status sekitar Bandar Sri Pinang
查看 Jelutong 日落洞周边状态¦View status around Jelutong¦Lihat status sekitar Jelutong
查看 Gelugor / USM 理大周边状态¦View status around Gelugor / USM¦Lihat status sekitar Gelugor / USM
查看 Bayan Baru 峇央峇鲁周边状态¦View status around Bayan Baru¦Lihat status sekitar Bayan Baru
平台数据概览¦Platform statistics¦Statistik platform
当前活跃施工区¦Active work zones¦Zon kerja aktif
今日临时改道路段¦Temporary diversions today¦Lencongan sementara hari ini
受保障营业商铺¦Shops kept accessible¦Kedai dengan akses terjamin
本月已解决社区反馈¦Community cases resolved this month¦Kes komuniti selesai bulan ini
沿线站点动态¦Status along the line¦Status sepanjang laluan
选择站点，查看周边施工及通行安排。¦Select a location to see nearby works and access arrangements.¦Pilih lokasi untuk melihat kerja berdekatan dan aturan akses.
全部施工通告 ↗¦All construction notices ↗¦Semua notis pembinaan ↗
站点选择¦Station selection¦Pilihan stesen
你现在需要什么？¦What do you need now?¦Apa yang anda perlukan sekarang?
施工与封路¦Construction and road closures¦Kerja dan penutupan jalan
按地点、影响类型和时间筛选最新施工通告。¦Filter the latest construction notices by location, impact and time.¦Tapis notis pembinaan terkini mengikut lokasi, kesan dan masa.
查看日程 →¦View schedule →¦Lihat jadual →
步行与商铺¦Walking routes and shop access¦Laluan pejalan kaki dan kedai
找到安全人行通道、营业店铺和临时停车点。¦Find safe walking routes, open shops and temporary parking.¦Cari laluan pejalan kaki selamat, kedai yang dibuka dan parkir sementara.
查看指南 →¦View guide →¦Lihat panduan →
报告社区问题¦Report a community issue¦Laporkan isu komuniti
几分钟内提交问题，获得可追踪的工单编号。¦Submit an issue in minutes and get a trackable case ID.¦Hantar isu dalam beberapa minit dan dapatkan nombor kes untuk dijejaki.
开始反馈 →¦Start a report →¦Mulakan laporan →
追踪处理进度¦Track case progress¦Jejak perkembangan kes
查看项目团队与市政、交警部门的处理记录。¦See updates from the project team, city council and traffic police.¦Lihat kemas kini daripada pasukan projek, majlis bandaraya dan polis trafik.
查询工单 →¦Track a case →¦Jejak kes →
© 2026 珍珠线社区连线 · 槟城轻快铁珍珠线¦© 2026 Mutiara Community Connect · Penang LRT Mutiara Line¦© 2026 Komuniti Laluan Mutiara · LRT Laluan Mutiara Pulau Pinang
连接项目团队、政府部门与周边社区的官方沟通平台¦Official communication platform connecting the project team, government agencies and surrounding communities¦Platform komunikasi rasmi yang menghubungkan pasukan projek, agensi kerajaan dan komuniti setempat
首页 | 槟城轻快铁珍珠线社区平台¦Home | Penang LRT Mutiara community platform¦Utama | Platform komuniti LRT Laluan Mutiara Pulau Pinang
施工日程 | 槟城轻快铁珍珠线社区平台¦Construction Schedule | Penang LRT Mutiara community platform¦Jadual | Platform komuniti LRT Laluan Mutiara Pulau Pinang
通行指南 | 槟城轻快铁珍珠线社区平台¦Access guide | Penang LRT Mutiara community platform¦Panduan akses | Platform komuniti LRT Laluan Mutiara Pulau Pinang
提交反馈 | 槟城轻快铁珍珠线社区平台¦Feedback | Penang LRT Mutiara community platform¦Maklum balas | Platform komuniti LRT Laluan Mutiara Pulau Pinang
进度追踪 | 槟城轻快铁珍珠线社区平台¦Tracker | Penang LRT Mutiara community platform¦Penjejakan | Platform komuniti LRT Laluan Mutiara Pulau Pinang
施工日程与临时封路¦Construction schedule and road closures¦Jadual pembinaan dan penutupan jalan
按站点、影响类型与时段实时查询施工通告与推荐绕行路线，出行请配合现场交通指引。¦Find construction notices and recommended diversions by station, impact and time. Follow on-site traffic directions when travelling.¦Cari notis pembinaan dan laluan lencongan yang disyorkan mengikut stesen, jenis kesan dan masa. Ikut arahan trafik di lokasi semasa perjalanan.
站点 / 路段¦Station / road¦Stesen / jalan
所有地点¦All locations¦Semua lokasi
影响类型¦Impact type¦Jenis kesan
全部类型¦All types¦Semua jenis
全封闭 Road Closure¦Full road closure¦Penutupan jalan
车道缩减 Lane Reduction¦Lane reduction¦Pengurangan lorong
夜间施工 Night Works¦Overnight construction¦Kerja malam
施工时段¦Construction period¦Tempoh kerja
所有时段¦All periods¦Semua tempoh
今日受影响¦Affected today¦Terjejas hari ini
日间施工¦Daytime construction¦Kerja siang
夜间施工¦Overnight construction¦Kerja malam
即将开始¦Upcoming¦Akan bermula
清除筛选¦Clear filters¦Kosongkan penapis
6 条通告¦6 notices¦6 notis
数据更新：2026 年 11 月 2 日 · 实时同步¦Updated: 2 November 2026 · Live sync¦Dikemas kini: 2 November 2026 · Penyegerakan masa nyata
走得到，也找得到。¦Access that works for everyone.¦Akses yang memudahkan semua.
施工期间的步行路线、无障碍通道和商铺入口信息，按实际使用场景整理。¦Walking routes, step-free access and shop entrances during construction, organised around everyday needs.¦Laluan pejalan kaki, akses tanpa halangan dan pintu masuk kedai semasa pembinaan, disusun mengikut keperluan harian.
通行指南视图¦Access guide views¦Paparan panduan akses
行人安全通道变更¦Pedestrian route changes¦Perubahan laluan pejalan kaki
周边商铺营业与进店指南¦Local shops and how to reach them¦Panduan kedai yang dibuka dan akses masuk
行人安全通道¦Safe pedestrian routes¦Laluan pejalan kaki selamat
留意围挡入口和指引员，夜间请走有照明的标示路线。¦Look for barrier openings and marshals. At night, use signed, lit routes.¦Perhatikan bukaan penghadang dan petugas. Pada waktu malam, gunakan laluan bertanda yang berlampu.
3 条通道信息¦3 route updates¦3 maklumat laluan
商铺营业与进店¦Shop opening information and access¦Kedai yang dibuka dan akses masuk
施工围挡周边正常营业商铺名录、替代停车区域及步行进店指引。¦Open shops near construction hoardings, alternative parking and walking directions to entrances.¦Senarai kedai yang dibuka berhampiran penghadang pembinaan, parkir alternatif dan panduan berjalan ke pintu masuk.
4 家受保障商铺¦4 supported shops¦4 kedai yang mendapat sokongan
告诉我们，哪里需要改善。¦Tell us what needs improving.¦Beritahu kami perkara yang perlu diperbaiki.
提供地点与具体情况，系统将自动生成可追踪的社区反馈工单。紧急危险请直接联系现场人员或当地紧急服务。¦Provide the location and details. The system will create a trackable community feedback case. For immediate danger, contact on-site staff or local emergency services.¦Berikan lokasi dan butiran. Sistem akan menjana kes maklum balas komuniti yang boleh dijejaki. Jika terdapat bahaya segera, hubungi petugas di lokasi atau perkhidmatan kecemasan setempat.
关于你¦About you¦Tentang anda
用于识别反馈来源及后续联络。¦So we can identify and follow up on your report.¦Untuk mengenal pasti laporan anda dan menghubungi anda semula.
姓名¦Name¦Nama
你的姓名¦Your name¦Nama anda
邮箱或电话¦Email or phone¦E-mel atau telefon
name@domain.com 或 +60 号码¦name@domain.com or +60 number¦name@domain.com atau nombor +60
你的身份¦Your role¦Peranan anda
周边居民¦Resident¦Penduduk sekitar
日常通勤者¦Commuter¦Pengguna harian
本地商家¦Local business owner¦Pemilik perniagaan tempatan
其他公众¦Other member of the public¦Orang awam lain
问题位置与情况¦Location and issue¦Lokasi dan isu
位置越准确，越容易安排对应部门处理。¦A precise location helps the right team respond.¦Lokasi yang tepat membantu pasukan yang betul bertindak.
关联站点¦Related station¦Stesen berkaitan
请选择站点¦Select a station¦Pilih stesen
具体路段¦Road section¦Jalan khusus
请选择路段¦Select a road¦Pilih jalan
问题类别¦Issue category¦Kategori isu
请选择类别¦Select a category¦Pilih kategori
封路标志不清¦Unclear road closure signs¦Papan tanda penutupan tidak jelas
人行道受阻¦Blocked pedestrian route¦Laluan pejalan kaki terhalang
商铺入口被挡¦Shop entrance blocked¦Pintu masuk kedai terhalang
施工噪音与粉尘¦Construction noise and dust¦Bunyi bising dan habuk pembinaan
安全隐患¦Safety hazard¦Bahaya keselamatan
紧急程度¦Urgency¦Tahap keperluan segera
请选择程度¦Select urgency¦Pilih tahap keperluan segera
一般咨询¦General enquiry¦Pertanyaan umum
中度影响¦Moderate impact¦Kesan sederhana
紧急安全问题¦Urgent safety issue¦Isu keselamatan segera
详细情况¦Details¦Butiran
请描述确切位置、发生时间、对通行或营业的影响……¦Describe the exact location, time and impact on access or business…¦Huraikan lokasi tepat, masa dan kesan terhadap akses atau perniagaan…
现场照片（可选）¦Site photo (optional)¦Foto lokasi (pilihan)
选择本地图片¦Choose an image¦Pilih imej
JPG、PNG 或 WebP；自动优化上传尺寸，最大 8 MB¦Choose a JPG, PNG or WebP image up to 8 MB. The image will be resized automatically.¦JPG, PNG atau WebP; saiz muat naik dioptimumkan secara automatik, maksimum 8 MB
提交后系统将立即生成工单编号，并同步分派至工程项目组与相关市政部门。¦After submission, the system will immediately issue a case ID and assign the case to the project team and relevant city agencies.¦Selepas dihantar, sistem akan segera menjana nombor kes dan menyalurkannya kepada pasukan projek serta agensi bandaraya yang berkaitan.
提交反馈并生成工单 →¦Submit feedback and create a case →¦Hantar maklum balas dan jana kes →
一次反馈，四步跟进¦One report, four steps¦Satu laporan, empat langkah
社区提交¦Community submission¦Laporan komuniti
即刻生成工单号¦Get a case ID immediately¦Nombor kes dijana serta-merta
确认地点与现场情况¦Confirm location and site conditions¦Sahkan lokasi dan keadaan tapak
跨部门协调¦Agency coordination¦Penyelarasan agensi
市政厅与交警协同¦City council and traffic police coordinate¦Majlis bandaraya dan polis trafik menyelaras
回复与整改¦Reply and remedy¦Jawapan dan pembetulan
在追踪页查看结果¦See the outcome in the tracker¦Lihat keputusan dalam penjejak
已有工单？查询进度 ↗¦Already have a case? Track it ↗¦Sudah ada kes? Jejakinya ↗
反馈已记录¦Feedback recorded¦Maklum balas direkodkan
请妥善保存您的工单编号，可随时在进度追踪页查询跨部门处理进展。¦Keep your case ID to check cross-agency progress on the tracker at any time.¦Simpan nombor kes anda untuk menyemak perkembangan antara agensi pada halaman penjejakan pada bila-bila masa.
一键前往追踪此工单 →¦Track this case →¦Jejak kes ini →
再提交一条反馈¦Submit another report¦Hantar laporan lain
每一条反馈，都有回音。¦Every report gets a response.¦Setiap laporan mendapat maklum balas.
查询工单处理进度，或切换协同视角查看项目团队与政府部门的处理流程。¦Check case progress or switch to the coordination view to see how the project team and government agencies respond.¦Semak perkembangan kes atau tukar ke paparan penyelarasan untuk melihat tindakan pasukan projek dan agensi kerajaan.
工单视图¦Case views¦Paparan kes
公众查询视图¦Case lookup¦Paparan awam
项目与政府协同视图¦Project and government view¦Paparan projek dan kerajaan
输入工单号查询¦Enter a case ID¦Masukkan nombor kes
例如 LRT-2026-001¦e.g. LRT-2026-001¦cth. LRT-2026-001
查询进度¦Check progress¦Semak perkembangan
近期公开工单：¦Recent public cases:¦Kes awam terkini:
社区反馈工单¦Community feedback cases¦Kes maklum balas komuniti
跨部门协同管理工作台，供轻快铁项目组、槟岛市政厅（MBPP）及交警部门更新现场核实与整改状态。¦Cross-agency workspace for the LRT project team, Penang Island City Council (MBPP) and traffic police to update site checks and remedial work.¦Ruang kerja penyelarasan antara agensi untuk pasukan projek LRT, Majlis Bandaraya Pulau Pinang (MBPP) dan polis trafik mengemas kini pemeriksaan tapak serta kerja pembetulan.
筛选状态¦Filter by status¦Tapis mengikut status
全部状态¦All statuses¦Semua status
已提交¦Submitted¦Dihantar
项目组核实¦Project team verification¦Semakan pasukan projek
部门协同¦Agency coordination¦Penyelarasan agensi
已完成¦Completed¦Selesai
工单 / 地点¦Case / location¦Kes / lokasi
类别与紧急程度¦Category and urgency¦Kategori dan tahap segera
处理状态¦Status¦Status
部门官方回复¦Official agency reply¦Jawapan rasmi agensi
操作¦Action¦Tindakan`;
  const extraRows = `
光大¦KOMTAR¦KOMTAR
五条路¦Macallum¦Macallum
双溪槟榔¦Bandar Sri Pinang¦Bandar Sri Pinang
日落洞¦Jelutong¦Jelutong
牛汝莪 / 理大¦Gelugor / USM¦Gelugor / USM
峇央峇鲁¦Bayan Baru¦Bayan Baru
工程项目团队¦Project team¦Pasukan projek
政府监管部门¦Government agency¦Agensi kerajaan
2027 年 03 月¦March 2027¦Mac 2027
2027 年 05 月¦May 2027¦Mei 2027
2027 年 07 月¦July 2027¦Julai 2027
2027 年 08 月¦August 2027¦Ogos 2027
2027 年 10 月¦October 2027¦Oktober 2027
2027 年 12 月¦December 2027¦Disember 2027
站区围挡与地下管线迁移¦Station hoarding and utility relocation¦Penghadang tapak stesen dan pemindahan utiliti
车道缩减，巴士站维持通行¦Reduced lanes; bus stop remains accessible¦Lorong dikurangkan; hentian bas masih boleh diakses
站点地基与临时围挡¦Station foundation and temporary hoarding¦Asas stesen dan penghadang sementara
人行横道临时迁移¦Temporary pedestrian crossing relocation¦Lintasan pejalan kaki dipindahkan sementara
道路导流与高架桥基础¦Traffic diversion and viaduct foundations¦Lencongan trafik dan asas jejambat
部分路段日间单车道¦Single lane on some sections by day¦Satu lorong di beberapa seksyen pada waktu siang
高架桥墩基础施工¦Viaduct pier foundation works¦Kerja asas tiang jejambat
路口车道缩减¦Reduced lanes at junction¦Lorong dikurangkan di persimpangan
高架桥吊装准备¦Preparations for viaduct lifting¦Persediaan mengangkat struktur jejambat
夜间临时封路¦Temporary overnight road closure¦Penutupan jalan sementara pada waktu malam
站区道路保护与围挡¦Road protection and station hoarding¦Perlindungan jalan dan penghadang tapak stesen
部分路口车道缩减¦Reduced lanes at some junctions¦Lorong dikurangkan di beberapa persimpangan
光大站区道路导流与西侧车道缩减¦KOMTAR traffic diversion and west-side lane reduction¦Lencongan trafik KOMTAR dan pengurangan lorong sebelah barat
理大段夜间高架桥吊装临时封路¦USM overnight closure for viaduct lifting¦Penutupan malam di USM untuk kerja mengangkat jejambat
五条路人行横道迁移及路口施工¦Macallum crossing relocation and junction works¦Pemindahan lintasan Macallum dan kerja persimpangan
日落洞路口桥墩施工与车道收窄¦Jelutong pier works and narrowed lanes¦Kerja tiang di Jelutong dan lorong disempitkan
丁加路夜间管线迁移作业¦Jalan Tengah overnight utility relocation¦Pemindahan utiliti pada waktu malam di Jalan Tengah
双溪槟榔站区路口短时全封闭¦Short full closure near Bandar Sri Pinang¦Penutupan penuh sementara berhampiran Bandar Sri Pinang
高优先级¦High priority¦Keutamaan tinggi
低度影响¦Low impact¦Kesan rendah
进行中¦In progress¦Sedang berjalan
已结束¦Ended¦Telah tamat
通勤者、巴士乘客及周边商户¦Commuters, bus passengers and nearby shops¦Pengguna harian, penumpang bas dan kedai berdekatan
夜间驾驶者、理大校区访客¦Drivers travelling at night and USM campus visitors¦Pemandu malam dan pelawat USM
步行居民、骑行者及餐饮店顾客¦Local pedestrians, cyclists and customers of nearby eateries¦Penduduk berjalan kaki, penunggang basikal dan pelanggan kedai makan
上班通勤者、学校接送车辆¦Commuters and school drop-off traffic¦Pengguna harian dan kenderaan menghantar murid
沿街居民、夜间商家及配送司机¦Residents along the road, businesses open at night and delivery drivers¦Penduduk tepi jalan, kedai malam dan pemandu penghantaran
夜间机动车、配送车辆¦Night traffic and delivery vehicles¦Kenderaan malam dan penghantaran
靠近 Komtar 的西侧车道缩减，巴士站入口维持开放。¦West-side lanes near KOMTAR are reduced; the bus stop entrance stays open.¦Lorong sebelah barat berhampiran KOMTAR dikurangkan; pintu masuk hentian bas kekal dibuka.
理大校门附近施工范围夜间暂时封闭，现场提供交通指引。¦The work area near the USM entrance closes overnight; marshals guide traffic on site.¦Kawasan kerja berhampiran pintu masuk USM ditutup pada waktu malam; petugas mengawal trafik di lokasi.
原斑马线暂停使用，东侧约 80 米处设临时过街点。¦The original crossing is closed; a temporary crossing is about 80 m east.¦Lintasan asal ditutup; lintasan sementara terletak kira-kira 80 m ke timur.
靠近 Bandar Sri Pinang 的道路由三车道调整为两车道。¦Roads near Bandar Sri Pinang change from three lanes to two.¦Jalan berhampiran Bandar Sri Pinang berubah daripada tiga lorong kepada dua.
夜间进行短时机械作业，行人通道保持开放。¦Short periods of machinery work occur at night; the pedestrian route stays open.¦Kerja jentera singkat dijalankan pada waktu malam; laluan pejalan kaki kekal dibuka.
桥墩设备进场期间路口短时封闭，紧急车辆按现场安排通行。¦The junction closes briefly while pier equipment arrives; emergency vehicles follow on-site instructions.¦Persimpangan ditutup seketika ketika peralatan tiang tiba; kenderaan kecemasan mengikut arahan di lokasi.
从 Jalan Penang 北向车流提前驶入 Jalan Burmah。¦If travelling north on Jalan Penang, turn onto Jalan Burmah before reaching the work zone.¦Trafik ke utara di Jalan Penang perlu membelok awal ke Jalan Burmah.
经 Jalan Transfer 接回目的地区域。¦Use Jalan Transfer to reconnect with the destination area.¦Gunakan Jalan Transfer untuk kembali ke kawasan destinasi.
步行前往光大请使用设有护栏的东侧通道。¦Pedestrians heading to KOMTAR should use the guarded eastern route.¦Pejalan kaki ke KOMTAR perlu menggunakan laluan timur berpagar.
北向车辆在指定路口转入 Jalan Universiti。¦Northbound traffic should turn onto Jalan Universiti at the designated junction.¦Kenderaan ke utara perlu masuk ke Jalan Universiti di persimpangan bertanda.
沿 Jalan Universiti 通过校区外围后接回主路。¦Follow Jalan Universiti around the campus and rejoin the main road.¦Ikut Jalan Universiti di luar kampus dan masuk semula ke jalan utama.
大型车辆请依现场交警指示行驶。¦Heavy vehicles should follow traffic police instructions on site.¦Kenderaan berat perlu mengikut arahan polis trafik di lokasi.
车辆沿 Lebuh Macallum 保留车道低速行驶。¦Vehicles should use the remaining lane on Lebuh Macallum at low speed.¦Kenderaan perlu menggunakan lorong yang masih dibuka di Lebuh Macallum dengan perlahan.
行人沿围挡外护栏向东步行约 80 米。¦Walk about 80 m east along the barrier outside the work zone.¦Berjalan kira-kira 80 m ke timur di sepanjang penghadang luar kawasan kerja.
在配有引导员的临时斑马线过街。¦Cross at the temporary crossing with a marshal.¦Melintas di lintasan sementara yang dijaga petugas.
高峰时段可经 Jalan Perak 避开施工交汇处。¦At peak times, use Jalan Perak to bypass the junction affected by construction.¦Pada waktu puncak, gunakan Jalan Perak untuk mengelak persimpangan kerja.
由 Jalan Perak 转入 Jalan Sungai Pinang。¦Turn from Jalan Perak into Jalan Sungai Pinang.¦Belok dari Jalan Perak ke Jalan Sungai Pinang.
根据现场标志接回 Jalan Jelutong。¦Follow site signs to rejoin Jalan Jelutong.¦Ikut papan tanda di lokasi untuk kembali ke Jalan Jelutong.
从 Jalan Tengah 出发先转入 Jalan Mahsuri。¦From Jalan Tengah, turn first into Jalan Mahsuri.¦Dari Jalan Tengah, belok dahulu ke Jalan Mahsuri.
沿 Jalan Mahsuri 行驶至下一个开放路口。¦Follow Jalan Mahsuri to the next open junction.¦Ikut Jalan Mahsuri hingga persimpangan seterusnya yang dibuka.
依临时路牌返回原行驶方向。¦Follow temporary signs to resume your original direction.¦Ikut papan tanda sementara untuk kembali ke arah asal.
从 Jalan Jelutong 提前改走 Jalan Sungai Pinang。¦From Jalan Jelutong, take Jalan Sungai Pinang before reaching the closure.¦Keluar awal dari Jalan Jelutong ke Jalan Sungai Pinang.
继续经 Jalan Perak 绕过封闭路口。¦Continue via Jalan Perak around the closed junction.¦Teruskan melalui Jalan Perak untuk mengelak persimpangan tertutup.
从开放路口接回原路线。¦Rejoin your original route at the open junction.¦Masuk semula ke laluan asal di persimpangan yang dibuka.
Gelugor / USM · 理大校门¦Gelugor / USM · campus gate¦Gelugor / USM · pintu kampus
Macallum · 五条路¦Macallum · Five Streets¦Macallum · Five Streets
校门口天桥下方人行道临时改道¦Temporary walkway change below the campus footbridge¦Perubahan sementara laluan di bawah jejantas kampus
Lebuh Macallum 人行横道向东迁移¦Lebuh Macallum crossing moves east¦Lintasan Lebuh Macallum dipindahkan ke timur
商铺前步道改由停车区内侧通行¦Walkway in front of shops moves inside the parking area¦Laluan depan kedai dipindahkan ke bahagian dalam kawasan parkir
原东侧人行道因围挡关闭。请从校门北侧临时护栏入口进入，沿有顶盖通道步行约 120 米后回到主路。¦The original east-side walkway is closed by hoarding. Enter north of the campus gate and follow the covered route for about 120 m to the main road.¦Laluan pejalan kaki sebelah timur ditutup oleh penghadang. Masuk di utara pintu kampus dan ikut laluan berbumbung kira-kira 120 m ke jalan utama.
原路口斑马线暂停使用。沿围挡向东约 80 米，到有交通锥与引导员的临时过街点。¦The original crossing is closed. Walk about 80 m east along the hoarding to the temporary crossing with cones and a marshal.¦Lintasan asal ditutup. Berjalan kira-kira 80 m ke timur sepanjang penghadang ke lintasan sementara dengan kon dan petugas.
施工围挡占用部分步道。请从 Jalan Mahsuri 路口进入标示的临时步道，避免在车道边缘步行。¦Hoarding occupies part of the walkway. Enter the signed temporary path from Jalan Mahsuri and avoid walking on the road edge.¦Penghadang menutup sebahagian laluan. Masuk ke laluan sementara bertanda dari Jalan Mahsuri dan elakkan berjalan di tepi jalan.
可通行，临时坡道已设置¦Accessible; temporary ramp provided¦Boleh diakses; tanjakan sementara disediakan
可通行，入口宽度约 1.5 米¦Accessible; entrance about 1.5 m wide¦Boleh diakses; pintu masuk kira-kira 1.5 m lebar
可通行，局部坡道较缓¦Accessible; gentle ramp in some sections¦Boleh diakses; tanjakan landai di beberapa bahagian
18:30–06:30 持续照明¦Lit continuously 18:30–06:30¦Diterangi sepanjang 18:30–06:30
夜间设临时照明¦Temporary night lighting¦Lampu sementara pada waktu malam
餐饮 · Food & Beverage¦Food and drink¦Makanan dan minuman
医疗 · Clinic¦Clinic¦Klinik
便利店 · Convenience¦Convenience store¦Kedai serbaneka
Pearl Corner Kopitiam¦Pearl Corner Kopitiam¦Pearl Corner Kopitiam
Gelugor Care Clinic¦Gelugor Care Clinic¦Gelugor Care Clinic
Bayan Baru Mini Mart¦Bayan Baru Mini Mart¦Bayan Baru Mini Mart
Jelutong Noodle House¦Jelutong Noodle House¦Jelutong Noodle House
Lebuh Noordin 临时停车区¦Lebuh Noordin temporary parking¦Parkir sementara Lebuh Noordin
Jalan Universiti 公共停车位¦Jalan Universiti public parking¦Parkir awam Jalan Universiti
Jalan Mahsuri 临时停车区¦Jalan Mahsuri temporary parking¦Parkir sementara Jalan Mahsuri
Jalan Perak 公共停车区¦Jalan Perak public parking¦Parkir awam Jalan Perak
从 Lebuh Macallum 东侧路口沿护栏向南约 90 米，于蓝色入口牌进入。¦From the east junction of Lebuh Macallum, follow the barrier south for about 90 m and enter at the blue sign.¦Dari persimpangan timur Lebuh Macallum, ikut penghadang ke selatan kira-kira 90 m dan masuk di papan tanda biru.
从 Jalan Universiti 北侧路口走临时坡道，沿有顶盖通道步行约 60 米。¦Take the temporary ramp at the north junction of Jalan Universiti, then follow the covered path for about 60 m.¦Gunakan tanjakan sementara di persimpangan utara Jalan Universiti, kemudian ikut laluan berbumbung kira-kira 60 m.
从 Jalan Mahsuri 路口进入行人通道，经过第二个围挡缺口向右转。¦Enter the pedestrian path at Jalan Mahsuri, then turn right at the second opening in the hoarding.¦Masuk ke laluan pejalan kaki di Jalan Mahsuri, kemudian belok kanan pada bukaan penghadang kedua.
从 Jalan Perak 交汇处沿店铺侧护栏步行约 100 米，入口保持开放。¦Walk about 100 m along the shop-side barrier from Jalan Perak; the entrance remains open.¦Berjalan kira-kira 100 m di sepanjang penghadang sebelah kedai dari Jalan Perak; pintu masuk kekal dibuka.
Tan Wei Ming¦Tan Wei Ming¦Tan Wei Ming
Nurul Aina¦Nurul Aina¦Nurul Aina
Lim Kopitiam Owner¦Lim Kopitiam Owner¦Lim Kopitiam Owner
五条路原人行横道关闭后，临时过街标志不够显眼。¦After the Macallum crossing closed, the temporary crossing signs were hard to spot.¦Selepas lintasan Macallum ditutup, papan tanda lintasan sementara sukar dilihat.
理大路口夜间封路提示设置位置过近，驾驶者反应时间不足。¦Overnight closure signs near USM are too close to the junction for drivers to react.¦Papan tanda penutupan malam berhampiran USM terlalu dekat dengan persimpangan untuk pemandu bertindak.
围挡遮挡便利店入口，希望增加由停车区至店面的标识。¦Hoarding blocks the convenience store entrance. Please add signs from the parking area.¦Penghadang menutup pintu masuk kedai serbaneka. Sila tambah papan tanda dari kawasan parkir.
社区平台¦Community platform¦Platform komuniti
社区提交反馈¦Community submits feedback¦Komuniti menghantar maklum balas
轻快铁项目组现场核实¦LRT project team verifies on site¦Pasukan projek LRT mengesahkan di lokasi
市政厅 / 交警部门协同调度¦City council / traffic police coordinate¦Majlis bandaraya / polis trafik menyelaras
整改完成与官方回复¦Remedy completed and official reply¦Pembetulan selesai dan jawapan rasmi
项目团队及相关部门¦Project team and relevant agencies¦Pasukan projek dan agensi berkaitan
已收到居民关于临时过街点的反馈。¦Resident feedback on the temporary crossing has been received.¦Maklum balas penduduk tentang lintasan sementara telah diterima.
已收到夜间封路标志问题。¦The issue with overnight closure signs has been received.¦Isu papan tanda penutupan malam telah diterima.
已收到商铺入口指引问题。¦The shop entrance wayfinding issue has been received.¦Isu petunjuk pintu masuk kedai telah diterima.
已收到社区反馈，等待项目团队核实。¦Community feedback received; awaiting project team verification.¦Maklum balas komuniti diterima; menunggu pengesahan pasukan projek.
项目团队已实地核对路口提前提示距离。¦The project team has checked advance warning distance at the junction.¦Pasukan projek telah menyemak jarak amaran awal di persimpangan.
项目团队已确认入口牌被围挡遮挡。¦The project team confirmed that hoarding obscured the entrance sign.¦Pasukan projek mengesahkan penghadang menutup papan tanda masuk.
项目团队正在核对现场位置与影响。¦The project team is checking the location and impact.¦Pasukan projek sedang menyemak lokasi dan kesan.
已转交交警与市政厅，协调提前增设反光提示牌。¦Referred to traffic police and city council to add reflective advance signs.¦Dirujuk kepada polis trafik dan majlis bandaraya untuk menambah papan tanda reflektif lebih awal.
已与市政厅确认临时步行入口位置。¦The temporary pedestrian entrance location has been confirmed with the city council.¦Lokasi pintu masuk pejalan kaki sementara telah disahkan dengan majlis bandaraya.
相关部门正在协调通行与现场措施。¦Agencies are coordinating access and on-site measures.¦Agensi sedang menyelaras akses dan langkah di lokasi.
已重新设置入口牌和停车区步行指示，现场复查完成。¦Entrance and parking-to-shop signs were reset and the site rechecked.¦Papan tanda masuk dan arah berjalan dari parkir telah dipasang semula serta tapak diperiksa.
整改已完成，处理结果已发布。¦The remedy is complete and the outcome has been published.¦Pembetulan selesai dan keputusan telah diterbitkan.
尚未开始¦Not started¦Belum bermula
等待上一阶段完成¦Waiting for the previous stage to finish¦Menunggu peringkat sebelumnya
没有匹配的通告¦No matching notices¦Tiada notis yang sepadan
试试清除筛选条件或搜索另一处站点、道路。¦Clear the filters or search for another station or road.¦Kosongkan penapis atau cari stesen atau jalan lain.
施工影响区¦Work area¦Kawasan kerja
起点¦Start¦Mula
终点¦End¦Tamat
正常营业中 · Open During Construction¦Open during construction¦Dibuka semasa pembinaan
所在位置¦Location¦Lokasi
替代停车¦Alternative parking¦Parkir alternatif
步行进店¦Walking directions¦Arah berjalan kaki
无障碍通道¦Step-free access¦Akses tanpa halangan
夜间照明¦Night lighting¦Lampu malam
安全引导员¦Safety marshal¦Petugas keselamatan
地点¦Location¦Lokasi
时段¦Period¦Tempoh
影响¦Affected¦Terjejas
当前施工阶段¦Current work phase¦Fasa kerja semasa
道路通行状态¦Road access¦Akses jalan
阶段预计完成¦Estimated phase completion¦Anggaran siap fasa
反馈入口¦Report an issue¦Laporkan isu
查看此区域通告 ↗¦View notices for this area ↗¦Lihat notis kawasan ini ↗
反馈该区域问题 ↗¦Report an issue here ↗¦Laporkan isu di sini ↗
请填写姓名。¦Enter your name.¦Masukkan nama anda.
请填写邮箱或电话。¦Enter an email or phone number.¦Masukkan e-mel atau nombor telefon.
请输入有效邮箱或至少 8 位数字的电话号码。¦Enter a valid email address or a phone number with at least 8 digits.¦Masukkan e-mel yang sah atau nombor telefon sekurang-kurangnya 8 digit.
请选择身份。¦Select your role.¦Pilih peranan anda.
请选择一项。¦Select an option.¦Pilih satu pilihan.
请至少填写 15 个字。¦Enter at least 15 characters.¦Masukkan sekurang-kurangnya 15 aksara.
请选择小于 8 MB 的 JPG、PNG 或 WebP 图片。¦Choose a JPG, PNG or WebP image under 8 MB.¦Pilih imej JPG, PNG atau WebP di bawah 8 MB.
图片无法读取，请换一张图片。¦The image could not be read. Choose another image.¦Imej tidak dapat dibaca. Pilih imej lain.
图片正在处理，请稍候再提交。¦The image is processing. Please wait before submitting.¦Imej sedang diproses. Sila tunggu sebelum menghantar.
浏览器本地空间不足，请移除照片后重试。¦Browser storage is full. Remove the photo and try again.¦Storan pelayar penuh. Buang foto dan cuba lagi.
移除¦Remove¦Buang
工单号¦Case ID¦Nombor kes
身份¦Role¦Peranan
路段¦Road section¦Jalan
提交时间¦Submission time¦Masa dihantar
未找到该工单。请核对完整编号，或点击下方近期公开工单。¦Case not found. Check the full ID or select a recent public case below.¦Kes tidak ditemui. Semak nombor penuh atau pilih kes awam terkini di bawah.
请输入工单号。¦Enter a case ID.¦Masukkan nombor kes.
填写当前阶段官方回复¦Enter the official reply for this stage¦Masukkan jawapan rasmi untuk peringkat ini
部门回复¦Agency reply¦Jawapan agensi
保存更新¦Save update¦Simpan kemas kini
当前筛选下没有工单。¦No cases match this filter.¦Tiada kes sepadan dengan penapis ini.
保存失败：浏览器本地空间不足。¦Save failed: browser storage is full.¦Gagal menyimpan: storan pelayar penuh.`;
  const moreRows = `
所选现场照片缩略图¦Selected site photo thumbnail¦Imej kecil foto lokasi yang dipilih
现场照片附件¦Attached site photo¦Foto lokasi yang dilampirkan
社区反馈现场照片¦Community feedback site photo¦Foto lokasi maklum balas komuniti
[附带现场照片]¦[Site photo attached]¦[Foto lokasi dilampirkan]
已保存。切回公众视图可立即查看更新。¦ saved. Switch to the public view to see the update.¦ disimpan. Tukar ke paparan awam untuk melihat kemas kini.
项目团队¦Project Team¦Pasukan projek
槟城市政厅 / 交通警察¦MBPP / Traffic Police¦MBPP / Polis Trafik
公众视图¦Case lookup¦Paparan awam
项目与政府管理视图¦Project & Government Admin View¦Paparan pentadbir projek dan kerajaan
沿线状态¦CORRIDOR STATUS¦STATUS LALUAN
下一步行动¦YOUR NEXT STEP¦LANGKAH SETERUSNYA
施工与交通¦CONSTRUCTION & TRAFFIC¦PEMBINAAN & TRAFIK
替代路线¦ALTERNATIVE ROUTE¦LALUAN ALTERNATIF
步行与商铺通行¦PEDESTRIAN & BUSINESS ACCESS¦AKSES PEJALAN KAKI & PERNIAGAAN
社区反馈¦COMMUNITY FEEDBACK¦MAKLUM BALAS KOMUNITI
后续流程¦WHAT HAPPENS NEXT¦LANGKAH SETERUSNYA
反馈已收到¦FEEDBACK RECEIVED¦MAKLUM BALAS DITERIMA
问题追踪¦ISSUE TRACKER¦PENJEJAK ISU
站点状态¦STATION STATUS¦STATUS STESEN
处理中...¦Processing...¦Sedang diproses...
工单处理进度¦Case progress¦Perkembangan kes
现场核实¦Site check¦Semakan tapak`;
  const displayRows = `
01 / 规划¦01 / PLAN¦01 / RANCANG
02 / 通行¦02 / ACCESS¦02 / AKSES
03 / 发声¦03 / SPEAK UP¦03 / SUARAKAN
04 / 跟进¦04 / FOLLOW UP¦04 / SUSULAN
槟城轻快铁珍珠线社区资讯与反馈平台¦Penang LRT Mutiara Line Community Information & Feedback Platform¦Platform Maklumat dan Maklum Balas Komuniti LRT Laluan Mutiara Pulau Pinang`;
  const improvementRows = `
夜间施工示例 · Jalan Sultan Azlan Shah，22:00–05:00。¦Sample overnight works · Jalan Sultan Azlan Shah, 22:00–05:00.¦Contoh kerja malam · Jalan Sultan Azlan Shah, 22:00–05:00.
查看光大至峇央峇鲁沿线的施工、绕行和商铺通行信息，并提交社区反馈。¦Find construction updates, diversions and shop access information from KOMTAR to Bayan Baru, or submit community feedback.¦Lihat kerja, lencongan dan akses kedai dari KOMTAR ke Bayan Baru, atau hantar maklum balas.
查看施工影响¦Check construction impacts¦Lihat kesan kerja
社区地点概览¦Community location overview¦Gambaran lokasi komuniti
地点选择¦Location selection¦Pilihan lokasi
按地点、影响类型和时间筛选模拟施工通告。¦Filter sample construction notices by location, impact and time.¦Tapis notis pembinaan simulasi mengikut lokasi, kesan dan masa.
查看演示步行路线、商铺入口和停车信息。¦View sample walking routes, shop entrances and parking information.¦Lihat laluan pejalan kaki, pintu masuk kedai dan maklumat parkir contoh.
查看反馈处理进度。¦Track your feedback and read progress updates.¦Jejak maklum balas anda dan baca kemas kini perkembangan.
槟城道路底图与六个可点击的示例社区地点¦Penang road map with six clickable sample community locations¦Peta jalan Pulau Pinang dengan enam lokasi komuniti contoh yang boleh diklik
选择地点，查看模拟施工及通行安排。参考时间：2026-11-02 23:00 MYT。¦Select a location to see sample construction and access updates. Reference time: 2026-11-02 23:00 MYT.¦Pilih lokasi untuk melihat kerja dan akses simulasi. Masa rujukan: 2026-11-02 23:00 MYT.
查看商铺入口和停车示例。¦Browse sample shop entrances and parking options.¦Lihat contoh pintu masuk kedai dan pilihan parkir.
其他地点¦Other location¦Lokasi lain
现场照片附件¦Site photo attachment¦Lampiran foto lokasi
社区反馈现场照片¦Community report site photo¦Foto lokasi laporan komuniti
附带现场照片¦Site photo attached¦Foto lokasi dilampirkan
交通通告¦Traffic notice¦Notis trafik
交通提醒¦Traffic alert¦Makluman trafik
示例工单¦Sample cases¦Contoh kes
工单已保存¦Case saved¦Kes disimpan
沿线地点¦Locations along the line¦Lokasi di sepanjang laluan
模拟施工通告¦Sample construction notices¦Notis kerja simulasi
模拟步行通道信息¦Sample pedestrian access updates¦Kemas kini akses pejalan kaki contoh
演示反馈案例¦Sample feedback cases¦Kes maklum balas contoh
按地点、日期和时间查看施工及路线示例。¦Browse sample construction notices and suggested routes by location, date and time.¦Lihat contoh kerja dan laluan mengikut lokasi, tarikh dan masa.
所选日期受影响¦Impacts on the selected date¦Terjejas pada tarikh dipilih
Road Closure¦Full road closure¦Penutupan jalan
Lane Reduction¦Lane reduction¦Pengurangan lorong
Night Works¦Overnight construction¦Kerja malam
查询日期¦Select date¦Pilih tarikh
留空查看全部模拟通告¦Leave blank to view all sample notices¦Biarkan kosong untuk melihat semua notis contoh
查询时间（槟城）¦Select time (Penang)¦Pilih masa (Pulau Pinang)
搜索道路或地区¦Search road or area¦Cari jalan atau kawasan
参考时间：¦Reference time:¦Masa rujukan:
显示全部模拟日期¦Showing all sample dates¦Memaparkan semua tarikh contoh
仅显示所选日期的通告¦Notices for selected date only¦Notis untuk tarikh dipilih sahaja
模拟替代路线¦Sample alternative route¦Laluan alternatif contoh
区域¦Area¦Kawasan
所有区域¦All areas¦Semua kawasan
3 条演示通道信息¦3 sample access updates¦3 kemas kini akses contoh
4 家演示商铺¦4 sample businesses¦4 perniagaan contoh
请填写可辨认的位置。¦Provide a recognisable location.¦Berikan lokasi yang boleh dikenal pasti.
其他地点或道路¦Other location or road¦Lokasi atau jalan lain
准确位置或地标¦Exact location or landmark¦Lokasi tepat atau mercu tanda
事件日期与时间¦Incident date and time¦Tarikh dan masa kejadian
提交后将生成工单号。¦Submitting generates a case ID.¦Penghantaran menjana nombor kes.
请保存工单号以查询处理进度。¦Save this case ID to check progress.¦Simpan nombor kes ini untuk menyemak perkembangan.
复制工单号¦Copy case ID¦Salin nombor kes
已复制工单号¦Case ID copied¦Nombor kes disalin
无法复制，请手动选择工单号¦Could not copy the case ID. Select and copy it manually.¦Tidak dapat menyalin; pilih nombor kes secara manual
核对位置和情况¦Verify the location and report¦Sahkan lokasi dan laporan
协调处理¦Coordinate the response¦Selaraskan maklum balas
在追踪页查看结果¦View the outcome in the tracker¦Lihat hasil dalam penjejak
输入工单号以查看处理进度。¦Enter a case ID to check progress.¦Masukkan nombor kes untuk menyemak perkembangan.
其他 / 未列出地点¦Other / unlisted location¦Lokasi lain / tiada dalam senarai
其他 / 未列出道路¦Other / unlisted road¦Jalan lain / tiada dalam senarai
相关道路¦Related road¦Jalan berkaitan
相关通告¦Related notice¦Notis berkaitan
此地点没有模拟通告¦No sample notices for this location¦Tiada notis simulasi untuk lokasi ini
查看此区域通告 ↗¦View notices for this area ↗¦Lihat notis kawasan ini ↗
模拟施工活动¦Simulated construction activity¦Aktiviti pembinaan simulasi
模拟道路影响¦Simulated road impact¦Kesan jalan simulasi
当前模拟状态¦Status at the reference time¦Status pada masa simulasi
无通告¦No notices¦Tiada notis
更多信息¦More information¦Maklumat lanjut
查看步行与商铺通行 ↗¦View pedestrian and business access ↗¦Lihat akses pejalan kaki dan perniagaan ↗
反馈该区域问题 ↗¦Report an issue here ↗¦Laporkan isu di sini ↗
次日¦next day¦hari berikutnya
施工通告数量¦Construction notices found¦Bilangan notis pembinaan
受影响道路¦Affected road¦Jalan terjejas
日期¦Dates¦Tarikh
至¦to¦hingga
每日限制时间¦Daily restriction hours¦Waktu sekatan harian
可能受影响人群¦Who may be affected¦Golongan mungkin terjejas
模拟替代通行¦Suggested diversion (sample)¦Akses alternatif contoh
资料更新¦Last updated¦Kemas kini maklumat
示例数据，更新时间未提供¦No update time available for this sample¦Data contoh; masa kemas kini tidak tersedia
没有匹配的通告¦No matching notices¦Tiada notis sepadan
请更换日期、地点或搜索词。¦Try another date, place or search term.¦Cuba tarikh, lokasi atau kata carian lain.
所选日期没有通告，请调整日期或清除筛选。¦No notices on the selected date. Change the date or clear filters.¦Tiada notis pada tarikh dipilih. Tukar tarikh atau kosongkan penapis.
请更换地点、时段或搜索词。¦Try another place, period or search term.¦Cuba lokasi, tempoh atau kata carian lain.
已选择¦Selected¦Dipilih
东侧人行道因围挡关闭¦East-side pavement closed by hoardings¦Laluan pejalan kaki sebelah timur ditutup oleh penghadang
校门北侧临时护栏入口，经有顶盖通道回到主路¦Use the temporary entrance with barriers north of the campus gate, then follow the covered walkway back to the main road.¦Pintu masuk sementara berpagar di utara pintu kampus, kemudian laluan berbumbung ke jalan utama
原路口斑马线暂停使用¦Original crossing temporarily unavailable¦Lintasan asal tidak boleh digunakan sementara
沿围挡向东至临时过街点¦Follow the hoardings east to the temporary crossing¦Ikut penghadang ke timur menuju lintasan sementara
商铺前步道部分受围挡影响¦Shopfront walkway partly affected by hoardings¦Laluan depan kedai sebahagiannya terjejas oleh penghadang
从 Jalan Mahsuri 路口进入临时步道¦Enter the temporary walkway from the Jalan Mahsuri junction¦Masuk laluan sementara dari persimpangan Jalan Mahsuri
原受影响通道¦Affected pedestrian route¦Akses asal terjejas
替代路线¦Alternative route¦Laluan alternatif
步行距离¦Walking distance¦Jarak berjalan kaki
无障碍 / 无台阶¦Wheelchair / step-free access¦Akses kerusi roda / tanpa anak tangga
本演示未确认¦Not confirmed in this demo¦Belum disahkan dalam demo ini
照明¦Lighting¦Pencahayaan
现场引导员¦Safety marshal¦Petugas keselamatan
适用时段¦Applicable period¦Tempoh berkenaan
此区域没有演示步行通道信息。¦No sample pedestrian access update for this area.¦Tiada kemas kini akses pejalan kaki contoh bagi kawasan ini.
演示商铺 · 未核实¦Sample business · unverified¦Perniagaan contoh · belum disahkan
所在位置¦Area¦Kawasan
进店入口¦Entrance instructions¦Panduan pintu masuk
替代停车¦Alternative parking¦Parkir alternatif
施工通行影响¦Effect of construction on access¦Kesan pembinaan terhadap akses
围挡附近入口调整（模拟）¦Entrance change near hoardings (simulated)¦Perubahan pintu masuk berhampiran penghadang (simulasi)
核实状态¦Verification status¦Status pengesahan
机构协调¦Agency coordination¦Penyelarasan agensi
工单记录¦Case record¦Rekod kes
项目组¦Project team¦Pasukan projek
机构协调部门¦Coordinating agency¦Agensi penyelaras
此区域没有演示商铺信息。¦No sample business entry for this area.¦Tiada entri perniagaan contoh bagi kawasan ini.
未记录¦Not recorded¦Tidak direkodkan
请填写其他地点或道路。¦Enter the other location or road.¦Masukkan lokasi atau jalan lain.
请填写准确位置或地标。¦Enter an exact location or landmark.¦Masukkan lokasi tepat atau mercu tanda.
请选择事件日期与时间。¦Select the incident date and time.¦Pilih tarikh dan masa kejadian.
反馈已提交。¦Feedback submitted.¦Maklum balas dihantar.
所选现场照片缩略图¦Preview of selected site photo¦Pratonton foto lokasi yang dipilih
移除¦Remove¦Buang
工单号¦Case ID¦Nombor kes
路段¦Road section¦Jalan
事件时间¦Incident time¦Masa kejadian
提交时间¦Submission time¦Dihantar
最近更新¦Latest update¦Kemas kini terkini
下一步¦Next step¦Peringkat seterusnya
工单已完成。¦This case is complete.¦Kes ini telah selesai.
暂无进度说明¦No progress note yet¦Belum ada catatan perkembangan
工单处理进度¦Case progress¦Perkembangan kes
尚未开始¦Not started¦Belum bermula
等待上一阶段完成¦Waiting for the previous stage to finish¦Menunggu peringkat sebelumnya
未找到该工单。请核对完整编号。¦Case not found. Check the full case ID.¦Kes tidak ditemui. Semak nombor kes penuh.
工单号格式应为 LRT-2026-001。¦Use the case ID format LRT-2026-001.¦Gunakan format nombor kes LRT-2026-001.
填写有意义的进度更新¦Describe what has changed¦Masukkan kemas kini perkembangan yang bermakna
已完成案例不可更改。¦Completed cases cannot be changed.¦Kes yang selesai tidak boleh diubah.
只能前进一个阶段。¦You can advance only one stage.¦Anda hanya boleh mara satu peringkat.
请填写至少 10 个字符的具体更新。¦Enter a specific update of at least 10 characters.¦Masukkan kemas kini khusus sekurang-kurangnya 10 aksara.
已保存，可在公众视图查看更新。¦saved; view the update in the public view.¦disimpan; lihat kemas kini dalam paparan awam.`;
  const accountRows = `登录¦Sign in¦Log masuk
退出登录¦Sign out¦Log keluar
账号 | Mutiara Community Connect¦Account | Mutiara Community Connect¦Akaun | Mutiara Community Connect
市民注册¦Citizen registration¦Pendaftaran penduduk
注册¦Register¦Daftar
创建市民账号¦Create a citizen account¦Daftar akaun penduduk
返回登录¦Back to sign in¦Kembali ke log masuk
电子邮箱¦Email¦E-mel
密码¦Password¦Kata laluan
创建账号以提交反馈和追踪工单。密码至少 8 个字符。¦Create an account to submit feedback and track your cases. Use at least 8 characters for your password.¦Daftar untuk menghantar maklum balas dan menjejak kes anda. Gunakan kata laluan sekurang-kurangnya 8 aksara.
使用市民账号或工作人员账号登录。¦Sign in with a citizen or staff account.¦Log masuk dengan akaun penduduk atau petugas.
此邮箱已注册。¦An account already uses this email.¦E-mel ini sudah didaftarkan.
邮箱或密码不正确。¦Email or password is incorrect.¦E-mel atau kata laluan salah.
无法访问账号。请通过 localhost 打开网站，并允许浏览器存储。¦Account access failed. Open the site on localhost and allow browser storage.¦Akses akaun gagal. Buka laman melalui localhost dan benarkan storan pelayar.
审核工作台¦Review workspace¦Ruang kerja semakan
展开工单可查看详情并更新处理进度。¦Open a case to review its details and record a progress update.¦Buka kes untuk menyemak butiran dan merekod kemas kini perkembangan.
进度更新¦Progress update¦Kemas kini perkembangan
工单详情¦Case details¦Butiran kes
反馈人¦Reporter¦Pelapor
联系方式¦Contact¦Maklumat hubungan`;
  const workflowRows = `本站通行信息¦Access at this station¦Akses di stesen ini
道路施工¦Road construction¦Kerja jalan
步行通道¦Pedestrian access¦Akses pejalan kaki
商铺通行¦Shop access¦Akses kedai
本站暂无更新¦No update for this station¦Tiada kemas kini untuk stesen ini
查看施工通告¦View construction notice¦Lihat notis kerja
查看步行路线¦View walking routes¦Lihat laluan pejalan kaki
查看商铺通行¦View shop access¦Lihat akses kedai
按站点筛选¦Filter by station¦Tapis mengikut stesen
全部站点¦All stations¦Semua stesen
按紧急程度筛选¦Filter by urgency¦Tapis mengikut tahap kesegeraan
全部紧急程度¦All urgency levels¦Semua tahap kesegeraan
匹配的工单¦Cases matching your filters¦Kes sepadan
负责部门¦Assigned department¦Jabatan yang ditugaskan
未分派¦Unassigned¦Belum ditugaskan
工程组¦Engineering team¦Pasukan kejuruteraan
交通协调组¦Traffic coordination¦Penyelarasan trafik
现场管理组¦Site management¦Pengurusan tapak
分派记录¦Assignment history¦Sejarah penugasan
工单更改已保存。¦Case changes saved.¦Perubahan kes disimpan.`;
  const partB = `本地商家信息¦Local businesses¦Perniagaan tempatan
搜索站点或道路¦Search by station or road¦Cari stesen atau jalan
鸣谢¦Credits¦Penghargaan
概览¦Overview¦Utama
施工日程¦Schedule¦Jadual
通行指南¦Access¦Akses
提交反馈¦Feedback¦Maklum balas
我的工单¦Cases¦Kes
说明会¦Briefings¦Taklimat
管理¦Manage¦Urus
审核工单¦Review cases¦Semak kes
槟城轻轨 · 课程演示¦Penang LRT · Student demo¦LRT Pulau Pinang · Demo pelajar
示例公告¦Sample notice¦Notis contoh
社区说明会¦Community briefings¦Taklimat komuniti
查看详情¦View details¦Lihat butiran
提交反馈并生成工单¦Submit feedback and create a case¦Hantar maklum balas dan cipta kes
我的记录¦My reports¦Laporan saya
演示用例，回复公开可见¦Public example¦Contoh awam
已结案¦Closed cases¦Kes selesai
待处理¦Open cases¦Kes terbuka
结案率¦Resolution rate¦Kadar penyelesaian
导出工单（CSV）¦Export cases (CSV)¦Eksport kes (CSV)
课堂演示。请使用虚构信息和单独设置的密码。¦Classroom demo. Use fictional details and a unique password.¦Demo kelas. Gunakan butiran rekaan dan kata laluan unik.
课堂演示。仅使用虚构信息，请勿上传私人照片。¦Classroom demo. Use fictional details only. Do not upload personal images.¦Demo kelas. Gunakan butiran rekaan sahaja. Jangan muat naik foto peribadi.
会话已过期，请重新登录。¦Session expired. Please sign in again.¦Sesi tamat. Sila log masuk semula.
请重新加载后再试。¦Reload the page and try again.¦Muat semula halaman dan cuba lagi.`;
  const dictionary = new Map();
  const reverse = {en:new Map(),ms:new Map()};
  for (const row of (rows+'\n'+extraRows+'\n'+moreRows+'\n'+displayRows+'\n'+improvementRows+'\n'+accountRows+'\n'+workflowRows+'\n'+partB).split('\n')) {
    const parts = row.split('¦');
    if (parts.length === 3) {
      dictionary.set(parts[0], {en:parts[1],ms:parts[2]});
      if (!reverse.en.has(parts[1])) reverse.en.set(parts[1],parts[0]);
      if (!reverse.ms.has(parts[2])) reverse.ms.set(parts[2],parts[0]);
    }
  }
  let current = 'en';
  const originalTitle = document.title;
  const fromUrl=typeof location==='undefined'?null:new URLSearchParams(location.search).get('lang');
  if (['zh','en','ms'].includes(fromUrl)) {
    current=fromUrl;
  }
  const originalText = new WeakMap();
  const originalAttr = new WeakMap();
  const callbacks = new Set();
  const attrNames = ['placeholder','aria-label','alt','title'];
  const localTag = {zh:'zh-CN',en:'en',ms:'ms'};
  function withLanguage(href) {
    if (!/^(index|schedule|access|feedback|tracker|login)\.html(?:[?#]|$)/.test(href)) return href;
    const [beforeHash,hash='']=href.split('#',2);
    const [file,query='']=beforeHash.split('?',2);
    const params=new URLSearchParams(query);
    params.set('lang',current);
    return file+'?'+params.toString()+(hash?'#'+hash:'');
  }
  function translate(value) {
    if (typeof value !== 'string') return value;
    const source=dictionary.has(value)?value:reverse.en.get(value)||reverse.ms.get(value);
    if (source) return current==='zh'?source:dictionary.get(source)[current];
    if (current==='zh') return value;
    let result=value;
    const substitutions = [
      ['（光大）',''],['（五条路）',''],['（双溪槟榔）',''],['（日落洞）',''],['（牛汝莪 / 理大）',''],['（峇央峇鲁）',''],
      [' 条通告',current==='en'?' notices':' notis'],
      [' · 搜索“',current==='en'?' · search “':' · carian “'],
      [' 至 ',current==='en'?' to ':' hingga '],
      [' 周边施工与通行信息',current==='en'?' area works and access':' kerja dan akses kawasan'],
      [' 周边',current==='en'?' area':' kawasan'],
      ['STATION STATUS',current==='en'?'STATION STATUS':'STATUS STESEN'],
      [' 处理状态',current==='en'?' processing status':' status pemprosesan'],
      [' 部门回复',current==='en'?' agency reply':' jawapan agensi'],
      [' 已保存。切回公众视图可立即查看更新。',current==='en'?' saved. Switch to the public view to see the update.':' disimpan. Tukar ke paparan awam untuk melihat kemas kini.']
    ];
    for (const [from,to] of substitutions) result=result.split(from).join(to);
    return result;
  }
  function localizeTree(root=document) {
    document.documentElement.lang=localTag[current];
    document.title=translate(originalTitle);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node;
    while ((node=walker.nextNode())) {
      if (node.parentElement?.closest('script,style,textarea')) continue;
      if (!originalText.has(node)) originalText.set(node,node.nodeValue);
      const source=originalText.get(node),trimmed=source.trim();
      if (!trimmed) continue;
      const localized=translate(trimmed.replace(/\s+/g,' '));
      node.nodeValue=source.replace(trimmed,localized);
    }
    const elements=root.querySelectorAll ? [root,...root.querySelectorAll('*')] : [];
    for (const element of elements) {
      if (!element.getAttribute) continue;
      let originals=originalAttr.get(element);
      if (!originals){originals={};for(const attr of attrNames)if(element.hasAttribute(attr))originals[attr]=element.getAttribute(attr);originalAttr.set(element,originals);}
      for (const [attr,source] of Object.entries(originals)) {
        if (attr==='aria-label' && element.classList?.contains('menu-toggle')) {
          element.setAttribute(attr,translate(element.getAttribute('aria-expanded')==='true'?'关闭导航':'打开导航'));
        } else element.setAttribute(attr,translate(source));
      }
      if (element.tagName==='A') {
        const href=element.getAttribute('href');
        if (href) element.setAttribute('href',withLanguage(href));
      }
    }
    document.querySelectorAll('[data-lang]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lang===current)));
    document.querySelectorAll('.language-switch').forEach(group=>{
      group.dataset.active=current;
      const label=group.querySelector('.language-current');
      const code=({zh:'ZH',en:'EN',ms:'BM'})[current];
      if (label.textContent!==code) label.textContent=code;
    });
  }
  function setLanguage(next) {
    if (!['zh','en','ms'].includes(next) || current===next) return;
    current=next;
    const url=new URL(location.href);url.searchParams.set('lang',current);history.replaceState(null,'',url);
    for(const callback of callbacks) callback();
    localizeTree();
  }
  function observe() {
    document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>{
      const group=button.closest('.language-switch');
      setLanguage(button.dataset.lang);
      group.open=false;
      group.querySelector('summary').focus();
    }));
    document.addEventListener('click',event=>document.querySelectorAll('.language-switch[open]').forEach(group=>{
      if (!group.contains(event.target)) group.open=false;
    }));
    document.addEventListener('keydown',event=>{
      if (event.key==='Escape') document.querySelectorAll('.language-switch[open]').forEach(group=>{
        group.open=false;
        group.querySelector('summary').focus();
      });
    });
    localizeTree();
    const observer=new MutationObserver(records=>{
      for (const record of records) if(record.type==='childList' && record.addedNodes.length) localizeTree(record.target);
    });
    observer.observe(document.body,{subtree:true,childList:true});
  }
  window.MutiaraI18n={translate,withLanguage,toSource:value=>reverse[current]?.get(value)||value,getLanguage:()=>current,locale:()=>({zh:'zh-CN',en:'en-GB',ms:'ms-MY'}[current]),onChange:callback=>callbacks.add(callback),apply:localizeTree};
  document.addEventListener('DOMContentLoaded',observe);
})();
