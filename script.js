const form = document.querySelector('#search-form');
const statusMessage = document.querySelector('#status');
const panels = {
  xhr: document.querySelector('#xhr-results'),
  promise: document.querySelector('#promise-results'),
  async: document.querySelector('#async-results'),
};

function showPhotos(container, photos) {
  const items = photos.map((photo) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = photo.urls.small;
    image.alt = photo.alt_description || photo.description || 'Unsplash search result';
    image.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent = photo.user.name;
    figure.append(image, caption);
    return figure;
  });
  container.replaceChildren(...items);
}

function endpoint(query, key) {
  const url = new URL('https://api.unsplash.com/search/photos');
  url.search = new URLSearchParams({ query, per_page: '6' });
  return { url, headers: { Authorization: `Client-ID ${key}` } };
}

function requestWithXhr(query, key) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const config = endpoint(query, key);
    request.open('GET', config.url);
    request.setRequestHeader('Authorization', config.headers.Authorization);
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        try { resolve(JSON.parse(request.responseText).results); } catch (error) { reject(error); }
      } else reject(new Error(`Unsplash returned HTTP ${request.status}`));
    };
    request.onerror = () => reject(new Error('Network request failed'));
    request.send();
  });
}

function requestWithPromises(query, key) {
  const config = endpoint(query, key);
  return fetch(config.url, { headers: config.headers })
    .then((response) => { if (!response.ok) throw new Error(`Unsplash returned HTTP ${response.status}`); return response.json(); })
    .then((data) => data.results);
}

async function requestWithAsyncAwait(query, key) {
  const config = endpoint(query, key);
  const response = await fetch(config.url, { headers: config.headers });
  if (!response.ok) throw new Error(`Unsplash returned HTTP ${response.status}`);
  const data = await response.json();
  return data.results;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = document.querySelector('#query').value.trim();
  const key = document.querySelector('#access-key').value.trim();
  statusMessage.textContent = 'Searching with all three request methods…';
  for (const panel of Object.values(panels)) panel.replaceChildren();
  const jobs = [
    requestWithXhr(query, key).then((photos) => showPhotos(panels.xhr, photos)),
    requestWithPromises(query, key).then((photos) => showPhotos(panels.promise, photos)),
    requestWithAsyncAwait(query, key).then((photos) => showPhotos(panels.async, photos)),
  ];
  const outcomes = await Promise.allSettled(jobs);
  const failed = outcomes.filter((result) => result.status === 'rejected');
  statusMessage.textContent = failed.length ? `${3 - failed.length} request(s) succeeded. ${failed[0].reason.message}` : 'All three request methods succeeded.';
});
