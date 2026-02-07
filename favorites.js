class FavoritesManager {
    constructor() {
        this.favorites = this.loadFavorites();
        this.listeners = [];
    }

    loadFavorites() {
        try {
            const stored = localStorage.getItem('movieFavorites');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading favorites:', error);
            return [];
        }
    }

    saveFavorites() {
        try {
            localStorage.setItem('movieFavorites', JSON.stringify(this.favorites));
            this.notifyListeners();
        } catch (error) {
            console.error('Error saving favorites:', error);
        }
    }

    addFavorite(movie) {
        if (!this.isFavorite(movie.id)) {
            this.favorites.push({
                id: movie.id,
                title: movie.title,
                poster_path: movie.poster_path,
                vote_average: movie.vote_average,
                release_date: movie.release_date,
                overview: movie.overview,
                addedAt: new Date().toISOString()
            });
            this.saveFavorites();
            return true;
        }
        return false;
    }

    removeFavorite(movieId) {
        const index = this.favorites.findIndex(movie => movie.id === movieId);
        if (index !== -1) {
            this.favorites.splice(index, 1);
            this.saveFavorites();
            return true;
        }
        return false;
    }

    isFavorite(movieId) {
        return this.favorites.some(movie => movie.id === movieId);
    }

    getFavorites() {
        return [...this.favorites];
    }

    getFavoriteCount() {
        return this.favorites.length;
    }

    toggleFavorite(movie) {
        if (this.isFavorite(movie.id)) {
            this.removeFavorite(movie.id);
            return false;
        } else {
            this.addFavorite(movie);
            return true;
        }
    }

    addListener(callback) {
        this.listeners.push(callback);
    }

    removeListener(callback) {
        const index = this.listeners.indexOf(callback);
        if (index !== -1) {
            this.listeners.splice(index, 1);
        }
    }

    notifyListeners() {
        this.listeners.forEach(callback => {
            try {
                callback(this.getFavorites());
            } catch (error) {
                console.error('Error in favorites listener:', error);
            }
        });
    }

    clear() {
        this.favorites = [];
        this.saveFavorites();
    }
}

export default FavoritesManager;
