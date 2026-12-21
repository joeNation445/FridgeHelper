import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDatabase} from '../server/database.js';

const user='11111111-1111-4111-8111-111111111111';
const sample={id:'123',name:'Tomato Pasta',image:'',category:'Pasta',area:'Italian'};

test('Supabase operations use server-only headers, scoped user key, and correct methods',async()=>{
  const calls=[];
  const row={meal_id:'123',meal_name:'Tomato Pasta',thumbnail_url:'',category:'Pasta',area:'Italian',created_at:'2026-01-01T00:00:00Z'};
  const db=createDatabase({url:'https://example.supabase.co',key:'sb_secret_test',fetchImpl:async(url,options)=>{
    calls.push({url,options});
    return options.method==='DELETE'?new Response(null,{status:204}):new Response(JSON.stringify([row]));
  }});
  assert.equal(db.mode,'supabase');
  assert.equal((await db.list(user))[0].id,'123');
  assert.equal((await db.save(user,sample)).name,'Tomato Pasta');
  await db.remove(user,'123');
  assert.equal(calls[0].url.searchParams.get('user_key'),'eq.'+user);
  assert.equal(calls[1].options.method,'POST');
  assert.equal(JSON.parse(calls[1].options.body).user_key,user);
  assert.equal(calls[1].options.headers.apikey,'sb_secret_test');
  assert.equal(calls[1].options.headers.Authorization,undefined);
  assert.equal(calls[2].url.searchParams.get('meal_id'),'eq.123');
  assert.equal(calls[2].url.searchParams.get('user_key'),'eq.'+user);
});

test('demo favorites are isolated by user and upserts do not duplicate',async()=>{
  const db=createDatabase({url:'',key:'',demo:true});
  await db.save(user,sample);
  await db.save(user,sample);
  assert.equal((await db.list(user)).length,1);
  assert.equal((await db.list('22222222-2222-4222-8222-222222222222')).length,0);
  await db.remove(user,sample.id);
  assert.equal((await db.list(user)).length,0);
});

test('unconfigured database fails clearly instead of pretending data persisted',async()=>{
  const db=createDatabase({url:'',key:'',demo:false});
  await assert.rejects(()=>db.list(user),/Supabase configuration/);
});
