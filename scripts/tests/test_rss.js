const feeds = [
  'https://hipertextual.com/tag/inteligencia-artificial/feed',
  'https://hipertextual.com/tag/software/feed',
  'https://hipertextual.com/tag/ciberseguridad/feed'
];

const fetchPromises = feeds.map(feedUrl => {
   const cb = new Date().getTime(); 
   return fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&api_key=&_=${cb}`)
     .then(res => res.json())
     .catch(e => ({ status: 'error', message: e.message }));
});

Promise.all(fetchPromises).then(results => console.log(results));
