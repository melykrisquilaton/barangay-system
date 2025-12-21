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
    .maybeSingle();

  if (!data || data.role !== "admin") {
    alert("Admins only!");
    window.location.href = "resident.html";
  }
}
protectAdminPage();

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
