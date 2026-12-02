// Vinsan Packers contact details. Phone and WhatsApp stay hidden until a real number is confirmed:
// set `whatsapp` (digits with country code, e.g. "9198xxxxxxxx") and `phone` to show them.
export const CONTACT = {
  name: "Vinsan Packers",
  email: "karnikbros@gmail.com",
  phone: "",
  whatsapp: "",
  address: "G-75, MIDC Ambad, Nashik 422010, Maharashtra, India",
};
export const mailto = (subject, body) =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const whatsapp = (text) => (CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}` : "");
