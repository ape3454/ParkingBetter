/* Service Worker */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("js/serviceworker.js")
      .then((res) => console.log("service worker registered"))
      .catch((err) => console.log("service worker not registered", err));
  });
}

const path = window.location.pathname;


/* Navigation */
const accSignin = document.getElementById("account-signin");
const accProfile = document.getElementById("account-list");

if (accSignin && accProfile) {
    accSignin.hidden = true;
    accProfile.hidden = true;

    async function navbarAuth() {
        try {
            const response = await fetch("auth-status");
            const data = await response.json();
            console.log(data);

            if (data.signedIn) {
                accProfile.hidden = false;
            }
            else {
                accSignin.hidden = false;
            }
        }
        catch (err) {
            console.log("Failed to authenticate session,", err);
        }
    }

    navbarAuth();
}

const navWrapper = document.getElementById("topnav");
const navButtons = document.querySelectorAll(".nav-btn");
const navBtnArrows = Array.from(navButtons).map(button => button.querySelector("img"));
const subnavWrapper = document.getElementById("subnav-wrapper");
const subnavMenus = document.querySelectorAll(".subnav-menu");

navButtons.forEach(button => {
    button.addEventListener("click", () => {
        const targetId = button.getAttribute('data-target');
        const targetMenu = document.getElementById(targetId);
        const isAlreadyActive = button.classList.contains('active');
        const childArrow = button.firstElementChild;

        navButtons.forEach(btn => btn.classList.remove('active'));
        navButtons.forEach(btn => btn.firstElementChild.classList.remove("arrow-open"));
        subnavMenus.forEach(menu => menu.hidden = true);

        if (isAlreadyActive) {
            subnavWrapper.classList.remove("open");
            targetMenu.hidden = true;
            childArrow.classList.remove("arrow-open");
        }
        else {
            button.classList.add("active");
            targetMenu.hidden = false;
            subnavWrapper.classList.add("open");
            childArrow.classList.add("arrow-open");
        };
    });
});

/* Search Up */
if (path.includes("index") || path === "/") {
    const searchInput = document.getElementById("searchInput");
    const typeInput = document.getElementById("typeInput");
    const searchPlaceholders = {
        name: "Search Name",
        location: "Search Location",
        company: "Search Company",
    };
    const searchOutput = document.getElementById("searchList");
    let debounceTimer;

    typeInput.addEventListener("change", (e) => {
        searchInput.placeholder = searchPlaceholders[e.target.value];
    });

    async function searchDatabase(query, category) {
        try {
            const limit = 20
            const response = await fetch(`search?q=${encodeURIComponent(query)}&searchBy=${encodeURIComponent(category)}`, { cache: "no-store" });
            // console.log(response);
            const data = await response.json();
            data.sort((a, b) => a.name.localeCompare(b.name));
            // console.log(limit, response, data);

            searchOutput.innerHTML = data.length >= 1
                ? data.slice(0, limit).map(item =>
                    `<li>
                        <img src="images\\resources\\Placeholder-Image.png" class="searchResult-logo">
                        <a href="/carpark">
                            <div class="searchResult-name"><strong>${item.name}</strong></div>
                            <div class="searchResult-location">${item.street}, ${item.suburb}, ${item.city}</div>
                        </a>
                    </li>`).join('')
                : "<li>No matching results were found.</li>";
        }
        catch (error) {
            console.error("Search Error:", error);
        }
    }

    searchDatabase('', typeInput.value);

    searchInput.addEventListener("input", (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            searchDatabase(e.target.value.trim(), typeInput.value);
        }, 250);
    });
    typeInput.addEventListener("input", (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            searchDatabase(searchInput.value.trim(), e.target.value);
        }, 250);
    });
}

/* Login and Sign Up */
else if (path.includes("login") || path.includes("signup")) {
    const signForm = path.includes("signup");

    const form = document.getElementById(signForm ? "signupForm" : "loginForm");
    const errorMessage = document.getElementById("formError");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errorMessage.textContent = ' ';
        const data = Object.fromEntries(new FormData(form).entries());
        const response = await fetch(`/${signForm ? "signup" : "login" }`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        const result = await response.json();

        if (!response.ok) {
            errorMessage.textContent = `*${result.error}`
        }
        else {
            window.location.href = result.redirectUrl;
        }
    })

}