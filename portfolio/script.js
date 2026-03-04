// Initialize immediately — no loading screen
document.addEventListener('DOMContentLoaded', function() {
    const loadingScreen = document.querySelector('.loading-screen');
    if (loadingScreen) loadingScreen.style.display = 'none';
    initializePageAnimations();
});

function initializePageAnimations() {
    anime({ targets: '.main-content', opacity: [0, 1], duration: 300, easing: 'easeOutQuad' });
    anime({ targets: '.header', translateY: [-80, 0], duration: 350, easing: 'easeOutCubic' });
    anime({ targets: '.logo', opacity: [0, 1], duration: 300, delay: 100, easing: 'easeOutQuad' });
    anime({ targets: '.nav-links li', opacity: [0, 1], translateY: [-12, 0], duration: 300, delay: anime.stagger(50, {start: 150}), easing: 'easeOutQuad' });
    anime({ targets: '.hero-title', opacity: [0, 1], translateY: [15, 0], duration: 450, delay: 200, easing: 'easeOutCubic' });

    anime({
        targets: '.hero-title',
        textShadow: [
            {value: '0 0 20px rgba(0, 245, 255, 0.4)', duration: 0},
            {value: '0 0 30px rgba(0, 245, 255, 0.6)', duration: 2500},
            {value: '0 0 20px rgba(0, 245, 255, 0.4)', duration: 2500}
        ],
        loop: true, delay: 800, easing: 'easeInOutSine'
    });

    anime({ targets: '.hero-subtitle', opacity: [0, 1], translateY: [10, 0], duration: 400, delay: 300, easing: 'easeOutCubic' });
    anime({ targets: '.stat-card', opacity: [0, 1], translateY: [15, 0], scale: [0.97, 1], duration: 350, delay: anime.stagger(80, {start: 350}), easing: 'easeOutCubic' });

    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach((stat, index) => {
        const targetValue = parseInt(stat.getAttribute('data-value'));
        anime({
            targets: stat, innerHTML: [0, targetValue], round: 1,
            duration: 800, delay: 400 + (index * 100), easing: 'easeOutCubic',
            update: function() { stat.innerHTML = Math.round(stat.innerHTML) + '+'; }
        });
    });

    anime({ targets: '#resumeToggleBtn', opacity: [0, 1], translateY: [15, 0], scale: [0.97, 1], duration: 350, delay: 500, easing: 'easeOutCubic' });

    createAnimatedParticles();
    setupScrollAnimations();
}

function createAnimatedParticles() {
    const container = document.getElementById('bgAnimation');
    for (let i = 0; i < 25; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = (100 + Math.random() * 20) + '%';
        particle.style.animationDuration = (10 + Math.random() * 8) + 's';
        particle.style.animationDelay = (Math.random() * 8) + 's';
        container.appendChild(particle);
    }
}

function setupScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !entry.target.classList.contains('animated')) {
                entry.target.classList.add('animated');
                const el = entry.target;

                if (el.classList.contains('section-title')) {
                    anime({ targets: el, opacity: [0, 1], translateY: [12, 0], duration: 350, easing: 'easeOutCubic' });
                }
                if (el.classList.contains('experience-card')) {
                    anime({ targets: el, opacity: [0, 1], translateX: [-20, 0], duration: 400, easing: 'easeOutCubic' });
                    anime({ targets: el.querySelectorAll('.experience-highlights li'), opacity: [0, 1], translateX: [-10, 0], duration: 300, delay: anime.stagger(30, {start: 120}), easing: 'easeOutQuad' });
                }
                if (el.classList.contains('project-card')) {
                    anime({ targets: el, opacity: [0, 1], translateY: [20, 0], scale: [0.98, 1], duration: 350, easing: 'easeOutCubic' });
                    anime({ targets: el.querySelectorAll('.tech-tag'), opacity: [0, 1], scale: [0.85, 1], duration: 250, delay: anime.stagger(30, {start: 200}), easing: 'easeOutCubic' });
                }
                if (el.classList.contains('skill-category')) {
                    anime({ targets: el, opacity: [0, 1], translateY: [15, 0], duration: 350, easing: 'easeOutCubic' });
                    anime({ targets: el.querySelectorAll('.skill-item'), opacity: [0, 1], scale: [0.92, 1], duration: 250, delay: anime.stagger(20, {start: 150}), easing: 'easeOutCubic' });
                }
                if (el.classList.contains('contact-item')) {
                    anime({ targets: el, opacity: [0, 1], translateY: [10, 0], duration: 300, easing: 'easeOutCubic' });
                }
                if (el.classList.contains('made-btn')) {
                    anime({ targets: el, opacity: [0, 1], translateY: [12, 0], duration: 350, easing: 'easeOutCubic' });
                }
                if (el.classList.contains('footer')) {
                    anime({ targets: el, opacity: [0, 1], duration: 350, easing: 'easeOutCubic' });
                }
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    document.querySelectorAll('.section-title, .experience-card, .project-card, .skill-category, .contact-item, .made-btn, .footer').forEach(el => {
        observer.observe(el);
    });
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    const mc = modal.querySelector('.modal-content');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
    anime({ targets: modal, opacity: [0, 1], duration: 180, easing: 'easeOutQuad' });
    anime({ targets: mc, opacity: [0, 1], scale: [0.95, 1], translateY: [15, 0], duration: 250, delay: 30, easing: 'easeOutCubic' });
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    const mc = modal.querySelector('.modal-content');
    anime({ targets: mc, opacity: [1, 0], scale: [1, 0.97], translateY: [0, 10], duration: 180, easing: 'easeInCubic' });
    anime({ targets: modal, opacity: [1, 0], duration: 180, delay: 40, easing: 'easeInQuad', complete: function() { modal.style.display = 'none'; document.body.style.overflow = 'auto'; } });
}

let lastScrollState = false;
window.addEventListener('scroll', () => {
    const header = document.querySelector('.header');
    const scrolled = window.scrollY > 100;
    if (scrolled !== lastScrollState) {
        header.style.backgroundColor = scrolled ? 'rgba(0, 0, 0, 0.95)' : 'rgba(0, 0, 0, 0.9)';
        lastScrollState = scrolled;
    }
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            anime({ targets: [document.documentElement, document.body], scrollTop: target.getBoundingClientRect().top + window.pageYOffset - 80, duration: 400, easing: 'easeOutCubic' });
        }
    });
});

function toggleResume() {
    const rc = document.getElementById('resumeContainer');
    const btn = document.getElementById('resumeToggleBtn');
    if (rc.style.display === 'none' || rc.style.display === '') {
        rc.style.display = 'block';
        anime({ targets: rc, opacity: [0, 1], translateY: [-10, 0], duration: 300, easing: 'easeOutCubic' });
        btn.innerHTML = '<span style="display:flex;align-items:center;gap:10px;"><img src="../assets/images/logo.png" alt="AM Logo" style="width:2.5rem;height:auto;display:block;"/>Hide Resume</span>';
        setTimeout(() => rc.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    } else {
        anime({ targets: rc, opacity: [1, 0], translateY: [0, -10], duration: 250, easing: 'easeInCubic', complete: () => { rc.style.display = 'none'; } });
        btn.innerHTML = '<span style="display:flex;align-items:center;gap:10px;"><img src="../assets/images/logo.png" alt="AM Logo" style="width:2.5rem;height:auto;display:block;"/>My Resume</span>';
    }
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) closeModal(event.target.id);
}
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const m = document.querySelector('.modal[style*="block"]');
        if (m) closeModal(m.id);
    }
});

// Copy to clipboard with visual feedback
function copyToClipboard(text, el) {
    navigator.clipboard.writeText(text).then(() => {
        const original = el.textContent;
        el.textContent = 'Copied!';
        el.style.color = '#57d364';
        setTimeout(() => {
            el.textContent = original;
            el.style.color = '';
        }, 1500);
    }).catch(() => {
        // Fallback
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        const original = el.textContent;
        el.textContent = 'Copied!';
        el.style.color = '#57d364';
        setTimeout(() => {
            el.textContent = original;
            el.style.color = '';
        }, 1500);
    });
}

// Copy link and open in new tab
function copyAndOpen(path, el) {
    const fullUrl = window.location.origin + '/' + path.replace('../', '');
    navigator.clipboard.writeText(fullUrl).then(() => {
        const original = el.textContent;
        el.textContent = 'Copied & Opening...';
        el.style.color = '#57d364';
        window.open(path, '_blank');
        setTimeout(() => {
            el.textContent = original;
            el.style.color = '';
        }, 1500);
    }).catch(() => {
        window.open(path, '_blank');
    });
}
