// EmailJS is loaded globally
const emailjs = window.emailjs;

if (emailjs) {
  emailjs.init("4Kdbri2wc1BD782hZ"); // EmailJS PUBLIC KEY
}

export async function sendEmail(to_email, fullname, type, status) {
  if (!emailjs) {
    throw new Error("EmailJS not loaded");
  }

  return emailjs.send(
    "service_ane970e",
    "template_6u3zwji",
    {
      to_email: to_email,
      fullname: fullname,
      type: type,
      status: status,
    },
    "4Kdbri2wc1BD782hZ"
  );
}
