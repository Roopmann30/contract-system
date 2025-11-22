const API_BASE = "";

const contractForm = document.getElementById("contractForm");
const contractsContainer = document.getElementById("contractsContainer");
const formMessageEl = document.getElementById("formMessage");
const scrollToFormBtn = document.getElementById("scrollToFormBtn");
const statContractsEl = document.getElementById("statContracts");

scrollToFormBtn.addEventListener("click", () => {
  document.querySelector(".hero-right").scrollIntoView({ behavior: "smooth" });
});

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Error ${res.status}`);
  }
  return res.json();
}

async function loadContracts() {
  try {
    const contracts = await fetchJSON("/api/contracts");
    renderContracts(contracts);
    statContractsEl.textContent = contracts.length;
  } catch (err) {
    console.error(err);
    contractsContainer.innerHTML =
      `<p style="color:#f97373;font-size:0.85rem;">Failed to load contracts. Check server console.</p>`;
  }
}

function renderContracts(contracts) {
  if (!contracts || contracts.length === 0) {
    contractsContainer.innerHTML =
      `<p class="small-muted">No contracts created yet. Start by adding one from the form above.</p>`;
    return;
  }

  const frag = document.createDocumentFragment();

  contracts
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .forEach((c) => {
      const card = document.createElement("article");
      card.className = "contract-card";

      const totalValue = (Number(c.basePrice || 0) * Number(c.quantity || 0)) || 0;

      const header = document.createElement("div");
      header.className = "contract-header";
      header.innerHTML = `
        <div>
          <div class="contract-title">${escapeHTML(c.cropName || "Crop")}</div>
          <div class="contract-subtitle">
            Farmer: <strong>${escapeHTML(c.farmerName || "-")}</strong> &nbsp;•&nbsp;
            Buyer: <strong>${escapeHTML(c.buyerName || "-")}</strong>
          </div>
        </div>
        <span class="contract-tag">₹ ${totalValue.toLocaleString("en-IN")}</span>
      `;

      const body = document.createElement("div");
      body.className = "contract-body";

      const dateRange = c.startDate || c.endDate
        ? `${c.startDate || "?"} → ${c.endDate || "?"}`
        : "Not specified";

      body.innerHTML = `
        <div><strong>Quantity:</strong> ${c.quantity || "-"} qtls @ ₹${c.basePrice || "-"} / qtl</div>
        <div><strong>Location:</strong> ${escapeHTML(c.deliveryLocation || "Not specified")}</div>
        <div><strong>Timeline:</strong> ${dateRange}</div>
      `;

      const footer = document.createElement("div");
      footer.className = "contract-footer";

      const statusPill = document.createElement("span");
      statusPill.className = `status-pill ${statusClass(c.status)}`;
      statusPill.textContent = c.status || "Pending";

      const statusSelect = document.createElement("select");
      statusSelect.className = "status-select";
      ["Pending", "Active", "Completed", "Cancelled"].forEach((st) => {
        const opt = document.createElement("option");
        opt.value = st;
        opt.textContent = st;
        if (st === c.status) opt.selected = true;
        statusSelect.appendChild(opt);
      });

      statusSelect.addEventListener("change", async (e) => {
        const newStatus = e.target.value;
        try {
          const updated = await fetchJSON(`/api/contracts/${c.id}/status`, {
            method: "PUT",
            body: JSON.stringify({ status: newStatus })
          });
          statusPill.textContent = updated.status;
          statusPill.className = `status-pill ${statusClass(updated.status)}`;
        } catch (err) {
          alert("Failed to update status. Check console.");
          console.error(err);
        }
      });

      footer.appendChild(statusPill);
      footer.appendChild(statusSelect);

      card.appendChild(header);
      card.appendChild(body);
      card.appendChild(footer);

      frag.appendChild(card);
    });

  contractsContainer.innerHTML = "";
  contractsContainer.appendChild(frag);
}

function statusClass(status) {
  switch (status) {
    case "Active":
      return "status-active";
    case "Completed":
      return "status-completed";
    case "Cancelled":
      return "status-cancelled";
    default:
      return "status-pending";
  }
}

function escapeHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}


contractForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formMessageEl.textContent = "";

  const formData = new FormData(contractForm);
  const body = Object.fromEntries(formData.entries());

  if (!body.farmerName || !body.buyerName || !body.cropName || !body.basePrice || !body.quantity) {
    formMessageEl.style.color = "#f97373";
    formMessageEl.textContent = "Please fill all required fields (*)";
    return;
  }

  try {
    const created = await fetchJSON("/api/contracts", {
      method: "POST",
      body: JSON.stringify(body)
    });

    formMessageEl.style.color = "#22c55e";
    formMessageEl.textContent = "Contract created successfully!";
    contractForm.reset();
    await loadContracts();
  } catch (err) {
    console.error(err);
    formMessageEl.style.color = "#f97373";
    formMessageEl.textContent = "Failed to create contract. Check server.";
  }
});

loadContracts();
