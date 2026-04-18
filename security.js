(function() {
    window.API_URL = 'http://localhost:3000/api';
    window.AUTH_TOKEN = 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJ5Tm5HMHpyTEVmR2g5TFpxb0lrRl93Iiwib3JnX2lkIjoxMDAwMTUxMzk5fQ.Rv-sC3kVtz33U1Pjtk-JcR2UUAMYyZL0W1-KMhiw4Apo9cZ69anI8a5KUcfFcScpTIr-Agdb7uOmB8pntXY4CQ';
    
    const role = localStorage.getItem('userRole');
    const path = window.location.pathname;
    const page = path.split("/").pop();

    // 1. Role-Based Access Control (RBAC)
    const adminPages = ['admin-dashboard.html', 'admin-exams.html', 'admin-students.html', 'admin-reports.html', 'admin-profile.html', 'admin-questions.html', 'admin-signup.html'];
    const studentPages = ['dashboard.html', 'available-exams.html', 'results.html', 'leaderboard.html', 'profile.html', 'exam.html'];

    if (adminPages.includes(page) && role !== 'admin') {
        window.location.href = 'login.html';
    }
    if (studentPages.includes(page) && role === 'admin') {
        window.location.href = 'admin-dashboard.html';
    }
    if (!role && page !== 'index.html' && !page.includes('login') && !page.includes('signup')) {
        window.location.href = 'index.html';
    }

    // 2. Centralized Sidebar Generation
    const initNavigation = () => {
        const sidebar = document.querySelector('.nav-sidebar');
        const logo = document.querySelector('.logo');
        const header = document.querySelector('header');

        if (logo) {
            logo.href = role === 'admin' ? 'admin-dashboard.html' : 'dashboard.html';
        }

        if (sidebar) {
            if (role === 'admin') {
                sidebar.innerHTML = `
                    <li><a href="admin-dashboard.html" class="${page === 'admin-dashboard.html' ? 'active' : ''}">Overview</a></li>
                    <li><a href="admin-exams.html" class="${page === 'admin-exams.html' ? 'active' : ''}">Manage Exams</a></li>
                    <li><a href="admin-students.html" class="${page === 'admin-students.html' ? 'active' : ''}">Students</a></li>
                    <li><a href="admin-reports.html" class="${page === 'admin-reports.html' ? 'active' : ''}">Reports & Analytics</a></li>
                    <li><a href="admin-profile.html" class="${page === 'admin-profile.html' ? 'active' : ''}">My Profile</a></li>
                    <li><a href="index.html" style="color: #ef4444; border-top: 1px solid var(--border); margin-top: 1rem; padding-top: 1.5rem;" onclick="localStorage.clear()">Logout</a></li>
                `;
            } else {
                sidebar.innerHTML = `
                    <li><a href="dashboard.html" class="${page === 'dashboard.html' ? 'active' : ''}">Dashboard</a></li>
                    <li><a href="available-exams.html" class="${page === 'available-exams.html' ? 'active' : ''}">Available Exams</a></li>
                    <li><a href="results.html" class="${page === 'results.html' ? 'active' : ''}">My Results</a></li>
                    <li><a href="leaderboard.html" class="${page === 'leaderboard.html' ? 'active' : ''}">Leaderboard</a></li>
                    <li><a href="profile.html" class="${page === 'profile.html' ? 'active' : ''}">My Profile</a></li>
                    <li><a href="index.html" style="color: #ef4444; border-top: 1px solid var(--border); margin-top: 1rem; padding-top: 1.5rem;" onclick="localStorage.clear()">Logout</a></li>
                `;
            }
        }

        // 3. Ensure "Return to Home" button exists in sub-pages
        if (header && !page.includes('dashboard') && !page.includes('login') && !page.includes('signup') && page !== 'index.html') {
            const actionsContainer = header.querySelector('div[style*="flex"]') || header;
            if (actionsContainer && !header.querySelector('.btn-home')) {
                const homeBtn = document.createElement('a');
                homeBtn.href = role === 'admin' ? 'admin-dashboard.html' : 'dashboard.html';
                homeBtn.className = 'btn btn-home';
                homeBtn.style.background = 'transparent';
                homeBtn.style.border = '1px solid var(--border)';
                homeBtn.style.color = 'var(--text-main)';
                homeBtn.style.textDecoration = 'none';
                homeBtn.textContent = 'Return to Home';
                actionsContainer.prepend(homeBtn);
            }
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNavigation);
    } else {
        initNavigation();
    }
})();
