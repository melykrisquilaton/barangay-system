import { supabase } from "./supabase.js";

async function loadStatus() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    alert("Please login first");
    window.location.href = "index.html";
    return;
  }

  // ======================
  // LOAD REQUESTS
  // ======================
  const { data: requests, error: reqError } = await supabase
    .from("requests")
    .select("document_type, purpose, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const reqContainer = document.getElementById("myRequestsTable");

  if (reqError) {
    reqContainer.innerHTML = `<p class="text-danger">${reqError.message}</p>`;
  } else if (requests.length === 0) {
    reqContainer.innerHTML = `<p class="text-muted">No requests yet.</p>`;
  } else {
    let html = `
      <table class="table table-bordered">
        <thead class="table-primary">
          <tr>
            <th>Document</th>
            <th>Purpose</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead><tbody>
    `;

    requests.forEach(r => {
      html += `
        <tr>
          <td>${r.document_type}</td>
          <td>${r.purpose}</td>
          <td class="fw-bold ${
            r.status === "Approved" ? "text-success" :
            r.status === "Rejected" ? "text-danger" :
            "text-warning"
          }">${r.status}</td>
          <td>${new Date(r.created_at).toLocaleDateString()}</td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    reqContainer.innerHTML = html;
  }

  // ======================
  // LOAD REPORTS
  // ======================
  const { data: reports, error: repError } = await supabase
    .from("reports")
    .select("issue_type, description, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const repContainer = document.getElementById("myReportsTable");

  if (repError) {
    repContainer.innerHTML = `<p class="text-danger">${repError.message}</p>`;
  } else if (reports.length === 0) {
    repContainer.innerHTML = `<p class="text-muted">No reports yet.</p>`;
  } else {
    let html = `
      <table class="table table-bordered">
        <thead class="table-primary">
          <tr>
            <th>Issue</th>
            <th>Description</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead><tbody>
    `;

    reports.forEach(r => {
      html += `
        <tr>
          <td>${r.issue_type}</td>
          <td>${r.description}</td>
          <td class="fw-bold ${
            r.status === "Resolved" ? "text-success" :
            r.status === "In Progress" ? "text-warning" :
            "text-danger"
          }">${r.status}</td>
          <td>${new Date(r.created_at).toLocaleDateString()}</td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    repContainer.innerHTML = html;
  }
}

loadStatus();
