import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createMealService} from './server/mealdb.js';
import {createDatabase} from './server/database.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const httpError = (status, message) => Object.assign(new Error(message), {status});
const validId = id => /^\d{1,12}$/.test(String(id));
const clean = value => typeof value === 'string' ? value.trim().slice(0, 100) : '';
const safeImage = value => typeof value === 'string' && /^https:\/\/(www\.)?themealdb\.com\/images\//i.test(value) ? value : '';

function requireUser(req) {
  const user = req.get('x-user-key') || '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user)) throw httpError(400,'A valid browser key is required.');
  return user.toLowerCase();
}

export function createApp({meals=createMealService(), db=createDatabase()}={}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit:'20kb'}));
  app.use('/api', (req,res,next) => { res.set('Cache-Control','no-store'); next(); });
  app.get('/api/status', (req,res) => res.json({database:db.mode}));

  async function provider(fn) {
    try { return await fn(); }
    catch { throw httpError(502,'The recipe provider is temporarily unavailable. Please try again.'); }
  }

  app.get('/api/search', async (req,res) => {
    const q = clean(req.query.q);
    const category = clean(req.query.category);
    const area = clean(req.query.area);
    const ingredients = clean(req.query.ingredients || req.query.ingredient).split(',').map(s=>s.trim()).filter(Boolean).slice(0,4);
    const data = await provider(()=>meals.search({q,category,area,ingredients}));
    res.json({meals:data});
  });

  app.get('/api/meals', async (req,res) => {
    const ingredients = clean(req.query.ingredients || req.query.ingredient).split(',').map(s=>s.trim()).filter(Boolean).slice(0,4);
    const data = await provider(()=>meals.search({q:clean(req.query.q),category:clean(req.query.category),area:clean(req.query.area),ingredients}));
    res.json({meals:data});
  });

  async function getMeal(id) {
    if (!validId(id)) throw httpError(400,'Invalid meal ID.');
    const cached = await db.getCached(id).catch(()=>null);
    const fresh = cached && Date.now() - new Date(cached.fetched_at).getTime() < 24*60*60*1000;
    if (fresh) return {meal:cached.data,source:'cache'};
    let meal;
    try { meal = await provider(()=>meals.detail(id)); }
    catch (error) { if (cached) return {meal:cached.data,source:'stale-cache'}; throw error; }
    if (!meal) throw httpError(404,'Recipe not found.');
    await db.setCached(meal).catch(()=>{});
    return {meal,source:'live'};
  }
  app.get('/api/meals/:id', async (req,res) => res.json(await getMeal(req.params.id)));
  app.get('/api/random', async (req,res) => {
    const meal = await provider(()=>meals.random());
    if (!meal) throw httpError(404,'No recipe found.');
    await db.setCached(meal).catch(()=>{});
    res.json({meal});
  });
  app.get('/api/filters', async (req,res) => res.json(await provider(()=>meals.filters())));
  app.get('/api/favorites', async (req,res) => res.json({favorites:await db.list(requireUser(req)),database:db.mode}));
  app.post('/api/favorites', async (req,res) => {
    const user = requireUser(req);
    const id = req.body?.id;
    if (!validId(id)) throw httpError(400,'A valid meal ID is required.');
    const {meal} = await getMeal(String(id));
    const favorite = await db.save(user,{id:String(id),name:clean(meal.name),image:safeImage(meal.image),category:clean(meal.category),area:clean(meal.area)});
    res.status(201).json({favorite,database:db.mode});
  });
  app.delete('/api/favorites/:id', async (req,res) => {
    const user = requireUser(req);
    if (!validId(req.params.id)) throw httpError(400,'Invalid meal ID.');
    await db.remove(user,req.params.id);
    res.status(204).end();
  });
  app.use('/api', (req,res) => res.status(404).json({error:'API endpoint not found.'}));
  app.use(express.static(path.join(root,'public')));
  app.use((req,res) => res.status(404).send('Page not found.'));
  app.use((err,req,res,next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    if (status >= 500 && status !== 502 && status !== 503) console.error(err.message);
    res.status(status).json({error:status === 500 ? 'The server could not complete this request.' : err.message});
  });
  return app;
}

const app = createApp();
export default app;

if (!process.env.VERCEL && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  app.listen(port,()=>console.log('Fridge Helper running at http://localhost:' + port));
}
