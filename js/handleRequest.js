import { supabase} from './supabase.js';

// HANDLE REQUEST FORM SUBMISSION
const requestForm = document.getElementById("requestForm");

if (requestForm) {
  requestForm.addEventListener("submit", async (e) => {
    console.log("Request form submitted");
    e.preventDefault();

    //  Get logged-in user
    const { data, error } = await supabase.auth.getUser();

     const user = data.user;

    if (!user) {
      alert("Please login first.");
      window.location.href = "index.html";
      return;
    }

    //  Get form values
    const fullname = document.getElementById("fullname").value;
    const contact = document.getElementById("contact").value;
    const documentType = document.getElementById("documentType").value;
    const purpose = document.getElementById("purpose").value;
    const idFile = document.getElementById("idFile").files[0];

    let idURL = null;

    //  Upload file if exists
    if (idFile) {
      const filePath = `ids/${user.id}/${Date.now()}_${idFile.name}`;

      const { data: uploadData, error: uploadError } =
        await supabase.storage
          .from("uploads")
          .upload(filePath, idFile, {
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

      idURL = data.publicUrl;
    }

    //  Save request to DATABASE
    const { error: insertError } = await supabase
      .from("requests")
      .insert([
        {
          user_id: user.id,
          fullname,
          contact,
          document_type: documentType,
          purpose,
          id_url: idURL,
          status: "Pending",
        },
      ]);

    if (insertError) {
      alert("Failed to submit request: " + insertError.message);
      return;
    }

    alert("✅ Request submitted successfully!");
    requestForm.reset();
  });
}
