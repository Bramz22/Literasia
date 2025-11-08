// Konfigurasi Dasar
const EBOOK_API = 'https://openlibrary.org/search.json?q=';
const JURNAL_API = 'https://api.semanticscholar.org/graph/v1/paper/search?query=';
const AUDIO_API = 'https://openlibrary.org/search.json?q='; // API Audiobooks
const EBOOK_LIMIT = 20; 
const JURNAL_LIMIT = 10;
const AUDIO_LIMIT = 10; 

// State
let ebookPage = 1;
let currentEbookQuery = 'fantasy';
let audioPage = 1;
let currentAudioQuery = 'thriller';

// DOM Elements
const ebookResults = document.getElementById('ebook-results');
const jurnalResults = document.getElementById('jurnal-results');
const audioResults = document.getElementById('audio-results'); 
const ebookSearch = document.getElementById('ebook-search');
const jurnalSearch = document.getElementById('jurnal-search');
const audioSearch = document.getElementById('audio-search'); 
const loadMoreEbooksBtn = document.getElementById('load-more-ebooks');
const loadMoreJurnalBtn = document.getElementById('load-more-jurnal'); // DOM BARU
const loadMoreAudioBtn = document.getElementById('load-more-audio'); // DOM BARU

// --- FUNGSI UTILITY ---

function generateAbstractCover(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
        hash = text.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = hash % 360;
    return `hsl(${h}, 25%, 90%)`; 
}

const createCard = (title, author, coverUrl, linkAction, type = 'ebook') => {
    const card = document.createElement('div');
    card.className = 'item-card';

    card.onclick = linkAction; 

    let coverContent;
    let coverStyle = '';
    let badge = '';

    if (type === 'jurnal') {
        const bgColor = generateAbstractCover(title);
        const initials = title.split(' ').map(n => n[0]).join('').substring(0, 3).toUpperCase();
        coverStyle = `style="background-color: ${bgColor}; display: flex; align-items: center; justify-content: center;"`;
        coverContent = `<div class="jurnal-initials">${initials}</div>`;
        badge = '<span class="badge">JURNAL</span>';
    } else if (type === 'audio') { 
        const bgColor = generateAbstractCover(title);
        coverStyle = `style="background-color: ${bgColor}; display: flex; align-items: center; justify-content: center;"`;
        coverContent = `<div class="audio-icon">🔊</div>`; 
        badge = '<span class="badge badge-audio">AUDIO</span>';
    } else {
        coverContent = `<img src="${coverUrl}" alt="${title} Cover" class="cover-image">`;
    }

    card.innerHTML = `
        <div class="cover-image-container" ${coverStyle}>
            ${coverContent}
        </div>
        <div class="card-info">
            <h4>${title}</h4>
            <p>${author}</p>
            ${badge}
        </div>
    `;
    return card;
};

function debounce(func, delay) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
    };
}


// --- EBOOK LOGIC (Open Library) ---

async function fetchEbooks(query, page = 1, append = false) {
    if (!append) {
        ebookResults.innerHTML = '<p class="loading-text">Mencari Ebook...</p>';
        ebookPage = 1;
        currentEbookQuery = query;
        loadMoreEbooksBtn.style.display = 'none';
    } else {
        ebookResults.insertAdjacentHTML('beforeend', '<p id="loading-more" class="loading-text">Memuat lebih banyak...</p>');
        loadMoreEbooksBtn.style.display = 'none';
    }

    try {
        const offset = (page - 1) * EBOOK_LIMIT;
        const url = `${EBOOK_API}${query.replace(' ', '+')}&limit=${EBOOK_LIMIT}&offset=${offset}`;

        const response = await fetch(url);
        if (!response.ok) throw new Error('Gagal fetch data Open Library.');

        const data = await response.json();

        if (!append) ebookResults.innerHTML = '';
        const loadingMoreEl = document.getElementById('loading-more');
        if (loadingMoreEl) loadingMoreEl.remove();

        if (data.docs && data.docs.length > 0) {
            data.docs.forEach(doc => {
                const title = doc.title;
                const author = doc.author_name ? doc.author_name[0] : 'Penulis Tidak Diketahui';
                const coverId = doc.cover_i;
                
                const coverUrl = coverId 
                    ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` 
                    : 'https://via.placeholder.com/200x300?text=No+Cover';

                const linkAction = () => {
                    window.open(`https://openlibrary.org${doc.key}`, '_blank');
                };

                ebookResults.appendChild(createCard(title, author, coverUrl, linkAction, 'ebook'));
            });

            if (data.docs.length === EBOOK_LIMIT) {
                loadMoreEbooksBtn.style.display = 'block';
            } else {
                loadMoreEbooksBtn.style.display = 'none';
            }

        } else if (!append) {
            ebookResults.innerHTML = '<p class="loading-text">Ebook tidak ditemukan. Coba kata kunci lain.</p>';
        }

    } catch (error) {
        console.error('Ebook Error:', error);
        ebookResults.innerHTML = `<p class="loading-text">Gagal memuat data ebook. Cek koneksi atau API. ${error.message}</p>`;
    }
}

function loadMoreEbooks() {
    ebookPage++;
    fetchEbooks(currentEbookQuery, ebookPage, true);
}


// --- JURNAL LOGIC (Semantic Scholar) ---

async function fetchJurnal(query = 'Psychology') {
    // Jurnal API tidak mudah dipaginasi, kita anggap hanya load pertama kali atau ganti query
    jurnalResults.innerHTML = '<p class="loading-text">Mencari Jurnal...</p>';
    loadMoreJurnalBtn.style.display = 'none';
    currentJurnalQuery = query;

    try {
        const fields = 'title,authors,url,year';
        // Ambil 10 hasil maksimal
        const response = await fetch(`${JURNAL_API}${query.replace(' ', '+')}&fields=${fields}&limit=${JURNAL_LIMIT}`);
        
        if (!response.ok) throw new Error(`Gagal fetch data Semantic Scholar. Status: ${response.status}`);

        const data = await response.json();
        jurnalResults.innerHTML = ''; 

        if (data.data && data.data.length > 0) {
            data.data.forEach(item => {
                const title = item.title;
                const authors = item.authors ? item.authors.map(a => a.name).join(', ') : 'Penulis Tidak Diketahui';
                const year = item.year ? `(${item.year})` : '';
                const authorText = `${authors} ${year}`;
                const jurnalUrl = item.url;
                
                const linkAction = () => {
                    if (jurnalUrl) {
                        window.open(jurnalUrl, '_blank');
                    } else {
                        alert('Link jurnal tidak tersedia.');
                    }
                };
                
                jurnalResults.appendChild(createCard(title, authorText, '', linkAction, 'jurnal')); 
            });

            // Tampilkan tombol, tapi fungsinya hanya alert karena API limit
            if (data.data.length === JURNAL_LIMIT) { 
                loadMoreJurnalBtn.style.display = 'block';
            }

        } else {
            jurnalResults.innerHTML = '<p class="loading-text">Jurnal tidak ditemukan. Coba kata kunci lain.</p>';
        }

    } catch (error) {
        console.error('Jurnal Error:', error);
        jurnalResults.innerHTML = `<p class="loading-text">Gagal memuat data jurnal. Cek koneksi: ${error.message}</p>`;
    }
}

function loadMoreJurnal() {
    // Karena batasan API Semantic Scholar
    alert('Jurnal API memiliki batasan hasil pencarian per query. Silakan ganti kata kunci pencarian di kolom search untuk melihat hasil yang berbeda.');
    loadMoreJurnalBtn.style.display = 'none';
}


// --- AUDIOBOOKS LOGIC (Open Library) ---

async function fetchAudiobooks(query = 'thriller', page = 1, append = false) {
    if (!append) {
        audioResults.innerHTML = '<p class="loading-text">Mencari Audiobooks...</p>';
        audioPage = 1;
        currentAudioQuery = query;
        loadMoreAudioBtn.style.display = 'none';
    } else {
        audioResults.insertAdjacentHTML('beforeend', '<p id="loading-more-audio" class="loading-text">Memuat lebih banyak...</p>');
        loadMoreAudioBtn.style.display = 'none';
    }

    try {
        const offset = (page - 1) * AUDIO_LIMIT;
        // Filter Open Library for format audio (Still based on string match for simplicity)
        const url = `${AUDIO_API}${query.replace(' ', '+')}&limit=${AUDIO_LIMIT}&offset=${offset}&language=eng`; 

        const response = await fetch(url);
        if (!response.ok) throw new Error('Gagal fetch data Open Library.');

        const data = await response.json();

        if (!append) audioResults.innerHTML = '';
        const loadingMoreEl = document.getElementById('loading-more-audio');
        if (loadingMoreEl) loadingMoreEl.remove();

        const audioDocs = data.docs.filter(doc => 
            doc.format && (doc.format.includes('audio') || doc.format.includes('mp3') || doc.format.includes('ogg'))
        ).slice(0, AUDIO_LIMIT); 

        if (audioDocs.length > 0) {
            audioDocs.forEach(doc => {
                const title = doc.title;
                const author = doc.author_name ? doc.author_name[0] : 'Narator Tidak Diketahui';
                
                const linkAction = () => {
                    window.open(`https://openlibrary.org${doc.key}`, '_blank');
                };

                audioResults.appendChild(createCard(title, author, null, linkAction, 'audio'));
            });

             if (audioDocs.length === AUDIO_LIMIT) {
                loadMoreAudioBtn.style.display = 'block';
            } else {
                loadMoreAudioBtn.style.display = 'none';
            }

        } else if (!append) {
            audioResults.innerHTML = '<p class="loading-text">Audiobooks tidak ditemukan. Coba kata kunci lain atau format tidak terdeteksi.</p>';
        }

    } catch (error) {
        console.error('Audiobooks Error:', error);
        audioResults.innerHTML = `<p class="loading-text">Gagal memuat data Audiobooks. Cek koneksi: ${error.message}</p>`;
    }
}

function loadMoreAudiobooks() {
    audioPage++;
    fetchAudiobooks(currentAudioQuery, audioPage, true);
}


// --- EVENT LISTENERS & INITIATION ---

loadMoreEbooksBtn.addEventListener('click', loadMoreEbooks);
loadMoreJurnalBtn.addEventListener('click', loadMoreJurnal); // Listener Baru
loadMoreAudioBtn.addEventListener('click', loadMoreAudiobooks); // Listener Baru

ebookSearch.addEventListener('input', debounce((e) => {
    fetchEbooks(e.target.value || 'fantasy', 1, false); 
}, 500));

if (jurnalSearch) {
    jurnalSearch.addEventListener('input', debounce((e) => {
        fetchJurnal(e.target.value || 'Psychology');
    }, 500));
}

if (audioSearch) {
    audioSearch.addEventListener('input', debounce((e) => {
        fetchAudiobooks(e.target.value || 'thriller');
    }, 500));
}

document.addEventListener('DOMContentLoaded', () => {
    fetchEbooks(currentEbookQuery, 1, false); 
    fetchJurnal('Psychology'); 
    fetchAudiobooks('thriller'); 
});