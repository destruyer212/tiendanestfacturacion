// Utilidades de autenticación
const authAPI = {
    getToken: () => localStorage.getItem('token'),
    
    getUser: () => {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },
    
    isAuthenticated: () => {
        return !!localStorage.getItem('token');
    },
    
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    },
    
    getAuthHeaders: () => {
        const token = localStorage.getItem('token');
        return {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
        };
    },
    
    checkAuth: () => {
        if (!authAPI.isAuthenticated()) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }
};

// Interceptar todas las peticiones fetch para agregar el token
const originalFetch = window.fetch;
window.fetch = function(...args) {
    const [url, options = {}] = args;
    
    // Solo agregar token a peticiones a nuestra API
    if (url.includes('/api/') && !url.includes('/auth/login') && !url.includes('/auth/register')) {
        const token = authAPI.getToken();
        if (token) {
            options.headers = {
                ...options.headers,
                'Authorization': `Bearer ${token}`,
            };
        }
    }
    
    return originalFetch.apply(this, args);
};

// Verificar autenticación al cargar páginas (excepto login)
if (!window.location.pathname.includes('login.html')) {
    document.addEventListener('DOMContentLoaded', () => {
        if (!authAPI.isAuthenticated()) {
            window.location.href = 'login.html';
        } else {
            // Mostrar información del usuario en el navbar si existe
            const user = authAPI.getUser();
            if (user) {
                const userInfo = document.getElementById('userInfo');
                if (userInfo) {
                    userInfo.innerHTML = `
                        <span style="margin-right: 1rem;">👤 ${user.nombre} (${user.rol})</span>
                        <button class="btn btn-secondary" onclick="authAPI.logout()" style="padding: 0.5rem 1rem; font-size: 0.85rem;">🚪 Salir</button>
                    `;
                }
            }
        }
    });
}
