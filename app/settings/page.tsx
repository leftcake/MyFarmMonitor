'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

type SessionUser = { steamId: string; exp?: number } | null;

export default function SettingsPage() {
  const [user, setUser] = useState<SessionUser>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch('/api/auth/me').then(response => response.json()).then(data => setUser(data.user)).finally(() => setLoading(false)); }, []);
  return <main style={{minHeight:'100vh',background:'#f7f5ed',padding:'48px 24px',fontFamily:'system-ui'}}><div style={{maxWidth:720,margin:'0 auto'}}><Link href="/" style={{color:'#4f7b58'}}>← Back to dashboard</Link><h1 style={{fontSize:36,color:'#23352b',marginBottom:8}}>Settings</h1><p style={{color:'#718074'}}>Account and Farm Together data connection.</p><section style={{background:'#fff',border:'1px solid #e4e8dc',borderRadius:18,padding:24,marginTop:24}}><h2 style={{color:'#23352b'}}>Steam connection</h2>{loading?<p>Checking connection…</p>:user?<><p style={{color:'#4f7b58'}}>✓ Steam account connected</p><p style={{fontSize:13,color:'#718074'}}>SteamID: {user.steamId}</p><p style={{fontSize:13,color:'#9aa59b'}}>身份验证已完成。下一步是让 Windows Agent 读取并上传 Farm Together 存档。</p></>:<><p style={{color:'#8b6b38'}}>尚未连接 Steam。</p><a href="/api/auth/steam" style={{display:'inline-block',background:'#355b42',color:'#fff',padding:'11px 16px',borderRadius:9,textDecoration:'none'}}>Sign in with Steam</a></>}</section><section style={{background:'#fff',border:'1px solid #e4e8dc',borderRadius:18,padding:24,marginTop:16}}><h2 style={{color:'#23352b'}}>Farm data status</h2><p style={{color:'#718074'}}>当前使用 Demo data。Steam 登录不会自动读取 Farm Together 农场；需要单独安装只读 Windows 同步 Agent。</p><code style={{display:'block',background:'#f2f4ee',padding:12,borderRadius:8,color:'#49604e'}}>Steam → SteamID → Sync Agent → FarmSnapshot → Dashboard</code></section></div></main>;
}
