import {dayStatusText, validDay} from './youtube-project-day-status.mjs';
import {WEDDING_PROJECT} from './youtube-wedding-model.mjs';

import {decodeWeddingSubscriberProof} from './youtube-wedding-status-client.mjs';

const channelId = /^UC[A-Za-z0-9_-]{22}$/;

/** Keep dates and state linked to this project's verified shortlist, never email alone. */
export function weddingDayGroups({owner,rows,verified,statusByDay,day=''}){
 if(typeof owner!=='string'||!owner)return [];
 const projectRows=rows.filter(x=>x?.owner===owner&&x.projectId===WEDDING_PROJECT.id&&channelId.test(x.channelID)&&validDay(x.projectDay)&&(!day||day===x.projectDay));
 const contacts=new Map((verified??[]).filter(x=>x?.owner===owner&&x.projectId===WEDDING_PROJECT.id).map(x=>[x.channelID,x]));
 const groups=new Map();
 for(const row of projectRows){
   const g=groups.get(row.projectDay)??{day:row.projectDay,active:[],history:[],cutoffCounts:{eligible:0,below_minimum:0,unknown:0},counts:{found_only:0,scheduled:0,sent:0,failed:0,unknown:0}};
   groups.set(row.projectDay,g);
   const contact=contacts.get(row.channelID);
   const entry=contact?.projectDay===row.projectDay?contact:null;
   const proof=statusByDay?.get(row.projectDay)?.get(row.channelID);
   const scoped=proof?.owner===owner&&proof.projectId===WEDDING_PROJECT.id&&proof.channelID===row.channelID&&proof.day===row.projectDay?proof:null;
   const subscribers=decodeWeddingSubscriberProof(scoped);
   const research={channelHref:'https://www.youtube.com/channel/'+row.channelID,verifiedSubscriberCount:subscribers.subscriberCount,state:'pending',text:'검토 대기 · 최근 롱폼 조회수, 활동 및 방송 이력 증빙 미확인'};
   const status=dayStatusText(scoped&&(scoped.status!=='found_only'||scoped.completeForCandidate===true)?scoped:null);
   g.counts[status.state]++;
   g.cutoffCounts[subscribers.subscriberEligibility]++;
   (entry&&subscribers.subscriberEligibility==='eligible'?g.active:g.history).push({row,contact:entry,status,research,...subscribers});
 }
 return [...groups.values()].sort((a,b)=>b.day.localeCompare(a.day));
}
