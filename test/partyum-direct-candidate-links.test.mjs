import assert from 'node:assert/strict';
import test from 'node:test';
import {createWeddingMailUi} from '../web/youtube-wedding-mail-ui.mjs';
test('default editable schedule is tomorrow 10:00 in Korea, and binding does not request a send',()=>{
 const calls=[];
 const make=tag=>({tag,children:[],append(...children){this.children.push(...children)},setAttribute(){},addEventListener(){}});
 const ui=createWeddingMailUi({owner:'fixture',day:'2026-12-18',now:()=>Date.parse('2026-12-18T15:01:00Z'),storage:{getItem(){return null;}},request:args=>calls.push(args),sessionActive:()=>true});
 const host=make('div');
 ui.bind({host,exclusions:[],eligibleCount:1,document:{createElement:make}});
 const all=n=>[n,...n.children.flatMap(all)];
 assert.equal(all(host).find(n=>n.type==='date').value,'2026-12-20');
 assert.equal(all(host).find(n=>n.type==='time').value,'10:00');
 assert.equal(calls.length,0);
});
