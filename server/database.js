export function createDatabase({
  url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY,
  demo = process.env.DEMO_MODE === 'true' || (!process.env.VERCEL && !url && !key),
  fetchImpl = fetch
} = {}) {
  const configured = Boolean(url && key);
  const mode = configured ? 'supabase' : demo ? 'demo' : 'unconfigured';
  const favorites = new Map();
  const cache = new Map();

  async function call(table, {method='GET', query={}, body, prefer} = {}) {
    const endpoint = new URL(url.replace(/\/$/, '') + '/rest/v1/' + table);
    for (const [name, value] of Object.entries(query)) endpoint.searchParams.set(name, value);
    const headers = {apikey: key, 'Content-Type': 'application/json'};
    if (!key.startsWith('sb_secret_')) headers.Authorization = 'Bearer ' + key;
    if (prefer) headers.Prefer = prefer;
    const response = await fetchImpl(endpoint, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Database request failed (' + response.status + ')');
    const content = await response.text();
    return content ? JSON.parse(content) : null;
  }

  const unavailable = () => { const error = new Error('Favorites require Supabase configuration. See the setup guide.'); error.status = 503; throw error; };
  const publicMeal = row => ({id: row.meal_id, name: row.meal_name, image: row.thumbnail_url, category: row.category || '', area: row.area || '', savedAt: row.created_at});
  return {
    mode,
    async list(user) {
      if (mode === 'unconfigured') unavailable();
      if (mode === 'demo') return [...(favorites.get(user)?.values() || [])].reverse();
      return (await call('favorites', {query: {select:'meal_id,meal_name,thumbnail_url,category,area,created_at',user_key:'eq.' + user,order:'created_at.desc'}})).map(publicMeal);
    },
    async save(user, meal) {
      if (mode === 'unconfigured') unavailable();
      if (mode === 'demo') {
        if (!favorites.has(user)) favorites.set(user, new Map());
        favorites.get(user).set(meal.id, {...meal, savedAt: new Date().toISOString()});
        return meal;
      }
      const rows = await call('favorites', {
        method: 'POST', query: {on_conflict: 'user_key,meal_id'},
        body: {user_key:user,meal_id:meal.id,meal_name:meal.name,thumbnail_url:meal.image,category:meal.category,area:meal.area},
        prefer:'resolution=merge-duplicates,return=representation'
      });
      return publicMeal(rows[0]);
    },
    async remove(user, id) {
      if (mode === 'unconfigured') unavailable();
      if (mode === 'demo') { favorites.get(user)?.delete(id); return; }
      await call('favorites', {method:'DELETE',query:{user_key:'eq.'+user,meal_id:'eq.'+id}});
    },
    async getCached(id) {
      if (mode === 'demo') return cache.get(id) || null;
      if (mode !== 'supabase') return null;
      return (await call('meal_cache', {query:{select:'data,fetched_at',meal_id:'eq.'+id,limit:'1'}}))[0] || null;
    },
    async setCached(meal) {
      const row = {meal_id:meal.id, data:meal, fetched_at:new Date().toISOString()};
      if (mode === 'demo') { cache.set(meal.id,row); return; }
      if (mode === 'supabase') await call('meal_cache', {method:'POST',query:{on_conflict:'meal_id'},body:row,prefer:'resolution=merge-duplicates'});
    }
  };
}
