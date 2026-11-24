const $ = (sel) => document.querySelector(sel);

const SELECT_MAP = {
  "Shipping Mode": "#shippingMode",
  "Order Region": "#orderRegion",
  Market: "#market",
  "Category Name": "#categoryName",
  "Customer Segment": "#customerSegment",
  Type: "#paymentType",
  "Order Country": "#orderCountry",
};

function fillSelect(id, values, preferred) {
  const el = $(id);
  el.innerHTML = "";
  values.forEach((v) => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    el.appendChild(opt);
  });
  if (preferred && values.includes(preferred)) el.value = preferred;
}

async function boot() {
  const res = await fetch("/api/meta");
  if (!res.ok) {
    $("#modelMeta").textContent = "Train model first: python train_model.py";
    return;
  }
  const data = await res.json();
  $("#modelMeta").textContent = `AUC ${data.roc_auc} · Acc ${data.accuracy} · Late rate ${(
    data.overall_late_rate * 100
  ).toFixed(1)}%`;

  const opts = data.options || {};
  fillSelect(SELECT_MAP["Shipping Mode"], opts["Shipping Mode"] || [], "Standard Class");
  fillSelect(SELECT_MAP["Order Region"], opts["Order Region"] || [], "Western Europe");
  fillSelect(SELECT_MAP.Market, opts.Market || [], "Europe");
  fillSelect(SELECT_MAP["Category Name"], opts["Category Name"] || [], "Cleats");
  fillSelect(SELECT_MAP["Customer Segment"], opts["Customer Segment"] || [], "Consumer");
  fillSelect(SELECT_MAP.Type, opts.Type || [], "DEBIT");
  fillSelect(SELECT_MAP["Order Country"], opts["Order Country"] || [], "France");

  renderInsights(data.insights || {});
}

function renderInsights(insights) {
  const box = $("#insights");
  const modes = insights.late_by_mode || [];
  const regions = insights.late_by_region || [];

  const modeRows = modes
    .slice(0, 5)
    .map(
      (r) =>
        `<tr><td>${r["Shipping Mode"]}</td><td>${(r.late_rate * 100).toFixed(1)}%</td><td>${r.orders}</td></tr>`
    )
    .join("");

  const regionRows = regions
    .slice(0, 6)
    .map(
      (r) =>
        `<tr><td>${r["Order Region"]}</td><td>${(r.late_rate * 100).toFixed(1)}%</td><td>${r.orders}</td></tr>`
    )
    .join("");

  box.innerHTML = `
    <p><strong>${(insights.overall_late_rate * 100).toFixed(1)}%</strong> overall late rate across ${Number(
      insights.n_orders || 0
    ).toLocaleString()} orders.</p>
    <h3 style="font-size:0.95rem;margin:0.8rem 0 0.3rem">By shipping mode</h3>
    <table><thead><tr><th>Mode</th><th>Late</th><th>Orders</th></tr></thead><tbody>${modeRows}</tbody></table>
    <h3 style="font-size:0.95rem;margin:0.8rem 0 0.3rem">Riskiest regions</h3>
    <table><thead><tr><th>Region</th><th>Late</th><th>Orders</th></tr></thead><tbody>${regionRows}</tbody></table>
  `;
}

$("#predictForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const payload = {
    "Shipping Mode": form["Shipping Mode"].value,
    "Order Region": form["Order Region"].value,
    Market: form.Market.value,
    "Category Name": form["Category Name"].value,
    "Customer Segment": form["Customer Segment"].value,
    Type: form.Type.value,
    "Order Country": form["Order Country"].value,
    "Days for shipment (scheduled)": Number(form["Days for shipment (scheduled)"].value),
    "Order Item Quantity": Number(form["Order Item Quantity"].value),
    "Product Price": Number(form["Product Price"].value),
    "Order Item Discount Rate": Number(form["Order Item Discount Rate"].value),
    order_month: new Date().getMonth() + 1,
    order_dow: new Date().getDay(),
    order_hour: Number(form.order_hour.value),
  };

  const res = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.detail || "Prediction failed");
    return;
  }

  const pct = Math.round(data.probability_late * 100);
  const box = $("#result");
  box.classList.remove("hidden");

  const rec = typeof data.recommendation === "object"
    ? data.recommendation
    : { seller_action: data.recommendation, customer_promise: "", buffer_recommendation: "" };

  let modeSimHtml = "";
  if (data.mode_comparison && data.mode_comparison.length) {
    const rows = data.mode_comparison.map(m => `
      <tr style="${m.is_current ? 'font-weight:bold;background:rgba(15,122,76,0.08);' : ''}">
        <td>${m.mode} ${m.is_current ? '(Selected)' : ''}</td>
        <td>${m.scheduled_days}d</td>
        <td>${Math.round(m.probability_late * 100)}%</td>
        <td><span class="band-tag ${m.risk_band}">${m.risk_band}</span></td>
      </tr>
    `).join("");
    modeSimHtml = `
      <div style="margin-top:1rem;">
        <h4 style="margin:0.5rem 0;font-size:0.95rem;">Carrier Mode What-If Simulation:</h4>
        <table style="width:100%;font-size:0.85rem;border-collapse:collapse;margin-top:0.3rem;">
          <thead><tr><th style="text-align:left;">Mode</th><th>SLA</th><th>Delay Risk</th><th>Risk Band</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
      <span class="band ${data.risk_band}">${data.risk_band} risk</span>
      <span style="font-weight:600;font-size:0.9rem;color:#0f7a4c;">${rec.buffer_recommendation || ''}</span>
    </div>
    <p class="prob">${pct}% chance of delay</p>
    <div class="bar"><span style="width:${pct}%"></span></div>
    <p><strong>On-time probability:</strong> ${Math.round(data.probability_on_time * 100)}%</p>
    
    <div style="margin-top:0.8rem;padding:0.75rem;background:#f8faf9;border-left:4px solid #0f7a4c;border-radius:6px;">
      <p style="margin:0 0 0.4rem 0;"><strong>📦 Seller Action:</strong> ${rec.seller_action || data.recommendation}</p>
      ${rec.customer_promise ? `<p style="margin:0;"><strong>🤝 Customer Win-Win:</strong> ${rec.customer_promise}</p>` : ''}
    </div>
    ${modeSimHtml}
  `;
});

$("#batchBtn").addEventListener("click", async () => {
  const file = $("#batchFile").files[0];
  if (!file) {
    alert("Choose a CSV, Excel (.xlsx), or XML file first.");
    return;
  }
  const fd = new FormData();
  fd.append("file", file);
  $("#batchOut").textContent = "Scoring file with calibrated model…";
  const res = await fetch("/api/predict-batch", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) {
    $("#batchOut").textContent = data.detail || "Upload failed";
    return;
  }

  const s = data.summary;
  const bd = s.risk_breakdown || {};
  let previewRows = (data.preview || []).slice(0, 10).map((r, i) => `
    <tr>
      <td>#${i + 1}</td>
      <td>${r["Shipping Mode"] || "-"}</td>
      <td>${Math.round((r.probability_late || 0) * 100)}%</td>
      <td><span class="band-tag ${r.risk_band}">${r.risk_band}</span></td>
      <td>+${r.buffer_days || 0}d</td>
    </tr>
  `).join("");

  $("#batchOut").innerHTML = `
    <div style="margin-bottom:0.8rem;">
      <strong>Batch Summary:</strong> ${s.rows} orders processed.<br/>
      Average Late Probability: <strong>${Math.round(s.avg_probability_late * 100)}%</strong><br/>
      High / Critical Risk Orders: <span style="color:#b42318;font-weight:bold;">${s.high_or_critical}</span><br/>
      <small>Low: ${bd.Low || 0} | Med: ${bd.Medium || 0} | High: ${bd.High || 0} | Crit: ${bd.Critical || 0}</small>
    </div>
    <table style="width:100%;font-size:0.82rem;border-collapse:collapse;">
      <thead><tr><th>#</th><th style="text-align:left;">Mode</th><th>P(Late)</th><th>Band</th><th>Buffer</th></tr></thead>
      <tbody>${previewRows}</tbody>
    </table>
  `;
});

boot();
