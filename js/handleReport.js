import { supabase} from './supabase.js';

const reportForm = document.getElementById("reportForm");

if (reportForm) {
  reportForm.addEventListener("submit", async (e) => {
    console.log("Report form submitted");
    e.preventDefault();

    //  Get logged-in user
    const { data, error } = await supabase.auth.getUser();

     const user = data.user;

    if (!user) {
      alert("Please login first.");
      window.location.href = "index.html";
      return;
    }

    const fullname = document.getElementById("fullname").value;
    const contact = document.getElementById("contact").value;
    const issueType = document.getElementById("issueType").value;
    const description = document.getElementById("description").value;
    const file = document.getElementById("photoFile").files[0];

    let photoUrl = null;

    //  UPLOAD PHOTO
    if (file) {
      const filePath = `reports/${user.id}/${Date.now()}_${file.name}`;

      const { data: uploadData, error: uploadError } =
        await supabase.storage
          .from("uploads")
          .upload(filePath, file, {
            upsert: true,
          });

      if (uploadError) {
        alert("File upload failed: " + uploadError.message);
        return;
      }

       //  Get PUBLIC URL
      const { data } = supabase.storage
        .from("uploads")
        .getPublicUrl(uploadData.path);

      photoUrl = data.publicUrl;
    }

    //  INSERT REPORT
    const { error: insertError } = await supabase
    .from("reports")
    .insert([
      {
        user_id: user.id,
        fullname,
        contact,
        issue_type: issueType,
        description,
        photo_url: photoUrl,
        status: "Pending",
      },
    ]);

    if (insertError) {
      alert("Failed to submit report: " + insertError.message);
      return;
    }

    alert("✅ Report submitted successfully!");
    reportForm.reset();
  });
}
