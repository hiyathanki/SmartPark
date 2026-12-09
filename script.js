
/* =========================================================
   SMARTPARK — DIGITAL TWIN DASHBOARD
   Interactive map, 3D parking simulation, bookings
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
    // SUPABASE CONNECTION
  const SUPABASE_URL = "https://anmfdiqptflghvbinslb.supabase.co";
  const SUPABASE_KEY = "sb_publishable_9CMBMhd0T5nVZQ5SdKqDDw_mpC3rxDl";

  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  console.log("SMARTPARK: Supabase connected successfully");

  const toast = (message, error = false) => {
    const el = $("#toast");
    if (!el) {
      alert(message);
      return;
    }

    el.textContent = message;
    el.classList.add("show");
    el.style.background = error ? "#8f3545" : "#126b59";

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 3000);
  };

  /* 1. DASHBOARD CLOCK */

  function updateClock() {
    const clock = $("#currentTime");
    if (clock) {
      clock.textContent = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });
    }
  }

  updateClock();
  setInterval(updateClock, 1000);

  /* 2. NAVIGATION */

  document.querySelectorAll(
    '.nav-item, .nav-link, .navigation a'
  ).forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(
        ".nav-item, .nav-link"
      ).forEach(item => item.classList.remove("active"));

      link.classList.add("active");
    });
  });

  /* 3. LIVE MAP */

  let parkingMap = null;
  let streetLayer = null;
  let satelliteLayer = null;

  const mapElement = $("#liveMap") || $("#cityMap");

  if (mapElement && window.L) {
    mapElement.style.width = "100%";
    mapElement.style.height = "100%";

    parkingMap = L.map(mapElement, {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView([23.0225, 72.5714], 14);

    streetLayer = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors"
      }
    );

    satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 19,
        attribution: "Tiles &copy; Esri"
      }
    );

    streetLayer.addTo(parkingMap);

    const parkingLocations = [
      {
        name: "SmartPark Central",
        position: [23.0225, 72.5714],
        available: 18,
        total: 30
      },
      {
        name: "City Centre Parking",
        position: [23.0300, 72.5800],
        available: 12,
        total: 24
      },
      {
        name: "Metro Plaza Parking",
        position: [23.0120, 72.5650],
        available: 9,
        total: 20
      },
      {
        name: "Business District Parking",
        position: [23.0350, 72.5600],
        available: 21,
        total: 32
      }
    ];

    parkingLocations.forEach((location, index) => {
      const marker = L.circleMarker(location.position, {
        radius: 10,
        color: "#ffffff",
        weight: 2,
        fillColor: index === 2 ? "#ff9b60" : "#36d6a0",
        fillOpacity: 0.95
      }).addTo(parkingMap);

      marker.bindPopup(`
        <strong>${location.name}</strong><br>
        Available spaces: ${location.available}/${location.total}
      `);
    });

    const streetButton = $("#streetMapBtn");
    const satelliteButton = $("#satelliteMapBtn");

    streetButton?.addEventListener("click", () => {
      parkingMap.removeLayer(satelliteLayer);
      streetLayer.addTo(parkingMap);
      streetButton.classList.add("active");
      satelliteButton?.classList.remove("active");
    });

    satelliteButton?.addEventListener("click", () => {
      parkingMap.removeLayer(streetLayer);
      satelliteLayer.addTo(parkingMap);
      satelliteButton.classList.add("active");
      streetButton?.classList.remove("active");
    });

    setTimeout(() => parkingMap.invalidateSize(), 400);
  } else if (mapElement) {
    mapElement.innerHTML =
      '<div style="padding:30px;color:white">Map library unavailable. Check your internet connection and Leaflet script.</div>';
  }

  /* 4. PARKING SPACE DATA */

  const TOTAL_SPACES = 48;
  const parkingSlots = [];

  for (let i = 1; i <= TOTAL_SPACES; i++) {
    parkingSlots.push({
      id: "P" + String(i).padStart(2, "0"),
      status: Math.random() > 0.36 ? "occupied" : "available",
      type: i % 12 === 0 ? "EV" : "Standard"
    });
  }

  let selectedSlot = null;

  const availableCount = () =>
    parkingSlots.filter(slot => slot.status === "available").length;

  const occupiedCount = () =>
    parkingSlots.filter(slot => slot.status === "occupied").length;

  function updateMetrics() {
    const available = availableCount();
    const occupied = occupiedCount();
    const percentage = Math.round((occupied / TOTAL_SPACES) * 100);

    if ($("#totalSpaces")) $("#totalSpaces").textContent = TOTAL_SPACES;
    if ($("#availableSpaces")) $("#availableSpaces").textContent = available;
    if ($("#occupiedSpaces")) $("#occupiedSpaces").textContent = occupied;
    if ($("#occupancyRate")) $("#occupancyRate").textContent = percentage + "%";

    const occupancyBar = $(".occupancy-track span");
    if (occupancyBar) occupancyBar.style.width = percentage + "%";

    const occupancyValue = $(".occupancy-heading strong");
    if (occupancyValue) occupancyValue.textContent = percentage + "%";
  }

  /* 5. INTERACTIVE 3D PARKING GRID FALLBACK */

  const parkingGrid = $("#parking3DGrid");

  function renderParkingGrid() {
    if (!parkingGrid) return;

    parkingGrid.innerHTML = "";
    parkingGrid.classList.add("parking-grid-fallback");

    parkingSlots.forEach(slot => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "parking-slot " + slot.status;
      button.dataset.slot = slot.id;
      button.textContent = slot.id;
      button.title = `${slot.id} — ${slot.status}`;

      if (slot.type === "EV") {
        button.textContent = "⚡ " + slot.id;
      }

      if (selectedSlot === slot.id) {
        button.classList.add("selected");
      }

      button.addEventListener("click", () => {
        if (slot.status === "occupied") {
          toast(`${slot.id} is currently occupied. Choose another space.`, true);
          return;
        }

        selectedSlot = slot.id;
        updateSelectedSlot();
        renderParkingGrid();
      });

      parkingGrid.appendChild(button);
    });
  }

  function updateSelectedSlot() {
    const selectedField = $("#selectedSlot");
    if (selectedField) selectedField.value = selectedSlot || "";

    const inspector = $(".selected-slot-card");
    if (inspector) {
      inspector.innerHTML = selectedSlot
        ? `
          <div class="slot-placeholder">▣</div>
          <strong>${selectedSlot} SELECTED</strong>
          <p>This parking bay is available for reservation.</p>
        `
        : `
          <div class="slot-placeholder">⌖</div>
          <strong>No bay selected</strong>
          <p>Select an available parking bay in the digital twin.</p>
        `;
    }

    const reserveButton = $("#bookingForm button[type='submit']");
    if (reserveButton) reserveButton.disabled = !selectedSlot;
  }

  /* 6. THREE.JS DIGITAL TWIN */

  async function createThreeScene() {
    const stage = $(".three-scene") || $(".three-d-stage") ||
      $("#parking3DGrid")?.parentElement;

    if (!stage) return;

    stage.classList.add("three-scene");

    const oldGrid = $("#parking3DGrid");
    if (oldGrid) oldGrid.style.display = "none";

    const loading = document.createElement("div");
    loading.className = "scene-loading";
    loading.innerHTML = `
      <div class="loading-ring"></div>
      <span>INITIALIZING DIGITAL TWIN</span>
    `;
    stage.appendChild(loading);
    loading.style.display = "none";

    try {
      const THREE = await import("three");
      loading.innerHTML = "<strong>THREE MODULE LOADED</strong>";

const { OrbitControls } = await import(
  "three/addons/controls/OrbitControls.js"
);

      const canvas = document.createElement("canvas");
      canvas.id = "smartPark3DCanvas";
      stage.appendChild(canvas);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0b1725);
      scene.fog = new THREE.Fog(0x0b1725, 22, 55);

      const camera = new THREE.PerspectiveCamera(
        42,
        stage.clientWidth / stage.clientHeight,
        0.1,
        100
      );

      camera.position.set(12, 13, 17);

      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true
      });
      console.log("SMARTPARK: WebGL renderer created successfully");

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(stage.clientWidth, stage.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI / 2.05;
      controls.minDistance = 8;
      controls.maxDistance = 30;
      controls.target.set(0, 0, 0);

      scene.add(new THREE.HemisphereLight(0x9ecbff, 0x15202b, 2));

      const mainLight = new THREE.DirectionalLight(0xffffff, 2.5);
      mainLight.position.set(8, 15, 10);
      mainLight.castShadow = true;
      scene.add(mainLight);

      const blueLight = new THREE.PointLight(0x258cff, 22, 22);
      blueLight.position.set(-7, 4, -5);
      scene.add(blueLight);

      const cyanLight = new THREE.PointLight(0x21e4d0, 15, 18);
      cyanLight.position.set(7, 3, 7);
      scene.add(cyanLight);

      // Ground platform
      const ground = new THREE.Mesh(
        new THREE.BoxGeometry(17, 0.5, 13),
        new THREE.MeshStandardMaterial({
          color: 0x172b3b,
          roughness: 0.85
        })
      );

      ground.position.y = -0.4;
      ground.receiveShadow = true;
      scene.add(ground);

      // Glowing platform border
      const borderMaterial = new THREE.MeshBasicMaterial({
        color: 0x238edc
      });

      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(17.1, 0.55, 13.1)),
        borderMaterial
      );

      border.position.y = -0.38;
      scene.add(border);

      // Parking building
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(14.7, 0.2, 10.7),
        new THREE.MeshStandardMaterial({
          color: 0x23394a,
          metalness: 0.4,
          roughness: 0.65
        })
      );

      building.position.y = -0.02;
      building.receiveShadow = true;
      scene.add(building);

      // Parking bay layout: 6 columns × 8 rows
      const bayObjects = [];
      const bayMaterial = new THREE.MeshStandardMaterial({
        color: 0x36d6a0,
        emissive: 0x073b2d,
        emissiveIntensity: 0.5,
        metalness: 0.2,
        roughness: 0.45
      });

      const occupiedMaterial = new THREE.MeshStandardMaterial({
        color: 0xffa15c,
        emissive: 0x54220b,
        emissiveIntensity: 0.45
      });

      const selectedMaterial = new THREE.MeshStandardMaterial({
        color: 0x54a9ff,
        emissive: 0x174d91,
        emissiveIntensity: 1.1
      });

      const bayGeometry = new THREE.BoxGeometry(1.65, 0.07, 1.05);

      
function createCar(x, z, color) {
  const group = new THREE.Group();

  // Main vehicle body
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.65,
    roughness: 0.28
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.30, 1.48),
    bodyMaterial
  );
  body.position.y = 0.30;
  body.castShadow = true;
  group.add(body);

  // Upper cabin and glass
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.27, 0.76),
    new THREE.MeshPhysicalMaterial({
      color: 0x78b9d6,
      metalness: 0.45,
      roughness: 0.15,
      transparent: true,
      opacity: 0.82
    })
  );
  cabin.position.set(0, 0.56, -0.04);
  cabin.castShadow = true;
  group.add(cabin);

  // Roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.055, 0.43),
    new THREE.MeshStandardMaterial({
      color,
      metalness: 0.55,
      roughness: 0.3
    })
  );
  roof.position.set(0, 0.72, -0.04);
  group.add(roof);

  // Wheels
  const wheelGeometry = new THREE.CylinderGeometry(
    0.14, 0.14, 0.12, 20
  );

  const wheelMaterial = new THREE.MeshStandardMaterial({
    color: 0x15191f,
    roughness: 0.9
  });

  const rimMaterial = new THREE.MeshStandardMaterial({
    color: 0xb9c5d0,
    metalness: 0.85,
    roughness: 0.2
  });

  for (const wx of [-0.42, 0.42]) {
    for (const wz of [-0.46, 0.46]) {
      const wheel = new THREE.Mesh(
        wheelGeometry,
        wheelMaterial
      );

      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.15, wz);
      wheel.castShadow = true;
      group.add(wheel);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.125, 16),
        rimMaterial
      );

      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx * 1.01, 0.15, wz);
      group.add(rim);
    }
  }

  // Front headlights
  const headlightMaterial = new THREE.MeshBasicMaterial({
    color: 0xe7f6ff
  });

  for (const hx of [-0.27, 0.27]) {
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.07, 0.035),
      headlightMaterial
    );
    light.position.set(hx, 0.34, 0.755);
    group.add(light);
  }

  // Rear lights
  const tailMaterial = new THREE.MeshBasicMaterial({
    color: 0xff3030
  });

  for (const hx of [-0.27, 0.27]) {
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.07, 0.035),
      tailMaterial
    );
    light.position.set(hx, 0.34, -0.755);
    group.add(light);
  }

  group.position.set(x, 0, z);
  scene.add(group);

  return group;
}


      parkingSlots.forEach((slot, index) => {
        const col = index % 6;
        const row = Math.floor(index / 6);

        const x = (col - 2.5) * 2.15;
        const z = (row - 3.5) * 1.35;

        const bay = new THREE.Mesh(
          bayGeometry,
          slot.status === "occupied" ? occupiedMaterial.clone() : bayMaterial.clone()
        );

        bay.position.set(x, 0.15, z);
        bay.receiveShadow = true;
        bay.userData.slotId = slot.id;
        bay.userData.status = slot.status;
        bay.userData.baseMaterial = slot.status === "occupied"
          ? occupiedMaterial
          : bayMaterial;

        scene.add(bay);
        bayObjects.push(bay);

        // Draw bay divider markings
        const marking = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(1.7, 0.08, 1.1)),
          new THREE.LineBasicMaterial({ color: 0x9bbbd0 })
        );

        marking.position.copy(bay.position);
        scene.add(marking);

        if (slot.status === "occupied") {
          const colors = [0x3978b7, 0xc28a56, 0x7d8da7, 0x8b79bd];
          const car = createCar(x, z, colors[index % colors.length]);
          bay.userData.car = car;
        }
      });

      // Entrance and exit markers
      function addSign(text, x, z, color) {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.5, 0.12),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.4
          })
        );

        sign.position.set(x, 0.8, z);
        scene.add(sign);
      }

      addSign("ENTRY", -7.5, 0, 0x1c8eaa);
      addSign("EXIT", 7.5, 0, 0x9a653b);

      // Road surface
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.06, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x101923 })
      );

      road.position.set(0, 0.02, 5.8);
      scene.add(road);

      // Decorative road markings
      for (let i = 0; i < 9; i++) {
        const line = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.025, 0.045),
          new THREE.MeshBasicMaterial({ color: 0x9bb4c4 })
        );

        line.position.set(-6.5 + i * 1.6, 0.07, 5.8);
        scene.add(line);
      }

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      function selectBay(event) {
        const rect = renderer.domElement.getBoundingClientRect();

        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(bayObjects);

        if (!hits.length) return;

        const bay = hits[0].object;
        const slotId = bay.userData.slotId;
        const slot = parkingSlots.find(item => item.id === slotId);

        if (!slot || slot.status === "occupied") {
          toast(`${slotId} is occupied. Select a green bay.`, true);
          return;
        }

        selectedSlot = slotId;
        updateSelectedSlot();
        renderParkingGrid();

        bayObjects.forEach(item => {
          const isSelected = item.userData.slotId === selectedSlot;
          const isOccupied = item.userData.status === "occupied";

          item.material = isSelected
            ? selectedMaterial
            : isOccupied
              ? occupiedMaterial
              : bayMaterial;
        });

        toast(`${slotId} selected. You can now reserve it.`);
      }

      renderer.domElement.addEventListener("click", selectBay);

      function resize() {
        const width = stage.clientWidth;
        const height = stage.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      }

      window.addEventListener("resize", resize);

      // View buttons
      const viewButtons = document.querySelectorAll(
        ".scene-controls button, .twin-controls button"
      );

      viewButtons.forEach(button => {
        button.addEventListener("click", () => {
          viewButtons.forEach(item => item.classList.remove("selected", "active"));
          button.classList.add("selected");

          const label = button.textContent.toLowerCase();

          if (label.includes("top")) {
            camera.position.set(0, 22, 0.1);
          } else if (label.includes("front")) {
            camera.position.set(0, 9, 22);
          } else if (label.includes("reset") || label.includes("default")) {
            camera.position.set(12, 13, 17);
          } else if (label.includes("rotate")) {
            controls.autoRotate = !controls.autoRotate;
          }

          controls.target.set(0, 0, 0);
          controls.update();
        });
      });

      // Animation
      function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      }

      animate();

      loading.remove();

      toast("3D digital twin initialized.");

      // Save scene references for later occupancy changes
      window.smartParkScene = {
        bayObjects,
        createCar,
        selectedMaterial,
        occupiedMaterial,
        bayMaterial
      };

    } catch (error) {
      console.error("3D scene could not load:", error);
      loading.innerHTML = `
        <div style="font-size:28px">⚠</div>
        <strong>3D ENGINE UNAVAILABLE</strong>
        <small>Check your internet connection and reload.</small>
      `;

      if (oldGrid) {
        oldGrid.style.display = "grid";
        renderParkingGrid();
      }
    }
  }

  /* 7. BOOKING FORM */

  const bookingForm = $("#bookingForm");
  const dateInput = $("#bookingDate");
  const durationInput = $("#bookingDuration");
  const vehicleType = $("#vehicleType");
  const estimatedPrice = $("#estimatedPrice");

  if (dateInput) {
    dateInput.min = new Date().toISOString().split("T")[0];
    dateInput.value = dateInput.min;
  }

  function calculatePrice() {
    const duration = Number(durationInput?.value || 1);
    const type = vehicleType?.value || "Car";

    const hourlyRate = type.toLowerCase().includes("bike") ? 20 : 40;
    const total = hourlyRate * duration;

    if (estimatedPrice) {
      estimatedPrice.value = "₹" + total;
      estimatedPrice.textContent = "₹" + total;
    }

    return total;
  }

  durationInput?.addEventListener("change", calculatePrice);
  vehicleType?.addEventListener("change", calculatePrice);
  calculatePrice();

  function getBookings() {
    try {
      return JSON.parse(localStorage.getItem("smartparkBookings")) || [];
    } catch {
      return [];
    }
  }

  function saveBookings(bookings) {
    localStorage.setItem("smartparkBookings", JSON.stringify(bookings));
  }

  function renderBookings() {
    const table = $("#bookingHistory");
    if (!table) return;

    const bookings = getBookings();

    if (!bookings.length) {
      table.innerHTML = `
        <tr>
          <td colspan="6" class="empty-table">
            No reservations yet. Your bookings will appear here.
          </td>
        </tr>
      `;
      return;
    }

    table.innerHTML = bookings.map(booking => `
      <tr>
        <td>${booking.id}</td>
        <td>${booking.vehicle}</td>
        <td>${booking.slot}</td>
        <td>${booking.date}</td>
        <td>₹${booking.price}</td>
        <td><span class="status-pill">Confirmed</span></td>
      </tr>
    `).join("");
  }

  bookingForm?.addEventListener("submit", event => {
    event.preventDefault();

    const vehicleNumber = $("#vehicleNumber")?.value.trim();
    const date = dateInput?.value;
    const duration = Number(durationInput?.value || 1);

    if (!selectedSlot) {
      toast("Please select an available parking bay first.", true);
      return;
    }

    if (!vehicleNumber || !date) {
      toast("Please enter your vehicle number and booking date.", true);
      return;
    }

    if (date < new Date().toISOString().split("T")[0]) {
      toast("Please select today or a future date.", true);
      return;
    }

    const slot = parkingSlots.find(item => item.id === selectedSlot);

    if (!slot || slot.status === "occupied") {
      toast("That parking bay is no longer available.", true);
      return;
    }

    const booking = {
      id: "SP" + Date.now().toString().slice(-7),
      vehicle: vehicleNumber.toUpperCase(),
      vehicleType: vehicleType?.value || "Car",
      slot: selectedSlot,
      date,
      duration,
      price: calculatePrice()
    };

   const updatedBookings = getBookings();
updatedBookings.unshift(booking);
saveBookings(updatedBookings);

// Save booking to Supabase
async function syncBookingToSupabase() {
  const { error } = await supabaseClient
    .from("demo_bookings")
    .insert({
      id: booking.id,
      vehicle: booking.vehicle,
      vehicle_type: booking.vehicleType,
      slot: String(booking.slot),
      booking_date: booking.date,
      duration: booking.duration,
      price: booking.price
    });

  if (error) {
    console.error("Supabase booking error:", error.message);
    toast("Booking saved locally, but cloud sync failed.", true);
  } else {
    console.log("SMARTPARK: Booking saved to Supabase");
  }
}

syncBookingToSupabase();
    const bookings = getBookings();
    bookings.unshift(booking);
    saveBookings(bookings);

    slot.status = "occupied";

    const scene = window.smartParkScene;

    if (scene) {
      const bay = scene.bayObjects.find(item =>
        item.userData.slotId === selectedSlot
      );

      if (bay) {
        bay.userData.status = "occupied";
        bay.material = scene.occupiedMaterial;

        const index = parkingSlots.indexOf(slot);
        const col = index % 6;
        const row = Math.floor(index / 6);

        const x = (col - 2.5) * 2.15;
        const z = (row - 3.5) * 1.35;

        const colors = [0x3978b7, 0xc28a56, 0x7d8da7, 0x8b79bd];
        const car = scene.createCar(x, z, colors[index % colors.length]);
        bay.userData.car = car;
      }
    }

    toast(`Booking confirmed! Your bay is ${selectedSlot}.`);

    selectedSlot = null;
    bookingForm.reset();

    if (dateInput) dateInput.value = new Date().toISOString().split("T")[0];

    updateSelectedSlot();
    renderParkingGrid();
    renderBookings();
    updateMetrics();
    calculatePrice();
  });

  /* 8. SIMULATED LIVE OCCUPANCY */

  setInterval(() => {
    const availableSlots = parkingSlots.filter(
      slot => slot.status === "available"
    );

    const occupiedSlots = parkingSlots.filter(
      slot => slot.status === "occupied"
    );

    // Simulate an arriving or departing vehicle
    const shouldArrive = Math.random() > 0.5;

    if (shouldArrive && availableSlots.length > 3) {
      const slot = availableSlots[
        Math.floor(Math.random() * availableSlots.length)
      ];
      slot.status = "occupied";
    } else if (!shouldArrive && occupiedSlots.length > 3) {
      const slot = occupiedSlots[
        Math.floor(Math.random() * occupiedSlots.length)
      ];

      // Do not release a slot reserved through this session's bookings
      const reserved = getBookings().some(
        booking => booking.slot === slot.id
      );

      if (!reserved) slot.status = "available";
    }

    updateMetrics();
    renderParkingGrid();

    const scene = window.smartParkScene;

    if (scene) {
      scene.bayObjects.forEach((bay, index) => {
        const slot = parkingSlots[index];
        if (!slot) return;

        const previousStatus = bay.userData.status;

        if (previousStatus !== slot.status) {
          bay.userData.status = slot.status;

          if (slot.status === "occupied") {
            bay.material = scene.occupiedMaterial;

            const col = index % 6;
            const row = Math.floor(index / 6);
            const x = (col - 2.5) * 2.15;
            const z = (row - 3.5) * 1.35;

            const car = scene.createCar(x, z, 0x3978b7);
            bay.userData.car = car;
          } else {
            bay.material = scene.bayMaterial;

            if (bay.userData.car) {
              bay.userData.car.traverse(object => {
                if (object.geometry) object.geometry.dispose();
                if (object.material) {
                  if (Array.isArray(object.material)) {
                    object.material.forEach(material => material.dispose());
                  } else {
                    object.material.dispose();
                  }
                }
              });

              bay.userData.car.parent.remove(bay.userData.car);
              bay.userData.car = null;
            }
          }
        }
      });
    }

  }, 12000);

  /* 9. ANALYTICS DONUT */

  function updateAnalytics() {
    const occupied = occupiedCount();
    const available = availableCount();
    const percentage = Math.round((occupied / TOTAL_SPACES) * 100);

    const donut = $(".donut-chart");
    if (donut) {
      donut.style.background =
        `conic-gradient(#4e9ff4 0 ${percentage}%, #35d1a2 ${percentage}% 100%)`;

      const number = donut.querySelector("strong");
      if (number) number.textContent = percentage + "%";
    }

    const legend = $(".chart-legend");
    if (legend) {
      const values = legend.querySelectorAll("strong");
      if (values[0]) values[0].textContent = occupied;
      if (values[1]) values[1].textContent = available;
    }
  }

  /* 10. MAP SIZE AND INITIALIZATION */

  window.addEventListener("resize", () => {
    if (parkingMap) parkingMap.invalidateSize();
  });

  /* 11. INITIALIZE EVERYTHING */

  renderParkingGrid();
  renderBookings();
  updateSelectedSlot();
  updateMetrics();
  updateAnalytics();
  createThreeScene();

  setInterval(updateAnalytics, 5000);

  console.log("SMARTPARK DIGITAL TWIN READY");
});
