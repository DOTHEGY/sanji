// The library is intentionally independent of outbound template records and jobs.
export function templateLibraryService({sb,query,audit}:any){return async(method:string,owner:string,input:any)=>{
 if(method==='GET'){const rows=await query(sb.from('sanji_template_library').select('id,data,version,archived,updated').eq('owner',owner).order('updated',{ascending:false}));return {rows};}
 if(method!=='POST')throw Error('지원하지 않는 작업');const b=await input(),action=String(b.action||'');if(action==='save_partyum_copy'){
 const {id,version,subject,body}=b;
 if(typeof id!=='string'||!(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))||!Number.isSafeInteger(version)||version<1||typeof subject!=='string'||typeof body!=='string')throw Error('더파티움 카피와 버전을 확인하세요');
 const raw=await query(sb.rpc('sanji_partyum_copy_save',{p_owner:owner,p_id:id,p_version:version,p_subject:subject,p_body:body}));
 const row=Array.isArray(raw)?raw[0]:raw;
 return {row};
 }if(!['create','edit','archive','restore'].includes(action))throw Error('지원하지 않는 작업');let data=null;
 if(['create','edit'].includes(action)){const x=b.data||{},name=String(x.name||'').trim(),channel=String(x.channel||''),subject=String(x.subject??''),body=String(x.body??''),signature=String(x.signature??'');if(!name||name.length>200||!['이메일','Instagram DM'].includes(channel)||subject.length>200||/[\r\n]/.test(subject)||!body.trim()||body.length>15000||signature.length>5000)throw Error('템플릿 이름·채널·내용을 확인하세요');data={name,channel,subject,body,signature,purpose:['brand_proposal','brand_reply','creator_proposal'].includes(x.purpose)?x.purpose:'brand_proposal'};}
 if(action!=='create'&&(!/^[0-9a-f-]{36}$/i.test(String(b.id||''))||!Number.isInteger(b.version)||b.version<1))throw Error('템플릿 버전을 확인하세요');const result=await query(sb.rpc('sanji_template_library_change',{p_owner:owner,p_action:action,p_id:action==='create'?null:b.id,p_version:action==='create'?null:b.version,p_data:data}));const row=Array.isArray(result)?result[0]:result;await audit(owner,'template_library_changed',{id:row.id,version:row.version,action,noOutboundChange:true});return {row};
};}
