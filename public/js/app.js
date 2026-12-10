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

/* Basic Search Up */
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
            const data = await response.json();
            data.sort((a, b) => a.name.localeCompare(b.name));

            searchOutput.innerHTML = data.length >= 1
                ? data.slice(0, limit).map(item =>
                    `<li>
                        <img src="images\\resources\\Placeholder-Image.png" class="searchResult-logo" alt="${item.company} Logo">
                        <a href="/carpark/${item.id}">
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

/* Advanced Search Up */
else if (path.includes("searchpage")) {
    const stdLimit = 50;

    const sliderGroup = document.getElementById("sliderGroup");
    const sliderContainer = document.getElementById("multi-slider");
    const sliders = sliderContainer.querySelectorAll("input");

    sliders.forEach(slider => slider.addEventListener("input", e => {
        let _t = e.target;
        sliderGroup.style.setProperty(`--${_t.id}`, +_t.value);
    }))

    const searchForm = document.getElementById("searchForm");
    const errorMessage = document.getElementById("formError");
    const searchOutput = document.getElementById("searchList");

    const locationInput = document.getElementById("locationInput");
    const carparkNameInput = document.getElementById("carparkNameInput");
    const companyInput = document.getElementById("companyInput");
    const capacitySlider1 = document.getElementById("capacitySlider1");
    const capacitySlider2 = document.getElementById("capacitySlider2");
    const limit = document.getElementById("pageLimit");

    const paginationText = document.getElementById("paginationText");
    const [resultsCount, pageCount] = paginationText.children;
    const { resultsCurrent, resultsTotal } = resultsCount.children;
    const [pageCurrent, pageTotal] = pageCount.children;

    const paginationBack = document.getElementById("paginationBack");
    const paginationNext = document.getElementById("paginationNext");

    window.addEventListener("DOMContentLoaded", async () => {
        if (!window.location.search) { return; }

        const params = new URLSearchParams(window.location.search);
        const { location, carparkName, company, cap1, cap2, pageLimit } = Object.fromEntries(params);
        const page = params.get("page") ?? 1;

        console.log(Object.fromEntries(params), pageLimit, page);

        try {
            const query = [`search-advanced${window.location.search}`];
            const urlQuery = (`searchpage${window.location.search}`).split('&');
            console.log(query, urlQuery);
            if (!params.get("pageLimit")) {
                query.push(`limit=${stdLimit}`);
                urlQuery.push(`limit=${stdLimit}`);
            }
            if (!params.get("page")) {
                query.push(`page=1`);
                urlQuery.push(`page=1`);
            }
            console.log(urlQuery);
            const response = await fetch(query.join('&'));
            const jsonified = await response.json();
            const data = jsonified.results;
            const pagination = jsonified.pagination;
            console.log(pagination);

            console.log(data);
            searchOutput.innerHTML = data.length >= 1
                ? data.map(item =>
                    `<li>
                        <img src="images\\resources\\Placeholder-Image.png" class="searchResult-logo" alt="${item.company} Logo">
                        <a href="/carpark/${item.id}">
                            <div class="searchResult-name"><strong>${item.name}</strong></div>
                            <div class="searchResult-location">${item.street}, ${item.suburb}, ${item.city}</div>
                            <div class="searchResult-company">${item.company}</div>
                            <div class="searchResult-capacity">${item.free_capacity} Free / ${item.capacity} Full</div>
                        </a>
                    </li>`).join('')
                : "<li>No matching results were found.</li>";

            resultsCurrent.textContent = `${(pagination.pageNumber - 1) * +pagination.pageLimit + 1}-${Math.min((pagination.pageNumber) * +pagination.pageLimit, pagination.totalResults)}`;
            resultsTotal.textContent = pagination.totalResults;
            pageCurrent.textContent = pagination.pageNumber;
            pageTotal.textContent = pagination.totalPages;

            if (pagination.pageNumber == 1) { paginationBack.classList.add("greyed-out") }
            else {
                urlQuery[urlQuery.length - 1] = `page=${+page - 1}`;
                paginationBack.firstElementChild.href = urlQuery.join('&');
            }
            if (pagination.pageNumber == pagination.totalPages) { paginationNext.classList.add("greyed-out") }
            else {
                urlQuery[urlQuery.length - 1] = `page=${+page + 1}`;
                paginationNext.firstElementChild.href = urlQuery.join('&');
            }

            locationInput.value = location;
            carparkNameInput.value = carparkName;
            companyInput.value = company;
            limit.value = +pageLimit;
    }
        catch (error) {
            console.log(error);
            errorMessage.textContent = "Error fetching results";
        }
    })
}

/* Carpark Details */
else if (path.includes("carpark/")) {
    const pathParts = window.location.pathname.split('/');
    const carparkId = pathParts[pathParts.length - 1];

    const desc_information = document.getElementsByClassName("desc-information")[0];
    const [descTitle, descLocation, shortDesc, , descCompany, descCapacity, descPrivate, descPricing] = desc_information.children;
    const bookingButton = document.getElementById("bookCarpark");

    fetch(`/carpark-get/${carparkId}`)
        .then(response => {
            if (!response.ok) throw new Error('Carpark not found');
            return response.json();
        })
        .then(data => {
            descTitle.textContent = data.name;
            descLocation.textContent = `Location: ${data.street}, ${data.suburb}, ${data.city}`;
            shortDesc.textContent = ``;
            descCompany.textContent = `Managed By: ${data.company}`;
            descCapacity.textContent = `Current Free Spaces: ${data.free_capacity}, Total Capacity: ${data.capacity}`;
            descPrivate.textContent = Boolean(data.private) ? "Public Parking Available" : "Public Parking Unavailable";
            descPricing.textContent = `Hourly Rate: $${data.hourly_rate.toFixed(2)}`;
            if (data.free_capacity == 0) {
                bookingButton.textContent = "Cannot book at this time.";
                bookingButton.classList.add("greyed-out");
            }
            else {
                bookingButton.textContent = "Book this carpark";
            }
        })
        .catch(error => {
            descTitle.textContent = data.error;
        })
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