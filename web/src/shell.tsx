import React,{useEffect,useState} from 'react';
import {Link,useNavigate} from '@tanstack/react-router';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {Button} from '@astryxdesign/core/Button';
import {IconButton} from '@astryxdesign/core/IconButton';
import {SideNav} from '@astryxdesign/core/SideNav';
import {Dialog} from '@astryxdesign/core/Dialog';
import {PanelLeft,FileText,FolderOpen,ListTodo,Search,History,Settings,LogOut,Menu,X,ChevronRight,SunMoon,Command,LayoutDashboard,Plus} from 'lucide-react';
import {api,browse} from './api';
import type {Entry} from './types';
import {useAppearance} from './theme';
const menu=[{to:'/',name:'概覽',icon:LayoutDashboard},{to:'/library',name:'知識庫',icon:FolderOpen},{to:'/tasks',name:'任務',icon:ListTodo},{to:'/search',name:'搜尋',icon:Search},{to:'/activity',name:'活動',icon:History},{to:'/settings',name:'設定',icon:Settings}] as const;
function Navigation({onNavigate}:{onNavigate?:()=>void}){const {data}=useQuery({queryKey:['browse',null],queryFn:()=>browse(null)});return <>
 <div className="nav-label">工作區</div><nav aria-label="主導航" className="nav-list">{menu.map(({to,name,icon:Icon})=><Link key={to} to={to} onClick={onNavigate} activeOptions={{exact:to==='/'}} className="nav-link" activeProps={{className:'nav-link active'}}><Icon size={16}/>{name}</Link>)}</nav>
 <div className="nav-label nav-label-row"><span>最近目錄</span><Link to="/library" onClick={onNavigate} title="開啟知識庫"><Plus size={14}/></Link></div>
 <nav aria-label="目錄" className="folder-list">{data?.items.filter((x:Entry)=>x.entityType==='folder').slice(0,12).map((folder:Entry)=><Link key={folder.id} to="/library/$folderId" params={{folderId:folder.id}} onClick={onNavigate} className="folder-link"><ChevronRight size={13}/><FolderOpen size={15}/><span className="truncate">{folder.name}</span></Link>)}</nav>
 </>}
export function Shell({children}:{children:React.ReactNode}){
 const [collapsed,setCollapsed]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[commands,setCommands]=useState(false);
 const navigate=useNavigate();const qc=useQueryClient();const {mode,setMode}=useAppearance();
 useEffect(()=>{const handler=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setCommands(v=>!v);}if(event.key==='Escape'){setCommands(false);setMobileOpen(false);}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[]);
 const logout=async()=>{await api('/auth/logout',{method:'POST'});qc.clear();navigate({to:'/login'});};
 return <div className={'shell'+(collapsed?' sidebar-collapsed':'')}>
 <SideNav className={'sidebar'+(mobileOpen?' mobile-open':'')} aria-label="側邊欄" header={<div className="brand"><div className="brand-mark">L</div><span className="brand-name">Loomkeep</span><IconButton className="mobile-close" variant="ghost" label="關閉側欄" icon={<X size={18}/>} onClick={()=>setMobileOpen(false)}/></div>} footer={<div className="sidebar-footer"><Button className="nav-link" width="100%" variant="ghost" label="切換主題" icon={<SunMoon size={16}/>} onClick={()=>setMode(mode==='dark'?'light':'dark')}/><Button className="nav-link" width="100%" variant="ghost" label="退出登入" icon={<LogOut size={16}/>} onClick={logout}/></div>}><Navigation onNavigate={()=>setMobileOpen(false)}/></SideNav>
 {mobileOpen&&<button className="mobile-scrim" aria-label="關閉導航" onClick={()=>setMobileOpen(false)}/>}
 <div className="workspace"><header className="topbar">
  <div className="topbar-left"><IconButton className="mobile-menu" variant="ghost" label="開啟導航" icon={<Menu size={19}/>} onClick={()=>setMobileOpen(true)}/><IconButton className="desktop-toggle" variant="ghost" label="摺疊側邊欄" icon={<PanelLeft size={18}/>} onClick={()=>setCollapsed(v=>!v)}/><span className="topbar-title">Loomkeep</span></div>
  <div className="topbar-actions"><Button className="search-trigger" variant="ghost" label="快速跳轉" icon={<Search size={15}/>} endContent={<kbd>⌘ K</kbd>} onClick={()=>setCommands(true)}/><IconButton variant="ghost" label="外觀設定" icon={<SunMoon size={17}/>} onClick={()=>navigate({to:'/settings/appearance'})}/></div>
 </header><main className="main-content">{children}</main></div>
 <div className="bottom-nav">{menu.filter(x=>['/library','/tasks','/search','/settings'].includes(x.to)).map(({to,name,icon:Icon})=><Link key={to} to={to} className="bottom-link"><Icon size={19}/><span>{name}</span></Link>)}</div>
 <Dialog isOpen={commands} onOpenChange={setCommands} width={440} padding={4} purpose="info" aria-label="快速導航"><div className="command-surface"><div className="command-title"><Command size={18}/><strong>快速跳轉</strong><IconButton variant="ghost" label="關閉" icon={<X size={18}/>} onClick={()=>setCommands(false)}/></div><div className="command-items">{menu.map(({to,name,icon:Icon})=><Button key={to} variant="ghost" width="100%" label={name} className="command-item" onClick={()=>{navigate({to});setCommands(false);}} icon={<Icon size={17}/>}/>)}</div></div></Dialog>
 </div>;
}
