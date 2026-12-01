/* Header bersama Portal IT.
   Pakai: <div id="app-header" data-app="Nama Aplikasi" data-active="kunci-menu"></div>
   lalu muat skrip ini sebelum skrip utama halaman. Menu diatur di daftar NAV di bawah. */
(function () {
  var s = document.currentScript;
  var dir = s.src.replace(/[^\/]*$/, "");          // .../shared/
  var q = s.src.split("?")[1] || "";
  var root = new URL("../", dir).href;             // folder utama situs

  var NAV = [
    { k: "portal", n: "Portal", h: root },
    { k: "inventaris", n: "Inventaris", h: root + "inventaris/" }
    // Tambahkan aplikasi baru di sini, contoh:
    // { k: "gangguan", n: "Laporan Gangguan", h: root + "gangguan/" }
  ];

  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = dir + "header.css" + (q ? "?" + q : "");
  document.head.appendChild(link);

  var host = document.getElementById("app-header");
  if (!host) return;

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  var app = host.getAttribute("data-app") || "Portal IT";
  var active = host.getAttribute("data-active") || "";
  var wrap = host.closest(".wrap");
  if (wrap) host.style.setProperty("--hd-pt", getComputedStyle(wrap).paddingTop);

  host.className = "hd";
  host.innerHTML =
    '<div class="hd-bar">' +
      '<a class="hd-brand" href="' + root + '">' +
        '<img src="' + root + 'logo.png" alt="Logo Kemenimipas">' +
        '<span><b>RUTAN KELAS IIB PANDEGLANG</b><small>' + esc(app) + '</small></span>' +
      '</a>' +
      '<nav class="hd-nav">' +
        NAV.map(function (x) {
          return '<a href="' + x.h + '"' + (x.k === active ? ' class="on"' : '') + '>' + esc(x.n) + '</a>';
        }).join("") +
      '</nav>' +
      '<div class="hd-user">' +
        '<div class="av" id="av"></div>' +
        '<div class="hd-who"><b id="who"></b><span class="role" id="role"></span></div>' +
        '<button class="hd-out" id="out">Keluar</button>' +
      '</div>' +
    '</div>';
})();
