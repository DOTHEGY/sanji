// Research-only filter. This module cannot authorise sending or attest external facts.
// The caller supplies provenance-checked evidence; missing history is never an empty history.
const day = 86_400_000;
const https = value => {try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
const channel = /^UC[\w-]{22}$/;
const video = /^[\w-]{11}$/;
const nonnegative = v => Number.isSafeInteger(v)&&v>=0;
export function assessPartyumResearch(row, history, now = Date.now()){
 const hold=reason=>({state:'hold', reason,sendAuthorized:false});
 if(!Number.isFinite(now)||!row||!channel.test(row.channelId??''))return hold('identity');
 const mail=String(row.email??'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)||!https(row.publicBusinessEmailSource))return hold('no-public-contact');
 if(history?.complete!==true||!(history.channels instanceof Set)||!(history.emails instanceof Set)||!(history.creators instanceof Set)||!row.creatorKey)return hold('unknown-history');
 if(history.channels.has(row.channelId)||history.emails.has(mail)||history.creators.has(row.creatorKey))return hold('duplicate');
 if(row.independent!==true||!https(row.independenceSource))return hold('representation-unverified');
 if(!Array.isArray(row.recentLongform)||row.recentLongform.length===0)return hold('activity');
 const clips=row.recentLongform.filter(x=>x&&video.test(x.videoId??'')&&x.channelId===row.channelId&&x.public===true&&x.format==='longform'&&Number.isFinite(x.publishedMs)&&x.publishedMs<=now&&nonnegative(x.views)).sort((a,b)=>b.publishedMs-a.publishedMs);
 if(!clips.length||now-clips[0].publishedMs>62*day)return hold('inactive');
 if(clips.length!==row.recentLongform.length||new Set(clips.map(x=>x.videoId)).size!==clips.length)return hold('invalid-sample');
 // The exception waives audience size, not current activity, representation or contact evidence.
 const notable=row.fame?.verified===true&&['program-appearance','documented-public-recognition'].includes(row.fame.kind)&&https(row.fame.source);
 let tier='notability',median=null;
 if(!notable){
  if(!nonnegative(row.publicYoutubeSubscribers)||row.publicYoutubeSubscribers<300000||!https(row.audienceSource))return hold('audience');
  // Latest non-cherry-picked sample, at least 3 uploads within six months.
  const sample=clips.filter(x=>now-x.publishedMs<=183*day).slice(0,5);
  if(row.sampleIsLatest!==true||sample.length<3)return hold('unknown-representative-sample');
  const views=sample.map(x=>x.views).sort((a,b)=>a-b),m=Math.floor(views.length/2);
  median=views.length%2?views[m]:(views[m-1]+views[m])/2;
  if(median<20000)return hold('recent-views');
  tier=median>=30000?'preferred-audience':'audience';
 }
 return {state:'owner-review',tier,medianRecentViews:median,sendAuthorized:false};
}
