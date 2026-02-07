import MovieCard from './movie-card.js';

class VirtualizedMovieGrid {
    constructor(api, favoritesManager) {
        this.container = document.getElementById('moviesGrid');
        this.api = api;
        this.favoritesManager = favoritesManager;
        this.visibleMovies = new Set();
        this.movieCache = new Map();
        this.observer = null;
        this.placeholderTemplate = this.createPlaceholderTemplate();
        
        this.setupVirtualization();
    }

    setupVirtualization() {
        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const movieId = entry.target.dataset.movieId;
                
                if (entry.isIntersecting) {
                    this.loadMovieContent(movieId);
                } else {
                    this.unloadMovieContent(movieId);
                }
            });
        }, {
            root: this.container,
            rootMargin: '100px',
            threshold: 0.1
        });
    }

    renderMovies(movies) {
        // Limpiar solo lo necesario (no limpiar completamente aquí ya que se hace en loadMovies)
        this.unloadInvisibleMovies();
        
        // Cache de películas
        movies.forEach(movie => {
            this.movieCache.set(movie.id, movie);
        });
        
        movies.forEach(movie => {
            let card = this.container.querySelector(`[data-movie-id="${movie.id}"]`);
            
            if (!card) {
                card = this.createMoviePlaceholder(movie);
                this.container.appendChild(card);
                
                // Cargar inmediatamente las primeras películas (12 por página)
                if (movies.indexOf(movie) < 12) {
                    setTimeout(() => this.loadMovieContent(movie.id), 100);
                }
            }
            
            this.observer.observe(card);
        });
    }

    createMoviePlaceholder(movie) {
        const article = document.createElement('article');
        article.className = 'movie-card placeholder bg-gray-800 rounded-lg overflow-hidden shadow-lg';
        article.dataset.movieId = movie.id;
        
        // Skeleton loader
        article.innerHTML = `
            <div class="movie-poster relative aspect-[2/3] overflow-hidden bg-gray-700 skeleton">
                <div class="skeleton-image"></div>
            </div>
            <div class="movie-info p-4">
                <div class="skeleton-text title-skeleton"></div>
                <div class="flex items-center justify-between mb-3">
                    <div class="skeleton-text date-skeleton"></div>
                    <div class="skeleton-text rating-skeleton"></div>
                </div>
                <div class="skeleton-text overview-skeleton"></div>
                <div class="skeleton-text w-full h-10"></div>
            </div>
        `;
        
        return article;
    }

    async loadMovieContent(movieId) {
        if (this.visibleMovies.has(movieId)) return;
        
        const movie = this.movieCache.get(movieId);
        if (!movie) return;
        
        const card = this.container.querySelector(`[data-movie-id="${movieId}"]`);
        
        if (card) {
            card.classList.remove('placeholder');
            
            // Limpiar skeleton
            card.innerHTML = '';
            
            // Crear y añadir la tarjeta real
            const movieCard = new MovieCard(movie, this.api, this.favoritesManager);
            const renderedCard = movieCard.render();
            
            // Copiar atributos
            renderedCard.setAttribute('data-movie-id', movieId);
            
            // Reemplazar contenido
            card.replaceWith(renderedCard);
            
            this.visibleMovies.add(movieId);
        }
    }

    unloadMovieContent(movieId) {
        if (!this.visibleMovies.has(movieId)) return;
        
        const card = this.container.querySelector(`[data-movie-id="${movieId}"]`);
        if (card) {
            const movie = this.movieCache.get(movieId);
            if (movie) {
                card.classList.add('placeholder');
                card.innerHTML = this.getPlaceholderHTML();
                this.visibleMovies.delete(movieId);
            }
        }
    }

    unloadInvisibleMovies() {
        const currentMovieIds = new Set();
        
        // Recolectar IDs de películas actuales
        this.container.querySelectorAll('[data-movie-id]').forEach(card => {
            currentMovieIds.add(card.dataset.movieId);
        });
        
        // Para afuera películas que ya no deberían estar
        this.movieCache.forEach((movie, movieId) => {
            if (!currentMovieIds.has(movieId)) {
                this.movieCache.delete(movieId);
                this.visibleMovies.delete(movieId);
            }
        });
    }

    cacheMovieData(movies) {
        movies.forEach(movie => {
            this.movieCache.set(movie.id, movie);
        });
    }

    clear() {
        this.container.innerHTML = '';
        this.visibleMovies.clear();
        this.movieCache.clear();
        
        if (this.observer) {
            this.observer.disconnect();
        }
    }

    getPlaceholderHTML() {
        return `
            <div class="movie-poster relative aspect-[2/3] overflow-hidden bg-gray-700 skeleton">
                <div class="skeleton-image"></div>
            </div>
            <div class="movie-info p-4">
                <div class="skeleton-text title-skeleton"></div>
                <div class="flex items-center justify-between mb-3">
                    <div class="skeleton-text date-skeleton"></div>
                    <div class="skeleton-text rating-skeleton"></div>
                </div>
                <div class="skeleton-text overview-skeleton"></div>
                <div class="skeleton-text w-full h-10"></div>
            </div>
        `;
    }

    createPlaceholderTemplate() {
        const template = document.createElement('template');
        template.innerHTML = this.getPlaceholderHTML();
        return template;
    }
}

export default VirtualizedMovieGrid;
