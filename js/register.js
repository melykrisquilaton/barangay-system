import { supabase } from "./supabase.js";

// ==============================
//  REGISTRATION
// ==============================
const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    console.log("Your registration is processing...");
    e.preventDefault();

    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) return alert("Registration failed: " + error.message);

    if (data.user?.id) {
      await supabase.from("users").insert([
        { user_id: data.user.id, email, role: "resident" }
      ]);
    }

    alert("Registration successful! Check your email for confirmation.");
    window.location.href = "index.html";
  });
}