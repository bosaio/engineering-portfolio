(function () {
  var toggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-nav]");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (location.origin && location.origin !== "null") {
    var absolute = location.origin + location.pathname;
    var canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = absolute;
    var og = document.querySelector('meta[property="og:url"]');
    if (og) og.content = absolute;
    var blocks = document.querySelectorAll('script[type="application/ld+json"]');
    blocks.forEach(function (block) {
      try {
        var data = JSON.parse(block.textContent);
        if (data && data.url === "") data.url = absolute;
        if (data && data["@type"] === "WebSite" && data.url === "") data.url = location.origin + "/";
        block.textContent = JSON.stringify(data);
      } catch (err) {
        /* leave static structured data in place */
      }
    });
  }

  document.querySelectorAll("[data-filter]").forEach(function (button) {
    button.addEventListener("click", function () {
      var tag = button.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach(function (item) {
        var on = item === button;
        item.classList.toggle("is-active", on);
        item.setAttribute("aria-pressed", on ? "true" : "false");
      });
      document.querySelectorAll("[data-tags]").forEach(function (entry) {
        var tags = (entry.getAttribute("data-tags") || "").split(/\s+/);
        entry.hidden = tag !== "all" && tags.indexOf(tag) === -1;
      });
    });
  });
})();
