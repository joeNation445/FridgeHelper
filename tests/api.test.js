import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../index.js';
import {createDatabase} from '../server/database.js';

const user='11111111-1111-4111-8111-111111111111';
const headers={'x-user-key':user,'Content-Type':'application/json'};
const meal={id:'123',name:'Tomato Pasta',image:'https://www.themealdb.com/images/media/meals/test.jpg',category:'Pasta',area:'Italian',instructions:'Boil the pasta.',ingredients:[{name:'Tomato',measure:'2'}]};
const provider={search:async()=>[meal],detail:async id=>id==='123'?meal:null,random:async()=>meal,filters:async()=>({categories:['Pasta'],areas:['Italian'],ingredients:['Tomato']})};

async function withServer(fn, overrides={}) {
  const app=createApp({meals:provider,db:createDatabase({url:'',key:'',demo:true}),...overrides});
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  try{await fn(base)}finally{await new Promise(resolve=>server.close(resolve))}
}

test('public pages and recipe endpoints',async()=>withServer(async base=>{
  for(const page of ['/','/about.html','/recipes.html','/favorites.html','/help.html','/recipe.html']){
    const res=await fetch(base+page);
    assert.equal(res.status,200);
    assert.match(await res.text(),/<div id="root">/);
  }
  assert.equal((await (await fetch(base+'/api/search?q=pasta')).json()).meals[0].id,'123');
  assert.equal((await (await fetch(base+'/api/meals/123')).json()).source,'live');
  assert.equal((await (await fetch(base+'/api/meals/123')).json()).source,'cache');
  assert.equal((await (await fetch(base+'/api/random')).json()).meal.id,'123');
  assert.deepEqual((await (await fetch(base+'/api/filters')).json()).categories,['Pasta']);
  assert.equal((await fetch(base+'/api/meals/999')).status,404);
  assert.equal((await fetch(base+'/api/meals/nope')).status,400);
}));

test('favorites read, save, list, remove, validate, and isolate',async()=>withServer(async base=>{
  const list=()=>fetch(base+'/api/favorites',{headers}).then(r=>r.json());
  assert.equal((await list()).favorites.length,0);
  const created=await fetch(base+'/api/favorites',{method:'POST',headers,body:JSON.stringify({id:'123',name:'Fake'})});
  assert.equal(created.status,201);
  assert.equal((await created.json()).favorite.name,'Tomato Pasta');
  assert.equal((await list()).favorites.length,1);
  const other=await fetch(base+'/api/favorites',{headers:{'x-user-key':'22222222-2222-4222-8222-222222222222'}});
  assert.equal((await other.json()).favorites.length,0);
  assert.equal((await fetch(base+'/api/favorites')).status,400);
  assert.equal((await fetch(base+'/api/favorites/123',{method:'DELETE',headers})).status,204);
  assert.equal((await list()).favorites.length,0);
}));

test('provider failure returns 502 and stale cache remains usable',async()=>{
  const db=createDatabase({url:'',key:'',demo:true});
  await db.setCached(meal);
  const staleDb={...db,getCached:async()=>({data:meal,fetched_at:'2020-01-01T00:00:00Z'})};
  const fail=async()=>{throw new Error('Unavailable')};
  await withServer(async base=>{
    assert.equal((await fetch(base+'/api/search?q=pasta')).status,502);
    assert.equal((await (await fetch(base+'/api/meals/123')).json()).source,'stale-cache');
  },{db:staleDb,meals:{...provider,search:fail,detail:fail}});
});
