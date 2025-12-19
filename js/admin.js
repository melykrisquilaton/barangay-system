
import { supabase } from "./supabase.js";
import { sendEmail } from "./email.js";

export async function approveRequest(req) {
  // 1. UPDATE DATABASE
  const { error } = await supabase
    .from("requests")
    .update({ status: "Approved" })
    .eq("id", req.id);

  if (error) {
    alert(error.message);
    return;
  }

  // 2. SEND EMAIL
  await sendEmail(
    req.email,
    req.fullname,
    "Document Request",
    "Approved"
  );

  alert("✅ Request approved & email sent");
}

// ==============================
//  ADMIN DASHBOARD
// ==============================
async function loadAdminDashboard() {
  if (!document.getElementById("requestsList")) return;

  const { data: requests } = await supabase
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });

  const table = document.getElementById("requestsList");
  table.innerHTML = JSON.stringify(requests, null, 2);
}
loadAdminDashboard();

async function loadRequests() {
  const { data } = await supabase
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });

  document.getElementById("totalRequests").innerText = data.length;

  const tbody = document.getElementById("requestsList");
  tbody.innerHTML = "";

  data.forEach(req => {
    tbody.innerHTML += `
      <tr>
        <td>${req.fullname}</td>
        <td>${req.document_type}</td>
        <td><span class="badge bg-info">${req.status}</span></td>
        <td>
          ${
            req.status === "Pending"
              ? `<button class="btn btn-sm btn-success"
                   onclick='approveRequest(${JSON.stringify(req)})'>
                   Approve
                 </button>`
              : "—"
          }
        </td>
      </tr>
    `;
  });
}

async function loadReports() {
  const { data } = await supabase
    .from("reports")
    .select("*");

  document.getElementById("totalReports").innerText = data.length;

  const tbody = document.getElementById("reportsList");
  tbody.innerHTML = "";

  data.forEach(rep => {
    tbody.innerHTML += `
      <tr>
        <td>${rep.fullname}</td>
        <td>${rep.issue_type}</td>
        <td><span class="badge bg-warning">${rep.status}</span></td>
      </tr>
    `;
  });
}

async function loadCompleted() {
  const { data } = await supabase
    .from("requests")
    .select("*")
    .eq("status", "Approved");

  document.getElementById("completedCount").innerText = data.length;
}

document.addEventListener("DOMContentLoaded", () => {
  loadRequests();
  loadReports();
  loadCompleted();
})
