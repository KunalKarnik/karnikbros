// Contact details used across the site, the order email and WhatsApp links.
export const CONTACT = {
  email: "karnikbros@gmail.com",
  whatsapp: "919820056461",          // country code + number, digits only
  mobile: "+91 98200 56461",
  landlines: ["022-25475075", "022-25475048"],
  address: "A-124, Amargian Indl. Premises, L.B.S. Marg, Khopat, Thane 400 601, Maharashtra, India",
};

export const mailto = (subject, body) =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const whatsapp = (text) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
