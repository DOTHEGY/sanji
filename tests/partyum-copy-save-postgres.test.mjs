import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
test('Partyum save binds owner, purpose and version and keeps immutable old and new versions', {skip:!process.env.PARTYUM_PGLITE},async()=>{
 const {PGlite}=await import(pathToFileURL(process.env.PARTYUM_PGLITE));
 const db=new PGlite();
 try{
 await db.exec(`create role anon; create role authenticated; create role service_role;
 create table public.sanji_members(user_id uuid primary key);
 create table public.sanji_template_library(id uuid primary key,owner uuid,data jsonb,version integer,updated timestamptz,archived boolean default false);
 create table public.sanji_template_library_versions(template_id uuid,owner uuid,version integer,data jsonb,archived boolean,primary key(template_id,version));`);
 await db.exec(await readFile(new URL('../supabase/migrations/202612180001_partyum_copy_save.sql',import.meta.url),'utf8'));
 const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002',r='10000000-0000-0000-0000-000000000001',f='10000000-0000-0000-0000-000000000002';
 await db.query('insert into sanji_members values ($1),($2)',[a,b]);
 for(const [id,purpose] of [[r,'youtube_project_copy_wedding'],[f,'brand_proposal']])await db.query('insert into sanji_template_library(id,owner,data,version) values($1,$2,$3,1)',[id,a,JSON.stringify({purpose,name:'Original',subject:'Old',body:'Original body'})]);
 await db.exec('insert into sanji_template_library_versions select id,owner,version,data,archived from sanji_template_library');
 const call=(owner,id,version,subject='New')=>db.query('select (sanji_partyum_copy_save($1,$2,$3,$4,$5)).version',[owner,id,version,subject,'New body']);
 await assert.rejects(call(b,r,1));await assert.rejects(call(a,f,1));await assert.rejects(call(a,r,1,'a\nb'));
 assert.equal((await call(a,r,1)).rows[0].version,2);await assert.rejects(call(a,r,1));
 const rows=(await db.query('select version,data from sanji_template_library_versions where template_id=$1 order by version',[r])).rows;
 assert.deepEqual(rows.map(x=>[x.version,x.data.subject,x.data.purpose,x.data.name]),[[1,'Old','youtube_project_copy_wedding','Original'],[2,'New','youtube_project_copy_wedding','Original']]);
 assert.equal((await db.query("select has_function_privilege('authenticated','public.sanji_partyum_copy_save(uuid,uuid,integer,text,text)','EXECUTE') as allowed")).rows[0].allowed,false);
 }finally{await db.close();}
});
