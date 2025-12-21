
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
 try {
    await sendEmail(
      req.email,
      req.fullname,
      "Document Request",
      "Approved"
    );
    alert("✅ Request approved & email sent");
  } catch (err) {
    console.error(err);
    alert("Request approved but email not sent.");
  }
}

// Make it global for onclick
window.approveRequest = approveRequest;

export async function resolveReport(rep) {
  // 1. UPDATE DATABASE
  const { error } = await supabase
    .from("reports")
    .update({ status: "Resolved" })
    .eq("id", rep.id);

  if (error) {
    alert(error.message);
    return;
  }

  // 2. SEND EMAIL
  let emailSent = false;
  if (rep.email) {
    try {
      await sendEmail(
        rep.email,
        rep.fullname,
        "Report",
        "Resolved"
      );
      emailSent = true;
    } catch (e) {
      console.error("Email send failed:", e);
    }
  }

  alert(`✅ Report resolved${emailSent ? " & email sent" : ", but email not sent"}`);
}

// Make it global for onclick
window.resolveReport = resolveReport;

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
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error loading requests:", error);
    return;
  }

  if (!data) return;

  // Fetch emails
  const userIds = data.map(req => req.user_id);
  const { data: users } = await supabase
    .from("users")
    .select("user_id, email")
    .in("user_id", userIds);

  if (users) {
    const emailMap = {};
    users.forEach(user => emailMap[user.user_id] = user.email);

    // Add email to each request
    data.forEach(req => req.email = emailMap[req.user_id]);
  }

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
  const { data, error } = await supabase
    .from("reports")
    .select("*");

  if (error) {
    console.error("Error loading reports:", error);
    return;
  }

  if (!data) return;

  // Fetch emails
  const userIds = data.map(rep => rep.user_id);
  const { data: users } = await supabase
    .from("users")
    .select("user_id, email")
    .in("user_id", userIds);

  if (users) {
    const emailMap = {};
    users.forEach(user => emailMap[user.user_id] = user.email);

    // Add email to each report
    data.forEach(rep => rep.email = emailMap[rep.user_id]);
  }

  document.getElementById("totalReports").innerText = data.length;

  const tbody = document.getElementById("reportsList");
  tbody.innerHTML = "";

  data.forEach(rep => {
    tbody.innerHTML += `
      <tr>
        <td>${rep.fullname}</td>
        <td>${rep.issue_type}</td>
        <td><span class="badge bg-warning">${rep.status}</span></td>
        <td>
          ${
            rep.status === "Pending"
              ? `<button class="btn btn-sm btn-primary"
                   onclick='resolveReport(${JSON.stringify(rep)})'>
                   Resolve
                 </button>`
              : "—"
          }
        </td>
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

  // Generate PDF
  document.getElementById("generatePdfBtn").addEventListener("click", async () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.text("Barangay Requests Report", 10, 10);
    let y = 20;

    const { data: requests } = await supabase.from("requests").select("*");
    requests.forEach(req => {
      doc.text(`${req.fullname} - ${req.document_type} - ${req.status}`, 10, y);
      y += 10;
      if (y > 280) {
        doc.addPage();
        y = 10;
      }
    });

    doc.save("requests_report.pdf");
  });
});
