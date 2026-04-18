(function() {
    const initTheme = () => {
        const themeBtn = document.getElementById('theme-toggle');
        const root = document.documentElement;

        // Load saved theme or default to light
        const savedTheme = localStorage.getItem('app-theme') || 'light';
        
        const applyTheme = (theme) => {
            root.setAttribute('data-theme', theme);
            if (themeBtn) {
                themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
            }
        };

        applyTheme(savedTheme);

        if (themeBtn) {
            // Remove existing listeners if any (for safety in some SPA-like transitions)
            const newBtn = themeBtn.cloneNode(true);
            themeBtn.parentNode.replaceChild(newBtn, themeBtn);
            
            newBtn.addEventListener('click', () => {
                const currentTheme = root.getAttribute('data-theme');
                const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
                localStorage.setItem('app-theme', newTheme);
                applyTheme(newTheme);
            });
        }
    };

    // Run on immediate load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTheme);
    } else {
        initTheme();
    }

    // Storage listener for multi-tab support
    window.addEventListener('storage', (e) => {
        if (e.key === 'app-theme') {
            document.documentElement.setAttribute('data-theme', e.newValue);
            const btn = document.getElementById('theme-toggle');
            if (btn) btn.textContent = e.newValue === 'dark' ? '☀️' : '🌙';
        }
    });
})();
