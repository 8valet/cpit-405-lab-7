const form = document.querySelector('#search-form');
const statusMessage = document.querySelector('#status');
const panels = {
  xhr: document.querySelector('#xhr-results'),
  promise: document.querySelector('#promise-results'),
  async: document.querySelector('#async-results'),
};

function showPhotos(container, photos) {
  if (photos.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.textContent = 'No photos found for this search.';
    container.replaceChildren(emptyMessage);
    return;
  }
  const items = photos.map((photo) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = photo.urls.small;
    image.alt = photo.alt_description || photo.description || 'Unsplash search result';
    image.loading = 'lazy';
    const caption = document.createElement('figcaption');
    const photographerLink = document.createElement('a');
    photographerLink.href = attributionUrl(photo.user?.links?.html);
    photographerLink.textContent = photo.user?.name || 'Unknown photographer';
    photographerLink.target = '_blank';
    photographerLink.rel = 'noopener noreferrer';
    const unsplashLink = document.createElement('a');
    unsplashLink.href = attributionUrl(photo.links?.html);
    unsplashLink.textContent = 'Unsplash';
    unsplashLink.target = '_blank';
    unsplashLink.rel = 'noopener noreferrer';
    caption.append('Photo by ', photographerLink, ' on ', unsplashLink);
    figure.append(image, caption);
    return figure;
  });
  container.replaceChildren(...items);
}

function attributionUrl(value) {
  const url = new URL(value || '/', 'https://unsplash.com/');
  url.searchParams.set('utm_source', 'cpit405_lab7');
  url.searchParams.set('utm_medium', 'referral');
  return url.href;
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

const requestMethods = {
  xhr: requestWithXhr,
  promise: requestWithPromises,
  async: requestWithAsyncAwait,
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = document.querySelector('#query').value.trim();
  const key = document.querySelector('#access-key').value.trim();
  const method = event.submitter?.value || 'xhr';
  const container = panels[method];
  const button = event.submitter || form.querySelector('button[value="xhr"]');

  if (!query || !key || !container || !requestMethods[method]) return;

  container.replaceChildren();
  statusMessage.textContent = `Searching with ${button.textContent}...`;
  button.disabled = true;
  try {
    const photos = await requestMethods[method](query, key);
    showPhotos(container, photos);
    statusMessage.textContent = `${button.textContent}: ${photos.length} photo(s) found.`;
  } catch (error) {
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = `Search failed: ${error.message}`;
    container.replaceChildren(message);
    statusMessage.textContent = `${button.textContent} failed.`;
  } finally {
    button.disabled = false;
  }
});

