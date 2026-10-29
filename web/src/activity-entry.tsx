import React from 'react';
import {Link} from '@tanstack/react-router';
import {History} from 'lucide-react';
import type {Event} from './types';
const verbs:Record<string,string>={create:'建立',update:'更新',metadata:'修改資訊',folder_update:'修改資料夾',tag_add:'新增標籤',tag_remove:'移除標籤',task_add:'新增任務',task_update:'更新任務',task_remove:'移除任務',restore:'恢復版本',link_add:'新增關聯',link_remove:'移除關聯',link_restore:'恢復關聯',kind_migrate:'轉換為文件'};
export function ActivityEntry({item,compact=false}:{item:Event;compact?:boolean}){
 const name=item.resourceName||'已移除的資源';
 const who=item.actorName||(item.actor?.startsWith('web:')?'本人（Web）':item.actor?.startsWith('grant:')?'未識別 Agent':item.actor?.startsWith('system:')?'系統':'未識別的歷史操作方');
 const verb=verbs[item.operation||'']||item.operation||'修改';
 const time=item.createdAt?new Intl.DateTimeFormat('zh-TW',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(item.createdAt)):'—';
 const entity=item.entityId||item.recordId;
 const destination=item.entityType==='folder'?'/library/$folderId':'/records/$recordId';
 return <div className={compact?'recent-entry':'activity-row'} data-activity-seq={item.seq}>
   <span className="activity-icon"><History size={15}/></span>
   <div className="activity-main"><div className="activity-summary"><span className="activity-actor">{who}</span> <span className="muted">{verb}</span> {entity&&item.resourceName&&item.resourceName!=='已移除的資源'?(item.entityType==='folder'?<Link to="/library/$folderId" params={{folderId:entity}} className="activity-resource">{name}</Link>:<Link to="/records/$recordId" params={{recordId:entity}} className="activity-resource">{name}</Link>):<span className="activity-resource">{name}</span>}</div>
   {!compact&&<div className="muted tiny activity-description">{item.actorKind==='system'?'系統操作':item.entityType==='folder'?'資料夾':'記錄'}{item.revision!=null?' · R'+item.revision:''}{item.clientName&&item.actorName!==item.clientName?' · '+item.clientName:''}</div>}</div>
   <time className="muted tiny" title={item.createdAt||''}>{time}</time>
 </div>;
}
