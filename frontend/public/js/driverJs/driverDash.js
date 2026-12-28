function safeCreateIcons(){ 
    if(window.lucide && typeof lucide.createIcons === 'function'){ 
        try{ 
            lucide.createIcons(); 
        } catch(err){} 
    } 
}

safeCreateIcons();

document.getElementById('hamburgerBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
});

document.querySelector('[data-target-id="verificationStatus"]').addEventListener('click', (event) => {
    event.preventDefault();

    const target = document.getElementById('verificationStatus');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('is-highlighted');

    document.querySelectorAll('.nav-scroll .nav-item').forEach((item) => {
        item.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    document.getElementById('sidebar').classList.remove('open');

    window.setTimeout(() => target.classList.remove('is-highlighted'), 1800);
});


// ================= LOGOUT =================
const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    console.log("Logout button clicked");

    try {
        const response = await fetch("/biharikisan/auth/logout", {
            method: "get",
            credentials: "include"
        });

        console.log("Status:", response.status);
        console.log("URL:", response.url);

        const text = await response.text();

        console.log("Backend response:", text);

        if (!text) {
            throw new Error("Backend ne empty response diya");
        }

        const data = JSON.parse(text);

        if (data.success) {
            window.location.href = "/dash";
        } else {
            alert(data.message);
        }

    } catch (error) {
        console.error("LOGOUT ERROR:", error);
        alert("Logout failed: " + error.message);
    }
});