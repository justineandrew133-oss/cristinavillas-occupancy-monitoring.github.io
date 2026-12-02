const ADMIN_PASSWORD = "Admin12345";

let isAdmin = sessionStorage.getItem("lotusAdmin") === "true";

// DEFAULT ROOMS
const defaultRooms = [
    { number: "101", type: "Standard Room", status: "Available", guest: "" },
    { number: "102", type: "Standard Room", status: "Available", guest: "" },
    { number: "103", type: "Couple Room", status: "Available", guest: "" },
    { number: "104", type: "Couple Room", status: "Available", guest: "" },
    { number: "105", type: "Suite Room", status: "Available", guest: "" },
    { number: "106", type: "Family Room", status: "Available", guest: "" }
];

// LOAD SAVED ROOMS
let savedRooms = JSON.parse(localStorage.getItem("hotelRooms"));

let rooms = Array.isArray(savedRooms) && savedRooms.length > 0
    ? savedRooms
    : defaultRooms;

// FIX OLD ROOM DATA
rooms = rooms.map(room => ({
    ...room,
    number: String(room.number),
    type: room.type || "Standard Room",
    status: String(room.status || "Available").trim().toLowerCase() === "occupied"
        ? "Occupied"
        : "Available",
    guest: room.guest || ""
}));

// CONVERT OLD ROOM TYPES
rooms.forEach(room => {
    if (room.type === "Single") room.type = "Standard Room";
    if (room.type === "Double") room.type = "Couple Room";
    if (room.type === "Suite") room.type = "Suite Room";
    if (room.type === "Deluxe") room.type = "Family Room";
});

// PRICE (PHP) AND CAPACITY (PAX) PER ROOM TYPE
const ROOM_DEFAULTS = {
    "Standard Room": { price: 2800, capacity: 2 },
    "Couple Room":   { price: 3200, capacity: 2 },
    "Suite Room":    { price: 4000, capacity: 2 },
    "Family Room":   { price: 5000, capacity: 4 }
};

// OLD VALUES FROM THE PREVIOUS VERSION (replaced once on rooms already saved)
const OLD_ROOM_DEFAULTS = {
    "Standard Room": { price: 1500, capacity: 2 },
    "Couple Room":   { price: 2000, capacity: 2 },
    "Suite Room":    { price: 3500, capacity: 4 },
    "Family Room":   { price: 4500, capacity: 6 }
};

const PRICING_VERSION = "2";
const updatePricing = localStorage.getItem("hotelPricingVersion") !== PRICING_VERSION;

rooms.forEach(room => {
    const defaults = ROOM_DEFAULTS[room.type] || ROOM_DEFAULTS["Standard Room"];
    const old = OLD_ROOM_DEFAULTS[room.type] || OLD_ROOM_DEFAULTS["Standard Room"];

    if (!(Number(room.price) > 0)) {
        room.price = defaults.price;
    } else if (updatePricing && Number(room.price) === old.price) {
        room.price = defaults.price;
    }

    if (!(Number(room.capacity) > 0)) {
        room.capacity = defaults.capacity;
    } else if (updatePricing && Number(room.capacity) === old.capacity) {
        room.capacity = defaults.capacity;
    }
});

localStorage.setItem("hotelPricingVersion", PRICING_VERSION);

function formatPrice(value) {
    return "PHP " + Number(value).toLocaleString("en-PH");
}

function formatCapacity(value) {
    return Number(value) + " pax";
}

// SAVE DATA
function saveData() {
    localStorage.setItem("hotelRooms", JSON.stringify(rooms));
}

// ACTIVITY LOG (check-ins / check-outs, used by the dashboard)
let activityLog = [];

try {
    const savedActivity = JSON.parse(localStorage.getItem("hotelActivity"));
    if (Array.isArray(savedActivity)) activityLog = savedActivity;
} catch (error) {
    activityLog = [];
}

function logActivity(type, room, guestName) {
    activityLog.push({
        type: type,
        guest: guestName,
        room: room.number,
        roomType: room.type,
        time: Date.now()
    });

    if (activityLog.length > 300) {
        activityLog = activityLog.slice(-300);
    }

    try {
        localStorage.setItem("hotelActivity", JSON.stringify(activityLog));
    } catch (error) {}
}

// SAFE TEXT
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// ==========================================
// ADMIN LOGIN
// ==========================================

// STATUS SCREEN (same design as the Check-in loading screen)
const loadingScreen = document.getElementById("loadingScreen");
const loginScreen = document.getElementById("loginScreen");
const loginForm = document.getElementById("loginForm");
const adminPasswordInput = document.getElementById("adminPassword");
const loginError = document.getElementById("loginError");

function showLoader(title, sub) {
    document.getElementById("loadingTitle").textContent = title;
    document.getElementById("loadingSub").textContent = sub || "Please wait a moment";
    loadingScreen.classList.remove("success");
    loadingScreen.classList.add("active");
}

function showSuccess(title, sub) {
    document.getElementById("loadingTitle").textContent = title;
    document.getElementById("loadingSub").textContent = sub || "";
    loadingScreen.classList.add("success");
}

function hideLoader() {
    loadingScreen.classList.remove("active", "success");
}

// TOAST
let toastTimer;

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

// ==========================================
// ADMIN LOGIN
// ==========================================

function openLogin() {
    loginError.textContent = "";
    adminPasswordInput.value = "";
    adminPasswordInput.classList.remove("error");
    loginScreen.classList.add("active");
    setTimeout(() => adminPasswordInput.focus(), 50);
}

function closeLogin() {
    loginScreen.classList.remove("active");
}

function adminLogin() {
    if (isAdmin) {
        // LOGOUT
        showLoader("Logging out...", "Please wait a moment");

        setTimeout(() => {
            isAdmin = false;
            sessionStorage.removeItem("lotusAdmin");
            updateAdminView();
            renderAll();

            showSuccess("Logged out successfully", "See you again, Admin");
            setTimeout(hideLoader, 1200);
        }, 900);
    } else {
        openLogin();
    }
}

loginForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const password = adminPasswordInput.value;

    if (password !== ADMIN_PASSWORD) {
        loginError.textContent = "Incorrect password. Please try again.";
        adminPasswordInput.classList.remove("error");
        void adminPasswordInput.offsetWidth; // restart shake animation
        adminPasswordInput.classList.add("error");
        adminPasswordInput.value = "";
        adminPasswordInput.focus();
        return;
    }

    closeLogin();
    showLoader("Verifying Admin...", "Please wait a moment");

    setTimeout(() => {
        isAdmin = true;
        sessionStorage.setItem("lotusAdmin", "true");
        updateAdminView();
        renderAll();

        showSuccess("Admin login successful", "Welcome back, Admin");
        setTimeout(hideLoader, 1200);
    }, 900);
});

document.getElementById("loginCancel").addEventListener("click", closeLogin);

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        if (loginScreen.classList.contains("active")) closeLogin();
        if (confirmScreen.classList.contains("active")) closeConfirm();
    }
});

function updateAdminView() {
    document.getElementById("adminBtn").textContent =
        isAdmin ? "Admin Logout" : "Admin Login";

    document.querySelectorAll(".admin-only").forEach(element => {
        element.style.display = isAdmin ? "block" : "none";
    });
}

// ==========================================
// OCCUPANCY DASHBOARD
// ==========================================

const TYPE_COLORS = ["#174c43", "#d4a95e", "#2f9e7a", "#b4432f", "#5b7f95"];
const DONUT_LENGTH = 2 * Math.PI * 48;

// CALENDAR STARTS ON NOVEMBER 2026
let calendarView = new Date(2026, 10, 1);

function dayKey(date) {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function updateDashboard() {
    const total = rooms.length;

    const occupied = rooms.filter(
        room => room.status === "Occupied"
    ).length;

    const available = total - occupied;

    const rate = total === 0
        ? 0
        : Math.round((occupied / total) * 100);

    document.getElementById("totalRooms").textContent = total;
    document.getElementById("occupiedRooms").textContent = occupied;
    document.getElementById("availableRooms").textContent = available;
    document.getElementById("occupancyRate").textContent = rate + "%";

    // DONUT
    document.getElementById("donutAvailable").textContent = available;
    document.getElementById("legendOccupied").textContent = occupied;
    document.getElementById("legendAvailable").textContent = available;

    const fill = document.getElementById("donutFill");
    fill.style.strokeDasharray = `${(rate / 100) * DONUT_LENGTH} ${DONUT_LENGTH}`;

    renderTypeBars();
    renderActivityChart();
    renderCalendar();
    renderActivityList();
}

// OCCUPIED BY ROOM TYPE
function renderTypeBars() {
    const box = document.getElementById("typeBars");
    const types = [];

    rooms.forEach(room => {
        if (!types.includes(room.type)) types.push(room.type);
    });

    if (types.length === 0) {
        box.innerHTML = `<p class="empty-note">No rooms registered.</p>`;
        return;
    }

    box.innerHTML = types.map((type, index) => {
        const ofType = rooms.filter(room => room.type === type);
        const taken = ofType.filter(room => room.status === "Occupied").length;
        const percent = Math.round((taken / ofType.length) * 100);
        const color = TYPE_COLORS[index % TYPE_COLORS.length];

        return `
            <div class="type-row">
                <div class="type-info">
                    <span>${escapeHTML(type)}</span>
                    <b>${taken} / ${ofType.length}</b>
                </div>
                <div class="type-track">
                    <div class="type-fill" style="width:${percent}%; background:${color}"></div>
                </div>
            </div>`;
    }).join("");
}

// SMOOTH LINE CHART (CHECK-INS VS CHECK-OUTS, LAST 7 DAYS)
function smoothPath(points) {
    let path = `M ${points[0].x},${points[0].y}`;

    for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const point = points[i];
        const mid = (prev.x + point.x) / 2;

        path += ` C ${mid},${prev.y} ${mid},${point.y} ${point.x},${point.y}`;
    }

    return path;
}

function renderActivityChart() {
    const days = [];

    for (let i = 6; i >= 0; i--) {
        const day = new Date();
        day.setHours(0, 0, 0, 0);
        day.setDate(day.getDate() - i);
        days.push(day);
    }

    const counts = days.map(day => {
        const key = dayKey(day);
        const entries = activityLog.filter(item => dayKey(new Date(item.time)) === key);

        return {
            label: day.toLocaleDateString("en-US", { weekday: "short" }),
            checkin: entries.filter(item => item.type === "checkin").length,
            checkout: entries.filter(item => item.type === "checkout").length
        };
    });

    const today = counts[counts.length - 1];
    document.getElementById("todayIn").textContent = today.checkin;
    document.getElementById("todayOut").textContent = today.checkout;

    const W = 600, H = 260;
    const padL = 34, padR = 16, padT = 14, padB = 34;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const maxValue = Math.max(...counts.map(c => Math.max(c.checkin, c.checkout)));
    const yMax = Math.ceil(Math.max(4, maxValue) / 4) * 4;

    const x = index => padL + (innerW / 6) * index;
    const y = value => padT + innerH - (value / yMax) * innerH;

    const inPoints = counts.map((c, i) => ({ x: x(i), y: y(c.checkin) }));
    const outPoints = counts.map((c, i) => ({ x: x(i), y: y(c.checkout) }));

    let grid = "";

    for (let i = 0; i <= 4; i++) {
        const value = (yMax / 4) * i;

        grid += `
            <line x1="${padL}" y1="${y(value)}" x2="${W - padR}" y2="${y(value)}" class="chart-grid"></line>
            <text x="${padL - 8}" y="${y(value) + 4}" class="chart-label" text-anchor="end">${value}</text>`;
    }

    const labels = counts.map((c, i) => `
        <text x="${x(i)}" y="${H - 10}" class="chart-label" text-anchor="middle">
            ${i === counts.length - 1 ? "Today" : c.label}
        </text>`).join("");

    const baseY = y(0);
    const area = `${smoothPath(inPoints)} L ${inPoints[6].x},${baseY} L ${inPoints[0].x},${baseY} Z`;

    const dots = (points, key, color, word) => points.map((p, i) => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="#fff" stroke="${color}" stroke-width="2.5">
            <title>${counts[i].label}: ${counts[i][key]} ${word}</title>
        </circle>`).join("");

    document.getElementById("activityChart").innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Check-ins and check-outs for the last 7 days">
            <defs>
                <linearGradient id="gradIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#174c43" stop-opacity="0.28"></stop>
                    <stop offset="100%" stop-color="#174c43" stop-opacity="0"></stop>
                </linearGradient>
            </defs>

            ${grid}
            ${labels}

            <path d="${area}" fill="url(#gradIn)"></path>
            <path d="${smoothPath(outPoints)}" class="chart-line" stroke="#d4a95e"></path>
            <path d="${smoothPath(inPoints)}" class="chart-line" stroke="#174c43"></path>

            ${dots(outPoints, "checkout", "#d4a95e", "check-out(s)")}
            ${dots(inPoints, "checkin", "#174c43", "check-in(s)")}
        </svg>`;
}

// CALENDAR
function renderCalendar() {
    const year = calendarView.getFullYear();
    const month = calendarView.getMonth();

    document.getElementById("calTitle").textContent =
        calendarView.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const activeDays = new Set(activityLog.map(item => dayKey(new Date(item.time))));
    const todayKey = dayKey(new Date());

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = ["S", "M", "T", "W", "T", "F", "S"]
        .map(letter => `<span class="cal-weekday">${letter}</span>`)
        .join("");

    for (let i = 0; i < firstWeekday; i++) {
        html += `<span></span>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const key = `${year}-${month}-${day}`;
        const classes = ["cal-day"];

        if (key === todayKey) classes.push("today");
        if (activeDays.has(key)) classes.push("has-activity");

        html += `<span class="${classes.join(" ")}">${day}</span>`;
    }

    document.getElementById("calGrid").innerHTML = html;
}

document.getElementById("calPrev").addEventListener("click", () => {
    calendarView.setMonth(calendarView.getMonth() - 1);
    renderCalendar();
});

document.getElementById("calNext").addEventListener("click", () => {
    calendarView.setMonth(calendarView.getMonth() + 1);
    renderCalendar();
});

// RECENT ACTIVITY
function renderActivityList() {
    const list = document.getElementById("activityList");

    if (activityLog.length === 0) {
        list.innerHTML = `
            <p class="empty-note">
                No activity yet. Guest check-ins and check-outs will appear here.
            </p>`;
        return;
    }

    list.innerHTML = activityLog.slice(-6).reverse().map(item => {
        const isIn = item.type === "checkin";

        const time = new Date(item.time).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });

        return `
            <div class="activity-item">
                <div class="activity-icon ${isIn ? "in" : "out"}">${isIn ? "🔑" : "🚪"}</div>
                <div class="activity-text">
                    <strong>${escapeHTML(item.guest)}</strong>
                    <span>${isIn ? "Checked in" : "Checked out"} · Room ${escapeHTML(item.room)} · ${escapeHTML(item.roomType)}</span>
                </div>
                <time>${time}</time>
            </div>`;
    }).join("");
}

// ==========================================
// AVAILABLE ROOM DROPDOWN
// ==========================================

function renderAvailableRooms() {
    const select = document.getElementById("roomNumber");

    select.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select Available Room";
    select.appendChild(defaultOption);

    const availableRooms = rooms.filter(
        room => room.status === "Available"
    );

    availableRooms.forEach(room => {
        const option = document.createElement("option");

        option.value = room.number;
        option.textContent =
            `Room ${room.number} - ${room.type} · ${formatPrice(room.price)} · ${formatCapacity(room.capacity)}`;

        select.appendChild(option);
    });

    if (availableRooms.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No Available Rooms";
        option.disabled = true;
        select.appendChild(option);
    }
}

// ==========================================
// GUEST CHECK-IN WITH LOADING SCREEN
// ==========================================

document.getElementById("checkinForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const form = this;

    const guestName = document.getElementById("guestName").value.trim();
    const roomNumber = document.getElementById("roomNumber").value;

    const submitButton = form.querySelector('button[type="submit"]');

    if (!guestName || !roomNumber) {
        showToast("Please complete all fields.");
        return;
    }

    const room = rooms.find(item => item.number === roomNumber);

    if (!room || room.status !== "Available") {
        showToast("This room is no longer available.");
        renderAvailableRooms();
        return;
    }

    // SHOW LOADING SCREEN
    showLoader("Processing Guest Check-in...", "Please wait a moment");
    submitButton.disabled = true;

    setTimeout(() => {
        // UPDATE ROOM
        room.status = "Occupied";
        room.guest = guestName;
        logActivity("checkin", room, guestName);

        // SAVE AND UPDATE
        saveData();
        renderAll();

        // RESET FORM
        form.reset();

        // SUCCESS STATE (no alert)
        showSuccess("Check-in successful", `${guestName} • Room ${room.number}`);

        setTimeout(() => {
            hideLoader();
            submitButton.disabled = false;
        }, 1400);

    }, 1200);
});

// ==========================================
// CURRENTLY CHECKED-IN GUESTS
// ==========================================

function renderGuests() {
    const table = document.getElementById("guestTable");

    table.innerHTML = "";

    const occupiedRooms = rooms.filter(
        room => room.status === "Occupied"
    );

    if (occupiedRooms.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    No guests currently checked in.
                </td>
            </tr>`;
        return;
    }

    occupiedRooms.forEach(room => {
        const action = isAdmin
            ? `<button class="action-btn checkout-btn"
                    onclick="checkOut('${escapeHTML(room.number)}')">
                    Check Out
               </button>`
            : `<span>Admin Only</span>`;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(room.guest)}</td>
            <td>${escapeHTML(room.number)}</td>
            <td>${escapeHTML(room.type)}</td>
            <td>
                <span class="status status-occupied">Occupied</span>
            </td>
            <td>${action}</td>
        `;

        table.appendChild(row);
    });
}

// ==========================================
// CHECK-OUT - ADMIN ONLY
// ==========================================

let pendingCheckout = null;
const confirmScreen = document.getElementById("confirmScreen");

function closeConfirm() {
    confirmScreen.classList.remove("active");
    pendingCheckout = null;
}

function checkOut(roomNumber) {
    if (!isAdmin) {
        showToast("Only Admin can check out guests.");
        return;
    }

    const room = rooms.find(
        item => item.number === roomNumber
    );

    if (!room || room.status !== "Occupied") return;

    pendingCheckout = room.number;

    document.getElementById("confirmText").textContent =
        `Check out ${room.guest} from Room ${room.number}?`;

    confirmScreen.classList.add("active");
}

document.getElementById("confirmCancel").addEventListener("click", closeConfirm);

document.getElementById("confirmOk").addEventListener("click", function() {
    const room = rooms.find(item => item.number === pendingCheckout);

    closeConfirm();

    if (!room || room.status !== "Occupied") return;

    showLoader("Processing Guest Check-out...", "Please wait a moment");

    setTimeout(() => {
        const guestName = room.guest;

        room.status = "Available";
        room.guest = "";
        logActivity("checkout", room, guestName);

        saveData();
        renderAll();

        showSuccess("Check-out successful", `${guestName} • Room ${room.number}`);
        setTimeout(hideLoader, 1400);
    }, 1000);
});

// ==========================================
// ADD NEW ROOM - ADMIN ONLY
// ==========================================

document.getElementById("addRoomForm").addEventListener("submit", function(event) {
    event.preventDefault();

    if (!isAdmin) {
        alert("Only Admin can add rooms.");
        return;
    }

    const number = document.getElementById("newRoomNumber").value.trim();
    const type = document.getElementById("newRoomType").value;
    const price = Number(document.getElementById("newRoomPrice").value);
    const capacity = Math.floor(Number(document.getElementById("newRoomCapacity").value));

    if (!number || !type || !(price > 0) || !(capacity > 0)) {
        alert("Please complete all fields.");
        return;
    }

    const existingRoom = rooms.some(
        room => room.number.toLowerCase() === number.toLowerCase()
    );

    if (existingRoom) {
        alert("Room number already exists.");
        return;
    }

    rooms.push({
        number: number,
        type: type,
        price: price,
        capacity: capacity,
        status: "Available",
        guest: ""
    });

    saveData();
    renderAll();

    this.reset();

    alert("New room added successfully!");
});

// ==========================================
// ROOM MANAGEMENT WITH PICTURES
// ==========================================

function renderRooms() {
    const grid = document.getElementById("roomGrid");

    grid.innerHTML = "";

    if (rooms.length === 0) {
        grid.innerHTML = `
            <p class="empty-message">No rooms registered.</p>
        `;
        return;
    }

    const roomImages = {
        "Standard Room":
            "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=85",

        "Couple Room":
            "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=85",

        "Suite Room":
            "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=85",

        "Family Room":
            "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=85"
    };

    rooms.forEach(room => {
        const statusClass = room.status === "Occupied"
            ? "status-occupied"
            : "status-available";

        const image = roomImages[room.type] || roomImages["Standard Room"];

        const card = document.createElement("div");

        card.className = "room-card";

        card.innerHTML = `
            <div class="room-image">
                <img
                    src="${image}"
                    alt="${escapeHTML(room.type)}"
                    loading="lazy"
                >

                <div class="room-image-title">
                    ${escapeHTML(room.type)}
                </div>
            </div>

            <div class="room-details">
                <div class="room-number">
                    Room ${escapeHTML(room.number)}
                </div>

                <div class="room-type">
                    ${escapeHTML(room.type)}
                </div>

                <div class="room-meta">
                    <span class="room-price">
                        ${formatPrice(room.price)}
                    </span>
                    <span class="room-capacity">
                        Capacity: ${escapeHTML(formatCapacity(room.capacity))}
                    </span>
                </div>

                <span class="status ${statusClass}">
                    ${escapeHTML(room.status)}
                </span>

                ${room.status === "Occupied"
                    ? `<p class="room-type">
                        Guest: ${escapeHTML(room.guest)}
                       </p>`
                    : ""}
            </div>
        `;

        grid.appendChild(card);
    });
}

// ==========================================
// SMOOTH SCROLLING (nav links + Guest Check-in button)
// ==========================================

let scrollFrame = null;

function easeInOutCubic(t) {
    return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothScrollTo(targetY, duration) {
    cancelAnimationFrame(scrollFrame);

    const startY = window.scrollY;
    const distance = targetY - startY;
    let startTime = null;

    function step(now) {
        if (startTime === null) startTime = now;

        const progress = Math.min((now - startTime) / duration, 1);

        window.scrollTo(0, startY + distance * easeInOutCubic(progress));

        if (progress < 1) {
            scrollFrame = requestAnimationFrame(step);
        }
    }

    scrollFrame = requestAnimationFrame(step);
}

// STOP THE ANIMATION IF THE USER SCROLLS BY HAND
["wheel", "touchstart", "keydown"].forEach(eventName => {
    window.addEventListener(eventName, () => cancelAnimationFrame(scrollFrame), { passive: true });
});

document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", function(event) {
        const target = document.querySelector(this.getAttribute("href"));

        if (!target) return;

        event.preventDefault();

        const headerHeight = document.querySelector(".header").offsetHeight;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

        const targetY = Math.min(
            target.getBoundingClientRect().top + window.scrollY - headerHeight - 10,
            maxScroll
        );

        // LONGER DISTANCE = SLIGHTLY LONGER ANIMATION
        const distance = Math.abs(targetY - window.scrollY);
        const duration = Math.min(1400, Math.max(800, distance * 0.6));

        smoothScrollTo(Math.max(targetY, 0), duration);

        history.pushState(null, "", this.getAttribute("href"));
    });
});

// ==========================================
// ACTIVE NAVIGATION
// ==========================================

const sections = document.querySelectorAll("main section[id]");
const navLinks = document.querySelectorAll(".navbar a");

window.addEventListener("scroll", function() {
    let currentSection = "";

    sections.forEach(section => {
        const sectionTop = section.offsetTop - 150;

        if (window.scrollY >= sectionTop) {
            currentSection = section.getAttribute("id");
        }
    });

    navLinks.forEach(link => {
        link.classList.remove("active");

        if (link.getAttribute("href") === "#" + currentSection) {
            link.classList.add("active");
        }
    });
});

// ==========================================
// RENDER ALL WEBSITE INFORMATION
// ==========================================

function renderAll() {
    updateDashboard();
    renderAvailableRooms();
    renderGuests();
    renderRooms();
}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

updateAdminView();
renderAll();
saveData();