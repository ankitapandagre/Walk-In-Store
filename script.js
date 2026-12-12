// ==========================================
// WALK-IN STORE - FRONTEND JAVASCRIPT
// ==========================================

let books = [];
let currentUserId = null;

const API_URL = "https://walk-in-store-backend.onrender.com";// ==========================================
// HTML ELEMENTS
// ==========================================

const searchInput = document.getElementById("searchInput");
const areaFilter = document.getElementById("areaFilter");
const availableOnly = document.getElementById("availableOnly");
const sortPrice = document.getElementById("sortPrice");

const clearFiltersButton = document.getElementById("clearFilters");
const bookResults = document.getElementById("bookResults");
const myListingsResults = document.getElementById("myListingsResults");
const myListingsEmpty = document.getElementById("myListingsEmpty");
const resultCount = document.getElementById("resultCount");
const noResults = document.getElementById("noResults");

const sellerButton = document.getElementById("sellerButton");
const sellerFormSection = document.getElementById("sellerFormSection");
const sellerForm = document.getElementById("sellerForm");
const formMessage = document.getElementById("formMessage");

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const logoutButton = document.getElementById("logoutButton");
const authMessage = document.getElementById("authMessage");
const signupMessage = document.getElementById("signupMessage");

const resendConfirmationButton =
    document.getElementById("resendConfirmationButton");

// ==========================================
// PAGE NAVIGATION
// ==========================================

const homePage = document.getElementById("homePage");
const loginPage = document.getElementById("loginPage");
const signupPage = document.getElementById("signupPage");
const resetRequestPage = document.getElementById("resetRequestPage");
const newPasswordPage = document.getElementById("newPasswordPage");

function showPage(page) {
    const pages = [homePage, loginPage, signupPage, resetRequestPage, newPasswordPage, sellerFormSection];
    pages.forEach(item => {
        if (item) item.hidden = item.id !== page;
    });
    if (page !== "homePage") {
        document.getElementById("adminDashboard").hidden = true;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
}

function showHome() {
    showPage("homePage");
    renderBooks();
}

document.getElementById("openLoginButton").addEventListener("click", () => showPage("loginPage"));
document.getElementById("openSignupButton").addEventListener("click", () => showPage("signupPage"));
document.getElementById("loginFromSignup").addEventListener("click", () => showPage("loginPage"));
document.getElementById("signupFromLogin").addEventListener("click", () => showPage("signupPage"));
document.getElementById("forgotPasswordButton").addEventListener("click", () => showPage("resetRequestPage"));
document.getElementById("backToLoginFromReset").addEventListener("click", () => showPage("loginPage"));
document.getElementById("backToLoginFromNewPassword").addEventListener("click", () => showPage("loginPage"));

["homeLogo", "footerHomeLogo", "homeFromLogin", "homeFromSignup", "homeFromReset", "homeFromNewPassword", "homeFromAddBook"].forEach(id => {
    document.getElementById(id).addEventListener("click", event => {
        event.preventDefault();
        showHome();
    });
});
document.getElementById("cancelAddBookButton").addEventListener("click", showHome);

async function checkAdminAccess() {
    const token = await getAccessToken();
    if (!token) return false;
    try {
        const response = await fetch(`${API_URL}/admin/shopkeepers`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const isAdmin = response.ok;
        document.getElementById("adminDashboard").hidden = !isAdmin;
        if (isAdmin) {
            await loadAdminApplications();
            await loadManagedShopkeepers();
        }
        return isAdmin;
    } catch (error) {
        console.error("Admin check failed:", error);
        document.getElementById("adminDashboard").hidden = true;
        return false;
    }
}

// Escape user-entered text before inserting it into HTML.
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Get the current logged-in user's access token.
async function getAccessToken() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        return null;
    }

    return data.session.access_token;
}

// ==========================================
// LOAD BOOKS FROM BACKEND
// ==========================================

async function loadBooks() {
    try {
        const response = await fetch(`${API_URL}/books`);

        if (!response.ok) {
            throw new Error("Could not fetch books");
        }

        books = await response.json();

        renderBooks();

    } catch (error) {
        console.error("Error loading books:", error);
        bookResults.textContent =
            "Unable to load books. Please try again.";
    }
}

// ==========================================
// DISPLAY BOOKS
// ==========================================

function renderBooks() {

    const term = searchInput.value.trim().toLowerCase();
    const area = areaFilter.value;

    const filtered = books.filter(book => {

        const matchText =
            (book.title || "").toLowerCase().includes(term) ||
            (book.author || "").toLowerCase().includes(term) ||
            (book.store || "").toLowerCase().includes(term);

        const matchArea =
            area === "all" || book.area === area;

        const matchStock =
            !availableOnly.checked || book.quantity > 0;

        return matchText && matchArea && matchStock;
    });

    // SORT BY PRICE

    const sortOption = sortPrice.value;

    if (sortOption === "low-high") {
        filtered.sort((a, b) => a.price - b.price);
    } else if (sortOption === "high-low") {
        filtered.sort((a, b) => b.price - a.price);
    }

    bookResults.innerHTML = "";

    filtered.forEach(book => {

        // Check whether the logged-in user owns this book.
        const isOwner =
            Boolean(currentUserId) &&
            book.owner_id === currentUserId;

        const available = book.quantity > 0;

        const status = available
            ? `Available · ${book.quantity} left`
            : "Out of stock";

        // Search Google Maps using the shop name and its registered address.
        const mapSearch = [
            book.store,
            book.address,
            book.area,
            "India"
        ].filter(Boolean).join(", ");

        const mapUrl =
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearch)}`;

        const card = document.createElement("article");
        card.className = "book-card";

        // BOOK CARD HTML

        card.innerHTML = `
            <div class="book-cover">
    ${book.image_url
        ? `<img src="${escapeHTML(book.image_url)}"
                alt="Cover of ${escapeHTML(book.title)}"
                style="width:100%; height:100%; object-fit:cover;">`
        : `<div>
                ${escapeHTML(book.icon || "📚")}
                <span>${escapeHTML(book.title)}</span>
           </div>`
    }
</div>

            <div class="book-info">

                <h4>${escapeHTML(book.title)}</h4>

                <p class="author">
                    by ${escapeHTML(book.author)}
                </p>

<p class="store-line">
    ${escapeHTML(book.store)}
    ${book.is_verified
        ? `<span class="verified-badge">✓ Verified</span>`
        : ""}
</p>

                <p class="store-name">
                    📍 ${escapeHTML(book.area)} ·
                    ${escapeHTML(book.distance || "Distance not set")}
                </p>

                <p class="contact-phone">
                    ☎ ${book.contact_phone
                        ? `<a href="tel:${escapeHTML(book.contact_phone)}">${escapeHTML(book.contact_phone)}</a>`
                        : "Contact number not available"}
                </p>

                <div class="card-bottom">

                    <span class="price">
                        ₹${escapeHTML(book.price)}
                    </span>

                    <span class="stock ${available ? "" : "out"}">
                        ${escapeHTML(status)}
                    </span>

                </div>

                <div class="card-actions">

                    <a href="${mapUrl}"
                       target="_blank"
                       rel="noopener noreferrer">
                        View location ↗
                    </a>

                    <button type="button" class="details-button">
                        Book details
                    </button>

                    ${isOwner ? `
                        <button type="button" class="edit-button">
                            Edit
                        </button>

                        <button type="button" class="delete-button">
                            Delete
                        </button>
                    ` : ""}

                </div>

            </div>
        `;

        // ==================================
        // BOOK DETAILS BUTTON
        // ==================================

        card.querySelector(".details-button")
            .addEventListener("click", () => {

                alert(
                    `${book.title}
Author: ${book.author}
Store: ${book.store}
Area: ${book.area}
Contact: ${book.contact_phone || "Not provided"}
Price: ₹${book.price}
Stock: ${book.quantity}

Please confirm availability with the store before visiting.`
                );

            });

        // ==================================
        // EDIT BUTTON
        // ==================================

        const editButton = card.querySelector(".edit-button");

        if (editButton) {

            editButton.addEventListener("click", async () => {

                const newQuantity = prompt(
                    "Enter updated quantity:",
                    book.quantity
                );

                if (newQuantity === null) return;

                if (
                    newQuantity.trim() === "" ||
                    !Number.isInteger(Number(newQuantity)) ||
                    Number(newQuantity) < 0
                ) {
                    alert("Please enter a valid quantity.");
                    return;
                }

                try {

                    const token = await getAccessToken();

                    if (!token) {
                        alert("Please log in again.");
                        return;
                    }

                    const response = await fetch(
                        `${API_URL}/books/${book.id}`,
                        {
                            method: "PUT",

                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            },

                            body: JSON.stringify({
                                quantity: Number(newQuantity)
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        alert(
                            result.message ||
                            "Could not update book."
                        );
                        return;
                    }

                    alert("Book quantity updated successfully!");

                    await loadBooks();

                } catch (error) {

                    console.error("Error updating book:", error);

                    alert("Something went wrong while updating the book.");

                }

            });

        }

        // ==================================
        // DELETE BUTTON
        // ==================================

        const deleteButton = card.querySelector(".delete-button");

        if (deleteButton) {

            deleteButton.addEventListener("click", async () => {

                const confirmed = confirm(
                    `Are you sure you want to delete "${book.title}"?`
                );

                if (!confirmed) return;

                try {

                    const token = await getAccessToken();

                    if (!token) {
                        alert("Please log in again.");
                        return;
                    }

                    const response = await fetch(
                        `${API_URL}/books/${book.id}`,
                        {
                            method: "DELETE",

                            headers: {
                                "Authorization": `Bearer ${token}`
                            }
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        alert(
                            result.message ||
                            "Could not delete book."
                        );
                        return;
                    }

                    alert("Book deleted successfully!");

                    await loadBooks();

                } catch (error) {

                    console.error("Error deleting book:", error);

                    alert("Something went wrong while deleting the book.");

                }

            });

        }

        bookResults.appendChild(card);

    });

    // UPDATE RESULT COUNT

    resultCount.textContent =
        `${filtered.length} listing${filtered.length === 1 ? "" : "s"}`;

    noResults.hidden = filtered.length !== 0;
    renderMyListings();
}

// ==========================================
// MY LISTINGS
// ==========================================

function renderMyListings() {

    myListingsResults.innerHTML = "";

    if (!currentUserId) {
        myListingsEmpty.hidden = false;
        myListingsEmpty.textContent = "Please log in to view your listings.";
        return;
    }

    const myBooks = books.filter(book =>
        book.owner_id === currentUserId
    );

    myListingsEmpty.hidden = myBooks.length !== 0;

    if (myBooks.length === 0) {
        myListingsEmpty.textContent = "You haven't added any books yet.";
        return;
    }

    myBooks.forEach(book => {

        const card = document.createElement("article");
        card.className = "book-card";

        card.innerHTML = `
    <div class="book-cover">
        ${book.image_url
            ? `<img src="${escapeHTML(book.image_url)}"
                    alt="Cover of ${escapeHTML(book.title)}"
                    style="width:100%; height:100%; object-fit:cover;">`
            : `<div>📚</div>`
        }
    </div>

    <div class="book-info">
                <h4>${escapeHTML(book.title)}</h4>
                <p class="author">by ${escapeHTML(book.author)}</p>

<p>
    ${escapeHTML(book.store)}
    ${book.is_verified
        ? `<span class="verified-badge">✓ Verified</span>`
        : ""}
</p>

                <p>📍 ${escapeHTML(book.area)}</p>
                <p class="contact-phone">
                    ☎ ${book.contact_phone
                        ? `<a href="tel:${escapeHTML(book.contact_phone)}">${escapeHTML(book.contact_phone)}</a>`
                        : "Contact number not available"}
                </p>
                <p class="price">₹${escapeHTML(book.price)}</p>
                <p>Stock: ${escapeHTML(book.quantity)}</p>
                        </div>

            <div class="book-actions">
                <button class="edit-button">Edit</button>
                <button class="delete-button">Delete</button>
            </div>
        `;

        const editButton = card.querySelector(".edit-button");

        editButton.addEventListener("click", async () => {

            const newQuantity = prompt(
                "Enter updated quantity:",
                book.quantity
            );

            if (newQuantity === null) return;

            if (
                newQuantity.trim() === "" ||
                !Number.isInteger(Number(newQuantity)) ||
                Number(newQuantity) < 0
            ) {
                alert("Please enter a valid quantity.");
                return;
            }

            try {
                const token = await getAccessToken();

                if (!token) {
                    alert("Please log in again.");
                    return;
                }

                const response = await fetch(`${API_URL}/books/${book.id}`, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        quantity: Number(newQuantity)
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    alert(result.message || "Could not update book.");
                    return;
                }

                alert("Book quantity updated successfully!");
                await loadBooks();

            } catch (error) {
                console.error("Error updating book:", error);
                alert("Something went wrong while updating the book.");
            }

        });

        const deleteButton = card.querySelector(".delete-button");

        deleteButton.addEventListener("click", async () => {

            const confirmed = confirm(
                `Are you sure you want to delete "${book.title}"?`
            );

            if (!confirmed) return;

            try {
                const token = await getAccessToken();

                if (!token) {
                    alert("Please log in again.");
                    return;
                }

                const response = await fetch(`${API_URL}/books/${book.id}`, {
                    method: "DELETE",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                });

                const result = await response.json();

                if (!response.ok) {
                    alert(result.message || "Could not delete book.");
                    return;
                }

                alert("Book deleted successfully!");
                await loadBooks();

            } catch (error) {
                console.error("Error deleting book:", error);
                alert("Something went wrong while deleting the book.");
            }

        });

        myListingsResults.appendChild(card);

    });
}

// ==========================================
// SEARCH AND FILTERS
// ==========================================

document.getElementById("searchButton")
    .addEventListener("click", renderBooks);

searchInput.addEventListener("input", renderBooks);

areaFilter.addEventListener("change", renderBooks);

availableOnly.addEventListener("change", renderBooks);

sortPrice.addEventListener("change", renderBooks);

clearFiltersButton.addEventListener("click", () => {

    searchInput.value = "";
    areaFilter.value = "all";
    availableOnly.checked = false;
    sortPrice.value = "default";

    renderBooks();

});

// ==========================================
// OPEN FULL-PAGE ADD BOOK FORM
// ==========================================

sellerButton.addEventListener("click", () => {
    if (!currentUserId) {
        authMessage.textContent = "Please log in before adding a book.";
        showPage("loginPage");
        return;
    }
    showPage("sellerFormSection");
});

// ==========================================

// ADD NEW BOOK
// ==========================================

// ==========================================
// ADD NEW BOOK
// ==========================================

sellerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    try {

        const token = await getAccessToken();

        if (!token) {
            throw new Error("Please login before adding a book.");
        }

        const area = document.getElementById("newArea").value;
        const imageFile = document.getElementById("newImage").files[0];

        let image_url = null;

        if (imageFile) {

            if (!imageFile.type.startsWith("image/")) {
                throw new Error("Please select a valid image.");
            }

            if (imageFile.size > 5 * 1024 * 1024) {
                throw new Error("Image size must be less than 5 MB.");
            }

            const safeFileName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
            const filePath = `${currentUserId}/${Date.now()}-${safeFileName}`;

            const { data: uploadData, error: uploadError } =
                await supabaseClient.storage
                    .from("book-images")
                    .upload(filePath, imageFile, {
                        upsert: false,
                        contentType: imageFile.type
                    });

            if (uploadError) {
                throw uploadError;
            }

            const { data: publicUrlData } =
                supabaseClient.storage
                    .from("book-images")
                    .getPublicUrl(uploadData.path);

            image_url = publicUrlData.publicUrl;
        }

        const newBook = {

            title: document.getElementById("newTitle").value.trim(),
            author: document.getElementById("newAuthor").value.trim(),
            store: document.getElementById("newStore").value.trim(),
            area: area,
            price: Number(document.getElementById("newPrice").value),
            quantity: Number(document.getElementById("newQuantity").value),
            image_url: image_url

        };

        const response = await fetch(`${API_URL}/books`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },

            body: JSON.stringify(newBook)

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to add book");
        }

        formMessage.textContent = "Book added successfully!";

        sellerForm.reset();

        searchInput.value = "";
        areaFilter.value = "all";
        availableOnly.checked = false;
        sortPrice.value = "default";

        await loadBooks();

        showHome();

    } catch (error) {

        console.error("Error adding book:", error);
        formMessage.textContent = error.message;

    }

});

// ==========================================
// SHOPKEEPER SIGNUP
// ==========================================

console.log("Shop name element:", document.getElementById("signupShopName"));
console.log("Signup form:", signupForm);

signupForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email =
        document.getElementById("signupEmail").value.trim();

    const password =
        document.getElementById("signupPassword").value;

    const shopName =
        document.getElementById("signupShopName").value.trim();

    const shopAddress =
        document.getElementById("signupShopAddress").value.trim();

    const phone =
        document.getElementById("signupPhone").value.trim();

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
        signupMessage.textContent = "Please enter a valid 10-digit Indian mobile number.";
        return;
    }

    try {

        const { error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    shop_name: shopName,
                    shop_address: shopAddress,
                    phone: phone
                }
            }
        });

        if (error) {
            throw error;
        }

        signupMessage.textContent =
            "Signup successful! Your shop application is pending admin approval. Please check your email for confirmation.";

        signupForm.reset();

    } catch (error) {

        console.error("Signup error:", error);
        signupMessage.textContent = error.message;

    }

});

// ==========================================
// SHOPKEEPER LOGIN
// ==========================================

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    authMessage.textContent = "Logging in...";

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    currentUserId = data.user.id;
    logoutButton.hidden = false;
    authMessage.textContent = "Login successful!";

    await checkAdminAccess();
    await loadBooks();
    showHome();
});

// ==========================================

// SHOPKEEPER LOGOUT
// ==========================================

logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
        authMessage.textContent = error.message;
        return;
    }
    authMessage.textContent = "Logged out successfully!";
    logoutButton.hidden = true;
    currentUserId = null;
    document.getElementById("adminDashboard").hidden = true;
    renderBooks();
    showHome();
});

document.getElementById("openAddBookButton").addEventListener("click", () => {
    sellerButton.click();
});

// ==========================================

// RESEND CONFIRMATION EMAIL
// ==========================================

resendConfirmationButton.addEventListener("click", async () => {

    const email =
        document.getElementById("signupEmail").value;

    if (!email) {

        signupMessage.textContent =
            "Please enter your email address first.";

        return;

    }

    const { error } = await supabaseClient.auth.resend({

        type: "signup",
        email: email

    });

    if (error) {

        signupMessage.textContent = error.message;
        return;

    }

    signupMessage.textContent =
        "Confirmation email sent! Please check your inbox.";

});

// ==========================================
// CHECK EXISTING LOGIN SESSION
// ==========================================

async function checkLoginSession() {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
        console.log(error.message);
        return;
    }

    if (data.session) {
        currentUserId = data.session.user.id;
        logoutButton.hidden = false;
        await checkAdminAccess();
    } else {
        currentUserId = null;
        logoutButton.hidden = true;
        document.getElementById("adminDashboard").hidden = true;
    }
    renderBooks();
}

// ==========================================
// PASSWORD RECOVERY
// ==========================================

const resetPasswordRequestForm = document.getElementById("resetPasswordRequestForm");
const newPasswordForm = document.getElementById("newPasswordForm");
const passwordRecoveryMessage = document.getElementById("passwordRecoveryMessage");
const newPasswordMessage = document.getElementById("newPasswordMessage");

resetPasswordRequestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    passwordRecoveryMessage.textContent = "Sending recovery email...";
    const email = document.getElementById("resetEmail").value.trim();

    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${window.location.pathname}?reset-password=true`
    });

    if (error) {
        passwordRecoveryMessage.textContent = error.message;
        return;
    }

    passwordRecoveryMessage.textContent =
        "If an account exists for that email, a password reset link has been sent. Please check your inbox.";
    resetPasswordRequestForm.reset();
});

newPasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmNewPassword").value;

    if (password.length < 6) {
        newPasswordMessage.textContent = "Password must be at least 6 characters long.";
        return;
    }
    if (password !== confirmPassword) {
        newPasswordMessage.textContent = "Passwords do not match.";
        return;
    }

    const { error } = await supabaseClient.auth.updateUser({ password });
    if (error) {
        newPasswordMessage.textContent = error.message;
        return;
    }

    newPasswordMessage.textContent = "Password updated successfully. You can now log in with your new password.";
    newPasswordForm.reset();
    await supabaseClient.auth.signOut();
    currentUserId = null;
    logoutButton.hidden = true;
    showPage("loginPage");
});

supabaseClient.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
        showPage("newPasswordPage");
    }
});

// ==========================================

// INITIALIZE WEBSITE
// ==========================================

async function initializeWebsite() {

    await checkLoginSession();

    await loadBooks();

    if (new URLSearchParams(window.location.search).get("reset-password") === "true") {
        showPage("newPasswordPage");
    }

}

initializeWebsite();

// ==========================================
// LOAD ADMIN APPLICATIONS
// ==========================================

async function loadAdminApplications() {

    const container = document.getElementById("adminApplications");
    const message = document.getElementById("adminMessage");

    container.innerHTML = "Loading applications...";

    const { data } = await supabaseClient.auth.getSession();
    const accessToken = data.session.access_token;

    try {

        const response = await fetch(`${API_URL}/admin/shopkeepers`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load applications.");
        }

        const applications = await response.json();

        container.innerHTML = "";

        if (applications.length === 0) {
            message.textContent = "No pending applications.";
            return;
        }

        message.textContent = "";

        applications.forEach(shop => {

            const card = document.createElement("div");

            card.innerHTML = `
                <h3>${shop.shop_name || "Unnamed Shop"}</h3>
                <p>Address: ${shop.shop_address || "Not provided"}</p>
                <p>Status: ${shop.status}</p>
                <button onclick="updateShopkeeperStatus('${shop.user_id}', 'approved')">
                    Approve
                </button>
                <button onclick="updateShopkeeperStatus('${shop.user_id}', 'rejected')">
                    Reject
                </button>
            `;

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Application loading error:", error);
        message.textContent = error.message;

    }
}
    // ==========================================
// LOAD ALL SHOPKEEPER ACCOUNTS
// ==========================================

async function loadManagedShopkeepers() {

    const container = document.getElementById("managedShopkeepers");
    const message = document.getElementById("manageAccountsMessage");

    container.innerHTML = "Loading shopkeeper accounts...";
    message.textContent = "";

    try {

        const { data } = await supabaseClient.auth.getSession();

        if (!data.session) {
            throw new Error("Please login again.");
        }

        const accessToken = data.session.access_token;

        const response = await fetch(`${API_URL}/admin/shopkeepers/manage`, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load shopkeeper accounts.");
        }

        const shopkeepers = await response.json();

        container.innerHTML = "";

        if (shopkeepers.length === 0) {
            message.textContent = "No shopkeeper accounts found.";
            return;
        }

        shopkeepers.forEach(shop => {

            const card = document.createElement("div");

            const heading = document.createElement("h4");
            heading.textContent = shop.shop_name || "Unnamed Shop";

            const address = document.createElement("p");
            address.textContent = `Address: ${shop.shop_address || "Not provided"}`;

            const status = document.createElement("p");
            status.textContent = `Status: ${shop.status || "Unknown"}`;

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete Account";
            deleteButton.addEventListener("click", () => {
                deleteShopkeeperAccount(shop.user_id, shop.shop_name);
            });

            card.appendChild(heading);
            card.appendChild(address);
            card.appendChild(status);
            card.appendChild(deleteButton);

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Shopkeeper account loading error:", error);
        message.textContent = error.message;

    }
}

// ==========================================
// DELETE SHOPKEEPER ACCOUNT
// ==========================================

async function deleteShopkeeperAccount(userId, shopName) {

    const confirmed = confirm(
        `Are you sure you want to permanently delete ${shopName || "this shopkeeper"}?\n\nThis will delete their login account, shop profile, book listings and uploaded book images. This action cannot be undone.`
    );

    if (!confirmed) {
        return;
    }

    const message = document.getElementById("manageAccountsMessage");
    message.textContent = "Deleting account...";

    try {

        const { data } = await supabaseClient.auth.getSession();

        if (!data.session) {
            throw new Error("Please login again.");
        }

        const accessToken = data.session.access_token;

        const response = await fetch(
            `${API_URL}/admin/shopkeepers/${encodeURIComponent(userId)}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete account.");
        }

        message.textContent = result.message;

        await loadManagedShopkeepers();
        await loadBooks();

    } catch (error) {

        console.error("Shopkeeper deletion error:", error);
        message.textContent = error.message;

    }
}

// ==========================================
// UPDATE SHOPKEEPER APPLICATION STATUS
// ==========================================

async function updateShopkeeperStatus(userId, status) {

    const { data } = await supabaseClient.auth.getSession();
    const accessToken = data.session.access_token;

    try {

        const response = await fetch(
            `${API_URL}/admin/shopkeepers/${userId}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken}`
                },
                body: JSON.stringify({ status: status })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Status update failed.");
        }

        document.getElementById("adminMessage").textContent =
            result.message;

        loadAdminApplications();

    } catch (error) {

        console.error("Status update error:", error);

        document.getElementById("adminMessage").textContent =
            error.message;

    }
}