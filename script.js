const API_KEY = 'b9f89afaa45a4d7c5fdb5c248880669b';
let currentQuery = 'world'; 
let isSearchMode = false;

let cachedArticles = []; 

const liveDateEl = document.getElementById('live-date');
const newsFeedContainer = document.getElementById('news-feed-container');
const sidebarListContainer = document.getElementById('sidebar-list-container');
const searchInput = document.getElementById('search-input');
const btnSearch = document.getElementById('btn-search');
const btnRefreshText = document.getElementById('btn-refresh-text');
const btnRefreshIcon = document.getElementById('btn-refresh-icon');

const newsModal = document.getElementById('news-modal');
const modalBody = document.getElementById('modal-body');
const btnCloseModal = document.getElementById('btn-close-modal');

function setFormattedDate() {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    liveDateEl.textContent = `Hoy es ${day}/${month}/${year}`;
}

function formatPublishedDate(dateString) {
    if (!dateString) return "Desconocida";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

function shuffleArray(array) {
    const arr = [...array]; 
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function distributeCachedNews() {
    if (cachedArticles.length === 0) {
        renderNoResults();
        return;
    }
    const shuffled = shuffleArray(cachedArticles);
    const mainArticles = shuffled.slice(0, 4);
    const sidebarArticles = shuffled.slice(4, 7);

    renderLayout(mainArticles, sidebarArticles);
}

async function fetchNews() {
    newsFeedContainer.innerHTML = '<div class="loading-message">Cargando noticias...</div>';
    sidebarListContainer.innerHTML = '<li>Cargando sugerencias...</li>';

    let url = `https://gnews.io/api/v4/top-headlines?category=general&lang=es&max=10&apikey=${API_KEY}`;
    if (isSearchMode) {
        url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(currentQuery)}&lang=es&max=10&apikey=${API_KEY}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Error en la API');
        const data = await response.json();
        
        if (data.articles && data.articles.length > 0) {
            cachedArticles = data.articles;
            distributeCachedNews();
        } else {
            cachedArticles = [];
            renderNoResults();
        }
    } catch (error) {
        console.error("Error Fetch:", error);
        cachedArticles = [];
        renderNoResults();
    }
}

function openNewsModal(title) {
    const article = cachedArticles.find(a => a.title === title);
    if (!article) return;

    const formattedDate = formatPublishedDate(article.publishedAt);
    
    const imageTag = article.image ? `<img src="${article.image}" class="modal-img" alt="${article.title}">` : '';
    
    const fullText = article.content || article.description || 'No hay más contenido disponible para previsualizar.';

    modalBody.innerHTML = `
        ${imageTag}
        <h2 class="modal-title">${article.title}</h2>
        <div class="modal-date">Publicado el ${formattedDate}</div>
        <p class="modal-text">${fullText}</p>
        <a href="${article.url}" target="_blank" class="modal-btn-link">
            <i class="mdi mdi-open-in-new"></i> Leer nota completa en la fuente oficial
        </a>
    `;
    newsModal.classList.add('active');
}

function renderLayout(mainArticles, sidebarArticles) {
    newsFeedContainer.innerHTML = '';
    sidebarListContainer.innerHTML = '';

    mainArticles.forEach(article => {
        const newsItem = document.createElement('article');
        newsItem.className = 'news-item';
        const formattedDate = formatPublishedDate(article.publishedAt);

        let imageBlock = article.image && article.image.trim() !== "" ? `
            <div class="news-image-container">
                <img src="${article.image}" alt="${article.title}" onerror="this.onerror=null; this.replaceWith(document.createRange().createContextualFragment('<i class=\\'mdi mdi-newspaper-variant-outline\\' style=\\'font-size: 3rem; color: #555;\\'></i>'));">
            </div>
        ` : `
            <div class="news-image-container">
                <i class="mdi mdi-newspaper-variant-outline" style="font-size: 3rem; color: #555;"></i>
            </div>
        `;
        newsItem.innerHTML = `
            ${imageBlock}
            <div class="news-content">
                <div class="news-title">
                    <!-- Se remueve el href directo y agregamos una clase/evento para abrir modal -->
                    <a href="#" class="open-modal-trigger" data-title="${encodeURIComponent(article.title)}"><b>${article.title}</b></a>
                </div>
                <div class="news-date">Publicado el ${formattedDate}</div>
                <div class="news-description">${article.description || ''}</div>
            </div>
        `;
        newsFeedContainer.appendChild(newsItem);
    });

    if (sidebarArticles.length === 0) {
        sidebarListContainer.innerHTML = '<li>No hay más noticias sugeridas disponibles por ahora.</li>';
    } else {
        sidebarArticles.forEach(article => {
            const li = document.createElement('li');
            li.className = 'sidebar-item';
            li.innerHTML = `
                <div class="sidebar-item-title">
                    <a href="#" class="open-modal-trigger" data-title="${encodeURIComponent(article.title)}">${article.title}</a>
                </div>
                <div class="sidebar-item-desc">
                    ${article.description ? article.description.substring(0, 85) + '...' : ''}
                </div>
            `;
            sidebarListContainer.appendChild(li);
        });
    }

    document.querySelectorAll('.open-modal-trigger').forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            const title = decodeURIComponent(e.currentTarget.getAttribute('data-title'));
            openNewsModal(title);
        });
    });
}

function renderNoResults() {
    newsFeedContainer.innerHTML = `
        <div class="error-message">Ups, noticia no encontrada. Favor de hacer una nueva búsqueda.</div>
    `;
    sidebarListContainer.innerHTML = `<li>Sin sugerencias disponibles.</li>`;
}

btnSearch.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query !== '') { currentQuery = query; isSearchMode = true; fetchNews(); }
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query !== '') { currentQuery = query; isSearchMode = true; fetchNews(); }
    }
});

const refreshHandler = () => {
    if (cachedArticles.length > 0) { distributeCachedNews(); } 
    else { searchInput.value = ''; isSearchMode = false; currentQuery = 'world'; fetchNews(); }
};

btnRefreshText.addEventListener('click', refreshHandler);
btnRefreshIcon.addEventListener('click', refreshHandler);

btnCloseModal.addEventListener('click', () => newsModal.classList.remove('active'));
newsModal.addEventListener('click', (e) => {
    if (e.target === newsModal) newsModal.classList.remove('active');
});

setFormattedDate();
fetchNews();