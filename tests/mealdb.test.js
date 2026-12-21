import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMealService, normalizeMeal} from '../server/mealdb.js';

const sample = {idMeal:'123',strMeal:'Tomato Pasta',strMealThumb:'https://www.themealdb.com/images/media/meals/test.jpg',strCategory:'Pasta',strArea:'Italian',strIngredient1:'Tomato',strMeasure1:'2',strIngredient2:'Pasta',strMeasure2:'200g',strIngredient3:' ',strInstructions:'Boil the pasta.'};

test('normalization collects non-empty ingredient and measure pairs',()=>{
  const meal=normalizeMeal(sample);
  assert.equal(meal.name,'Tomato Pasta');
  assert.deepEqual(meal.ingredients,[{name:'Tomato',measure:'2'},{name:'Pasta',measure:'200g'}]);
});

test('multiple filters intersect provider IDs with no false matches',async()=>{
  const urls=[];
  const service=createMealService({fetchImpl:async url=>{
    urls.push(String(url));
    return new Response(JSON.stringify({meals:url.searchParams.has('i')?[{...sample,idMeal:'123'}]:[sample,{...sample,idMeal:'124'}]}));
  }});
  const results=await service.search({q:'pasta',ingredients:['tomato','chicken breast']});
  assert.deepEqual(results.map(m=>m.id),['123']);
  assert.equal(urls.length,3);
  assert.ok(urls.some(u=>u.includes('chicken_breast')));
});

test('empty provider response yields an empty result list',async()=>{
  const service=createMealService({fetchImpl:async()=>new Response(JSON.stringify({meals:null}))});
  assert.deepEqual(await service.search({q:'unknown'}),[]);
  assert.equal(await service.detail('123'),null);
});
