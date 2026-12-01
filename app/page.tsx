'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Bell, ChevronRight, Coins, Home, Map as FarmMap, Menu, Moon, Package, Settings, Sprout, Sun, Tractor, TrendingUp, Upload, Zap } from 'lucide-react';
import { demoFarms, demoUser, Farm, User } from '../lib/domain';
import { farmTogetherCatalog, formatGrowTime } from '../lib/farm-together-catalog';
import './login.css';
import './summary.css';
import './summary-details.css';

const demoCrops = [['Golden Wheat', '🌾', 100, 'Ready now', '#e8b758'], ['Blueberry Bush', '🫐', 82, '18m 42s', '#7892c7'], ['Sunflower', '🌻', 54, '2h 11m', '#e7b34f']] as const;
const nav: Array<[string, any]> = [['Overview', Home], ['Crop Monitor', Sprout], ['Farm Map', FarmMap], ['Schedule', BarChart3], ['Resources', Package], ['Analytics', TrendingUp], ['Import Data', Upload]];
const cropNames: Record<string, [string, string, string]> = {
  CropPea: ['Pea', '🫛', '#81a96e'], CropPumpkin: ['Pumpkin', '🎃', '#e7a64b'], CropStrawberry: ['Strawberry', '🍓', '#d97670'],
  CropCucumber: ['Cucumber', '🥒', '#74a978'], CropCabbage: ['Cabbage', '🥬', '#8cae72'], CropWheat: ['Wheat', '🌾', '#e8b758'],
  CropCarrot: ['Carrot', '🥕', '#e78e50'], CropLettuce: ['Lettuce', '🥬', '#7eaa75'], CropBlueberry: ['Blueberry', '🫐', '#7892c7'],
};
type CropSnapshot = { cropId: string; cropState?: number; growthPoints?: number; remainingSeconds?: number };
type SavedSnapshot = { farmId: string; sourceFile: string; receivedAt: string; data: { farmLevel?: number; coins?: number; bills?: number; medals?: number; season?: number; nextSeasonChange?: number; saveDate?: string; resourceCount?: number; buildingCount?: number; crops: CropSnapshot[]; readyCropCount?: number } };

function Stat({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string; sub: string; color: string }) {
  return <div className="stat"><div className="stat-icon" style={{ background: color }}><Icon size={18} /></div><div><p>{label}</p><strong>{value}</strong><small>{sub}</small></div></div>;
}

function LoginScreen() {
  return <main className="login-screen"><div className="login-card"><div className="brand-mark"><Tractor size={24} /></div><h1>My Farm Monitor</h1><p>Sign in with Steam to view your Farm Together farms.</p><a className="steam-login" href="/api/auth/steam">Sign in with Steam</a><button className="demo-login" onClick={() => { localStorage.setItem('demo-login', 'true'); window.location.reload(); }}>Use demo mode</button><small>Steam login verifies your identity. Your farm data is connected separately from your local save files.</small></div></main>;
}

function signOut() {
  fetch('/api/auth/logout', { method: 'POST' }).finally(() => { localStorage.removeItem('demo-login'); window.location.href = '/'; });
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmId, setFarmId] = useState('');
  const [active, setActive] = useState('Overview');
  const [dark, setDark] = useState(false);
  const [lang, setLang] = useState<'en' | 'zh'>('en');
  const [farmLoading, setFarmLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (active === 'Settings') window.location.href = '/settings'; }, [active]);

  useEffect(() => {
    if (localStorage.getItem('demo-login') === 'true') { setUser(demoUser); return; }
    fetch('/api/auth/me').then(response => response.json()).then(data => {
      if (data.user) setUser({ id: data.user.steamId, steamId: data.user.steamId, displayName: `Steam user ${data.user.steamId.slice(-4)}` });
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    if (user.isDemo) {
      setFarms(demoFarms);
      setFarmId(demoFarms[0]?.id || '');
      return;
    }

    let activeRequest = true;
    setFarmLoading(true);
    const loadSnapshots = () => fetch('/api/sync/snapshot')
      .then(response => response.ok ? response.json() : Promise.reject(new Error('Could not load farm snapshots')))
      .then(({ farms: snapshots }: { farms: SavedSnapshot[] }) => {
        if (!activeRequest) return;
        const owned = snapshots.map(snapshot => {
          const grouped = new Map<string, { count: number; growthPoints: number; maxGrowthPoints: number; remainingSeconds: number; hasRemaining: boolean }>();
          for (const crop of snapshot.data.crops) {
            const group = grouped.get(crop.cropId) || { count: 0, growthPoints: 0, maxGrowthPoints: 0, remainingSeconds: 0, hasRemaining: false };
            group.count += 1;
            group.growthPoints += crop.growthPoints || 0;
            group.maxGrowthPoints = Math.max(group.maxGrowthPoints, crop.growthPoints || 0);
            if (crop.remainingSeconds !== undefined) { group.remainingSeconds += crop.remainingSeconds; group.hasRemaining = true; }
            grouped.set(crop.cropId, group);
          }
          return {
            id: snapshot.farmId,
            ownerId: user.id,
            name: snapshot.farmId.replace(/[_-]/g, ' '),
            level: snapshot.data.farmLevel || 0,
            season: snapshot.data.season,
            nextSeasonChange: snapshot.data.nextSeasonChange,
            bills: snapshot.data.bills,
            medals: snapshot.data.medals,
            resourceCount: snapshot.data.resourceCount,
            buildingCount: snapshot.data.buildingCount,
            planted: snapshot.data.crops.length,
            ready: snapshot.data.readyCropCount ?? snapshot.data.crops.filter(crop => (crop as CropSnapshot & { cropState?: number }).cropState === 1).length,
            snapshotAt: snapshot.data.saveDate || snapshot.receivedAt,
            cropCounts: Array.from(grouped, ([id, value]) => ({ id, count: value.count, growthPoints: value.growthPoints, maxGrowthPoints: value.maxGrowthPoints, progressPercent: farmTogetherCatalog[id] ? Math.min(100, Math.round((value.growthPoints / value.count / (farmTogetherCatalog[id].growMinutes * 60)) * 100)) : (value.maxGrowthPoints ? Math.min(100, Math.round((value.growthPoints / value.count / value.maxGrowthPoints) * 100)) : 0), ...(value.hasRemaining ? { remainingSeconds: Math.round(value.remainingSeconds / value.count) } : {}) })).sort((a, b) => b.count - a.count),
            value: (snapshot.data.coins || 0).toLocaleString(),
            visibility: 'local' as const,
            source: 'save_file' as const,
            lastSyncedAt: new Date(snapshot.receivedAt).toLocaleString(),
          };
        });
        setFarms(owned);
        setFarmId(current => owned.some(farm => farm.id === current) ? current : (owned[0]?.id || ''));
      })
      .catch(() => { if (activeRequest) { setFarms([]); setFarmId(''); } })
      .finally(() => { if (activeRequest) setFarmLoading(false); });
    loadSnapshots();
    const refreshTimer = window.setInterval(loadSnapshots, 30_000);

    return () => { activeRequest = false; window.clearInterval(refreshTimer); };
  }, [user]);

  if (!user) return <LoginScreen />;
  const farm = farms.find(item => item.id === farmId) || farms[0];
  if (!farm) {
    return <main className="login-screen"><div className="login-card"><div className="brand-mark"><Upload size={24} /></div><h1>{farmLoading ? 'Loading farm snapshots' : 'Connect your farm'}</h1><p>{farmLoading ? 'Checking for saves synced from this computer…' : 'Steam is connected, but no local save has synced yet. Run the Windows agent on the computer that has your Farm Together .data or .bak files.'}</p><a href="/settings" className="steam-login">Open sync setup</a><button className="demo-login" onClick={() => { localStorage.setItem('demo-login', 'true'); window.location.reload(); }}>Use demo mode</button></div></main>;
  }

  const isSaveSnapshot = farm.source === 'save_file';
  const zh = lang === 'zh';
  const text = {
    overview: zh ? '概览' : 'Overview', cropMonitor: zh ? '作物监测' : 'Crop Monitor', farmMap: zh ? '农场地图' : 'Farm Map',
    schedule: zh ? '计划' : 'Schedule', resources: zh ? '资源' : 'Resources', analytics: zh ? '分析' : 'Analytics', importData: zh ? '导入数据' : 'Import Data',
    settings: zh ? '设置' : 'Settings', farmLevel: zh ? '农场等级' : 'FARM LEVEL', planted: zh ? '已种植地块' : 'Planted crops', ready: zh ? '可收获数量' : 'Ready to harvest',
    growing: zh ? '生长中的作物' : 'Growing crops', coins: zh ? '农场金币' : 'Farm coins', cropTiles: zh ? '格土地' : 'crop tiles',
    acrossFarm: zh ? '本农场合计' : 'Across this farm', readyNow: zh ? '现在可收获' : 'Ready now', stillGrowing: zh ? '仍在生长' : 'Still maturing', fromSave: zh ? '来自存档' : 'Read from save',
    cropReport: zh ? '已种植作物' : 'Planted crops', fieldMix: zh ? '作物构成' : 'Crop distribution', total: zh ? '总计' : 'total',
    saveEstimate: zh ? '进度条使用游戏资源中的 GrowTime 阈值计算；剩余时间包含水量、天气和季节估算，暂不包含洒水器加速。' : 'Progress uses the game GrowTime threshold. Remaining time includes water, weather, and season estimates; sprinkler acceleration is currently excluded.',
    estimated: zh ? '估算' : 'estimated', gameThreshold: zh ? '游戏阈值' : 'game threshold', sync: zh ? '最近同步' : 'Last synced',
  };
  const readyValue = farm.ready === undefined ? 'Unknown' : String(farm.ready);
  const cropRows = isSaveSnapshot
    ? (farm.cropCounts || []).slice(0, 8).map(crop => {
      const [name, emoji, color] = cropNames[crop.id] || [crop.id.replace(/^Crop/, '').replace(/([a-z])([A-Z])/g, '$1 $2'), '🌱', '#8cae72'];
      const catalog = farmTogetherCatalog[crop.id];
      const elapsed = farm.snapshotAt ? Math.max(0, (now - Date.parse(farm.snapshotAt)) / 1000) : 0;
      const projectedRemaining = crop.remainingSeconds === undefined ? undefined : Math.max(0, crop.remainingSeconds - elapsed);
      const projectedPercent = catalog && projectedRemaining !== undefined ? Math.min(100, Math.round(100 - (projectedRemaining / (catalog.growMinutes * 60)) * 100)) : crop.progressPercent;
      const remaining = projectedRemaining === undefined ? '' : ` · ${zh ? '预计剩余' : 'about'} ${formatGrowTime(Math.ceil(projectedRemaining / 60))}`;
      const readyAt = projectedRemaining === undefined ? '' : new Date(now + projectedRemaining * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const readyText = projectedRemaining === undefined ? '' : projectedRemaining <= 0 ? (zh ? '现在可收获' : 'Ready now') : `${zh ? '预计' : 'Ready at'} ${readyAt}`;
      return { name, emoji, count: crop.count, progressPercent: projectedPercent, info: `${catalog ? `${zh ? '基础成熟时间' : 'Base grow time'}: ${formatGrowTime(catalog.growMinutes)}` : (zh ? '基础成熟时间：暂无资料' : 'Base grow time: unavailable')}${remaining} · ${readyText}`, color };
    })
    : demoCrops.map(crop => ({ name: crop[0], emoji: crop[1], count: crop[2], progressPercent: crop[2], info: crop[3], color: crop[4] }));

  return <main className={dark ? 'app dark' : 'app'}>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Tractor size={22} /></div><div><b>My Farm</b><span>MONITOR</span></div></div>
      <label className="farm-picker"><span className="farm-dot" /><select value={farmId} onChange={event => setFarmId(event.target.value)}>{farms.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronRight size={15} /></label>
      <nav>{nav.map(([label, Icon]) => { const labelText = label === 'Overview' ? text.overview : label === 'Crop Monitor' ? text.cropMonitor : label === 'Farm Map' ? text.farmMap : label === 'Schedule' ? text.schedule : label === 'Resources' ? text.resources : label === 'Analytics' ? text.analytics : text.importData; return <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => setActive(label)}><Icon size={18} /><span>{labelText}</span>{label === 'Crop Monitor' && <em>{farm.ready ?? '—'}</em>}</button>; })}</nav>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => setActive('Settings')}><Settings size={18} /><span>{text.settings}</span></button><div className="mini-user"><div className="avatar">{user.isDemo ? 'DM' : 'ST'}</div><div><b>{user.displayName}</b><span>{user.isDemo ? (zh ? '演示账号' : 'Demo account') : (zh ? 'Steam 已连接' : 'Steam connected')}</span></div></div><button className="nav-item" onClick={signOut}><span>{zh ? '切换 Steam 账号' : 'Switch Steam account'}</span></button></div>
    </aside>
    <section className="content">
      <header><div className="mobile-brand"><Menu size={20} /><b>My Farm Monitor</b></div><div className="breadcrumb">{active} <span>/</span> {farm.name}</div><div className="header-actions"><button className="icon-btn" onClick={() => setLang(lang === 'en' ? 'zh' : 'en')} title="Language">{lang === 'en' ? '中' : 'EN'}</button><button className="icon-btn" onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-btn"><Bell size={18} /></button><div className="avatar">{user.isDemo ? 'DM' : 'ST'}</div></div></header>
      <div className="page">
        <div className="welcome"><div><p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()} <span className="live-dot" /> {user.isDemo ? (zh ? '演示模式' : 'DEMO MODE') : (zh ? 'STEAM 已连接' : 'STEAM CONNECTED')}</p><h1>{zh ? '早上好' : 'Good morning'}, {user.displayName} <span>✦</span></h1><p className="muted">{zh ? '正在监测' : 'Monitoring'} <b>{farm.name}</b>. {isSaveSnapshot ? (zh ? '数据来自本机 Farm Together 存档。' : 'Data read from your local Farm Together save.') : (zh ? '这是演示农场数据。' : 'This is demo farm data.')}</p></div><button className="sync">{text.sync} {farm.lastSyncedAt}</button></div>
        <div className="hero"><div><span className="badge">● FARM LEVEL {farm.level}</span><h2>{farm.name.replace(' Farm', '')}<br /><i>is looking lovely.</i></h2><p>{isSaveSnapshot ? 'Your saved farm data is connected.' : 'Keep growing, keep harvesting. Your next big haul is just around the corner.'}</p><button className="hero-btn" onClick={() => setActive('Farm Map')}>Explore farm map <ChevronRight size={16} /></button></div><div className="hero-art"><div className="sun">☼</div><div className="hill hill-a" /><div className="hill hill-b" /><div className="art-tree tree-a">🌳</div><div className="art-house">🏡</div></div></div>
        <div className="stat-grid"><Stat icon={Sprout} label={text.planted} value={String(farm.planted)} sub={zh ? '每一格土地算一块' : 'Each planted grid cell'} color="#dcebd7" /><Stat icon={Zap} label={text.ready} value={readyValue} sub={isSaveSnapshot ? (zh ? '按存档状态统计' : 'From saved crop state') : text.readyNow} color="#f8e9bd" /><Stat icon={TrendingUp} label={isSaveSnapshot ? (zh ? '农作物种类' : 'Crop types') : text.growing} value={isSaveSnapshot ? String(farm.cropCounts?.length || 0) : String(farm.growing)} sub={isSaveSnapshot ? (zh ? '按作物名称汇总' : 'Grouped by crop name') : text.stillGrowing} color="#e5e9f7" /><Stat icon={Coins} label={text.coins} value={farm.value} sub={isSaveSnapshot ? text.fromSave : text.acrossFarm} color="#f1ded2" /></div>
        <div className="dashboard-grid">
          <section className="card crops-card"><div className="card-head"><div><p className="eyebrow">FIELD REPORT · {farm.name.toUpperCase()}</p><h3>{isSaveSnapshot ? '已种植作物' : 'Ready to harvest'} <span className="badge gold">{isSaveSnapshot ? `${farm.planted} 格土地` : `${farm.ready} crops`}</span></h3>{isSaveSnapshot && <p className="muted">进度条使用游戏资源中的 GrowTime 阈值计算；浇水和洒水器会改变达到阈值的速度，剩余时间仍需继续接入游戏的运行时修正。</p>}</div></div><div className="crop-list">{cropRows.map(crop => <div className="crop-row" key={crop.name}><div className="crop-emoji" style={{ background: `${crop.color}22` }}>{crop.emoji}</div><div className="crop-info"><b>{crop.name}</b><span>{isSaveSnapshot ? `${crop.count} 格 · ${crop.info}` : crop.info}</span></div><div className="crop-progress"><div><span>{isSaveSnapshot ? `${crop.progressPercent}% 生长进度` : `${crop.count}% grown`}</span><small>{isSaveSnapshot ? '游戏阈值' : 'estimated'}</small></div><div className="progress"><i style={{ width: `${isSaveSnapshot ? crop.progressPercent : crop.count}%`, background: crop.color }} /></div></div><button className="round-btn">↗</button></div>)}</div>{!isSaveSnapshot && <button className="harvest-btn"><Sprout size={17} /> Harvest all ready crops <span>{farm.ready}</span></button>}</section>
          <section className="card revenue-card farm-summary-card"><div className="card-head"><div><p className="eyebrow">FARM SUMMARY</p><h3>{isSaveSnapshot ? 'Farm status' : 'Farm overview'}</h3></div><span className="badge">{isSaveSnapshot ? 'CONFIRMED SAVE' : 'DEMO DATA'}</span></div><div className="summary-primary"><div><small>Farm level</small><b>{farm.level}</b></div><div><small>Season</small><b>{isSaveSnapshot && farm.season !== undefined ? ['Spring','Summer','Autumn','Winter'][farm.season] || `Season ${farm.season}` : '—'}</b></div><div><small>Coins</small><b>{farm.value}</b></div></div><div className="summary-details"><span>💳 Bills <b>{farm.bills ?? '—'}</b></span><span>🏅 Medals <b>{farm.medals ?? '—'}</b></span><span>🏗 Buildings <b>{farm.buildingCount ?? '—'}</b></span><span>📦 Resources <b>{farm.resourceCount ?? '—'}</b></span><span>🌱 Crop tiles <b>{farm.planted}</b></span><span>🕒 Saved <b>{farm.snapshotAt ? new Date(farm.snapshotAt).toLocaleString() : '—'}</b></span></div><div className="summary-note">{isSaveSnapshot ? 'Values confirmed from the latest Farm Together save. Crop timers are projected from its save timestamp.' : 'Demo values are illustrative until a Farm Together save is connected.'}</div></section>
        </div>
        <div className="bottom-grid"><section className="card activity-card"><div className="card-head"><div><p className="eyebrow">FARM LOG</p><h3>{isSaveSnapshot ? 'Save sync' : 'Recent activity'}</h3></div></div>{isSaveSnapshot ? <div className="activity"><span>💾</span><div><b>{farm.name} synced</b><small>Parsed crop tiles from the local save</small></div><time>{farm.lastSyncedAt}</time></div> : [['🌾', 'Wheat harvest collected', '+1,240 coins'], ['💧', '12 crops watered', 'Growth boosted'], ['🏡', 'Barn upgraded to level 3', 'New storage: +50']].map(item => <div className="activity" key={item[1]}><span>{item[0]}</span><div><b>{item[1]}</b><small>{item[2]}</small></div><time>Today</time></div>)}</section><section className="card distribution"><div className="card-head"><div><p className="eyebrow">FIELD MIX</p><h3>Crop distribution</h3></div></div><div className="donut"><div className="donut-hole"><b>{farm.planted}</b><span>total</span></div></div></section></div>
        <footer><span><span className="green-dot" /> {user.isDemo ? 'Demo data mode' : 'Steam identity connected'}</span><span>Current farm: {farm.name}</span></footer>
      </div>
    </section>
  </main>;
}

export default App;
