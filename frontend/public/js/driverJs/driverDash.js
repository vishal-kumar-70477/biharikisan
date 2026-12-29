function safeCreateIcons(){ 
    if(window.lucide && typeof lucide.createIcons === 'function'){ 
        try{ 
            lucide.createIcons(); 
        } catch(err){} 
    } 
}

safeCreateIcons();

document.getElementById('hamburgerBtn').addEventListener('click', () => {
    const open = document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('hamburgerBtn').setAttribute('aria-expanded', String(open));
});

document.querySelector('[data-target-id="verificationStatus"]').addEventListener('click', (event) => {
    event.preventDefault();

    const target = document.getElementById('verificationStatus');
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
    target.classList.add('is-highlighted');

    document.querySelectorAll('.nav-scroll .nav-item').forEach((item) => {
        item.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('hamburgerBtn').setAttribute('aria-expanded', 'false');

    window.setTimeout(() => target.classList.remove('is-highlighted'), 1800);
});


// ================= LOGOUT =================
const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    if (logoutBtn.hasAttribute('aria-busy')) return;
    const label = logoutBtn.querySelector('.label');
    const original = label?.textContent;
    logoutBtn.setAttribute('aria-busy', 'true');
    if (label) label.textContent = 'Signing out...';
    try {
        const response = await fetch('/biharikisan/auth/logout', { credentials: 'include' });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Please try again.');
        window.location.href = '/dash';
    } catch (error) {
        logoutBtn.removeAttribute('aria-busy');
        if (label) label.textContent = original;
        alert('Could not sign out. ' + error.message);
    }
});