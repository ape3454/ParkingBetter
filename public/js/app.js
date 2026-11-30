if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("js/serviceworker.js")
      .then((res) => console.log("service worker registered"))
      .catch((err) => console.log("service worker not registered", err));
  });
}

const navWrapper = document.getElementById("topnav");
const navButtons = document.querySelectorAll(".nav-btn");
const navBtnArrows = Array.from(navButtons).map(button => button.querySelector("img"));
const subnavWrapper = document.getElementById("subnav-wrapper");
const subnavMenus = document.querySelectorAll(".subnav-menu");

navButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetId = button.getAttribute('data-target');
        console.log(targetId);
        const targetMenu = document.getElementById(targetId);
        const isAlreadyActive = button.classList.contains('active');
        const childArrow = button.firstElementChild;
        console.log(isAlreadyActive);

        navButtons.forEach(btn => btn.classList.remove('active'));
        navButtons.forEach(btn => btn.firstElementChild.classList.remove("arrow-open"));
        subnavMenus.forEach(menu => menu.classList.add('inactive'));

        if (isAlreadyActive) {
            subnavWrapper.classList.remove("open");
            targetMenu.classList.add("inactive");
            childArrow.classList.remove("arrow-open");
        }
        else {
            button.classList.add("active");
            targetMenu.classList.remove("inactive");
            subnavWrapper.classList.add("open");
            childArrow.classList.add("arrow-open");
        };
    });
});