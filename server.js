const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "contracts.json");


function loadContracts() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([]));
  }
  const raw = fs.readFileSync(DATA_FILE);
  return JSON.parse(raw.toString() || "[]");
}

function saveContracts(contracts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(contracts, null, 2));
}


app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));


app.get("/api/contracts", (req, res) => {
  try {
    const contracts = loadContracts();
    res.json(contracts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load contracts" });
  }
});


app.post("/api/contracts", (req, res) => {
  try {
    const contracts = loadContracts();
    const {
      farmerName,
      farmerAadhar,
      farmerPhone,
      landArea,
      cropName,
      cropVariety,
      buyerName,
      buyerGST,
      buyerPhone,
      basePrice,
      quantity,
      startDate,
      endDate,
      paymentTerms,
      deliveryLocation,
      qualityStandards
    } = req.body;

    if (!farmerName || !buyerName || !cropName || !basePrice || !quantity) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const newContract = {
      id: Date.now().toString(),
      farmerName,
      farmerAadhar,
      farmerPhone,
      landArea,
      cropName,
      cropVariety,
      buyerName,
      buyerGST,
      buyerPhone,
      basePrice,
      quantity,
      startDate,
      endDate,
      paymentTerms,
      deliveryLocation,
      qualityStandards,
      status: "Pending",
      createdAt: new Date().toISOString()
    };

    contracts.push(newContract);
    saveContracts(contracts);

    res.status(201).json(newContract);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create contract" });
  }
});
app.put("/api/contracts/:id/status", (req, res) => {
  try {
    const contracts = loadContracts();
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["Pending", "Active", "Completed", "Cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status value" });
    }

    const index = contracts.findIndex((c) => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Contract not found" });
    }

    contracts[index].status = status;
    saveContracts(contracts);
    res.json(contracts[index]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update contract" });
  }
});

app.get("/api/contracts/:id", (req, res) => {
  try {
    const contracts = loadContracts();
    const { id } = req.params;
    const contract = contracts.find((c) => c.id === id);
    if (!contract) {
      return res.status(404).json({ error: "Contract not found" });
    }
    res.json(contract);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch contract" });
  }
});

app.listen(PORT, () => {
  console.log(`🌾 Farmer–Buyer Contract app running at http://localhost:${PORT}`);
});
