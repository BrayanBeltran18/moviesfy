class MovieDatabaseAPI {
    constructor() {
        this.apiKey = '315ed6f241e1de67edfffb892f60ef09';
        this.baseURL = 'https://api.themoviedb.org/3';
        this.imageBaseURL = 'https://image.tmdb.org/t/p/w500';
    }

    async getTrendingDay(page = 1) {
        const url = `${this.baseURL}/trending/movie/day?api_key=${this.apiKey}&language=es-ES&page=${page}`;
        const response = await fetch(url);
        return await response.json();
    }

    async getTrendingWeek(page = 1) {
        const url = `${this.baseURL}/trending/movie/week?api_key=${this.apiKey}&language=es-ES&page=${page}`;
        const response = await fetch(url);
        return await response.json();
    }

    async getNowPlaying(page = 1) {
        const url = `${this.baseURL}/movie/now_playing?api_key=${this.apiKey}&language=es-ES&page=${page}`;
        const response = await fetch(url);
        return await response.json();
    }

    getMovieImage(path) {
        if (!path) return null;
        return `${this.imageBaseURL}${path}`;
    }
}

class MovieApp {
    constructor() {
        this.api = new MovieDatabaseAPI();
        this.currentPage = 1;
        this.currentCategory = 'trending-day';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadTrendingDay();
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
    }

    showTrendingDay() {
        this.currentCategory = 'trending-day';
        this.currentPage = 1;
        document.getElementById('sectionTitle').textContent = 'Populares del Día';
        this.loadTrendingDay();
    }

    showTrendingWeek() {
        this.currentCategory = 'trending-week';
        this.currentPage = 1;
        document.getElementById('sectionTitle').textContent = 'Populares de la Semana';
        this.loadTrendingWeek();
    }

    showNowPlaying() {
        this.currentCategory = 'now-playing';
        this.currentPage = 1;
        document.getElementById('sectionTitle').textContent = 'En Cine Ahora';
        this.loadNowPlaying();
    }

    async loadTrendingDay() {
        try {
            const data = await this.api.getTrendingDay(this.currentPage);
            this.renderMovies(data.results);
        } catch (error) {
            console.error('Error:', error);
        }
    }

    async loadTrendingWeek() {
        try {
            const data = await this.api.getTrendingWeek(this.currentPage);
            this.renderMovies(data.results);
        } catch (error) {
            console.error('Error:', error);
        }
    }

    async loadNowPlaying() {
        try {
            const data = await this.api.getNowPlaying(this.currentPage);
            this.renderMovies(data.results);
        } catch (error) {
            console.error('Error:', error);
        }
    }

    renderMovies(movies) {
        const grid = document.getElementById('moviesGrid');
        grid.innerHTML = '';

        movies.forEach(movie => {
            const movieCard = this.createMovieCard(movie);
            grid.appendChild(movieCard);
        });
    }

    createMovieCard(movie) {
        const article = document.createElement('article');
        article.className = 'movie-card';

        const imageSrc = this.api.getMovieImage(movie.poster_path);

        article.innerHTML = `
            <div class="movie-poster">
                <img src="${imageSrc || 'https://via.placeholder.com/300x450/cccccc/666666?text=No+Image'}" 
                     alt="${movie.title}" 
                     loading="lazy">
            </div>
            <div class="movie-info">
                <h3>${movie.title}</h3>
                <p>${new Date(movie.release_date).getFullYear() || 'Sin fecha'}</p>
                <p>⭐ ${movie.vote_average.toFixed(1)}</p>
            </div>
        `;

        return article;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new MovieApp();
});