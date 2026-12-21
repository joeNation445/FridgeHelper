import React, {useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import Swiper from 'swiper';
import {Navigation,Pagination} from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import Chart from 'chart.js/auto';
import './styles.css';

const routes = [
  ['Home','/'], ['Recipe finder','/recipes.html'], ['Favorites','/favorites.html'], ['About','/about.html'], ['Help','/help.html']
];
const page = location.pathname.split('/').pop()?.replace('.html','') || 'index';
const params = new URLSearchParams(location.search);

function Icon({name,size=20}) {
  const paths = {
    heart:<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    arrow:<><path d="M4 12h15M13 6l6 6-6 6"/></>,
    shuffle:<><path d="M3 6h3c4 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 4-3 5-6m3-4c1-2 3-2 4-2h3m-4-4 4 4-4 4"/></>,
    leaf:<><path d="M20 4c-9 0-15 4-15 10a7 7 0 0 0 7 7c6 0 10-6 8-17ZM4 21 16 9"/></>,
    basket:<><path d="m3 10 2 11h14l2-11H3Zm4 0 5-7 5 7M9 13v5m6-5v5"/></>,
    clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check:<path d="m5 12 4 4L19 6"/>,
    menu:<path d="M4 6h16M4 12h16M4 18h16"/>,
    close:<path d="m6 6 12 12M18 6 6 18"/>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function browserKey() {
  let key;
  try { key = localStorage.getItem('fridge-user-key'); } catch {}
  if (!key || !/^[0-9a-f-]{36}$/i.test(key)) {
    key = crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(Number(c)^crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(c)/4).toString(16));
    try { localStorage.setItem('fridge-user-key',key); } catch {}
  }
  return key;
}
const userKey=browserKey();

async function api(path,options={}) {
  const response=await fetch('/api'+path,{
    ...options,
    headers:{'Content-Type':'application/json','x-user-key':userKey,...options.headers}
  });
  if(!response.ok) {
    const error=await response.json().catch(()=>({error:'The request could not be completed.'}));
    throw new Error(error.error || 'The request could not be completed.');
  }
  return response.status===204 ? null : response.json();
}

function Brand(){return <a className="brand" href="/"><span className="brand-icon"><Icon name="leaf" size={25}/></span><span>fridge<span className="brand-accent">helper</span><small>Cook what you have.</small></span></a>}
function Header({count}) {
  const [open,setOpen]=useState(false);
  return <header className="header"><div className="shell header-inner"><Brand/><button className="menu-toggle" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>setOpen(!open)}><Icon name={open?'close':'menu'}/></button>
    <nav className={open?'nav open':'nav'} aria-label="Main navigation">{routes.map(([label,href])=><a key={href} href={href} aria-current={(href==='/'?page==='index':href.includes(page+'.html'))?'page':undefined}>{label}{label==='Favorites'&&count>0?<span className="nav-count">{count}</span>:null}</a>)}</nav><a className="button button-small header-cta" href="/recipes.html"><Icon name="search" size={17}/> Find a recipe</a></div></header>;
}
function Footer(){return <footer><div className="shell footer-inner"><Brand/><div><strong>Made for everyday cooking.</strong><p>Recipe data and photography from <a href="https://www.themealdb.com/" target="_blank" rel="noreferrer">TheMealDB</a>.</p></div><span>INST377 · Jobe Fatoyinbo</span></div></footer>}
function Alert({children}){return <div role="alert" className="alert">{children}</div>}
function Loading({text='Finding something delicious…'}){return <div className="loading" role="status"><span className="spinner"/>{text}</div>}
function Empty({title,text,action}){return <div className="empty"><span className="empty-icon"><Icon name="basket" size={30}/></span><h3>{title}</h3><p>{text}</p>{action}</div>}
function Photo({meal,className='',priority=false}) {
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[meal?.image]);
  return meal?.image&&!failed?<img className={'meal-photo '+className} src={meal.image} alt={meal.name} onError={()=>setFailed(true)} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'}/>:<div className={'photo-placeholder '+className} aria-label="No recipe photo available"><Icon name="basket" size={38}/></div>;
}
function FavoriteButton({meal,favs,onToggle,busy,large=false}){
  const saved=favs.some(f=>f.id===meal.id);
  return <button className={large?'button '+(saved?'button-ghost':'button-primary'):'heart '+(saved?'saved':'')} aria-label={saved?'Remove '+meal.name+' from favorites':'Save '+meal.name+' to favorites'} aria-pressed={saved} disabled={busy.includes(meal.id)} onClick={()=>onToggle(meal)}><Icon name="heart" size={20}/>{large?(saved?'Saved to favorites':'Save recipe'):null}</button>;
}
function Card({meal,...props}){
  return <article className="recipe-card"><div className="card-image"><a href={'/recipe.html?id='+encodeURIComponent(meal.id)}><Photo meal={meal}/></a><FavoriteButton meal={meal} {...props}/></div><div className="card-body"><div className="card-meta">{[meal.category,meal.area].filter(Boolean).join(' · ') || 'Recipe'}</div><h3><a href={'/recipe.html?id='+encodeURIComponent(meal.id)}>{meal.name}</a></h3><a className="text-link" href={'/recipe.html?id='+encodeURIComponent(meal.id)}>View recipe <Icon name="arrow" size={17}/></a></div></article>
}
function RecipeGrid({meals,...props}){return <div className="recipe-grid">{meals.map(meal=><Card key={meal.id} meal={meal} {...props}/>)}</div>}
function Carousel({meals,...props}){
  const container=useRef(null);
  useEffect(()=>{
    if(!container.current||!meals.length)return;
    const slider=new Swiper(container.current,{modules:[Navigation,Pagination],slidesPerView:1.15,spaceBetween:16,
      navigation:{nextEl:container.current.querySelector('.swiper-button-next'),prevEl:container.current.querySelector('.swiper-button-prev')},
      pagination:{el:container.current.querySelector('.swiper-pagination'),clickable:true},
      breakpoints:{580:{slidesPerView:2.1,spaceBetween:20},900:{slidesPerView:3.1,spaceBetween:22},1200:{slidesPerView:4,spaceBetween:24}}});
    return ()=>slider.destroy(true,true);
  },[meals]);
  return <div className="swiper feature-swiper" ref={container}><div className="swiper-wrapper">{meals.map(meal=><div className="swiper-slide" key={meal.id}><Card meal={meal} {...props}/></div>)}</div><div className="swiper-pagination"/><button type="button" className="swiper-button-prev" aria-label="Previous recipes"/><button type="button" className="swiper-button-next" aria-label="Next recipes"/></div>;
}
function CategoryChart({meals,title='Recipe categories'}){
  const canvas=useRef(null);
  const known=meals.filter(m=>m.category);
  const data=known.reduce((acc,m)=>(acc[m.category]=(acc[m.category]||0)+1,acc),{});
  const labels=Object.keys(data);
  useEffect(()=>{
    if(!canvas.current||!labels.length)return;
    const chart=new Chart(canvas.current,{type:'doughnut',data:{labels,datasets:[{data:Object.values(data),backgroundColor:['#315949','#d3a85d','#8d9c64','#b96648','#789d9f','#d6d4b3','#ad7e91'],borderWidth:3,borderColor:'#fff'}]},options:{responsive:true,maintainAspectRatio:false,animation:false,cutout:'69%',plugins:{legend:{display:false}}}});
    return ()=>chart.destroy();
  },[meals]);
  if(!labels.length)return null;
  return <aside className="chart-panel"><div><h3>{title}</h3><p>Breakdown of recipes with category data.</p></div><div className="chart-plot"><canvas ref={canvas} aria-label={labels.map(label=>label+': '+data[label]).join(', ')} role="img"/></div><div className="chart-legend">{labels.map((label,i)=><div key={label}><span className="legend-dot" style={{background:['#315949','#d3a85d','#8d9c64','#b96648','#789d9f','#d6d4b3','#ad7e91'][i%7]}}/>{label}<strong>{data[label]}</strong></div>)}</div></aside>;
}
function RandomButton({onRandom,busy}){return <button className="button button-ghost" onClick={onRandom} disabled={busy}><Icon name="shuffle"/>{busy?'Choosing…':'Surprise me'}</button>}

function Home(props){
  const [query,setQuery]=useState('');
  const [featured,setFeatured]=useState([]);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  useEffect(()=>{api('/search?q=chicken').then(data=>setFeatured(data.meals.slice(0,10))).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[]);
  return <>
    <section className="hero shell"><div className="hero-content"><div className="eyebrow"><span className="small-dot"/>YOUR EVERYDAY KITCHEN COMPANION</div><h1>What's cooking<br/> <em>tonight?</em></h1><p>Turn the ingredients in your fridge into something delicious. Discover simple recipes, explore new flavors, and save the meals you love.</p>
      <form className="hero-search" onSubmit={e=>{e.preventDefault();location.href='/recipes.html?q='+encodeURIComponent(query.trim())}}><Icon name="search"/><input aria-label="Search recipes" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try chicken, pasta, or rice…"/><button className="button button-primary" type="submit">Search <Icon name="arrow" size={18}/></button></form>
      <div className="hero-actions"><RandomButton onRandom={props.onRandom} busy={props.randomBusy}/><a className="text-link" href="/recipes.html">Search by ingredient <Icon name="arrow" size={17}/></a></div>
    </div><div className="hero-visual">{featured.length?<><Photo meal={featured[0]} priority/><a href={'/recipe.html?id='+featured[0].id} className="hero-recipe"><span>RECIPE INSPIRATION</span><strong>{featured[0].name}</strong><Icon name="arrow" size={22}/></a></>:<div className="hero-placeholder"><span className="hero-leaf"><Icon name="leaf" size={80}/></span><h2>Good food starts with what you have.</h2><p>Find your next favorite meal.</p></div>}</div></section>
    <section className="shell benefit-strip"><div><span className="benefit-icon"><Icon name="basket"/></span><div><strong>Use what you have</strong><small>Make the most of your pantry.</small></div></div><div><span className="benefit-icon"><Icon name="search"/></span><div><strong>Discover new meals</strong><small>Explore dishes from around the world.</small></div></div><div><span className="benefit-icon"><Icon name="heart"/></span><div><strong>Keep your favorites</strong><small>Save recipes for another day.</small></div></div></section>
    <section className="shell section"><div className="section-heading"><div><h2>Something to cook</h2><p>A few chicken recipes to get you inspired.</p></div><a className="text-link" href="/recipes.html">Explore recipes <Icon name="arrow"/></a></div>
      {loading?<Loading/>:error?<Alert>{error}</Alert>:featured.length?<Carousel meals={featured} {...props}/>:<Empty title="No featured recipes available" text="Try searching for another ingredient."/>}</section>
    <section className="shell section"><div className="section-heading"><div><h2>Explore by category</h2><p>Browse meals based on what sounds good.</p></div></div><div className="category-grid">{[['Chicken','🍗'],['Pasta','🍝'],['Vegetarian','🥦'],['Seafood','🐟'],['Dessert','🍰']].map(([cat,emoji])=><a key={cat} href={'/recipes.html?category='+encodeURIComponent(cat)}><span>{emoji}</span><strong>{cat}</strong><Icon name="arrow" size={16}/></a>)}</div></section>
  </>;
}

function Finder(props){
  const [q,setQ]=useState(params.get('q')||'');
  const [category,setCategory]=useState(params.get('category')||'');
  const [area,setArea]=useState('');
  const [ingredients,setIngredients]=useState('');
  const [filters,setFilters]=useState({categories:[],areas:[],ingredients:[]});
  const [filterError,setFilterError]=useState('');
  const [meals,setMeals]=useState([]);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [searched,setSearched]=useState(false);
  const runId=useRef(0);
  async function run(values={q,category,area,ingredients}){
    const id=++runId.current;
    setLoading(true);setError('');setSearched(!!Object.values(values).some(Boolean));
    try {const url=new URLSearchParams(Object.entries(values).filter(([,value])=>value.trim())); const data=await api('/search?'+url);if(id===runId.current)setMeals(data.meals);}
    catch(e){if(id===runId.current){setError(e.message);setMeals([])}}finally{if(id===runId.current)setLoading(false)}
  }
  useEffect(()=>{api('/filters').then(setFilters).catch(e=>setFilterError(e.message));run()},[]);
  function reset(){setQ('');setCategory('');setArea('');setIngredients('');run({q:'',category:'',area:'',ingredients:''})}
  return <main className="shell page-section"><div className="page-intro"><div><div className="eyebrow">GET COOKING</div><h1>Find your next meal.</h1><p>Search by name or enter the ingredients you already have.</p></div><RandomButton onRandom={props.onRandom} busy={props.randomBusy}/></div>
    <form className="finder-form" onSubmit={e=>{e.preventDefault();run()}}>
      <div className="finder-search"><label htmlFor="query">Recipe name</label><div className="input-icon"><Icon name="search"/><input id="query" value={q} onChange={e=>setQ(e.target.value)} placeholder="e.g. chicken soup"/></div></div>
      <div className="filter-row"><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{category&&!filters.categories.includes(category)&&<option>{category}</option>}{filters.categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Cuisine<select value={area} onChange={e=>setArea(e.target.value)}><option value="">All cuisines</option>{filters.areas.map(a=><option key={a}>{a}</option>)}</select></label>
      <label className="ingredient-field">Ingredients<input value={ingredients} onChange={e=>setIngredients(e.target.value)} placeholder="e.g. chicken, garlic, rice" list="ingredients"/><datalist id="ingredients">{filters.ingredients.map(i=><option key={i} value={i}/>)}</datalist><small>Up to four, separated by commas.</small></label></div>
      {filterError&&<p className="muted">Filter lists unavailable. You can still enter ingredients or search by name.</p>}<div className="form-actions"><button className="button button-primary" type="submit" disabled={loading}><Icon name="search"/> Find recipes</button><button className="button button-ghost" type="button" onClick={reset}>Clear filters</button></div>
    </form>
    <div className="section-heading results-heading"><div><h2>{searched?'Search results':'Explore chicken recipes'}</h2><p>{loading?'Searching…':meals.length+' recipes found'+(meals.length===60?' (showing up to 60)':'')}</p></div></div>
    {loading?<Loading/>:error?<Alert>{error} <button className="inline-button" onClick={()=>run()}>Try again</button></Alert>:!meals.length?<Empty title="Nothing matched this search." text="Try fewer ingredients, different filters, or let us choose a random recipe." action={<RandomButton onRandom={props.onRandom} busy={props.randomBusy}/>}/>:<><RecipeGrid meals={meals} {...props}/><div className="chart-bottom"><CategoryChart meals={meals}/></div></>}
  </main>;
}
function Detail(props){
  const id=params.get('id');
  const [meal,setMeal]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[stale,setStale]=useState(false);
  const [checked,setChecked]=useState({});
  useEffect(()=>{if(!id){setError('No recipe was selected.');setLoading(false);return;}api('/meals/'+encodeURIComponent(id)).then(data=>{setMeal(data.meal);setStale(data.source==='stale-cache')}).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[id]);
  return <main className="shell page-section"><a className="text-link back-link" href="/recipes.html">← Back to recipe finder</a>
    {loading?<Loading text="Loading recipe…"/>:error?<Alert>{error}</Alert>:meal&&<>{stale&&<Alert>Showing a previously cached recipe because the recipe provider is temporarily unavailable.</Alert>}<div className="detail-top"><Photo meal={meal}/><div className="detail-info"><div className="eyebrow">{[meal.category,meal.area].filter(Boolean).join(' · ') || 'Recipe'}</div><h1>{meal.name}</h1><p>Everything you need to make this recipe at home.</p><div className="detail-stats"><span><Icon name="basket"/> {meal.ingredients.length} ingredients</span></div><div className="hero-actions"><FavoriteButton meal={meal} {...props} large/>{/^https:\/\/(www\.)?youtube\.com\//i.test(meal.video)&&<a className="button button-ghost" href={meal.video} target="_blank" rel="noreferrer">Watch video <Icon name="arrow" size={18}/></a>}</div></div></div>
    <div className="recipe-details"><section className="ingredient-panel"><div className="section-heading"><div><h2>Ingredients</h2><p>{Object.values(checked).filter(Boolean).length} of {meal.ingredients.length} checked</p></div></div><div className="checklist">{meal.ingredients.map((item,i)=><label key={i} className={checked[i]?'checked':''}><input type="checkbox" checked={!!checked[i]} onChange={e=>setChecked({...checked,[i]:e.target.checked})}/><span>{item.name}</span><strong>{item.measure}</strong></label>)}</div></section><section className="instructions-panel"><h2>Instructions</h2>{meal.instructions?meal.instructions.split(/\r?\n+/).filter(s=>s.trim()).map((step,i)=><p key={i}>{step.trim()}</p>):<p>No instructions are available for this recipe.</p>}{/^https?:\/\//i.test(meal.source)&&<a className="text-link" href={meal.source} target="_blank" rel="noreferrer">Original recipe source <Icon name="arrow" size={16}/></a>}</section></div></>}
  </main>;
}
function Favorites(props){return <main className="shell page-section"><div className="page-intro"><div><div className="eyebrow">YOUR COLLECTION</div><h1>Meals you love.</h1><p>Keep your favorite recipes all in one place.</p></div><a className="button button-primary" href="/recipes.html">Find more recipes <Icon name="arrow"/></a></div>{props.favLoading?<Loading text="Loading favorites…"/>:props.favError?<Alert>{props.favError}</Alert>:props.favs.length?<><div className="section-heading"><h2>Saved recipes ({props.favs.length})</h2></div><RecipeGrid meals={props.favs} {...props}/><div className="chart-bottom"><CategoryChart meals={props.favs} title="Your favorite categories"/></div></>:<Empty title="Your recipe book is empty." text="Tap the heart on any recipe to save it here." action={<a className="button button-primary" href="/recipes.html">Explore recipes</a>}/>}</main>}
function About(){return <main className="shell page-section"><div className="story"><div className="eyebrow">ABOUT FRIDGE HELPER</div><h1>Deciding what to cook shouldn't be the hardest part.</h1><p>Fridge Helper was created for students, beginner cooks, and busy households who want to make meals with ingredients they already have.</p><a href="/recipes.html" className="button button-primary">Start cooking <Icon name="arrow"/></a></div><div className="info-grid"><article><span className="benefit-icon"><Icon name="basket" size={25}/></span><h2>The problem</h2><p>Extra ingredients are often forgotten, and planning meals can feel like a chore. Our aim is to make discovering recipes simpler and help people put more of their groceries to use.</p></article><article><span className="benefit-icon"><Icon name="search" size={25}/></span><h2>The solution</h2><p>Search by name, category, cuisine, or ingredients. View recipes with measured ingredient lists, check off items as you cook, and save meals you want to make again.</p></article><article><span className="benefit-icon"><Icon name="leaf" size={25}/></span><h2>How it works</h2><p>React displays data retrieved through a Node.js and Express API. The backend requests recipes from TheMealDB and stores favorites and cached recipe details in Supabase. Swiper and Chart.js enhance browsing and recipe summaries.</p></article></div><div className="about-credit"><h2>Built for INST377</h2><p>Jobe Fatoyinbo · Solo project. Recipes, instructions, and meal photographs are supplied by TheMealDB.</p><a href="https://www.themealdb.com/api.php" className="text-link" target="_blank" rel="noreferrer">Learn about the recipe API <Icon name="arrow"/></a></div></main>}
function Help(){const steps=[['Search','Enter a meal name or leave the name blank and enter a main ingredient.'],['Narrow it down','Choose a cuisine or category, or enter up to four comma-separated ingredients.'],['Open a recipe','Select View recipe to see the full instructions and ingredient list. Check items off as you go.'],['Save it','Tap the heart on a recipe to add it to your favorites. Tap again to remove it.']];return <main className="shell page-section"><div className="page-intro"><div><div className="eyebrow">HELP</div><h1>Let's get cooking.</h1><p>Everything you need to get started with Fridge Helper.</p></div><a className="button button-primary" href="/recipes.html">Find a recipe <Icon name="arrow"/></a></div><div className="help-steps">{steps.map(([title,description],i)=><article key={title}><span className="step-number">{i+1}</span><div><h2>{title}</h2><p>{description}</p></div></article>)}</div><section className="faq"><h2>Frequently asked questions</h2>{[['Can I use multiple ingredients?','Yes. Enter up to four comma-separated ingredients. Fridge Helper compares the matching recipes from individual ingredient filters. Results may require additional ingredients.'],['Where are my favorites saved?','Your browser has a random identifier. In the configured deployment, your favorites are saved in Supabase under that identifier. They do not follow you to another browser, and clearing browser storage may lose access. Local demo mode saves them temporarily until the server stops.'],['Why are there no results?','Try a broader name or fewer ingredients. Recipe availability depends on TheMealDB.'],['What does Surprise me do?','It retrieves a random meal from TheMealDB and opens the full recipe.']].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section></main>}
function App(){
  const [favs,setFavs]=useState([]),[busy,setBusy]=useState([]),[favLoading,setFavLoading]=useState(true),[favError,setFavError]=useState(''),[notice,setNotice]=useState(''),[mode,setMode]=useState(''),[randomBusy,setRandomBusy]=useState(false);
  useEffect(()=>{api('/status').then(data=>setMode(data.database)).catch(()=>{});api('/favorites').then(data=>{setFavs(data.favorites);setMode(data.database)}).catch(e=>setFavError(e.message)).finally(()=>setFavLoading(false))},[]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(timer)},[notice]);
  async function onToggle(meal){
    setBusy(prev=>[...prev,meal.id]);const saved=favs.some(f=>f.id===meal.id);
    try{
      if(saved){await api('/favorites/'+encodeURIComponent(meal.id),{method:'DELETE'});setFavs(prev=>prev.filter(f=>f.id!==meal.id));setNotice('Recipe removed from favorites.')}
      else{const data=await api('/favorites',{method:'POST',body:JSON.stringify({id:meal.id})});setFavs(prev=>[data.favorite,...prev.filter(f=>f.id!==meal.id)]);setNotice('Recipe saved to favorites.')}
      setFavError('');
    }catch(e){setNotice(e.message)}finally{setBusy(prev=>prev.filter(id=>id!==meal.id))}
  }
  async function onRandom(){setRandomBusy(true);try{const data=await api('/random');location.href='/recipe.html?id='+encodeURIComponent(data.meal.id)}catch(e){setNotice(e.message);setRandomBusy(false)}}
  const props={favs,busy,onToggle,onRandom,randomBusy,favLoading,favError};
  const content=page==='recipes'?<Finder {...props}/>:page==='recipe'?<Detail {...props}/>:page==='favorites'?<Favorites {...props}/>:page==='about'?<About/>:page==='help'?<Help/>:<main><Home {...props}/></main>;
  return <><a className="skip-link" href="#main-content">Skip to content</a><Header count={favs.length}/>{mode==='demo'&&<div className="mode-banner">Local demo · Favorites are temporary until a Supabase database is connected.</div>}{mode==='unconfigured'&&<div className="mode-banner error-mode">Favorites are unavailable until Supabase is configured.</div>}<div id="main-content" className="main-content">{content}</div><Footer/>{notice&&<div role="status" className="toast" onClick={()=>setNotice('')}>{notice}<button aria-label="Dismiss notification" onClick={()=>setNotice('')}><Icon name="close" size={18}/></button></div>}</>
}
createRoot(document.getElementById('root')).render(<App/>);
