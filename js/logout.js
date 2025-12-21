import { supabase } from "./supabase.js";

// ==============================
// LOGOUT
// ==============================
document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  
  if (!logoutBtn) return;

    logoutBtn.addEventListener("click", async () => {
      console.log("Logout clicked");

      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Logout failed: "+ error.message);
        // Still logout locally
      }

      localStorage.clear();
      sessionStorage.clear();

      alert("Logged out successfully");

    window.location.replace("index.html");
    });
});

