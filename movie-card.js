class MovieCard {
    constructor(movie, api, favoritesManager) {
        this.movie = movie;
        this.api = api;
        this.favoritesManager = favoritesManager;
    }

    render() {
        const article = document.createElement('article');
        article.className = 'movie-card bg-gray-800 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105';
        article.setAttribute('data-movie-id', this.movie.id);

        const posterDiv = this.createPoster();
        const infoDiv = this.createInfo();
        const favoriteBtn = this.createFavoriteButton();

        article.append(posterDiv, infoDiv, favoriteBtn);
        return article;
    }

    createPoster() {
        const div = document.createElement('div');
        div.className = 'movie-poster relative aspect-[2/3] overflow-hidden bg-gray-700';

        const img = document.createElement('img');
        img.src = this.getImageUrl();
        img.alt = `Póster de ${this.escapeHtml(this.movie.title)}`;
        img.className = 'w-full h-full object-cover transition-opacity duration-300';
        img.loading = 'lazy';
        img.decoding = 'async';

        // Fallback para errores de imagen
        img.onerror = () => {
            img.src = this.getFallbackImage();
        };

        div.appendChild(img);
        return div;
    }

    createInfo() {
        const div = document.createElement('div');
        div.className = 'movie-info p-4';

        const title = document.createElement('h3');
        title.className = 'text-lg font-bold text-white mb-2 line-clamp-2';
        title.textContent = this.movie.title;

        const metaDiv = document.createElement('div');
        metaDiv.className = 'flex items-center justify-between mb-3';

        const year = document.createElement('span');
        year.className = 'text-gray-400 text-sm';
        year.textContent = this.getReleaseYear();

        const rating = document.createElement('div');
        rating.className = 'flex items-center text-green-400 text-sm';
        
        const starIcon = document.createElement('span');
        starIcon.textContent = '⭐';
        starIcon.className = 'mr-1';
        
        const ratingText = document.createElement('span');
        ratingText.textContent = this.movie.vote_average.toFixed(1);
        
        rating.append(starIcon, ratingText);

        metaDiv.append(year, rating);

        const overview = document.createElement('p');
        overview.className = 'text-gray-300 text-sm line-clamp-3 mb-3';
        overview.textContent = this.movie.overview || 'Sin descripción disponible';

        div.append(title, metaDiv, overview);
        return div;
    }

    createFavoriteButton() {
        const button = document.createElement('button');
        button.className = 'favorite-btn w-full py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2';
        button.setAttribute('aria-label', `Agregar ${this.movie.title} a favoritos`);
        
        this.updateFavoriteButton(button);
        
        button.addEventListener('click', () => {
            this.toggleFavorite(button);
        });

        return button;
    }

    updateFavoriteButton(button) {
        const isFavorite = this.favoritesManager.isFavorite(this.movie.id);
        
        if (isFavorite) {
            button.className = 'favorite-btn w-full py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white';
            button.innerHTML = `
                <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <span>En favoritos</span>
            `;
            button.setAttribute('aria-label', `Quitar ${this.movie.title} de favoritos`);
        } else {
            button.className = 'favorite-btn w-full py-2 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white';
            button.innerHTML = `
                <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <span>Agregar a favoritos</span>
            `;
            button.setAttribute('aria-label', `Agregar ${this.movie.title} a favoritos`);
        }
    }

    toggleFavorite(button) {
        const isNowFavorite = this.favoritesManager.toggleFavorite(this.movie);
        this.updateFavoriteButton(button);
        
        // Animación del corazón
        button.classList.add('scale-95');
        setTimeout(() => {
            button.classList.remove('scale-95');
        }, 150);
    }

    getImageUrl() {
        const imageSrc = this.api.getMovieImage(this.movie.poster_path);
        return imageSrc || this.getFallbackImage();
    }

    getFallbackImage() {
        return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQ1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQ1MCIgZmlsbD0iIzM3NDE1MSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE2IiBmaWxsPSIjOWNhM2FmIj5JbWFnZW4gbm8gZGlzcG5pYmxlPC90ZXh0Pjwvc3ZnPg==';
    }

    getReleaseYear() {
        if (!this.movie.release_date) return 'Sin fecha';
        return new Date(this.movie.release_date).getFullYear();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

export default MovieCard;
