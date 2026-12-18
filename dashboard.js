// ======================================
// TAU GAMMA PHI - WEBSITE JAVASCRIPT
// ======================================

// DEMO ADMIN ACCOUNT (Client-side only; use a backend for real security)
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "tau123";

const STORAGE_KEY = "tauGammaPhiPosts";
const ANNIVERSARY_KEY = "tauGammaPhiAnniversary";

let posts = loadPosts();
let selectedImage = "";
let isLoggedIn = false;


// ======================================
// STORAGE & SANITIZATION HELPERS
// ======================================

function loadPosts() {
    try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function isSafeImageSrc(src) {
    if (!src) return false;
    const trimmed = src.trim();
    if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(trimmed)) {
        return true;
    }
    if (/^(https?:)?\/\//i.test(trimmed) || /^[./]?[\w\-/ %]+\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(trimmed)) {
        return true;
    }
    try {
        const parsed = new URL(trimmed, window.location.origin);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

function pad2(num) {
    return String(Math.max(0, num)).padStart(2, "0");
}


// ======================================
// MOBILE NAVIGATION
// ======================================

function toggleMenu() {
    document.getElementById("navLinks").classList.toggle("active");
}

function closeMenu() {
    document.getElementById("navLinks").classList.remove("active");
}


// ======================================
// ADMIN LOGIN
// ======================================

function openLogin() {
    document.getElementById("loginModal").style.display = "flex";
    document.getElementById("loginMessage").textContent = "";
    document.getElementById("username").focus();
}

function closeLogin() {
    document.getElementById("loginModal").style.display = "none";
}

function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        isLoggedIn = true;
        closeLogin();

        document.getElementById("dashboard").style.display = "block";
        document.body.style.overflow = "hidden";

        document.getElementById("username").value = "";
        document.getElementById("password").value = "";

        updateDashboard();
    } else {
        message.textContent = "Invalid username or password!";
    }
}

function logout() {
    isLoggedIn = false;
    document.getElementById("dashboard").style.display = "none";
    document.body.style.overflow = "auto";
    clearForm();
}


// ======================================
// SAVE POSTS
// ======================================

function savePost() {
    if (!isLoggedIn) return;

    const editId = document.getElementById("editId").value;
    const title = document.getElementById("postTitle").value.trim();
    const category = document.getElementById("postCategory").value;
    const description = document.getElementById("postDescription").value.trim();
    const imageURL = document.getElementById("postImage").value.trim();
    const date = document.getElementById("postDate").value;

    if (!title || !description || !date) {
        alert("Please complete all required fields.");
        return;
    }

    const rawImage = selectedImage || imageURL;
    const image = rawImage && isSafeImageSrc(rawImage) ? rawImage : "";

    if (rawImage && !image) {
        alert("Invalid image URL. Please use a valid http(s) URL or upload a photo.");
        return;
    }

    const post = {
        id: editId || (
            window.crypto?.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        ),
        title,
        category,
        description,
        image,
        date
    };

    if (editId) {
        const index = posts.findIndex(item => item.id === editId);
        if (index === -1) {
            alert("Post not found.");
            return;
        }
        posts[index] = post;
    } else {
        posts.unshift(post);
    }

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch {
        alert("Storage is full. Try using a smaller image or an image URL.");
        return;
    }

    alert(editId ? "Post successfully updated!" : "Post successfully added!");

    clearForm();
    renderPosts();
    updateDashboard();
}


// ======================================
// EDIT POSTS
// ======================================

function editPost(id) {
    if (!isLoggedIn) return;

    const post = posts.find(item => item.id === id);
    if (!post) return;

    document.getElementById("editId").value = post.id;
    document.getElementById("postTitle").value = post.title;
    document.getElementById("postCategory").value = post.category;
    document.getElementById("postDescription").value = post.description;
    document.getElementById("postDate").value = post.date;
    document.getElementById("postImageFile").value = "";

    const isDataUrl = Boolean(post.image && post.image.startsWith("data:"));
    document.getElementById("postImage").value = isDataUrl ? "" : (post.image || "");
    selectedImage = isDataUrl ? post.image : "";

    showImagePreview(post.image);

    document.getElementById("saveButton").textContent = "UPDATE POST";
    document.querySelector(".dashboard-box").scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("postTitle").scrollIntoView({ behavior: "smooth", block: "center" });
}


// ======================================
// DELETE POSTS
// ======================================

function deletePost(id) {
    if (!isLoggedIn) return;

    if (!confirm("Are you sure you want to delete this post?")) return;

    posts = posts.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));

    const editingId = document.getElementById("editId").value;
    if (editingId === id) {
        clearForm();
    }

    renderPosts();
    updateDashboard();
}


// ======================================
// CLEAR FORM
// ======================================

function clearForm() {
    document.getElementById("postForm").reset();
    document.getElementById("editId").value = "";
    selectedImage = "";
    document.getElementById("imagePreview").innerHTML = "";
    document.getElementById("saveButton").textContent = "SAVE POST";
    document.getElementById("postDate").value = new Date().toLocaleDateString("en-CA");
}


// ======================================
// IMAGE UPLOAD
// ======================================

function previewImage(event) {
    if (!isLoggedIn) return;

    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        event.target.value = "";
        return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
        alert("Image is too large. Maximum size is 1.5 MB.");
        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function(e) {
        selectedImage = e.target.result;
        document.getElementById("postImage").value = "";
        showImagePreview(selectedImage);
    };

    reader.onerror = function() {
        alert("Unable to read image.");
    };

    reader.readAsDataURL(file);
}

function showImagePreview(image) {
    const preview = document.getElementById("imagePreview");

    if (!image || !isSafeImageSrc(image)) {
        preview.innerHTML = "";
        return;
    }

    preview.innerHTML = `<img src="${escapeHTML(image)}" alt="Image preview">`;
}


// ======================================
// DISPLAY POSTS ON WEBSITE
// ======================================

function createPostCard(post) {
    const hasValidImage = post.image && isSafeImageSrc(post.image);

    return `
        <article class="post-card">
            ${
                hasValidImage
                    ? `<img
                        src="${escapeHTML(post.image)}"
                        alt="${escapeHTML(post.title)}"
                        loading="lazy"
                        onclick="event.stopPropagation(); openViewer(this.src)"
                      >`
                    : ""
            }
            <div class="post-info">
                <h3>${escapeHTML(post.title)}</h3>
                <p>${escapeHTML(post.description)}</p>
                <span class="post-date">${escapeHTML(post.date)}</span>
            </div>
        </article>
    `;
}

function renderPosts() {
    const categories = {
        activity: "activityPosts",
        anniversary: "anniversaryPosts",
        gallery: "galleryPosts"
    };

    Object.entries(categories).forEach(([category, elementId]) => {
        const container = document.getElementById(elementId);
        if (!container) return;

        const filteredPosts = posts.filter(post => post.category === category);

        if (filteredPosts.length === 0) {
            container.innerHTML = `<div class="empty-posts">No posts available yet.</div>`;
            return;
        }

        container.innerHTML = filteredPosts.map(createPostCard).join("");
    });

    renderManagePosts();
}


// ======================================
// ADMIN POST MANAGEMENT
// ======================================

function renderManagePosts() {
    const container = document.getElementById("managePosts");
    if (!container) return;

    if (posts.length === 0) {
        container.innerHTML = `<p class="empty-posts">No existing posts.</p>`;
        return;
    }

    container.innerHTML = posts.map(post => `
        <div class="manage-item">
            <div>
                <h4>${escapeHTML(post.title)}</h4>
                <p>${escapeHTML(post.category.toUpperCase())} | ${escapeHTML(post.date)}</p>
            </div>
            <div class="manage-actions">
                <button type="button" class="edit-btn" onclick="editPost('${escapeHTML(post.id)}')">EDIT</button>
                <button type="button" class="delete-btn" onclick="deletePost('${escapeHTML(post.id)}')">DELETE</button>
            </div>
        </div>
    `).join("");
}


// ======================================
// DASHBOARD STATISTICS
// ======================================

function updateDashboard() {
    document.getElementById("totalPosts").textContent = posts.length;
    document.getElementById("totalActivities").textContent =
        posts.filter(post => post.category === "activity").length;
    document.getElementById("totalPhotos").textContent =
        posts.filter(post => post.category === "gallery").length;

    renderPosts();
}


// ======================================
// ANNIVERSARY COUNTDOWN
// ======================================

function saveAnniversary() {
    if (!isLoggedIn) return;

    const date = document.getElementById("anniversaryDate").value;
    if (!date) {
        alert("Please select an anniversary date.");
        return;
    }

    localStorage.setItem(ANNIVERSARY_KEY, date);
    updateCountdown();
    alert("Anniversary date successfully saved!");
}

function updateCountdown() {
    const savedDate = localStorage.getItem(ANNIVERSARY_KEY);

    if (!savedDate || !/^\d{4}-\d{2}-\d{2}$/.test(savedDate)) {
        document.getElementById("countdownLabel").textContent =
            "Please set your anniversary date in Admin Dashboard.";
        ["days", "hours", "minutes", "seconds"].forEach(id => {
            document.getElementById(id).textContent = "00";
        });
        return;
    }

    const [, month, day] = savedDate.split("-").map(Number);
    const now = new Date();

    let target = new Date(now.getFullYear(), month - 1, day, 0, 0, 0);
    if (target <= now) {
        target = new Date(now.getFullYear() + 1, month - 1, day, 0, 0, 0);
    }

    const diff = Math.max(0, target.getTime() - now.getTime());

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    document.getElementById("days").textContent = pad2(days);
    document.getElementById("hours").textContent = pad2(hours);
    document.getElementById("minutes").textContent = pad2(minutes);
    document.getElementById("seconds").textContent = pad2(seconds);

    document.getElementById("countdownLabel").textContent =
        `Next anniversary: ${savedDate}`;
}


// ======================================
// IMAGE VIEWER
// ======================================

function openViewer(image) {
    if (!image || !isSafeImageSrc(image)) return;

    document.getElementById("viewerImage").src = image;
    document.getElementById("imageViewer").style.display = "flex";
}

function closeViewer() {
    document.getElementById("imageViewer").style.display = "none";
    document.getElementById("viewerImage").src = "";
}


// ======================================
// BACKGROUND CLICK ZOOM EFFECT
// ======================================

function setupBackgroundZoom() {
    const sections = document.querySelectorAll(".hero, .anniversary");

    sections.forEach(section => {
        const isHero = section.classList.contains("hero");
        let bgLayer = section.querySelector(isHero ? ".hero-bg" : ".anniversary-bg");

        if (!bgLayer) {
            bgLayer = document.createElement("div");
            bgLayer.className = isHero ? "hero-bg" : "anniversary-bg";
            section.prepend(bgLayer);
        }

        let resetTimer = null;

        section.addEventListener("click", event => {
            if (event.target.closest("a, button, input, select, textarea, .post-card")) {
                return;
            }

            section.classList.toggle("is-zoomed");
            clearTimeout(resetTimer);

            if (section.classList.contains("is-zoomed")) {
                resetTimer = setTimeout(() => {
                    section.classList.remove("is-zoomed");
                }, 2200);
            }
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeViewer();
            closeLogin();
            closeMenu();
        }
    });
}


// ======================================
// INITIALIZE WEBSITE
// ======================================

function initializeWebsite() {
    const savedAnniversary = localStorage.getItem(ANNIVERSARY_KEY);
    if (savedAnniversary) {
        document.getElementById("anniversaryDate").value = savedAnniversary;
    }

    document.getElementById("postDate").value =
        new Date().toLocaleDateString("en-CA");

    setupBackgroundZoom();
    renderPosts();
    updateCountdown();

    setInterval(updateCountdown, 1000);
}

initializeWebsite();