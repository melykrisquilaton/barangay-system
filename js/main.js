//  Supabase connection 
const SUPABASE_URL = "https://yrofuoezerdzmtmebwqg.supabase.co"; // replace with your real URL
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlyb2Z1b2V6ZXJkem10bWVid3FnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3OTk1NTQsImV4cCI6MjA3NzM3NTU1NH0.EANpAJVkfzivuX9uaolb2VUj7eGZJrCoO_QMp2OlIsE"; // replace with your real anon key
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

//  Test connection AFTER the variables are declared
console.log("Testing Supabase connection...");
console.log("Supabase URL:", SUPABASE_URL);

(async () => {
  const { data, error } = await supabaseClient.from("users").select("*").limit(1);
  if (error) {
    console.error("Connection error:", error.message);
  } else {
    console.log("Connected successfully! Example data:", data);
  }
})();

//  Protect Admin Page
async function protectAdminPage() {
  const currentPage = window.location.pathname;
  if (!currentPage.includes("admin.html")) return;

  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) {
    alert("Unauthorized. Please log in first.");
    window.location.href = "index.html";
    return;
  }

  const { data: userData } = await supabaseClient
    .from("users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!userData || userData.role !== "admin") {
    alert("Access denied. Admins only!");
    window.location.href = "resident.html";
  }
}

protectAdminPage();

//  Handle Login
const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    // Login user
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(" Login failed: " + error.message);
      return;
    }

    const user = data.user;

    //  Try to fetch user role
    let { data: userData, error: userError } = await supabaseClient
      .from("users")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
   
    //  If no record exists, auto-create one
    if (!userData) {
      console.warn("No user record found. Creating one automatically...");

      const { error: insertError } = await supabaseClient
        .from("users")
        .insert([{ user_id: user.id, email: user.email, role: "resident" }]); // default role

      if (insertError) {
        alert("⚠️ Failed to auto-create user record: " + insertError.message);
        return;
      }

      // Re-fetch the new record
      const { data: newUserData } = await supabaseClient
        .from("users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      userData = newUserData;
    }
    // Redirect based on role
    if (userData.role === "admin") {
      alert("Welcome Admin!");
      window.location.href = "admin.html";
    } else {
      alert("Welcome Resident!");
      window.location.href = "resident.html";
    }
  });
}

// ----------------------------------
// 🔐 GOOGLE LOGIN
// ----------------------------------
const googleBtn = document.getElementById("googleLogin");

if (googleBtn) {
  googleBtn.addEventListener("click", async () => {
    const { data, error } = await supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/resident.html" // After login
      }
    });

    if (error) alert("Google login failed: " + error.message);
  });
}

// ------------------------------------------------------
// 🔄 AUTO-CREATE USER RECORD AFTER GOOGLE LOGIN
// ------------------------------------------------------
supabaseClient.auth.onAuthStateChange(async (event, session) => {
  console.log("Auth event:", event);

  if (event === "SIGNED_IN" && session) {
    const user = session.user;

    console.log("User logged in:", user.email);

    // Check if user exists in custom users table
    const { data: existing, error } = await supabaseClient
      .from("users")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    // If no record → create one
    if (!existing) {
      console.log("Creating NEW user record...");

      const { error: insertError } = await supabaseClient
        .from("users")
        .insert([
          {
            user_id: user.id,
            email: user.email,
            role: "resident",
          }
        ]);

      if (insertError) {
        console.error("Failed to auto-create user:", insertError.message);
      }
    }
  }
});


//  Handle Registration
const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;

    // Sign up in Supabase Auth
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
    });

    if (error) {
      alert(" Registration failed: " + error.message);
    } else {
      //  Insert the new user into your 'users' table
      await supabaseClient.from("users").insert([
        {
          user_id: data.user.id,   // matches the Supabase Auth UID
          email: email,
          role: "resident",   // default role
        },
      ]);

      alert(" Registration successful! Please check your email.");
      window.location.href = "index.html";
    }
  });
}


//  Logout function
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      alert("Logout failed: " + error.message);
    } else {
      alert("You have been logged out.");
      window.location.href = "index.html";
    }
  });
}

//  Handle Request Form Submission
const requestForm = document.getElementById("requestForm");

if (requestForm) {
  requestForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fullname = document.getElementById("fullname").value;
    const contact = document.getElementById("contact").value;
    const documentType = document.getElementById("documentType").value;
    const purpose = document.getElementById("purpose").value;
    const idFile = document.getElementById("idFile").files[0];

    let fileURL = null;

    //  Upload ID to Supabase Storage (if provided)
    if (idFile) {
      const { data: fileData, error: fileError } = await supabaseClient.storage
        .from("uploads") // your storage bucket name
        .upload(`ids/${Date.now()}_${idFile.name}`, idFile);

      if (fileError) {
        alert("File upload failed: " + fileError.message);
        return;
      } else {
        fileURL = `https://supabase.com/dashboard/project/yrofuoezerdzmtmebwqg/storage/buckets/uploads/${fileData.path}`;
      }
    }

    //  Save Request to Database
    const { data, error } = await supabaseClient.from("requests").insert([
      {
        fullname,
        contact,
        document_type: documentType,
        purpose,
        status: "Pending",
        id_url: fileURL,
      },
    ]);

    if (error) {
      alert(" Failed to submit request: " + error.message);
    } else {
      alert(" Request submitted successfully!");
      requestForm.reset();
    }
  });
}

//  Handle Report Issue Form
const reportForm = document.getElementById("reportForm");

if (reportForm) {
  reportForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fullname = document.getElementById("fullname").value;
    const contact = document.getElementById("contact").value;
    const issueType = document.getElementById("issueType").value;
    const description = document.getElementById("description").value;
    const photoFile = document.getElementById("photoFile").files[0];

    let photoURL = null;

    //  Upload photo to Supabase Storage (optional)
    if (photoFile) {
      const { data: fileData, error: fileError } = await supabaseClient.storage
        .from("uploads")
        .upload(`reports/${Date.now()}_${photoFile.name}`, photoFile);

      if (fileError) {
        alert("File upload failed: " + fileError.message);
        return;
      } else {
        photoURL = `https://supabase.com/dashboard/project/yrofuoezerdzmtmebwqg/storage/buckets/uploads/${fileData.path}`;
      }
    }

    //  Insert report into Supabase table
    const { data, error } = await supabaseClient.from("reports").insert([
      {
        fullname,
        contact,
        issue_type: issueType,
        description,
        photo_url: photoURL,
        status: "Pending",
      },
    ]);

    if (error) {
      alert(" Failed to submit report: " + error.message);
    } else {
      alert(" Report submitted successfully!");
      reportForm.reset();
    }
  });
}

//  Barangay Admin Dashboard Logic
async function loadAdminDashboard() {
  const requestsTable = document.getElementById("requestsList");
  const reportsTable = document.getElementById("reportsList");

  // Check if this is admin page
  if (!requestsTable && !reportsTable) return;

  // Fetch all requests
  const { data: requests, error: reqError } = await supabaseClient
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (reqError) {
    requestsTable.innerHTML = `<p class="text-danger">Error loading requests: ${reqError.message}</p>`;
  } else {
    let reqHTML = `
      <table class="table table-bordered table-striped">
        <thead class="table-primary">
          <tr>
            <th>Full Name</th>
            <th>Document Type</th>
            <th>Purpose</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
    `;

    requests.forEach(req => {
      reqHTML += `
        <tr>
          <td>${req.fullname}</td>
          <td>${req.document_type}</td>
          <td>${req.purpose}</td>
          <td>${req.status}</td>
          <td>
            <button class="btn btn-success btn-sm" onclick="updateRequestStatus(${req.id}, 'Approved')">Approve</button>
            <button class="btn btn-danger btn-sm" onclick="updateRequestStatus(${req.id}, 'Rejected')">Reject</button>
          </td>
        </tr>
      `;
    });

    reqHTML += `</tbody></table>`;
    requestsTable.innerHTML = reqHTML;
  }

  // Fetch all reports
  const { data: reports, error: repError } = await supabaseClient
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false });

  if (repError) {
    reportsTable.innerHTML = `<p class="text-danger">Error loading reports: ${repError.message}</p>`;
  } else {
    let repHTML = `
      <table class="table table-bordered table-striped">
        <thead class="table-primary">
          <tr>
            <th>Full Name</th>
            <th>Issue Type</th>
            <th>Description</th>
            <th>Photo</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
    `;

    reports.forEach(rep => {
      repHTML += `
        <tr>
          <td>${rep.fullname}</td>
          <td>${rep.issue_type}</td>
          <td>${rep.description}</td>
          <td>${rep.photo_url ? `<a href="${rep.photo_url}" target="_blank">View</a>` : 'No photo'}</td>
          <td>${rep.status}</td>
          <td>
            <button class="btn btn-success btn-sm" onclick="updateReportStatus(${rep.id}, 'Resolved')">Resolve</button>
            <button class="btn btn-warning btn-sm" onclick="updateReportStatus(${rep.id}, 'In Progress')">In Progress</button>
          </td>
        </tr>
      `;
    });

    repHTML += `</tbody></table>`;
    reportsTable.innerHTML = repHTML;
  }

  //  Fetch and display activity logs
  const logsTable = document.getElementById("logsList");
  if (logsTable) {
    const { data: logs, error: logError } = await supabaseClient
      .from("activity_logs")
      .select("action, timestamp")
      .order("timestamp", { ascending: false });

    if (logError) {
      logsTable.innerHTML = `<p class="text-danger">Error loading logs: ${logError.message}</p>`;
    } else {
      let logHTML = `
       <table class="table table-bordered table-striped">
          <thead class="table-secondary">
            <tr>
              <th>Action</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
      `;
      logs.forEach(log => {
        logHTML += `
          <tr>
            <td>${log.action}</td>
            <td>${new Date(log.timestamp).toLocaleString()}</td>
          </tr>
        `;
      });
      logHTML += `</tbody></table>`;
      logsTable.innerHTML = logHTML;
    }
  }

}

//  Record an admin action in the audit log
async function logActivity(action) {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return; // skip if not logged in

  const { error } = await supabaseClient
    .from("activity_logs")
    .insert([{ admin_id: user.id, action }]);

  if (error) console.error("Failed to log activity:", error.message);
}

//  Update Request Status
async function updateRequestStatus(id, status) {
  const { error } = await supabaseClient
    .from("requests")
    .update({ status })
    .eq("id", id);

  if (error) {
    alert(" Failed to update: " + error.message);
  } else {
    await logActivity(`Updated request ID: ${id} → ${status}`);
    alert(" Request updated!");
    loadAdminDashboard(); // reload
  }
}

//  Update Report Status
async function updateReportStatus(id, status) {
  const { error } = await supabaseClient
    .from("reports")
    .update({ status })
    .eq("id", id);

  if (error) {
    alert(" Failed to update: " + error.message);
  } else {
    await logActivity(`Updated report ID: ${id} → ${status}`);
    alert(" Report updated!");
    loadAdminDashboard(); // reload
  }
}

// Load the dashboard when admin page is opened
loadAdminDashboard();

//  Generate Barangay Report
const generateBtn = document.getElementById("generateBtn");
if (generateBtn) {
  generateBtn.addEventListener("click", async () => {
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const reportResults = document.getElementById("reportResults");

    if (!startDate || !endDate) {
      alert("Please select both start and end dates.");
      return;
    }

    // Fetch requests within the date range
    const { data: requests, error: reqError } = await supabaseClient
      .from("requests")
      .select("*")
      .gte("created_at", startDate)
      .lte("created_at", endDate);

    // Fetch reports within the date range
    const { data: reports, error: repError } = await supabaseClient
      .from("reports")
      .select("*")
      .gte("created_at", startDate)
      .lte("created_at", endDate);

    if (reqError || repError) {
      reportResults.innerHTML = `<p class="text-danger">Error generating report. Please check your Supabase policies.</p>`;
      return;
    }

    // Build HTML output
    let html = `
      <h5 class="text-center text-secondary mb-3">Report Period: ${startDate} → ${endDate}</h5>

      <h4 class="text-primary mt-4">Document Requests</h4>
      <table class="table table-bordered table-striped">
        <thead class="table-light">
          <tr>
            <th>Name</th>
            <th>Document Type</th>
            <th>Purpose</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
    `;

    if (requests.length > 0) {
      requests.forEach(r => {
        html += `
          <tr>
            <td>${r.fullname}</td>
            <td>${r.document_type}</td>
            <td>${r.purpose}</td>
            <td>${r.status}</td>
            <td>${new Date(r.created_at).toLocaleDateString()}</td>
          </tr>
        `;
      });
    } else {
      html += `<tr><td colspan="5" class="text-center text-muted">No requests found.</td></tr>`;
    }

    html += `
        </tbody>
      </table>

      <h4 class="text-primary mt-5">Community Reports</h4>
      <table class="table table-bordered table-striped">
        <thead class="table-light">
          <tr>
            <th>Name</th>
            <th>Issue Type</th>
            <th>Description</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
    `;

    if (reports.length > 0) {
      reports.forEach(r => {
        html += `
          <tr>
            <td>${r.fullname}</td>
            <td>${r.issue_type}</td>
            <td>${r.description}</td>
            <td>${r.status}</td>
            <td>${new Date(r.created_at).toLocaleDateString()}</td>
          </tr>
        `;
      });
    } else {
      html += `<tr><td colspan="5" class="text-center text-muted">No reports found.</td></tr>`;
    }

    html += `
        </tbody>
      </table>

      <div class="mt-4 text-end">
        <p class="text-muted"><em>Generated on ${new Date().toLocaleString()}</em></p>
      </div>
    `;

    reportResults.innerHTML = html;
  });
}

//  Download Report as PDF
const downloadBtn = document.getElementById("downloadPDF");

if (downloadBtn) {
  downloadBtn.addEventListener("click", () => {
    const reportElement = document.querySelector(".report-container");
    const currentDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const filename = `Barangay_Report_${currentDate}.pdf`;

    const options = {
      margin:       0.5,
      filename:     filename,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(options).from(reportElement).save();
  });
}

// =============================
// LOAD MY REQUESTS (VIEW STATUS)
// =============================
async function loadMyStatus() {
  const reqContainer = document.getElementById("myRequestsTable");
  const repContainer = document.getElementById("myReportsTable");

  if (!reqContainer && !repContainer) return;

  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return;

  // LOAD REQUESTS
  const { data: requests } = await supabaseClient
    .from("requests")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  let reqHTML = `
  <table class="table table-striped">
    <thead class="table-primary">
      <tr><th>Document</th><th>Purpose</th><th>Status</th><th>Date</th></tr>
    </thead><tbody>
  `;

  if (requests.length === 0) {
    reqHTML += `<tr><td colspan="4" class="text-center text-muted">No requests yet</td></tr>`;
  } else {
    requests.forEach(r => {
      reqHTML += `
      <tr>
        <td>${r.document_type}</td>
        <td>${r.purpose}</td>
        <td class="fw-bold ${
          r.status === "Approved" ? "text-success" :
          r.status === "Rejected" ? "text-danger" : "text-warning"
        }">${r.status}</td>
        <td>${new Date(r.created_at).toLocaleDateString()}</td>
      </tr>`;
    });
  }
  reqHTML += `</tbody></table>`;
  reqContainer.innerHTML = reqHTML;

  // LOAD REPORTS
  const { data: reports } = await supabaseClient
    .from("reports")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  let repHTML = `
  <table class="table table-striped">
    <thead class="table-primary">
      <tr>
        <th>Issue</th>
        <th>Description</th>
        <th>Status</th>
        <th>Date</th>
      </tr>
    </thead><tbody>
  `;

  if (reports.length === 0) {
    repHTML += `<tr><td colspan="4" class="text-center text-muted">No reports yet</td></tr>`;
  } else {
    reports.forEach(r => {
      repHTML += `
      <tr>
        <td>${r.issue_type}</td>
        <td>${r.description}</td>
        <td class="fw-bold ${
          r.status === "Resolved" ? "text-success" :
          r.status === "In Progress" ? "text-warning" : "text-danger"
        }">${r.status}</td>
        <td>${new Date(r.created_at).toLocaleDateString()}</td>
      </tr>`;
    });
  }
  repHTML += `</tbody></table>`;
  repContainer.innerHTML = repHTML;
}

// AUTO RUN
loadMyStatus();

