// ==============================
//  EMAIL + PASSWORD LOGIN
// ==============================
import { supabase } from './supabase.js'

const loginForm = document.getElementById("loginForm");
console.log("loginForm found:", loginForm);

if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      console.log("Login form submitted");

      // Show loading
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = "Logging in...";
      submitBtn.disabled = true;

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    console.log("Attempting login for:", email);

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
        });

      if (error) {
        console.error("Login error:", error);
        alert("Login failed: " +  error.message);
        return;
      }

      if (!data || !data.user) {
        console.error("No user data");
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
        } finally {
          // Reset button
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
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