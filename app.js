import MovieDatabaseAPI from './api.js';
import VirtualizedMovieGrid from './virtualized-grid.js';
import FavoritesManager from './favorites.js';
import { NetworkError, APIError, ValidationError } from './errors.js';

class MovieApp {
    constructor() {
        this.api = new MovieDatabaseAPI();
        this.favoritesManager = new FavoritesManager();
        this.grid = new VirtualizedMovieGrid(this.api, this.favoritesManager);
        this.currentPage = 1;
        this.currentCategory = 'trending-day';
        this.currentGenre = null;
        this.isLoading = false;
        this.retryTimeouts = new Map();
        this.genres = new Map();
        
        this.init();
    }

    async init() {
        await this.loadGenres();
        this.setupEventListeners();
        this.setupFavoritesListener();
        this.loadTrendingDay();
    }

    async loadGenres() {
        try {
            const data = await this.api.getGenres();
            if (data && data.genres) {
                data.genres.forEach(genre => {
                    this.genres.set(genre.id, genre.name);
                });
            }
        } catch (error) {
            console.error('Error loading genres:', error);
        }
    }

    setupFavoritesListener() {
        this.favoritesManager.addListener((favorites) => {
            // Actualizar botones de favoritos si estamos en la vista de favoritos
            if (this.currentCategory === 'favorites') {
                this.renderFavorites();
            }
        });
    }

    setupEventListeners() {
        document.getElementById('trendingDayBtn').addEventListener('click', () => {
            this.showTrendingDay();
        });

        document.getElementById('trendingWeekBtn').addEventListener('click', () => {
            this.showTrendingWeek();
        });

        document.getElementById('nowPlayingBtn').addEventListener('click', () => {
            this.showNowPlaying();
        });

        document.getElementById('favoritesBtn').addEventListener('click', () => {
            this.showFavorites();
        });

        document.querySelectorAll('.genre-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const genreId = e.target.dataset.genre;
                this.showGenre(genreId);
            });
        });

        document.getElementById('prevPage').addEventListener('click', () => {
            if (this.currentPage > 1 && !this.isLoading) {
                this.currentPage--;
                this.loadCurrentCategory();
            }
        });

        document.getElementById('nextPage').addEventListener('click', () => {
            this.currentPage++;
            this.loadCurrentCategory();
        });

        // Botón volver arriba
        document.getElementById('scrollToTop').addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });

        // Manejo de conexión
        window.addEventListener('online', () => {
            this.showConnectionStatus('Conexión restaurada', 'success');
            if (this.grid.container.children.length === 0) {
                this.loadCurrentCategory();
            }
        });

        window.addEventListener('offline', () => {
            this.showConnectionStatus('Sin conexión a internet', 'error');
        });
    }

    showTrendingDay() {
        this.currentCategory = 'trending-day';
        this.currentGenre = null;
        this.currentPage = 1;
        this.updateNavigation('trending-day');
        this.updateGenreButtons();
        this.loadTrendingDay();
    }

    showTrendingWeek() {
        this.currentCategory = 'trending-week';
        this.currentGenre = null;
        this.currentPage = 1;
        this.updateNavigation('trending-week');
        this.updateGenreButtons();
        this.loadTrendingWeek();
    }

    showNowPlaying() {
        this.currentCategory = 'now-playing';
        this.currentGenre = null;
        this.currentPage = 1;
        this.updateNavigation('now-playing');
        this.updateGenreButtons();
        this.loadNowPlaying();
    }

    showGenre(genreId) {
        this.currentCategory = 'genre';
        this.currentGenre = genreId;
        this.currentPage = 1;
        this.updateNavigation('genre');
        this.updateGenreButtons(genreId);
        this.loadMoviesByGenre(genreId);
    }

    showFavorites() {
        this.currentCategory = 'favorites';
        this.currentGenre = null;
        this.currentPage = 1;
        this.updateNavigation('favorites');
        this.updateGenreButtons();
        this.renderFavorites();
    }

    async loadTrendingDay() {
        await this.loadMovies('trending-day', () => this.api.getTrendingDay(this.currentPage));
    }

    async loadTrendingWeek() {
        await this.loadMovies('trending-week', () => this.api.getTrendingWeek(this.currentPage));
    }

    async loadNowPlaying() {
        await this.loadMovies('now-playing', () => this.api.getNowPlaying(this.currentPage));
    }

    async loadMoviesByGenre(genreId) {
        await this.loadMovies('genre', () => this.api.getMoviesByGenre(genreId, this.currentPage));
    }

    async loadCurrentCategory() {
        const categoryMethods = {
            'trending-day': () => this.loadTrendingDay(),
            'trending-week': () => this.loadTrendingWeek(),
            'now-playing': () => this.loadNowPlaying(),
            'genre': () => this.loadMoviesByGenre(this.currentGenre),
            'favorites': () => this.renderFavorites()
        };
        
        const method = categoryMethods[this.currentCategory];
        if (method) {
            await method();
        }
    }

    async loadMovies(category, apiCall) {
        if (this.isLoading) return;

        try {
            this.showLoadingState();
            
            // Limpiar completamente el grid antes de cargar nuevas películas
            this.grid.clear();
            
            const data = await apiCall();
            
            // Validar respuesta
            if (!data || !data.results || !Array.isArray(data.results)) {
                throw new APIError('Respuesta de API inválida', 500);
            }

            // Limitar a 12 películas por página pa que se vea limpio
            const limitedResults = data.results.slice(0, 12);

            // Actualizar título
            this.updateSectionTitle(category);
            
            this.grid.cacheMovieData(limitedResults);
            
            // Renderizar
            this.grid.renderMovies(limitedResults);
            
            // Actualizar paginación
            this.updatePagination(data.page, data.total_pages);
            
        } catch (error) {
            this.handleLoadError(error, category);
        } finally {
            this.hideLoadingState();
        }
    }

    renderFavorites() {
        const favorites = this.favoritesManager.getFavorites();
        
        // Actualizar título
        document.getElementById('sectionTitle').textContent = `Mis Favoritos (${favorites.length})`;
        
        // Limpiar grid completamente
        this.grid.clear();
        
        if (favorites.length === 0) {
            this.grid.container.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <p class="text-gray-400 text-lg">No tienes películas favoritas todavía</p>
                    <p class="text-gray-500 mt-2">Echale un ojo a las películas y agrega las que te gusten</p>
                </div>
            `;
            document.getElementById('pagination').classList.add('hidden');
        } else {
            // Limitar a 12 favoritos por página
            const startIndex = (this.currentPage - 1) * 12;
            const endIndex = startIndex + 12;
            const pageFavorites = favorites.slice(startIndex, endIndex);
            
            // Cache y renderizado
            this.grid.cacheMovieData(pageFavorites);
            this.grid.renderMovies(pageFavorites);
            
            // Actualizar paginación
            const totalPages = Math.ceil(favorites.length / 12);
            this.updatePagination(this.currentPage, totalPages);
        }
    }

    handleLoadError(error, category) {
        console.error(`Error loading ${category}:`, error);
        
        let userMessage;
        let retryAction;
        
        if (error instanceof NetworkError) {
            userMessage = 'Error de conexión. Verifica tu internet.';
            retryAction = () => this.retryAfterDelay(category, 3000);
        }
        else if (error instanceof APIError && error.statusCode === 429) {
            userMessage = 'Demasiadas solicitudes. Intenta en unos minutos.';
            retryAction = () => this.retryAfterDelay(category, 60000);
        }
        else if (error instanceof APIError) {
            userMessage = `Error del servidor (${error.statusCode}).`;
            retryAction = () => this.retryAfterDelay(category, 5000);
        }
        else if (error.message && error.message.includes('Circuit breaker')) {
            userMessage = 'Servicio temporalmente no disponible. Intenta en unos momentos.';
            retryAction = () => this.retryAfterDelay(category, 10000);
        }
        else {
            userMessage = 'Error al cargar películas.';
            retryAction = () => this.retryAfterDelay(category, 3000);
        }
        
        this.showErrorUI(userMessage, retryAction);
    }
    // a ver si funciona el retry
    retryAfterDelay(category, delay) {
        // Cancelar retry anterior si existe
        const existingTimeout = this.retryTimeouts.get(category);
        if (existingTimeout) {
            clearTimeout(existingTimeout);
        }
        
        // Programar nuevo retry
        const timeout = setTimeout(() => {
            this.retryTimeouts.delete(category);
            this.loadCurrentCategory();
        }, delay);
        
        this.retryTimeouts.set(category, timeout);
    }

    updateSectionTitle(category) {
        const titles = {
            'trending-day': 'Populares del Día',
            'trending-week': 'Populares de la Semana',
            'now-playing': 'En Cine Ahora',
            'genre': this.currentGenre ? this.genres.get(parseInt(this.currentGenre)) || 'Películas por Género' : 'Películas por Género'
        };
        
        document.getElementById('sectionTitle').textContent = titles[category] || 'Películas';
    }

    updateNavigation(activeSection) {
        const buttons = {
            'trending-day': document.getElementById('trendingDayBtn'),
            'trending-week': document.getElementById('trendingWeekBtn'),
            'now-playing': document.getElementById('nowPlayingBtn'),
            'favorites': document.getElementById('favoritesBtn')
        };

        // Resetear todos los botones
        Object.values(buttons).forEach(btn => {
            if (btn) {
                btn.setAttribute('aria-pressed', 'false');
                btn.className = 'nav-btn px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-medium transition-colors';
            }
        });

        // Activar el botón correspondiente
        if (buttons[activeSection]) {
            buttons[activeSection].setAttribute('aria-pressed', 'true');
            buttons[activeSection].className = 'nav-btn px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white font-medium transition-colors';
        }
    }

    updateGenreButtons(activeGenreId = null) {
        document.querySelectorAll('.genre-btn').forEach(btn => {
            const genreId = btn.dataset.genre;
            if (genreId === activeGenreId) {
                btn.className = 'genre-btn px-3 py-1 rounded-full bg-primary hover:bg-primary-dark text-sm font-medium transition-colors text-white';
            } else {
                btn.className = 'genre-btn px-3 py-1 rounded-full bg-gray-700 hover:bg-primary text-sm font-medium transition-colors';
            }
        });
    }

    updatePagination(currentPage, totalPages) {
        const pagination = document.getElementById('pagination');
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        const pageInfo = document.getElementById('pageInfo');

        if (totalPages > 1) {
            pagination.classList.remove('hidden');
            prevBtn.disabled = currentPage === 1 || this.isLoading;
            nextBtn.disabled = currentPage === totalPages || this.isLoading;
            pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
        } else {
            pagination.classList.add('hidden');
        }
    }

    showLoadingState() {
        this.isLoading = true;
        this.updatePaginationButtons();
    }

    hideLoadingState() {
        this.isLoading = false;
        this.updatePaginationButtons();
    }

    updatePaginationButtons() {
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');
        
        if (prevBtn) prevBtn.disabled = this.isLoading;
        if (nextBtn) nextBtn.disabled = this.isLoading;
    }

    showErrorUI(message, retryAction) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.setAttribute('role', 'alert');
        errorDiv.innerHTML = `
            <p>${this.escapeHtml(message)}</p>
            <button type="button" class="retry-btn">Reintentar</button>
        `;

        const retryBtn = errorDiv.querySelector('.retry-btn');
        retryBtn.addEventListener('click', () => {
            errorDiv.remove();
            if (retryAction) retryAction();
        });

        // Insertar después del título
        const sectionTitle = document.getElementById('sectionTitle');
        sectionTitle.insertAdjacentElement('afterend', errorDiv);

        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 10000);
    }

    showConnectionStatus(message, type) {
        const status = document.createElement('div');
        status.className = `connection-status ${type}`;
        status.textContent = message;
        status.setAttribute('role', 'alert');
        status.setAttribute('aria-live', 'polite');

        document.body.appendChild(status);

        setTimeout(() => {
            status.remove();
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    destroy() {
        // Limpiar timeouts
        this.retryTimeouts.forEach(timeout => clearTimeout(timeout));
        this.retryTimeouts.clear();
        
        // Limpiar grid
        this.grid.clear();
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.movieApp = new MovieApp();
});

export default MovieApp;
