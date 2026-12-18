import assert from 'node:assert/strict';
import test from 'node:test';
import {assessPartyumResearch as assess} from '../web/partyum-research-policy.mjs';
const now=1_800_000_000_000, id='UC'+'a'.repeat(22);
const row={channelId:id,creatorKey:'example',email:'A@example.test',publicBusinessEmailSource:'https://example.test/profile',independent:true,independenceSource:'https://example.test/representation',publicYoutubeSubscribers:300000,audienceSource:'https://example.test/audience',sampleIsLatest:true,recentLongform:[19999,20000,20001].map((views,i)=>({videoId:String(i).padStart(11,'0'),channelId:id,public:true,format:'longform',publishedMs:now-i*86400000,views}))};
const hist=()=>({complete:true,channels:new Set(),emails:new Set(),creators:new Set()});
test('research is not dispatch; thresholds include exact bounds',()=>{assert.deepEqual(assess(row,hist(),now),{state:'owner-review',tier:'audience',medianRecentViews:20000,sendAuthorized:false});assert.equal(assess({...row,publicYoutubeSubscribers:299999},hist(),now).state,'hold');});
test('notability bypasses audience only',()=>{const notable={...row,publicYoutubeSubscribers:null,fame:{verified:true,kind:'program-appearance',source:'https://example.test/broadcast'}};assert.equal(assess(notable,hist(),now).tier,'notability');assert.equal(assess({...notable,independent:undefined},hist(),now).state,'hold');assert.equal(assess(notable,hist(),now+63*86400000).state,'hold');});
test('incomplete history, contact variants and repeated identities fail closed',()=>{assert.equal(assess(row,{},now).state,'hold');for(const [field,key] of [['emails','a@example.test'],['channels',id],['creators','example']]){const h=hist();h[field].add(key);assert.equal(assess(row,h,now).reason,'duplicate');}});
