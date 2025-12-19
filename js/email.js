import emailjs from "https://cdn.jsdelivr.net/npm/emailjs-com@3/dist/email.min.js";

emailjs.init("4Kdbri2wc1BD782hZ"); // EmailJS PUBLIC KEY

export function sendEmail(toEmail, name, type, status) {
  return emailjs.send(
    "service_ane970e",
    "template_edo2ac2",
    {
      to_email: toEmail,
      fullname: name,
      request_type: type,
      status: status,
    }
  );
}
