import { NetworkError, APIError } from './errors.js';
import CircuitBreaker from './circuit-breaker.js';

class MovieDatabaseAPI {
    constructor() {
        this.apiKey = '315ed6f241e1de67edfffb892f60ef09';
        this.baseURL = 'https://api.themoviedb.org/3';
        this.imageBaseURL = 'https://image.tmdb.org/t/p/w500';
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutos
        
        // Circuit Breaker
        this.circuitBreaker = new CircuitBreaker({
            failureThreshold: 3,
            resetTimeout: 30000, // 30 segundos
            monitoringPeriod: 10000
        });
    }

    async fetchWithAuth(url, options = {}) {
        // Verificar cache primero
        const cacheKey = url;
        const cached = this.cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }

        // Usar Circuit Breaker
        return this.circuitBreaker.execute(async () => {
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Accept': 'application/json',
                    ...options.headers
                }
            });

            if (!response.ok) {
                if (response.status === 429) {
                    throw new APIError('Demasiadas solicitudes. Intenta en unos minutos.', 429);
                } else if (response.status >= 500) {
                    throw new APIError('Error del servidor. Intenta más tarde.', response.status);
                } else if (response.status === 401) {
                    throw new APIError('Error de autenticación con la API.', 401);
                } else {
                    throw new APIError(`Error HTTP ${response.status}: ${response.statusText}`, response.status);
                }
            }

            const data = await response.json();
            
            // Guardar en cache
            this.cache.set(cacheKey, {
                data,
                timestamp: Date.now()
            });

            return data;
        });
    }
    
    // Que las peliculas salgan en ingles porque los nombres en español son una barbaridad.
    async getTrendingDay(page = 1) {
        const url = `${this.baseURL}/trending/movie/day?api_key=${this.apiKey}&language=en-US&page=${page}`;
        return this.fetchWithAuth(url);
    }

    async getTrendingWeek(page = 1) {
        const url = `${this.baseURL}/trending/movie/week?api_key=${this.apiKey}&language=en-US&page=${page}`;
        return this.fetchWithAuth(url);
    }

    async getNowPlaying(page = 1) {
        const url = `${this.baseURL}/movie/now_playing?api_key=${this.apiKey}&language=en-US&page=${page}`;
        return this.fetchWithAuth(url);
    }

    async getMoviesByGenre(genreId, page = 1) {
        const url = `${this.baseURL}/discover/movie?api_key=${this.apiKey}&language=en-US&with_genres=${genreId}&page=${page}`;
        return this.fetchWithAuth(url);
    }

    async getGenres() {
        const url = `${this.baseURL}/genre/movie/list?api_key=${this.apiKey}&language=en-US`;
        return this.fetchWithAuth(url);
    }

    getMovieImage(path, size = 'w500') {
        if (!path) return null;
        return `${this.imageBaseURL.replace('w500', size)}${path}`;
    }

    clearCache() {
        this.cache.clear();
    }

    getCircuitBreakerState() {
        return this.circuitBreaker.getState();
    }

    resetCircuitBreaker() {
        this.circuitBreaker.reset();
    }
}

export default MovieDatabaseAPI;
