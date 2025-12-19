// ==============================
//  ADMIN PAGE PROTECTION
// ==============================
async function protectAdminPage() {
  if (!window.location.pathname.includes("admin.html")) return;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return (window.location.href = "index.html");

  const { data } = await supabase
    .from("users")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!data || data.role !== "admin") {
    alert("Admins only!");
    window.location.href = "resident.html";
  }
}
protectAdminPage();

// ==============================
//  EMAIL + PASSWORD LOGIN
// ==============================
import { supabase } from './supabase.js'

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
        });

      if (error) {
        alert("Login failed: " +  error.message);
        return;
      }

      if (!data || !data.user) {
        alert("Login failed: No user returned");
        return;
      }

      const user = data.user;
      console.log("Login success", user.email);

      // GET ROLE
      const { data: userData, error: roleError } = await supabase
        .from("users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

        console.log("ROLE DATA:", userData);
        console.log("ROLE ERROR:", roleError);

        if (roleError || !userData) {
        alert("User has no role assigned.");
        return;
      }

      if (userData.role === "admin") {
        window.location.href = "admin.html";
      } else {
        window.location.href = "resident.html";
      }

      } catch (err) {
          console.error(err);
          alert('Network or server error. Please try again.');
        }
  });
} 

// ==============================
//  GOOGLE LOGIN
// ==============================
const googleBtn = document.getElementById("googleLogin");

if (googleBtn) {
  googleBtn.addEventListener("click", async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/resident.html",
      }
    });

    if (error) alert("Google login failed: " + error.message);
  });
}

// ==============================
//  AUTO INSERT GOOGLE USER
// ==============================
supabase.auth.onAuthStateChange(async (event, session) => {
  if (event !== "SIGNED_IN") return;

  const user = session.user;

  const { data: existing } = await supabase
    .from("users")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    console.log("Adding Google user to DB...");

    await supabase.from("users").insert([
      { user_id: user.id, email: user.email, role: "resident" }
    ]);
  }
});

// ==============================
//  RESIDENT STATUS PAGE
// ==============================
async function loadMyStatus() {
  const reqContainer = document.getElementById("myRequestsTable");
  if (!reqContainer) return;

  const { data: { user } } = await supabase.auth.getUser();

  const { data: requests } = await supabase
    .from("requests")
    .select("*")
    .eq("user_id", user.id);

  reqContainer.innerHTML = JSON.stringify(requests, null, 2);
}
loadMyStatus();
