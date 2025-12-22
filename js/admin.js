
import { supabase } from "./supabase.js";
import { sendEmail } from "./email.js";

export async function approveRequest(req) {
  try {
    // 1. Update request status
    const { error } = await supabase
      .from("requests")
      .update({ status: "Approved" })
      .eq("id", req.id);

    if (error) throw error;

    // 2. Validate user_id
    if (!req.user_id) {
      alert("Request approved but no user linked.");
      return;
    }

    // 3. Fetch user email
    
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("email")
      .eq("user_id", req.user_id)
      .single();

    if (userError || !user?.email) {
      alert("Request approved but email not found.");
      return;
    }

    // 4. Send email
    await sendEmail(
      user.email,
      req.fullname,
      "Document Request",
      "Approved"
    );

    alert("✅ Request approved & email sent");

  } catch (err) {
    console.error(err);
    alert("Request approved but email failed.");
  }
}

// expose to HTML
window.approveRequest = approveRequest;

export async function resolveReport(rep) {
  try {
    // 1. Update report status
    const { error } = await supabase
      .from("reports")
      .update({ status: "Resolved" })
      .eq("id", rep.id);

    if (error) throw error;

    // 2. Validate user_id
    if (!rep.user_id) {
      alert("Report resolved but no user linked.");
      return;
    }

    // 3. Fetch user email
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("email")
      .eq("user_id", rep.user_id)
      .single();

    if (userError || !user?.email) {
      alert("Report resolved but email not found.");
      return;
    }

    // 4. Send email
    await sendEmail(
      user.email,
      rep.fullname,
      "Report",
      "Resolved"
    );

    alert("✅ Report resolved & email sent");

  } catch (err) {
    console.error(err);
    alert("Report resolved but email failed.");
  }
}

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

  if (error || !data) return;

  //  FILTER NULL user_id (CRITICAL FIX)
  const userIds = [ 
    (
      data
        .map(req => req.user_id)
        .filter(Boolean)
    )
  ];

  let users = [];

  console.log("USER IDS:", userIds);
  if (userIds.length > 0) {
    const { data: usersData, error } = await supabase

      .from("users")
      .select("id, email")
      .in("user_id", userIds);

    if (!error && usersData) {
      users = usersData;
    }
  }

  const emailMap = {};

  data.forEach(req => {
    req.email = emailMap[req.user_id] || null;
  });

  renderRequests(data);
}


async function loadReports() {
  const { data, error } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) return;

  //  FILTER NULL user_id (CRITICAL FIX)
  const userIds = [ 
    (
      data
      .map(rep => rep.user_id)
      .filter(Boolean)
    )
  ];

  let users = [];
  console.log("USER IDS:", userIds);
  if (userIds.length > 0) {
    const { data: usersData, error } = await supabase
      .from("users")
      .select("user_id, email")
      .in("user_id", userIds);

    if (!error && usersData) {
      users = usersData;
    }
  }

  const emailMap = {};

  data.forEach(rep => {
    rep.email = emailMap[rep.user_id] || null;
  });

  renderReports(data);
}

async function loadCompleted() {
  const { data } = await supabase
    .from("requests")
    .select("*")
    .eq("status", "Approved");

  document.getElementById("completedCount").innerText = data.length;
}

export async function renderReports(reports) {
  const tbody = document.getElementById("reportsList");
  if (!tbody) return;

  tbody.innerHTML = "";

  reports.forEach(rep => {
    tbody.innerHTML += `
      <tr>
        <td>${rep.fullname}</td>
        <td>${rep.issue_type}</td>
        <td>
          <span class="badge bg-warning">${rep.status}</span>
        </td>
        <td>
          ${
            rep.status === "Pending"
              ? `<button class="btn btn-sm btn-primary"
                   onclick='resolveReport(${JSON.stringify(rep)})'>
                   Resolve
                 </button>`
              : "-"
          }
        </td>
      </tr>
    `;
  });

  document.getElementById("totalReports").innerText = reports.length;
}

export async function renderRequests(requests) {
  const tbody = document.getElementById("requestsList");
  if (!tbody) return;

  tbody.innerHTML = "";

  requests.forEach(req => {
    tbody.innerHTML += `
      <tr>
        <td>${req.fullname}</td>
        <td>${req.document_type}</td>
        <td>
          <span class="badge bg-info">${req.status}</span>
        </td>
        <td>
          ${
            req.status === "Pending"
              ? `<button class="btn btn-sm btn-success"
                   onclick='approveRequest(${JSON.stringify(req)})'>
                   Approve
                 </button>`
              : "-"
          }
        </td>
      </tr>
    `;
  });

  document.getElementById("totalRequests").innerText = requests.length;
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
