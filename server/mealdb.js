const BASE = 'https://www.themealdb.com/api/json/v1';

export function normalizeMeal(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal['strIngredient' + i]?.trim();
    if (name) ingredients.push({name, measure: meal['strMeasure' + i]?.trim() || ''});
  }
  return {
    id: String(meal.idMeal), name: meal.strMeal, image: meal.strMealThumb || '',
    category: meal.strCategory || '', area: meal.strArea || '',
    instructions: meal.strInstructions || '', ingredients,
    video: meal.strYoutube || '', source: meal.strSource || ''
  };
}

export function createMealService({fetchImpl = fetch, apiKey = process.env.MEALDB_API_KEY || '1'} = {}) {
  async function call(endpoint, params = {}) {
    const url = new URL(BASE + '/' + encodeURIComponent(apiKey) + '/' + endpoint);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
    const response = await fetchImpl(url, {signal: AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('Recipe provider returned ' + response.status);
    const data = await response.json();
    return data.meals || [];
  }

  async function search({q='', category='', area='', ingredients=[]} = {}) {
    const queries = [];
    if (q) queries.push(call('search.php', {s: q}));
    if (category) queries.push(call('filter.php', {c: category}));
    if (area) queries.push(call('filter.php', {a: area}));
    for (const ingredient of ingredients) {
      queries.push(call('filter.php', {i: ingredient.trim().replace(/\s+/g, '_')}));
    }
    if (!queries.length) queries.push(call('search.php', {s: 'chicken'}));
    const groups = await Promise.all(queries);
    const result = groups[0].filter(meal => groups.slice(1).every(group => group.some(other => other.idMeal === meal.idMeal)));
    return result.slice(0, 60).map(normalizeMeal);
  }

  async function filters() {
    const [categories, areas, ingredients] = await Promise.all([
      call('list.php', {c: 'list'}), call('list.php', {a: 'list'}), call('list.php', {i: 'list'})
    ]);
    const names = (items, key) => items.map(item => item[key]).filter(Boolean).sort((a, b) => a.localeCompare(b));
    return {categories: names(categories, 'strCategory'), areas: names(areas, 'strArea'), ingredients: names(ingredients, 'strIngredient')};
  }

  return {
    search, filters,
    detail: async id => (await call('lookup.php', {i: id})).map(normalizeMeal)[0] || null,
    random: async () => (await call('random.php')).map(normalizeMeal)[0] || null
  };
}
