const dialog = document.querySelector("dialog")
const views = dialog.querySelector(".views")
const screenArea = document.querySelector("#screen")
const clone = id => document.getElementById(id).content.cloneNode(true)
const galleries = {
  library: { "Daftar buku": "katalog", "Anggota": "anggota", "Beranda": "admin" },
  mari: { "Dasbor": "dasbor", "Koleksi": "koleksi" },
  opon: { "Beranda": "beranda", "Kalender": "kalender", "Pemesanan": "pesan", "Riwayat": "riwayat" }
}

for (const card of document.querySelectorAll("article")) {
  card.querySelector("button").onclick = () => {
    const project = card.id
    const name = card.querySelector("h3").textContent
    document.querySelector("#judul").textContent = name
    const details = card.querySelector("template").content.cloneNode(true)
    const link = details.querySelector("a")
    link.target = "_blank"
    link.rel = "noopener"
    document.querySelector("#isi").replaceChildren(details)
    views.replaceChildren()
    function addView(label, render) {
      const button = document.createElement("button")
      button.textContent = label
      button.onclick = () => {
        for (const item of views.children) item.setAttribute("aria-pressed", item === button)
        render()
      }
      views.append(button)
    }
    for (const [title, file] of Object.entries(galleries[project] || {})) {
      addView(title, () => {
        screenArea.replaceChildren(clone("gallery"))
        const canvas = screenArea.querySelector(".canvas")
        const img = canvas.querySelector("img")
        img.alt = name + " — " + title
        img.src = "layar/" + file + ".png"
        screenArea.querySelector(".caption span").textContent = project === "opon"
          ? "Tangkapan layar aplikasi web" : "Tampilan Java Swing dengan data contoh"
        const zoom = screenArea.querySelector("button")
        zoom.onclick = img.onclick = event => {
          const rect = img.getBoundingClientRect()
          const x = event.target === img ? (event.clientX - rect.left) / rect.width : .45
          const y = event.target === img ? (event.clientY - rect.top) / rect.height : 0
          const large = canvas.classList.toggle("large")
          zoom.textContent = large ? "Perkecil" : "Perbesar"
          zoom.setAttribute("aria-pressed", large)
          canvas.scrollTo(large ? x * img.width - canvas.clientWidth / 2 : 0,
                          large ? y * img.height - canvas.clientHeight / 2 : 0)
        }
      })
    }
    const demo = clone(project === "mojo" ? "classifier" : project === "opon" ? "schedule" : "catalog").firstElementChild
    const note = document.createElement("p")
    note.className = "note"
    note.textContent = project === "mojo" ? "Simulasi di browser menggunakan aturan contoh, tanpa koneksi ke server Mojo." : "Demo dengan data contoh. Perubahan hanya berlaku sampai pratinjau ditutup."
    demo.querySelector("h3").after(note)
    if (project === "mojo") classifier(demo)
    else if (project === "opon") booking(demo)
    else books(demo, project === "library")
    addView(project === "mojo" ? "Simulasi" : "Coba demo", () => screenArea.replaceChildren(demo))
    if (project === "mojo") addView("Hasil uji", () => screenArea.replaceChildren(clone("results")))
    views.firstChild.click()
    dialog.showModal()
    dialog.scrollTop = 0
  }
}

function row(table, ...values) {
  const tr = table.insertRow()
  for (const value of values) tr.insertCell().append(value)
}

function books(panel, admin) {
  const items = [
    ["Laskar Pelangi", "Andrea Hirata", "Tersedia"], ["Bumi Manusia", "Pramoedya A. Toer", "Dipinjam"],
    ["Hujan", "Tere Liye", "Tersedia"], ["Filosofi Teras", "Henry Manampiring", "Tersedia"],
    ["Laut Bercerita", "Leila S. Chudori", "Dipinjam"], ["Clean Code", "Robert C. Martin", "Tersedia"],
    ["Atomic Habits", "James Clear", "Tersedia"], ["Bumi", "Tere Liye", "Tersedia"],
    ["Perahu Kertas", "Dee Lestari", "Dipinjam"], ["Negeri 5 Menara", "Ahmad Fuadi", "Tersedia"]
  ]
  panel.querySelector("h3").textContent = admin ? "Kelola buku" : "Koleksi perpustakaan"
  const [search, available] = panel.querySelectorAll(".tools input")
  const table = panel.querySelector("tbody")
  const form = panel.querySelector("form")
  if (!admin) form.remove()
  function show() {
    const query = search.value.trim().toLowerCase()
    table.replaceChildren()
    for (const [title, author, status] of items) {
      if (available.checked && status !== "Tersedia") continue
      if ((title + " " + author).toLowerCase().includes(query)) row(table, title, author, status)
    }
    panel.querySelector("[role=status]").textContent = table.rows.length ? table.rows.length + " buku ditemukan" : "Buku tidak ditemukan."
  }
  search.oninput = available.onchange = show
  form.onsubmit = event => {
    event.preventDefault()
    const data = new FormData(form)
    items.unshift([data.get("title").trim(), data.get("author").trim(), "Tersedia"])
    form.reset()
    search.value = ""
    show()
  }
  show()
}

function booking(panel) {
  const form = panel.querySelector("form")
  const table = panel.querySelector("tbody")
  const message = panel.querySelector("[role=status]")
  const {day, start, finish, activity} = form.elements
  day.value = new Date().toLocaleDateString("sv-SE")
  let slots = [{date: day.value, start: "18:30", end: "20:00", name: "Rapat FCUP"}]
  const today = () => slots.filter(s => s.date === day.value)
  function show(msg) {
    table.replaceChildren()
    const entries = today().sort((a,b) => a.start.localeCompare(b.start))
    message.textContent = msg || (entries.length ? "Jadwal terisi" : "Belum ada pemesanan pada tanggal ini.")
    for (const slot of entries) {
      const cancel = document.createElement("button")
      cancel.textContent = "Batalkan"
      cancel.onclick = () => {
        slots = slots.filter(s => s !== slot)
        show("Pesanan dibatalkan.")
      }
      row(table, slot.start + "–" + slot.end, slot.name, cancel)
    }
  }
  day.onchange = () => show()
  form.onsubmit = event => {
    event.preventDefault()
    if (finish.value <= start.value) return show("Jam selesai harus setelah jam mulai.")
    if (today().some(s => start.value < s.end && finish.value > s.start)) return show("Jadwal bentrok. Pilih jam lain.")
    slots.push({date: day.value, start: start.value, end: finish.value, name: activity.value.trim()})
    activity.value = ""
    show("Pesanan contoh berhasil ditambahkan.")
  }
  show()
}

function classifier(panel) {
  const form = panel.querySelector("form")
  const result = panel.querySelector("output")
  const rules = { "Manajemen Buku": /buku|perpustakaan|katalog/i, Pendidikan: /sekolah|pendidikan|kuliah|belajar/i, Web3: /web3|dapp|nft/i, Crypto: /bitcoin|kripto|crypto|ethereum/i }
  form.onsubmit = event => {
    event.preventDefault()
    const match = Object.entries(rules).find(([,rule]) => rule.test(form.elements.sample.value))
    result.value = match ? "Topik terdeteksi — " + match[0] : "Tidak ada kata kunci yang cocok."
  }
  form.oninput = () => { result.value = "" }
}
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close()
})

const nav = [...document.querySelectorAll("nav a")]
function updateNav() {
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const active = end ? nav.at(-1) : nav.findLast(a => document.querySelector(a.hash).getBoundingClientRect().top <= 110)
  for (const a of nav) {
    if (a === active) a.setAttribute("aria-current", "location")
    else a.removeAttribute("aria-current")
  }
}
window.addEventListener("scroll", updateNav, {passive: true})
updateNav()
